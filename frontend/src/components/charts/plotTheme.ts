// Loose typing: the dist-min build ships no types, and we only need a
// plain style object here. Keeping this untyped avoids coupling to a
// specific @types/plotly.js version.
type PlotlyLayout = any;
type PlotlyConfig = any;

export const COLORS = {
  down: "#38d0c8",
  up: "#f2a541",
  signal: "#7cc4ff",
  grid: "#22303c",
  text: "#aebccb",
  muted: "#6b7d8f",
  bg: "rgba(0,0,0,0)",
};

export const baseLayout: PlotlyLayout = {
  paper_bgcolor: COLORS.bg,
  plot_bgcolor: COLORS.bg,
  font: { family: "Inter, system-ui, sans-serif", color: COLORS.text, size: 12 },
  margin: { l: 60, r: 24, t: 24, b: 52 },
  hoverlabel: {
    bgcolor: "#111820",
    bordercolor: "#22303c",
    font: { family: "JetBrains Mono, monospace", color: "#e8eef2", size: 12 },
  },
  xaxis: {
    gridcolor: COLORS.grid,
    zerolinecolor: COLORS.grid,
    linecolor: COLORS.grid,
    tickfont: { color: COLORS.muted },
  },
  yaxis: {
    gridcolor: COLORS.grid,
    zerolinecolor: COLORS.grid,
    linecolor: COLORS.grid,
    tickfont: { color: COLORS.muted },
  },
};

export const baseConfig: PlotlyConfig = {
  displmodeBar: false as never,
  displaylogo: false,
  responsive: true,
  modeBarButtonsToRemove: [
    "lasso2d",
    "select2d",
    "autoScale2d",
    "toggleSpikelines",
  ],
} as PlotlyConfig;
