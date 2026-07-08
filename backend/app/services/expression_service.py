"""Expression service: orchestration between repositories and the API.

Holds no HTTP concerns and no raw SQL. Turns DB rows into the shapes the
API returns, and owns cross-cutting logic like building heatmap matrices.
"""
from __future__ import annotations

import math

from app.db.models import Gene, Sample
from app.repositories.gene_repository import GeneRepository


class ExpressionService:
    def __init__(self, repo: GeneRepository):
        self.repo = repo

    # ---- samples ----
    def samples(self) -> list[Sample]:
        return self.repo.get_samples()

    # ---- single gene detail ----
    def gene_detail(self, symbol: str) -> dict | None:
        gene = self.repo.get_by_symbol(symbol)
        if gene is None:
            return None
        samples = {s.id: s for s in self.repo.get_samples()}
        per_sample = [
            {
                "sample_id": v.sample_id,
                "sample_name": samples[v.sample_id].name,
                "group": samples[v.sample_id].group,
                "value": round(v.value, 2),
                "log2_value": round(math.log2(max(v.value, 1e-6)), 3),
                "detection_p": round(v.detection_p, 4),
            }
            for v in sorted(gene.values, key=lambda x: samples[x.sample_id].order)
        ]
        return {
            "symbol": gene.symbol,
            "probe_id": gene.probe_id,
            "control_mean": round(gene.control_mean, 2),
            "treatment_mean": round(gene.treatment_mean, 2),
            "log2_fold_change": round(gene.log2_fold_change, 3),
            "p_value": gene.p_value,
            "neg_log10_p": round(gene.neg_log10_p, 3),
            "mean_detection_p": round(gene.mean_detection_p, 4),
            "samples": per_sample,
        }

    # ---- volcano ----
    def volcano(self) -> list[dict]:
        return [
            {
                "symbol": g.symbol,
                "log2_fold_change": round(g.log2_fold_change, 3),
                "neg_log10_p": round(g.neg_log10_p, 3),
                "p_value": g.p_value,
            }
            for g in self.repo.all_for_volcano()
        ]

    # ---- heatmap ----
    def heatmap(self, limit: int = 40, direction: str = "both") -> dict:
        genes = self.repo.top_changed(limit=limit, direction=direction)
        samples = self.repo.get_samples()
        sample_ids = [s.id for s in samples]

        # z-score each gene's log2 values across samples so the color shows
        # relative pattern, not absolute magnitude (standard for heatmaps).
        rows = []
        z_matrix = []
        for g in genes:
            by_sample = {v.sample_id: v.value for v in g.values}
            logs = [math.log2(max(by_sample[sid], 1e-6)) for sid in sample_ids]
            mean = sum(logs) / len(logs)
            var = sum((x - mean) ** 2 for x in logs) / len(logs)
            sd = math.sqrt(var) or 1e-9
            z = [round((x - mean) / sd, 3) for x in logs]
            z_matrix.append(z)
            rows.append(
                {"symbol": g.symbol, "log2_fold_change": round(g.log2_fold_change, 3)}
            )

        return {
            "genes": rows,
            "samples": [
                {"id": s.id, "name": s.name, "group": s.group} for s in samples
            ],
            "z_matrix": z_matrix,
        }

    # ---- search ----
    def search(self, query: str, limit: int = 20) -> list[dict]:
        return [
            {
                "symbol": g.symbol,
                "log2_fold_change": round(g.log2_fold_change, 3),
                "neg_log10_p": round(g.neg_log10_p, 3),
            }
            for g in self.repo.search(query, limit=limit)
        ]

    # ---- replicate consistency ----
    def replicate_consistency(self, sample_a: str, sample_b: str) -> dict:
        """log2 values for every gene in two samples, for a concordance
        scatter plot - the standard 'can I trust this replicate' check.
        """
        pairs = self.repo.values_for_samples(sample_a, sample_b)
        samples = {s.id: s for s in self.repo.get_samples()}
        points = [
            {
                "symbol": p["symbol"],
                "a": round(math.log2(max(p["a"], 1e-6)), 3),
                "b": round(math.log2(max(p["b"], 1e-6)), 3),
            }
            for p in pairs
        ]
        # Pearson correlation on the log2 values - a simple, standard
        # summary number for "how well do these two replicates agree".
        n = len(points)
        if n > 1:
            xs = [p["a"] for p in points]
            ys = [p["b"] for p in points]
            mx, my = sum(xs) / n, sum(ys) / n
            cov = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
            sx = math.sqrt(sum((x - mx) ** 2 for x in xs))
            sy = math.sqrt(sum((y - my) ** 2 for y in ys))
            corr = cov / (sx * sy) if sx > 0 and sy > 0 else None
        else:
            corr = None

        return {
            "sample_a": samples[sample_a].name if sample_a in samples else sample_a,
            "sample_b": samples[sample_b].name if sample_b in samples else sample_b,
            "points": points,
            "correlation": round(corr, 4) if corr is not None else None,
        }
