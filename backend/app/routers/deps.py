"""Shared FastAPI dependencies (service wiring)."""
from __future__ import annotations

from fastapi import Depends
from sqlalchemy.orm import Session

from app.db.database import get_session
from app.repositories.gene_repository import GeneRepository
from app.services.enrichment_service import EnrichmentService
from app.services.expression_service import ExpressionService
from app.services.structure_service import StructureService

_enrichment_singleton = EnrichmentService()
_structure_singleton = StructureService()


def get_repo(session: Session = Depends(get_session)) -> GeneRepository:
    return GeneRepository(session)


def get_expression_service(
    repo: GeneRepository = Depends(get_repo),
) -> ExpressionService:
    return ExpressionService(repo)


def get_enrichment_service() -> EnrichmentService:
    return _enrichment_singleton


def get_structure_service() -> StructureService:
    return _structure_singleton
