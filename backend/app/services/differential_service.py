"""Differential expression analysis.

Computes, per gene, how much it shifts between Control and miR-24:
  * log2 fold change of group means (the effect size)
  * a two-sample t-test p-value (the confidence)

Honesty note (stated in the UI and writeup): with only 2 replicates per
group, p-values are weak and exploratory, not publication-grade. Fold change
is the primary signal here; the p-value is a light secondary filter. This is
the correct, defensible framing for an n=2 vs n=2 design.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
from scipy import stats

from app.loader.base import Dataset, GeneExpression


@dataclass
class GeneStats:
    symbol: str
    probe_id: str
    control_mean: float
    treatment_mean: float
    log2_fold_change: float
    p_value: float
    neg_log10_p: float
    mean_detection_p: float


def _group_ids(dataset: Dataset, group: str) -> list[str]:
    return [s.id for s in dataset.samples if s.group == group]


def compute_stats(
    dataset: Dataset,
    control_group: str = "Control",
    treatment_group: str = "miR-24",
) -> list[GeneStats]:
    control_ids = _group_ids(dataset, control_group)
    treatment_ids = _group_ids(dataset, treatment_group)

    results: list[GeneStats] = []
    for gene in dataset.genes:
        results.append(_stats_for_gene(gene, control_ids, treatment_ids))
    return results


def _stats_for_gene(
    gene: GeneExpression, control_ids: list[str], treatment_ids: list[str]
) -> GeneStats:
    ctrl = np.array([gene.values[i] for i in control_ids], dtype=float)
    trt = np.array([gene.values[i] for i in treatment_ids], dtype=float)

    ctrl_mean = float(ctrl.mean())
    trt_mean = float(trt.mean())

    # Guard against zero/negative before log.
    safe_ctrl = max(ctrl_mean, 1e-6)
    safe_trt = max(trt_mean, 1e-6)
    log2fc = math.log2(safe_trt / safe_ctrl)

    # Two-sample t-test on log2 values (variance-stabilized).
    log_ctrl = np.log2(np.clip(ctrl, 1e-6, None))
    log_trt = np.log2(np.clip(trt, 1e-6, None))
    try:
        _, p = stats.ttest_ind(log_trt, log_ctrl, equal_var=False)
        if math.isnan(p):
            p = 1.0
    except Exception:
        p = 1.0
    p = float(min(max(p, 1e-12), 1.0))
    neg_log10_p = -math.log10(p)

    all_det = list(gene.detection.values())
    mean_det = float(sum(all_det) / len(all_det))

    return GeneStats(
        symbol=gene.symbol,
        probe_id=gene.probe_id,
        control_mean=ctrl_mean,
        treatment_mean=trt_mean,
        log2_fold_change=log2fc,
        p_value=p,
        neg_log10_p=neg_log10_p,
        mean_detection_p=mean_det,
    )
