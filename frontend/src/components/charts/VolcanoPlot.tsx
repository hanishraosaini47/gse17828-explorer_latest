import { useMemo } from "react";
import Plot from "react-plotly.js";
import type { VolcanoPoint } from "../../api/types";
import { COLORS, baseConfig, baseLayout } from "./plotTheme";

interface Props {
  points: VolcanoPoint[];
  log2fcThreshold: number;
  onSelect: (symbol: string) => void;
  selected?: string | null;
}

// Each dot is a gene. X = how much it shifts (Control→miR-24).
// Y = confidence. Cyan = suppressed, amber = elevated, grey = unchanged.
export function VolcanoPlot({
  points,
  log2fcThreshold,
  onSelect,
  selected,
}: Props) {
  const traces = useMemo(() => {
    const down: VolcanoPoint[] = [];
    const up: VolcanoPoint[] = [];
    const flat: VolcanoPoint[] = [];
    for (const p of points) {
      if (p.log2_fold_change <= -log2fcThreshold) down.push(p);
      else if (p.log2_fold_change >= log2fcThreshold) up.push(p);
      else flat.push(p);
    }

    const mk = (arr: VolcanoPoint[], color: string, name: string) => ({
      type: "scattergl" as const,
      mode: "markers" as const,
      name,
      x: arr.map((p) => p.log2_fold_change),
      y: arr.map((p) => p.neg_log10_p),
      customdata: arr.map((p) => p.symbol),
      text: arr.map((p) => p.symbol),
      marker: {
        color,
        size: 5,
        opacity: name === "Unchanged" ? 0.35 : 0.8,
        line: { width: 0 },
      },
      hovertemplate:
        "<b>%{customdata}</b><br>log2 FC: %{x:.2f}<br>−log10 p: %{y:.2f}<extra></extra>",
    });

    return [
      mk(flat, COLORS.muted, "Unchanged"),
      mk(down, COLORS.down, "Lower in miR-24"),
      mk(up, COLORS.up, "Higher in miR-24"),
    ];
  }, [points, log2fcThreshold]);

  const layout = useMemo(
    () => ({
      ...baseLayout,
      height: 480,
      showlegend: true,
      legend: {
        orientation: "h" as const,
        y: 1.08,
        x: 0,
        font: { size: 11 },
        bgcolor: "rgba(0,0,0,0)",
      },
      xaxis: {
        ...baseLayout.xaxis,
        title: { text: "log2 fold change  (miR-24 / Control)", standoff: 12 },
      },
      yaxis: {
        ...baseLayout.yaxis,
        title: { text: "−log10 p-value", standoff: 8 },
      },
      shapes: [
        vLine(-log2fcThreshold),
        vLine(log2fcThreshold),
      ],
      annotations: selected
        ? annotateSelected(points, selected)
        : undefined,
    }),
    [log2fcThreshold, selected, points]
  );

  return (
    <Plot
      data={traces as never}
      layout={layout as never}
      config={baseConfig as never}
      style={{ width: "100%" }}
      useResizeHandler
      onClick={(e: any) => {
        const sym = e?.points?.[0]?.customdata;
        if (sym) onSelect(sym as string);
      }}
    />
  );
}

function vLine(x: number) {
  return {
    type: "line" as const,
    x0: x,
    x1: x,
    yref: "paper" as const,
    y0: 0,
    y1: 1,
    line: { color: COLORS.grid, width: 1, dash: "dot" as const },
  };
}

function annotateSelected(points: VolcanoPoint[], symbol: string) {
  const p = points.find((q) => q.symbol === symbol);
  if (!p) return undefined;
  return [
    {
      x: p.log2_fold_change,
      y: p.neg_log10_p,
      text: `<b>${p.symbol}</b>`,
      showarrow: true,
      arrowcolor: COLORS.signal,
      arrowhead: 2,
      ax: 0,
      ay: -28,
      font: { color: "#e8eef2", family: "JetBrains Mono, monospace" },
      bgcolor: "#111820",
      bordercolor: COLORS.signal,
      borderpad: 3,
    },
  ];
}
