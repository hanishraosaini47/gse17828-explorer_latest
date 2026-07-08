import Plot from "react-plotly.js";
import type { Summary } from "../../api/types";
import { COLORS, baseConfig, baseLayout } from "./plotTheme";

export function SummaryCards({ summary }: { summary: Summary }) {
  const cards = [
    { label: "Genes measured", value: summary.total_genes.toLocaleString() },
    { label: "Samples", value: `${summary.total_samples}` },
    {
      label: "Lower in miR-24",
      value: summary.down_genes.toLocaleString(),
      accent: "down" as const,
    },
    {
      label: "Higher in miR-24",
      value: summary.up_genes.toLocaleString(),
      accent: "up" as const,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="panel p-5">
          <div
            className={`font-display text-3xl font-semibold ${
              c.accent === "down"
                ? "text-down"
                : c.accent === "up"
                ? "text-up"
                : "text-mist-100"
            }`}
          >
            {c.value}
          </div>
          <div className="text-mist-500 text-xs uppercase tracking-wide mt-1">
            {c.label}
          </div>
        </div>
      ))}
    </div>
  );
}

export function FoldChangeDistribution({ summary }: { summary: Summary }) {
  const dist = summary.fold_change_distribution;
  return (
    <div className="panel p-5">
      <div className="eyebrow mb-1">Distribution</div>
      <h4 className="font-display font-semibold text-mist-100 mb-3">
        How much genes shifted
      </h4>
      <Plot
        data={
          [
            {
              type: "bar",
              x: dist.map((d) => d.x),
              y: dist.map((d) => d.count),
              marker: {
                color: dist.map((d) =>
                  d.x < -summary.log2fc_threshold
                    ? COLORS.down
                    : d.x > summary.log2fc_threshold
                    ? COLORS.up
                    : COLORS.muted
                ),
              },
              hovertemplate: "log2 FC ≈ %{x}<br>%{y} genes<extra></extra>",
            },
          ] as never
        }
        layout={
          {
            ...baseLayout,
            height: 240,
            bargap: 0.05,
            xaxis: {
              ...baseLayout.xaxis,
              title: { text: "log2 fold change (miR-24 / Control)" },
            },
            yaxis: { ...baseLayout.yaxis, title: { text: "genes" } },
          } as never
        }
        config={baseConfig as never}
        style={{ width: "100%" }}
        useResizeHandler
      />
      <p className="text-xs text-mist-500 mt-2 leading-relaxed">
        Most genes sit near zero (unchanged). The{" "}
        <span className="text-down">cyan</span> tail on the left are genes
        suppressed by miR-24 — the biologically interesting set.
      </p>
    </div>
  );
}
