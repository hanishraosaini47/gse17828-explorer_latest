"""Database schema (SQLAlchemy ORM).

Three tables mirror the domain model: samples, genes, and the per-gene
per-sample expression values. Kept intentionally small and read-optimized;
this dataset is loaded once and only ever read.
"""
from __future__ import annotations

from sqlalchemy import Float, ForeignKey, Index, Integer, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Sample(Base):
    __tablename__ = "samples"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    group: Mapped[str] = mapped_column(String, nullable=False, index=True)
    order: Mapped[int] = mapped_column(Integer, nullable=False)


class Gene(Base):
    __tablename__ = "genes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    symbol: Mapped[str] = mapped_column(String, nullable=False, index=True, unique=True)
    probe_id: Mapped[str] = mapped_column(String, nullable=False)

    # Precomputed differential stats (filled at ingestion) so the volcano
    # plot and tables are instant.
    control_mean: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    treatment_mean: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    log2_fold_change: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    neg_log10_p: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    p_value: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    mean_detection_p: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)

    values: Mapped[list["ExpressionValue"]] = relationship(
        back_populates="gene", cascade="all, delete-orphan"
    )


class ExpressionValue(Base):
    __tablename__ = "expression_values"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    gene_id: Mapped[int] = mapped_column(ForeignKey("genes.id"), index=True)
    sample_id: Mapped[str] = mapped_column(ForeignKey("samples.id"), index=True)
    value: Mapped[float] = mapped_column(Float, nullable=False)
    detection_p: Mapped[float] = mapped_column(Float, nullable=False)

    gene: Mapped["Gene"] = relationship(back_populates="values")


Index("ix_expr_gene_sample", ExpressionValue.gene_id, ExpressionValue.sample_id)
