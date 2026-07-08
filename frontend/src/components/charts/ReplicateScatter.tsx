import { useMemo } from "react";
import Plot from "react-plotly.js";
import type { ReplicateConsistency } from "../../api/types";
import { COLORS, baseConfig, baseLayout } from "./plotTheme";

/**
 * Plots one replicate's values against the other's, one dot per gene.
 * Since both samples received identical treatment, dots should hug the
 * diagonal (y=x) line - this is the standard genomics "can I trust this
 * data" sanity check, made visible rather than just asserted in text.
 */
export function ReplicateScatter({ data }: { data: ReplicateConsistency }) {
  const { min, max } = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of data.points) {
      lo = Math.min(lo, p.a, p.b);
      hi = Math.max(hi, p.a, p.b);
    }
    return { min: lo, max: hi };
  }, [data]);

  const trace = {
    type: "scattergl" as const,
    mode: "markers" as const,
    x: data.points.map((p) => p.a),
    y: data.points.map((p) => p.b),
    text: data.points.map((p) => p.symbol),
    marker: { color: COLORS.signal, size: 3, opacity: 0.35 },
    hovertemplate: "<b>%{text}</b><br>%{x:.2f} vs %{y:.2f}<extra></extra>",
    name: "genes",
  };

  const diagonal = {
    type: "scatter" as const,
    mode: "lines" as const,
    x: [min, max],
    y: [min, max],
    line: { color: COLORS.muted, width: 1, dash: "dot" as const },
    hoverinfo: "skip" as const,
    showlegend: false,
  };

  const corr = data.correlation;
  const quality =
    corr === null
      ? "unknown"
      : corr >= 0.97
      ? "excellent"
      : corr >= 0.9
      ? "good"
      : "weak";
  const qualityColor =
    quality === "excellent"
      ? "text-down"
      : quality === "good"
      ? "text-signal"
      : "text-up";

  return (
    <div className="panel p-5">
      <div className="flex items-start justify-between mb-1 flex-wrap gap-2">
        <div>
          <h4 className="font-display font-semibold text-mist-100">
            {data.sample_a} vs {data.sample_b}
          </h4>
          <p className="text-xs text-mist-500 mt-0.5">
            Each dot is one gene. Tightly along the line = trustworthy
            replicate.
          </p>
        </div>
        {corr !== null && (
          <div className="text-right">
            <div className={`font-mono text-lg font-semibold ${qualityColor}`}>
              r = {corr.toFixed(3)}
            </div>
            <div className="text-[11px] text-mist-500 uppercase tracking-wide">
              {quality} agreement
            </div>
          </div>
        )}
      </div>
      <Plot
        data={[trace, diagonal] as never}
        layout={
          {
            ...baseLayout,
            height: 320,
            margin: { l: 50, r: 16, t: 16, b: 46 },
            xaxis: {
              ...baseLayout.xaxis,
              title: { text: `log2 signal — ${data.sample_a}`, font: { size: 10 } },
            },
            yaxis: {
              ...baseLayout.yaxis,
              title: { text: `log2 signal — ${data.sample_b}`, font: { size: 10 } },
            },
          } as never
        }
        config={baseConfig as never}
        style={{ width: "100%" }}
        useResizeHandler
      />
    </div>
  );
}
