"""The clean internal data model and the loader contract.

This module defines the *shape* the rest of the application depends on.
Nothing downstream (services, API, UI) knows or cares that the data came
from a GEO file. If the source were ever swapped for AIDO model output,
only a new Loader subclass would be written here; everything else is
untouched. This is the single "source swap seam".
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Sample:
    """One measured sample (one column in the matrix)."""
    id: str          # stable id, e.g. "control_1"
    name: str        # human label, e.g. "Control Rep 1"
    group: str       # experiment group, e.g. "Control" or "miR-24"


@dataclass
class GeneExpression:
    """One gene's measured values across all samples.

    values / detection are keyed by Sample.id so a gene is never coupled
    to column order.
    """
    symbol: str                       # gene name shown to users, e.g. "MYC"
    probe_id: str                     # source probe, e.g. "ILMN_28130"
    values: dict[str, float]          # sample_id -> raw AVG_Signal
    detection: dict[str, float]       # sample_id -> detection p-value


@dataclass
class Dataset:
    """The complete clean dataset handed to the rest of the app."""
    name: str
    samples: list[Sample]
    genes: list[GeneExpression]
    source_description: str = ""      # provenance, shown in the UI
    notes: list[str] = field(default_factory=list)  # loader decisions, for transparency


class Loader(ABC):
    """Contract every data source must satisfy.

    A GEO file today, an AIDO model tomorrow. Implement `load()` to return
    a Dataset in the clean shape above and the whole application works
    unchanged.
    """

    @abstractmethod
    def load(self) -> Dataset:  # pragma: no cover - interface only
        raise NotImplementedError
