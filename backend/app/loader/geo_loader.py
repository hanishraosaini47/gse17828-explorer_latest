"""GEO loader for the GSE17828 non-normalized matrix.

This is the ONLY module in the codebase that understands the raw file's
quirks: the junk first row, tab separation, CRLF line endings, the
"sample:AVG_Signal" / "sample:Detection Pval" column pairs, and duplicate
probes mapping to the same gene symbol. It converts all of that into the
clean `Dataset` model from base.py.

Design decisions (defensible, documented in the returned Dataset.notes):
  * Duplicate gene symbols: collapsed to a single row, keeping the probe
    with the best (lowest) mean detection p-value -> most reliably measured.
  * Raw AVG_Signal values are preserved. Log2 transform is applied at the
    analysis layer, not here, so the stored data stays faithful to source.
"""
from __future__ import annotations

from pathlib import Path

import pandas as pd

from app.loader.base import Dataset, GeneExpression, Loader, Sample

# Maps the messy column prefixes in the file to clean sample definitions.
# Order defines the two experiment groups.
SAMPLE_MAP: list[tuple[str, Sample]] = [
    ("C HepG2 T", Sample(id="control_1", name="Control Rep 1", group="Control")),
    ("C HepG2 T duplicate", Sample(id="control_2", name="Control Rep 2", group="Control")),
    ("miR24 HepG2 t", Sample(id="mir24_1", name="miR-24 Rep 1", group="miR-24")),
    ("miR24 HepG2 t duplicate", Sample(id="mir24_2", name="miR-24 Rep 2", group="miR-24")),
]


class GeoLoader(Loader):
    def __init__(self, file_path: Path):
        self.file_path = Path(file_path)

    def load(self) -> Dataset:
        if not self.file_path.exists():
            raise FileNotFoundError(f"Dataset file not found: {self.file_path}")

        # Row 0 is a junk header ("SAMPLE 1 / SAMPLE 2 ..."); real header is row 1.
        df = pd.read_csv(self.file_path, sep="\t", skiprows=1, engine="python")
        df.columns = [c.strip() for c in df.columns]

        samples = [s for _, s in SAMPLE_MAP]
        notes: list[str] = []

        # Build clean per-gene records. Duplicate symbols are resolved by
        # keeping the probe with the lowest mean detection p-value.
        best_by_symbol: dict[str, GeneExpression] = {}
        best_pval_by_symbol: dict[str, float] = {}

        signal_cols = {s.id: f"{prefix}:AVG_Signal" for prefix, s in SAMPLE_MAP}
        pval_cols = {s.id: f"{prefix}:Detection Pval" for prefix, s in SAMPLE_MAP}

        for row_d in df.to_dict(orient="records"):
            symbol = str(row_d["SYMBOL"]).strip()
            if not symbol or symbol.lower() == "nan":
                continue

            values = {sid: float(row_d[col]) for sid, col in signal_cols.items()}
            detection = {sid: float(row_d[col]) for sid, col in pval_cols.items()}
            mean_pval = sum(detection.values()) / len(detection)

            keep = symbol not in best_by_symbol or mean_pval < best_pval_by_symbol[symbol]
            if keep:
                best_by_symbol[symbol] = GeneExpression(
                    symbol=symbol,
                    probe_id=str(row_d["TargetID"]).strip(),
                    values=values,
                    detection=detection,
                )
                best_pval_by_symbol[symbol] = mean_pval

        genes = list(best_by_symbol.values())

        collapsed = len(df) - len(genes)
        notes.append(
            f"Parsed {len(df):,} probes into {len(genes):,} unique genes."
        )
        if collapsed > 0:
            notes.append(
                f"Collapsed {collapsed:,} duplicate-symbol probes, keeping the "
                f"probe with the lowest mean detection p-value per gene."
            )
        notes.append(
            "Values are raw quantile-normalized signal intensities; log2 "
            "transform is applied at analysis time."
        )

        return Dataset(
            name="GSE17828 - Control vs miR-24 (HepG2)",
            samples=samples,
            genes=genes,
            source_description=(
                "GEO series GSE17828: HepG2 liver cells, control vs miR-24 "
                "over-expression, Illumina HumanRef-8 v2 BeadChip."
            ),
            notes=notes,
        )
