"""Protein structure lookup.

A small, curated gene -> PDB ID mapping, scoped to genes that actually
appear among this experiment's changed genes. This is intentionally not
a full genome-wide mapping (that would require a much larger reference
database); it's sized to what this dataset's story needs.

The frontend fetches the actual 3D structure file directly from RCSB PDB's
public CDN using the returned pdb_id - this service only resolves
"gene symbol -> which structure to fetch", it doesn't proxy the file itself.
"""
from __future__ import annotations

import json
from pathlib import Path

_MAP_PATH = Path(__file__).parent / "pdb_map.json"


class StructureService:
    def __init__(self, map_path: Path = _MAP_PATH):
        with open(map_path) as f:
            self._map: dict[str, dict[str, str]] = json.load(f)

    def lookup(self, symbol: str) -> dict | None:
        entry = self._map.get(symbol.upper())
        if not entry:
            return None
        return {
            "symbol": symbol.upper(),
            "pdb_id": entry["pdb_id"],
            "label": entry["label"],
        }
