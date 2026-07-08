import Plot from "react-plotly.js";
import type { GeneDetail } from "../../api/types";
import { COLORS, baseConfig, baseLayout } from "./plotTheme";
import { DirectionPill, Spinner } from "../common";
import { ProteinViewer } from "./ProteinViewer";

interface Props {
  detail: GeneDetail | null;
  loading: boolean;
  onClose: () => void;
}

export function GeneDetailPanel({ detail, loading, onClose }: Props) {
  const glow = detail
    ? detail.log2_fold_change < 0
      ? "glow-ring-down"
      : "glow-ring-up"
    : "";

  return (
    <aside className={`panel p-5 sticky top-20 fade-in ${glow}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="eyebrow">Gene detail</div>
        {detail && (
          <button
            onClick={onClose}
            className="text-mist-500 hover:text-mist-100 text-sm"
            aria-label="Clear selection"
          >
            ✕
          </button>
        )}
      </div>

      {loading && <Spinner label="Reading gene" />}

      {!loading && !detail && (
        <p className="text-mist-500 text-sm leading-relaxed">
          Click any gene in the volcano plot or heatmap to inspect its
          expression across all four samples.
        </p>
      )}

      {!loading && detail && (
        <div>
          <div className="flex items-baseline gap-3 mb-1">
            <h3 className="font-display text-2xl font-semibold text-mist-100">
              {detail.symbol}
            </h3>
            <DirectionPill value={detail.log2_fold_change} />
          </div>
          <p className="font-mono text-[11px] text-mist-500 mb-4">
            {detail.probe_id}
          </p>

          <Plot
            data={
              [
                {
                  type: "bar",
                  x: detail.samples.map((s) => s.sample_name),
                  y: detail.samples.map((s) => s.value),
                  marker: {
                    color: detail.samples.map((s) =>
                      s.group.includes("miR") ? COLORS.up : COLORS.down
                    ),
                  },
                  hovertemplate: "%{x}<br>signal: %{y:.0f}<extra></extra>",
                },
              ] as never
            }
            layout={
              {
                ...baseLayout,
                height: 220,
                margin: { l: 48, r: 10, t: 10, b: 60 },
                xaxis: { ...baseLayout.xaxis, tickangle: -30, tickfont: { size: 9 } },
                yaxis: { ...baseLayout.yaxis, title: { text: "signal" } },
                showlegend: false,
              } as never
            }
            config={baseConfig as never}
            style={{ width: "100%" }}
            useResizeHandler
          />

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 mt-4 text-sm">
            <Stat label="Control mean" value={detail.control_mean.toFixed(0)} />
            <Stat label="miR-24 mean" value={detail.treatment_mean.toFixed(0)} />
            <Stat
              label="log2 fold change"
              value={detail.log2_fold_change.toFixed(3)}
            />
            <Stat label="p-value" value={detail.p_value.toExponential(1)} />
          </dl>

          <p className="mt-4 text-xs text-mist-500 leading-relaxed border-t border-ink-600 pt-3">
            {interpret(detail)}
          </p>

          <div className="mt-5 pt-4 border-t border-ink-600">
            <ProteinViewer symbol={detail.symbol} />
          </div>
        </div>
      )}
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-mist-500 text-[11px] uppercase tracking-wide">
        {label}
      </dt>
      <dd className="font-mono text-mist-100">{value}</dd>
    </div>
  );
}

function interpret(d: GeneDetail): string {
  const pct = Math.abs(1 - d.treatment_mean / d.control_mean) * 100;
  const dir = d.log2_fold_change < 0 ? "lower" : "higher";
  return `In miR-24-treated cells, ${d.symbol} is about ${pct.toFixed(
    0
  )}% ${dir} than in control cells. ${
    d.log2_fold_change < 0
      ? "Suppression like this is what miR-24 does to its target genes."
      : "An increase here is an indirect, downstream effect."
  }`;
}
