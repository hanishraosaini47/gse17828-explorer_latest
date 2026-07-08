import { useMemo, useState } from "react";
import Plot from "react-plotly.js";
import type { EnrichmentTerm } from "../../api/types";
import { baseConfig, baseLayout } from "./plotTheme";

const CATEGORY_COLOR: Record<string, string> = {
  "GO:BP": "#3ee0d6", // cyan
  "GO:MF": "#f5ab4c", // amber
  "GO:CC": "#7fc7ff", // signal blue
};
const CATEGORY_LABEL: Record<string, string> = {
  "GO:BP": "Biological Process",
  "GO:MF": "Molecular Function",
  "GO:CC": "Cellular Component",
};
const CATEGORY_EXPLAIN: Record<string, string> = {
  "GO:BP": "What the affected genes are collectively trying to do",
  "GO:MF": "The specific molecular actions they perform",
  "GO:CC": "Where in the cell they physically operate",
};

type TermWithCategory = EnrichmentTerm & { category: string };

/**
 * One combined dot plot across all three GO categories - the format used
 * in real published figures: term on y, significance on x, dot size = how
 * many changed genes fall in that term, color = category.
 *
 * Clicking a dot expands the actual overlapping genes and their fold
 * change, turning "this category is enriched" from an assertion into
 * verifiable evidence, and (via onSelectGene) links straight into the
 * Explore tab's gene detail.
 */
export function EnrichmentBubble({
  panels,
  onSelectGene,
}: {
  panels: Record<string, EnrichmentTerm[]>;
  onSelectGene?: (symbol: string) => void;
}) {
  const [openTerm, setOpenTerm] = useState<TermWithCategory | null>(null);

  const terms = useMemo(() => {
    const all: TermWithCategory[] = [];
    for (const cat of ["GO:BP", "GO:MF", "GO:CC"]) {
      for (const t of (panels[cat] ?? []).slice(0, 6)) {
        all.push({ ...t, category: cat });
      }
    }
    all.sort((a, b) => a.neg_log10_p - b.neg_log10_p);
    return all;
  }, [panels]);

  if (terms.length === 0) {
    return (
      <div className="panel p-6 text-sm text-mist-500">
        No enriched categories reached the threshold for this gene set.
      </div>
    );
  }

  const traces = ["GO:BP", "GO:MF", "GO:CC"].map((cat) => {
    const subset = terms.filter((t) => t.category === cat);
    return {
      type: "scatter" as const,
      mode: "markers" as const,
      name: CATEGORY_LABEL[cat],
      x: subset.map((t) => t.neg_log10_p),
      y: subset.map((t) => t.term),
      customdata: subset.map((t) => [t.overlap, t.set_size, t.enrichment_ratio, t.category]),
      marker: {
        size: subset.map((t) => Math.max(10, Math.min(40, t.overlap * 6))),
        color: CATEGORY_COLOR[cat],
        opacity: 0.85,
        line: { width: 1, color: "#0a0d12" },
      },
      hovertemplate:
        "<b>%{y}</b><br>−log10 p: %{x:.2f}<br>genes: %{customdata[0]}/%{customdata[1]}<br>enrichment: %{customdata[2]}×<br><i>click to see genes</i><extra></extra>",
    };
  });

  const height = Math.max(320, terms.length * 34 + 90);

  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between mb-1">
        <h4 className="font-display font-semibold text-mist-100">
          Enriched biological categories
        </h4>
      </div>
      <p className="text-xs text-mist-500 mb-1">
        Dot size = number of changed genes in that category · further right =
        more statistically significant · color = category type · click a dot
        to see its genes
      </p>

      {/* Category legend with plain-language explanations - restores the
          "what does BP/MF/CC mean" clarity that separate panels used to give. */}
      <div className="flex flex-wrap gap-x-5 gap-y-1 mb-3">
        {["GO:BP", "GO:MF", "GO:CC"].map((cat) => (
          <div key={cat} className="flex items-center gap-1.5 text-[11px]">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ background: CATEGORY_COLOR[cat] }}
            />
            <span className="text-mist-300 font-medium">
              {CATEGORY_LABEL[cat]}
            </span>
            <span className="text-mist-500">— {CATEGORY_EXPLAIN[cat]}</span>
          </div>
        ))}
      </div>

      <Plot
        data={traces as never}
        layout={
          {
            ...baseLayout,
            height,
            margin: { l: 10, r: 20, t: 10, b: 46 },
            showlegend: false,
            xaxis: {
              ...baseLayout.xaxis,
              title: { text: "−log10 p-value", font: { size: 11 } },
            },
            yaxis: {
              ...baseLayout.yaxis,
              automargin: true,
              tickfont: { size: 11 },
            },
          } as never
        }
        config={baseConfig as never}
        style={{ width: "100%" }}
        useResizeHandler
        onClick={(e: any) => {
          const idx = e?.points?.[0]?.pointIndex;
          const cat = e?.points?.[0]?.customdata?.[3];
          if (idx === undefined || !cat) return;
          const subset = terms.filter((t) => t.category === cat);
          const clicked = subset[idx];
          if (clicked) setOpenTerm(clicked);
        }}
      />

      {openTerm && (
        <div className="mt-4 pt-4 border-t border-ink-600 fade-in">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-mist-100 font-medium">
                {openTerm.term}
              </span>
              <span className="text-mist-500 text-xs ml-2">
                {CATEGORY_LABEL[openTerm.category]} ·{" "}
                {openTerm.overlap}/{openTerm.set_size} genes ·{" "}
                {openTerm.enrichment_ratio}× enriched
              </span>
            </div>
            <button
              onClick={() => setOpenTerm(null)}
              className="text-mist-500 hover:text-mist-100 text-sm"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {openTerm.genes.map((g) => (
              <button
                key={g}
                onClick={() => onSelectGene?.(g)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ink-700 border border-ink-500 hover:border-signal/50 hover:bg-ink-600 transition-colors text-xs font-mono text-mist-100"
                title={onSelectGene ? "Open in Explore" : g}
              >
                {g}
              </button>
            ))}
          </div>
          {onSelectGene && (
            <p className="text-[11px] text-mist-500 mt-2">
              Click a gene to open it in Explore, with its fold change and 3D
              structure if available.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
