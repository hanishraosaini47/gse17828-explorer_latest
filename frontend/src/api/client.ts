import type {
  Direction,
  Enrichment,
  GeneDetail,
  Heatmap,
  ReplicateConsistency,
  Sample,
  SearchHit,
  StructureInfo,
  Summary,
  VolcanoPoint,
} from "./types";

const BASE = "";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Request failed (${res.status}): ${body || path}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  summary: () => get<Summary>("/api/summary"),
  samples: () => get<Sample[]>("/api/samples"),
  volcano: () => get<VolcanoPoint[]>("/api/volcano"),
  heatmap: (limit = 40, direction: Direction = "both") =>
    get<Heatmap>(`/api/heatmap?limit=${limit}&direction=${direction}`),
  gene: (symbol: string) =>
    get<GeneDetail>(`/api/genes/${encodeURIComponent(symbol)}`),
  search: (q: string) =>
    get<SearchHit[]>(`/api/search?q=${encodeURIComponent(q)}`),
  enrichment: (direction: Direction = "down") =>
    get<Enrichment>(`/api/enrichment?direction=${direction}`),
  structure: (symbol: string) =>
    get<StructureInfo>(`/api/genes/${encodeURIComponent(symbol)}/structure`),
  replicateConsistency: (sampleA: string, sampleB: string) =>
    get<ReplicateConsistency>(
      `/api/replicate-consistency?sample_a=${sampleA}&sample_b=${sampleB}`
    ),
};
