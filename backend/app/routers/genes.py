"""Gene and expression endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from app.routers.deps import get_expression_service, get_structure_service
from app.schemas.models import (
    GeneDetail,
    HeatmapOut,
    SampleOut,
    SearchHit,
    VolcanoPoint,
)
from app.services.expression_service import ExpressionService
from app.services.structure_service import StructureService

router = APIRouter(prefix="/api", tags=["genes"])


@router.get("/genes/{symbol}/structure")
def gene_structure(
    symbol: str, svc: StructureService = Depends(get_structure_service)
):
    """Resolve a gene to a known PDB structure, if one is curated for it.

    Returns {available: false} rather than a 404 when there's no mapping -
    this is an expected, common case (most genes lack a simple mapped
    structure), not an error.
    """
    result = svc.lookup(symbol)
    if result is None:
        return {"available": False, "symbol": symbol.upper()}
    return {"available": True, **result}


@router.get("/samples", response_model=list[SampleOut])
def list_samples(svc: ExpressionService = Depends(get_expression_service)):
    return svc.samples()


@router.get("/volcano", response_model=list[VolcanoPoint])
def volcano(svc: ExpressionService = Depends(get_expression_service)):
    return svc.volcano()


@router.get("/heatmap", response_model=HeatmapOut)
def heatmap(
    limit: int = Query(40, ge=5, le=100),
    direction: str = Query("both", pattern="^(both|up|down)$"),
    svc: ExpressionService = Depends(get_expression_service),
):
    return svc.heatmap(limit=limit, direction=direction)


@router.get("/search", response_model=list[SearchHit])
def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=50),
    svc: ExpressionService = Depends(get_expression_service),
):
    return svc.search(q, limit=limit)


@router.get("/genes/{symbol}", response_model=GeneDetail)
def gene_detail(
    symbol: str, svc: ExpressionService = Depends(get_expression_service)
):
    detail = svc.gene_detail(symbol)
    if detail is None:
        raise HTTPException(status_code=404, detail=f"Gene '{symbol}' not found")
    return detail


@router.get("/replicate-consistency")
def replicate_consistency(
    sample_a: str = Query(...),
    sample_b: str = Query(...),
    svc: ExpressionService = Depends(get_expression_service),
):
    """log2 value pairs for two samples, for a replicate-concordance plot."""
    return svc.replicate_consistency(sample_a, sample_b)
