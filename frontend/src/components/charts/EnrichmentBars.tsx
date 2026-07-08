import Plot from "react-plotly.js";
import type { EnrichmentTerm } from "../../api/types";
import { COLORS, baseConfig, baseLayout } from "./plotTheme";

const PANEL_ORDER = ["GO:BP", "GO:MF", "GO:CC"];
const PANEL_TITLES: Record<string, string> = {
  "GO:BP": "Biological Process",
  "GO:MF": "Molecular Function",
  "GO:CC": "Cellular Component",
};
const PANEL_HINTS: Record<string, string> = {
  "GO:BP": "What the affected genes are collectively trying to do",
  "GO:MF": "The specific molecular actions they perform",
  "GO:CC": "Where in the cell they operate",
};

export function EnrichmentPanels({
  panels,
}: {
  panels: Record<string, EnrichmentTerm[]>;
}) {
  return (
    <div className="grid lg:grid-cols-3 gap-5">
      {PANEL_ORDER.map((cat) => (
        <EnrichmentPanel
          key={cat}
          title={PANEL_TITLES[cat]}
          hint={PANEL_HINTS[cat]}
          terms={(panels[cat] ?? []).slice(0, 6)}
        />
      ))}
    </div>
  );
}

function EnrichmentPanel({
  title,
  hint,
  terms,
}: {
  title: string;
  hint: string;
  terms: EnrichmentTerm[];
}) {
  if (terms.length === 0) {
    return (
      <div className="panel p-5">
        <h4 className="font-display font-semibold text-mist-100">{title}</h4>
        <p className="text-xs text-mist-500 mt-1">{hint}</p>
        <p className="text-sm text-mist-500 mt-6">
          No categories reached the enrichment threshold for this set.
        </p>
      </div>
    );
  }

  const ordered = [...terms].reverse();
  return (
    <div className="panel p-5">
      <h4 className="font-display font-semibold text-mist-100">{title}</h4>
      <p className="text-xs text-mist-500 mt-1 mb-3">{hint}</p>
      <Plot
        data={
          [
            {
              type: "bar",
              orientation: "h",
              x: ordered.map((t) => t.neg_log10_p),
              y: ordered.map((t) => t.term),
              marker: { color: COLORS.down },
              customdata: ordered.map((t) => [t.overlap, t.set_size, t.enrichment_ratio]),
              hovertemplate:
                "<b>%{y}</b><br>−log10 p: %{x:.1f}<br>genes: %{customdata[0]}/%{customdata[1]}<br>enrichment: %{customdata[2]}×<extra></extra>",
            },
          ] as never
        }
        layout={
          {
            ...baseLayout,
            height: Math.max(180, ordered.length * 34 + 60),
            margin: { l: 8, r: 16, t: 8, b: 36 },
            xaxis: {
              ...baseLayout.xaxis,
              title: { text: "−log10 p", font: { size: 10 } },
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
      />
      <ul className="mt-2 space-y-1">
        {[...terms].slice(0, 3).map((t) => (
          <li key={t.term} className="text-[11px] text-mist-500 font-mono">
            <span className="text-mist-300">{t.term}</span> ·{" "}
            {t.genes.slice(0, 4).join(", ")}
            {t.genes.length > 4 ? "…" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
