"""Overview summary + enrichment endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.config import settings
from app.loader.ingest import DATASET_META, DATASET_NOTES
from app.repositories.gene_repository import GeneRepository
from app.routers.deps import get_enrichment_service, get_repo
from app.schemas.models import EnrichmentOut, SummaryOut
from app.services.enrichment_service import EnrichmentService

router = APIRouter(prefix="/api", tags=["insights"])

# Thresholds that define "changed" for summary + enrichment. With n=2, fold
# change is the primary, trustworthy signal; p-value is kept as a loose
# sanity filter only (not a strict significance cutoff, which n=2 can't
# honestly support).
LOG2FC_THRESHOLD = 0.4
P_THRESHOLD = 0.5


@router.get("/summary", response_model=SummaryOut)
def summary(repo: GeneRepository = Depends(get_repo)):
    total = repo.count()
    return SummaryOut(
        dataset_name=DATASET_META.get("name", "GSE17828"),
        source_description=DATASET_META.get("source_description", ""),
        control_label=settings.control_label,
        treatment_label=settings.treatment_label,
        total_genes=total,
        total_samples=len(repo.get_samples()),
        significant_genes=repo.count_significant(LOG2FC_THRESHOLD, P_THRESHOLD),
        up_genes=repo.count_direction(LOG2FC_THRESHOLD, P_THRESHOLD, up=True),
        down_genes=repo.count_direction(LOG2FC_THRESHOLD, P_THRESHOLD, up=False),
        log2fc_threshold=LOG2FC_THRESHOLD,
        p_threshold=P_THRESHOLD,
        notes=list(DATASET_NOTES),
        fold_change_distribution=repo.fold_change_distribution(),
    )


@router.get("/enrichment", response_model=EnrichmentOut)
def enrichment(
    direction: str = Query("down", pattern="^(down|up|both)$"),
    top_n: int = Query(150, ge=20, le=500),
    repo: GeneRepository = Depends(get_repo),
    svc: EnrichmentService = Depends(get_enrichment_service),
):
    """Enrich the most-changed genes in the chosen direction.

    'down' (default) = genes suppressed by miR-24, which is the biologically
    interesting set for this experiment.
    """
    genes = repo.top_changed(limit=top_n, direction=direction)
    symbols = [g.symbol for g in genes]
    panels = svc.enrich(symbols)
    return EnrichmentOut(direction=direction, gene_count=len(symbols), panels=panels)
