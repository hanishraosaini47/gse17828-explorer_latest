// Mirrors backend/app/schemas/models.py — the typed API contract.

export interface Sample {
  id: string;
  name: string;
  group: string;
}

export interface VolcanoPoint {
  symbol: string;
  log2_fold_change: number;
  neg_log10_p: number;
  p_value: number;
}

export interface GeneSampleValue {
  sample_id: string;
  sample_name: string;
  group: string;
  value: number;
  log2_value: number;
  detection_p: number;
}

export interface GeneDetail {
  symbol: string;
  probe_id: string;
  control_mean: number;
  treatment_mean: number;
  log2_fold_change: number;
  p_value: number;
  neg_log10_p: number;
  mean_detection_p: number;
  samples: GeneSampleValue[];
}

export interface HeatmapGene {
  symbol: string;
  log2_fold_change: number;
}

export interface Heatmap {
  genes: HeatmapGene[];
  samples: Sample[];
  z_matrix: number[][];
}

export interface SearchHit {
  symbol: string;
  log2_fold_change: number;
  neg_log10_p: number;
}

export interface Summary {
  dataset_name: string;
  source_description: string;
  control_label: string;
  treatment_label: string;
  total_genes: number;
  total_samples: number;
  significant_genes: number;
  up_genes: number;
  down_genes: number;
  log2fc_threshold: number;
  p_threshold: number;
  notes: string[];
  fold_change_distribution: { x: number; count: number }[];
}

export interface EnrichmentTerm {
  term: string;
  category: string;
  category_label: string;
  overlap: number;
  set_size: number;
  genes: string[];
  p_value: number;
  neg_log10_p: number;
  enrichment_ratio: number;
}

export interface Enrichment {
  direction: string;
  gene_count: number;
  panels: Record<string, EnrichmentTerm[]>;
}

export type Direction = "both" | "up" | "down";

export interface StructureInfo {
  available: boolean;
  symbol: string;
  pdb_id?: string;
  label?: string;
}

export interface ReplicatePoint {
  symbol: string;
  a: number;
  b: number;
}

export interface ReplicateConsistency {
  sample_a: string;
  sample_b: string;
  points: ReplicatePoint[];
  correlation: number | null;
}
