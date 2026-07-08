"""Ingestion pipeline: file -> clean model -> stats -> SQLite.

Runs once at startup. If the database is already populated it is a no-op,
so restarts are fast. This is the single place where the loader, the
analysis, and the database meet.
"""
from __future__ import annotations

from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db.database import SessionLocal, init_db
from app.db.models import ExpressionValue, Gene, Sample
from app.loader.base import Dataset, Loader
from app.loader.geo_loader import GeoLoader
from app.services.differential_service import compute_stats

# Provenance notes surfaced to the UI (loader decisions + dataset facts).
DATASET_NOTES: list[str] = []
DATASET_META: dict[str, str] = {}


def _already_ingested(session: Session) -> bool:
    return session.execute(select(Gene).limit(1)).first() is not None


def ingest_from_loader(loader: Loader, session: Session) -> None:
    dataset: Dataset = loader.load()

    # Persist samples.
    for order, s in enumerate(dataset.samples):
        session.add(Sample(id=s.id, name=s.name, group=s.group, order=order))

    session.commit()  # persist samples first

    # Precompute differential stats and bulk-insert for speed.
    stats = {s.symbol: s for s in compute_stats(dataset)}

    gene_mappings = []
    for idx, g in enumerate(dataset.genes, start=1):
        st = stats[g.symbol]
        gene_mappings.append(
            {
                "id": idx,
                "symbol": g.symbol,
                "probe_id": g.probe_id,
                "control_mean": st.control_mean,
                "treatment_mean": st.treatment_mean,
                "log2_fold_change": st.log2_fold_change,
                "neg_log10_p": st.neg_log10_p,
                "p_value": st.p_value,
                "mean_detection_p": st.mean_detection_p,
            }
        )
    session.bulk_insert_mappings(Gene, gene_mappings)

    value_mappings = []
    for idx, g in enumerate(dataset.genes, start=1):
        for sid in g.values:
            value_mappings.append(
                {
                    "gene_id": idx,
                    "sample_id": sid,
                    "value": g.values[sid],
                    "detection_p": g.detection[sid],
                }
            )
    session.bulk_insert_mappings(ExpressionValue, value_mappings)

    session.commit()

    DATASET_NOTES[:] = dataset.notes
    DATASET_META.update(
        {
            "name": dataset.name,
            "source_description": dataset.source_description,
            "control_label": settings.control_label,
            "treatment_label": settings.treatment_label,
        }
    )


def run_ingestion() -> None:
    """Idempotent startup ingestion."""
    init_db()
    session = SessionLocal()
    try:
        if _already_ingested(session):
            # Rehydrate the in-memory notes/meta from the known source.
            loader = GeoLoader(settings.data_file)
            ds = loader.load()
            DATASET_NOTES[:] = ds.notes
            DATASET_META.update(
                {
                    "name": ds.name,
                    "source_description": ds.source_description,
                    "control_label": settings.control_label,
                    "treatment_label": settings.treatment_label,
                }
            )
            return
        loader = GeoLoader(Path(settings.data_file))
        ingest_from_loader(loader, session)
    finally:
        session.close()
