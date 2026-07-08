"""Gene data access. The only place gene queries touch the database.

Swap SQLite for Postgres later -> change only this file.
"""
from __future__ import annotations

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.db.models import ExpressionValue, Gene, Sample


class GeneRepository:
    def __init__(self, session: Session):
        self.session = session

    def count(self) -> int:
        return int(self.session.scalar(select(func.count(Gene.id))) or 0)

    def get_samples(self) -> list[Sample]:
        return list(
            self.session.scalars(select(Sample).order_by(Sample.order)).all()
        )

    def get_by_symbol(self, symbol: str) -> Gene | None:
        return self.session.scalar(
            select(Gene)
            .options(selectinload(Gene.values))
            .where(func.lower(Gene.symbol) == symbol.lower())
        )

    def search(self, query: str, limit: int = 20) -> list[Gene]:
        q = f"%{query.lower()}%"
        return list(
            self.session.scalars(
                select(Gene)
                .where(or_(func.lower(Gene.symbol).like(q)))
                .order_by(Gene.neg_log10_p.desc())
                .limit(limit)
            ).all()
        )

    def all_for_volcano(self) -> list[Gene]:
        """Lightweight rows for the volcano plot (no value join)."""
        return list(
            self.session.scalars(
                select(Gene).order_by(Gene.neg_log10_p.desc())
            ).all()
        )

    def top_changed(
        self, limit: int = 50, direction: str = "both"
    ) -> list[Gene]:
        stmt = select(Gene).options(selectinload(Gene.values))
        if direction == "down":
            stmt = stmt.order_by(Gene.log2_fold_change.asc())
        elif direction == "up":
            stmt = stmt.order_by(Gene.log2_fold_change.desc())
        else:
            # Largest absolute change first.
            stmt = stmt.order_by(func.abs(Gene.log2_fold_change).desc())
        return list(self.session.scalars(stmt.limit(limit)).all())

    def get_many_by_symbols(self, symbols: list[str]) -> list[Gene]:
        if not symbols:
            return []
        lowered = [s.lower() for s in symbols]
        return list(
            self.session.scalars(
                select(Gene)
                .options(selectinload(Gene.values))
                .where(func.lower(Gene.symbol).in_(lowered))
            ).all()
        )

    # --- summary helpers for the overview dashboard ---

    def count_significant(self, log2fc_threshold: float, p_threshold: float) -> int:
        return int(
            self.session.scalar(
                select(func.count(Gene.id)).where(
                    func.abs(Gene.log2_fold_change) >= log2fc_threshold,
                    Gene.p_value <= p_threshold,
                )
            )
            or 0
        )

    def count_direction(
        self, log2fc_threshold: float, p_threshold: float, up: bool
    ) -> int:
        cond = (
            Gene.log2_fold_change >= log2fc_threshold
            if up
            else Gene.log2_fold_change <= -log2fc_threshold
        )
        return int(
            self.session.scalar(
                select(func.count(Gene.id)).where(cond, Gene.p_value <= p_threshold)
            )
            or 0
        )

    def fold_change_distribution(self, bins: int = 40) -> list[dict]:
        """Histogram of log2 fold changes for the overview plot."""
        values = list(
            self.session.scalars(select(Gene.log2_fold_change)).all()
        )
        if not values:
            return []
        lo, hi = min(values), max(values)
        if lo == hi:
            return [{"x": lo, "count": len(values)}]
        width = (hi - lo) / bins
        counts = [0] * bins
        for v in values:
            idx = min(int((v - lo) / width), bins - 1)
            counts[idx] += 1
        return [
            {"x": round(lo + (i + 0.5) * width, 3), "count": c}
            for i, c in enumerate(counts)
        ]

    def values_for_samples(self, sample_a: str, sample_b: str) -> list[dict]:
        """Every gene's (value_a, value_b) pair for two samples - the raw
        material for a replicate-consistency scatter plot."""
        rows = self.session.execute(
            select(
                ExpressionValue.gene_id,
                ExpressionValue.sample_id,
                ExpressionValue.value,
            ).where(ExpressionValue.sample_id.in_([sample_a, sample_b]))
        ).all()

        by_gene: dict[int, dict[str, float]] = {}
        for gene_id, sample_id, value in rows:
            by_gene.setdefault(gene_id, {})[sample_id] = value

        gene_symbols = dict(
            self.session.execute(select(Gene.id, Gene.symbol)).all()
        )

        result = []
        for gene_id, vals in by_gene.items():
            if sample_a in vals and sample_b in vals:
                result.append(
                    {
                        "symbol": gene_symbols.get(gene_id, "?"),
                        "a": vals[sample_a],
                        "b": vals[sample_b],
                    }
                )
        return result
