import { useMemo } from "react";
import Plot from "react-plotly.js";
import type { Heatmap as HeatmapData } from "../../api/types";
import { baseConfig, baseLayout } from "./plotTheme";

interface Props {
  data: HeatmapData;
  onSelect: (symbol: string) => void;
  selected?: string | null;
}

// Rows = genes, columns = the 4 samples. Colour = relative expression
// (z-scored per gene). The two Control columns and two miR-24 columns
// should visibly separate — that's the pattern.
export function Heatmap({ data, onSelect, selected }: Props) {
  const { z, x, y } = useMemo(() => {
    // reverse so the largest-change gene sits at the top
    const genes = [...data.genes].reverse();
    const z = [...data.z_matrix].reverse();
    return {
      z,
      x: data.samples.map((s) => s.name),
      y: genes.map((g) => g.symbol),
    };
  }, [data]);

  const height = Math.max(360, y.length * 16 + 90);

  const layout = useMemo(
    () => ({
      ...baseLayout,
      height,
      margin: { l: 90, r: 20, t: 40, b: 60 },
      xaxis: {
        ...baseLayout.xaxis,
        side: "top" as const,
        tickangle: 0,
      },
      yaxis: {
        ...baseLayout.yaxis,
        automargin: true,
        tickfont: { size: 10, family: "JetBrains Mono, monospace" },
        // Highlight the selected gene's row label so linked-selection is
        // visible even though heatmap rows can't easily "glow" like a dot.
        tickcolor: "#20272f",
      },
      annotations: [
        ...groupBands(data),
        ...(selected && y.includes(selected)
          ? [selectedRowMarker(selected, y)]
          : []),
      ],
    }),
    [data, height, selected, y]
  );

  const trace = {
    type: "heatmap" as const,
    z,
    x,
    y,
    colorscale: [
      [0, "#38d0c8"],
      [0.5, "#111820"],
      [1, "#f2a541"],
    ],
    zmid: 0,
    colorbar: {
      title: { text: "z-score", side: "right" as const, font: { size: 10 } },
      thickness: 10,
      len: 0.5,
      outlinewidth: 0,
      tickfont: { size: 9 },
    },
    hovertemplate:
      "<b>%{y}</b><br>%{x}<br>rel. expression: %{z:.2f}<extra></extra>",
  };

  return (
    <Plot
      data={[trace] as never}
      layout={layout as never}
      config={baseConfig as never}
      style={{ width: "100%" }}
      useResizeHandler
      onClick={(e: any) => {
        const sym = e?.points?.[0]?.y;
        if (sym) onSelect(sym as string);
      }}
    />
  );
}

// Subtle labels marking which columns are Control vs miR-24.
function groupBands(data: HeatmapData) {
  const groups: Record<string, number[]> = {};
  data.samples.forEach((s, i) => {
    (groups[s.group] ??= []).push(i);
  });
  return Object.entries(groups).map(([group, idxs]) => {
    const mid = idxs.reduce((a, b) => a + b, 0) / idxs.length;
    return {
      x: data.samples[Math.round(mid)].name,
      y: 1.04,
      yref: "paper" as const,
      xref: "x" as const,
      text: group,
      showarrow: false,
      font: {
        size: 10,
        family: "JetBrains Mono, monospace",
        color: group.includes("miR") ? "#f2a541" : "#38d0c8",
      },
    };
  });
}

// A small arrow marker pointing at the selected gene's row label, so
// linked selection (from the volcano plot) is visible on the heatmap too.
function selectedRowMarker(selected: string, y: string[]) {
  return {
    x: 0,
    xref: "paper" as const,
    y: selected,
    yref: "y" as const,
    xanchor: "right" as const,
    text: "▶",
    showarrow: false,
    font: { size: 11, color: "#7fc7ff" },
    xshift: -6,
  };
}
