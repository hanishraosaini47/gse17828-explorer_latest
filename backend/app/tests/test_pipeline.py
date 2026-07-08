"""Smoke and unit tests. Small but meaningful: they lock the loader's
duplicate-handling contract and the core API surface.
"""
from __future__ import annotations

import math

from app.loader.geo_loader import GeoLoader
from app.config import settings
from app.services.differential_service import compute_stats
from app.services.enrichment_service import EnrichmentService


def test_loader_produces_unique_genes():
    ds = GeoLoader(settings.data_file).load()
    symbols = [g.symbol for g in ds.genes]
    assert len(symbols) == len(set(symbols)), "duplicate symbols not collapsed"
    assert len(ds.samples) == 4
    assert {s.group for s in ds.samples} == {"Control", "miR-24"}


def test_known_biology_myc_down():
    """miR-24 is known to suppress MYC — the loader+stats must reflect this."""
    ds = GeoLoader(settings.data_file).load()
    stats = {s.symbol: s for s in compute_stats(ds)}
    assert "MYC" in stats
    assert stats["MYC"].log2_fold_change < 0, "MYC should be lower under miR-24"


def test_enrichment_surfaces_cell_cycle():
    """The suppressed set should be enriched for cell-cycle biology."""
    ds = GeoLoader(settings.data_file).load()
    stats = compute_stats(ds)
    down = sorted(stats, key=lambda s: s.log2_fold_change)[:150]
    panels = EnrichmentService().enrich([s.symbol for s in down])
    bp_terms = [t["term"] for t in panels["GO:BP"]]
    assert "Cell cycle" in bp_terms


def test_log2_fold_change_math():
    ds = GeoLoader(settings.data_file).load()
    stats = compute_stats(ds)
    for s in stats[:100]:
        expected = math.log2(
            max(s.treatment_mean, 1e-6) / max(s.control_mean, 1e-6)
        )
        assert abs(s.log2_fold_change - expected) < 1e-6


def test_structure_service_known_and_unknown_gene():
    from app.services.structure_service import StructureService

    svc = StructureService()
    tp53 = svc.lookup("TP53")
    assert tp53 is not None
    assert tp53["pdb_id"] == "1TUP"

    unknown = svc.lookup("SOME_MADE_UP_GENE_XYZ")
    assert unknown is None


def test_replicate_consistency_control_agrees_strongly():
    """The two Control replicates got identical treatment, so their
    measured values should correlate strongly - this is the statistical
    backbone of the app's 'can this data be trusted' claim."""
    from app.db.database import SessionLocal
    from app.loader.ingest import run_ingestion
    from app.repositories.gene_repository import GeneRepository
    from app.services.expression_service import ExpressionService

    run_ingestion()
    session = SessionLocal()
    try:
        repo = GeneRepository(session)
        svc = ExpressionService(repo)
        samples = {s.id: s for s in repo.get_samples()}
        control_ids = [sid for sid, s in samples.items() if s.group == "Control"]
        assert len(control_ids) == 2
        result = svc.replicate_consistency(control_ids[0], control_ids[1])
        assert result["correlation"] is not None
        assert result["correlation"] > 0.9, "Control replicates should agree strongly"
        assert len(result["points"]) > 1000
    finally:
        session.close()
