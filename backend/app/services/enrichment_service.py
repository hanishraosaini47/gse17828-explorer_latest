"""GO enrichment (over-representation analysis).

Given a set of "changed" genes, finds which biological categories are
over-represented versus what you'd expect by chance, using Fisher's exact
test. Returns three panels: Biological Process, Molecular Function,
Cellular Component.

Why a bundled, curated gene-set library instead of a live Enrichr/gseapy
call: determinism and reliability. The app runs fully offline in one
container with no external dependency or rate limit, and the result is
reproducible for the demo. The library is intentionally scoped to the
biology relevant to this experiment (cell cycle, proliferation, DNA repair,
apoptosis, signaling, metabolism), so the analysis is meaningful on this
dataset. In production this same service could point at a full GO release
behind the same interface.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, asdict
from pathlib import Path

from scipy import stats

_GENESETS_PATH = Path(__file__).parent / "go_genesets.json"

CATEGORY_LABELS = {
    "GO:BP": "Biological Process",
    "GO:MF": "Molecular Function",
    "GO:CC": "Cellular Component",
}


@dataclass
class EnrichmentTerm:
    term: str
    category: str            # GO:BP / GO:MF / GO:CC
    category_label: str
    overlap: int             # changed genes in this set
    set_size: int            # total genes in this set
    genes: list[str]         # the overlapping gene symbols
    p_value: float
    neg_log10_p: float
    enrichment_ratio: float  # observed / expected


class EnrichmentService:
    # Analysis universe = the number of genes on the array (measured background).
    # Using the real measured-gene count (not just genes that appear in our
    # curated sets) keeps Fisher's exact test statistically meaningful.
    BACKGROUND_SIZE = 18190

    def __init__(self, genesets_path: Path = _GENESETS_PATH):
        with open(genesets_path) as f:
            self._genesets: dict[str, dict[str, list[str]]] = json.load(f)

    def enrich(
        self, changed_genes: list[str], min_overlap: int = 2
    ) -> dict[str, list[dict]]:
        changed = {g.upper() for g in changed_genes}
        background = self.BACKGROUND_SIZE
        panels: dict[str, list[dict]] = {}

        for cat, sets in self._genesets.items():
            terms: list[EnrichmentTerm] = []
            for term_name, members in sets.items():
                member_set = {m.upper() for m in members}
                overlap_genes = sorted(changed & member_set)
                overlap = len(overlap_genes)
                if overlap < min_overlap:
                    continue

                # Fisher's exact test on the 2x2 contingency table.
                a = overlap                                   # changed & in set
                b = len(member_set) - overlap                 # not changed & in set
                c = len(changed) - overlap                    # changed & not in set
                d = background - len(member_set) - c          # neither
                d = max(d, 0)
                _, p = stats.fisher_exact([[a, b], [c, d]], alternative="greater")

                expected = (len(changed) * len(member_set)) / max(background, 1)
                ratio = overlap / expected if expected > 0 else 0.0

                import math
                terms.append(
                    EnrichmentTerm(
                        term=term_name,
                        category=cat,
                        category_label=CATEGORY_LABELS[cat],
                        overlap=overlap,
                        set_size=len(member_set),
                        genes=overlap_genes,
                        p_value=float(p),
                        neg_log10_p=float(-math.log10(max(p, 1e-12))),
                        enrichment_ratio=round(ratio, 2),
                    )
                )

            terms.sort(key=lambda t: t.p_value)
            panels[cat] = [asdict(t) for t in terms]

        return panels
