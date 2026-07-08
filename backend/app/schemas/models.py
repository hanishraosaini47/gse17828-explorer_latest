"""Pydantic response schemas = the typed API contract.

Mirrored on the frontend in api/types.ts. Kept in one module for a small API.
"""
from __future__ import annotations

from pydantic import BaseModel


class SampleOut(BaseModel):
    id: str
    name: str
    group: str


class VolcanoPoint(BaseModel):
    symbol: str
    log2_fold_change: float
    neg_log10_p: float
    p_value: float


class GeneSampleValue(BaseModel):
    sample_id: str
    sample_name: str
    group: str
    value: float
    log2_value: float
    detection_p: float


class GeneDetail(BaseModel):
    symbol: str
    probe_id: str
    control_mean: float
    treatment_mean: float
    log2_fold_change: float
    p_value: float
    neg_log10_p: float
    mean_detection_p: float
    samples: list[GeneSampleValue]


class HeatmapGene(BaseModel):
    symbol: str
    log2_fold_change: float


class HeatmapOut(BaseModel):
    genes: list[HeatmapGene]
    samples: list[SampleOut]
    z_matrix: list[list[float]]


class SearchHit(BaseModel):
    symbol: str
    log2_fold_change: float
    neg_log10_p: float


class SummaryOut(BaseModel):
    dataset_name: str
    source_description: str
    control_label: str
    treatment_label: str
    total_genes: int
    total_samples: int
    significant_genes: int
    up_genes: int
    down_genes: int
    log2fc_threshold: float
    p_threshold: float
    notes: list[str]
    fold_change_distribution: list[dict]


class EnrichmentTermOut(BaseModel):
    term: str
    category: str
    category_label: str
    overlap: int
    set_size: int
    genes: list[str]
    p_value: float
    neg_log10_p: float
    enrichment_ratio: float


class EnrichmentOut(BaseModel):
    direction: str
    gene_count: int
    panels: dict[str, list[EnrichmentTermOut]]
