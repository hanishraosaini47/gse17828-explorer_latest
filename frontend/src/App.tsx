import { useState } from "react";
import { api } from "./api/client";
import type { Direction } from "./api/types";
import { useAsync } from "./hooks/useAsync";

import { Header } from "./components/layout/Header";
import { Hero } from "./components/layout/Hero";
import { TabId } from "./components/layout/TabNav";
import { Spinner, ErrorState, Term } from "./components/common";

import { SummaryCards, FoldChangeDistribution } from "./components/charts/SummaryCards";
import { VolcanoPlot } from "./components/charts/VolcanoPlot";
import { Heatmap } from "./components/charts/Heatmap";
import { GeneDetailPanel } from "./components/charts/GeneDetailPanel";
import { EnrichmentBubble } from "./components/charts/EnrichmentBubble";
import { ReplicateScatter } from "./components/charts/ReplicateScatter";

import { GeneSearch } from "./components/controls/GeneSearch";
import { Segmented } from "./components/controls/Segmented";

export default function App() {
  const summaryQ = useAsync(() => api.summary(), []);
  const volcanoQ = useAsync(() => api.volcano(), []);
  const samplesQ = useAsync(() => api.samples(), []);

  const [tab, setTab] = useState<TabId>("overview");

  const [selected, setSelected] = useState<string | null>(null);
  const detailQ = useAsync(
    () => (selected ? api.gene(selected) : Promise.resolve(null)),
    [selected]
  );

  const [heatDir, setHeatDir] = useState<Direction>("down");
  const heatmapQ = useAsync(() => api.heatmap(40, heatDir), [heatDir]);

  const [enrichDir, setEnrichDir] = useState<Direction>("down");
  const enrichQ = useAsync(() => api.enrichment(enrichDir), [enrichDir]);

  // Replicate consistency: Control rep1 vs rep2, and miR-24 rep1 vs rep2.
  const controlIds = samplesQ.data
    ?.filter((s) => s.group === "Control")
    .map((s) => s.id);
  const mirIds = samplesQ.data
    ?.filter((s) => s.group !== "Control")
    .map((s) => s.id);
  const repControlQ = useAsync(
    () =>
      controlIds && controlIds.length === 2
        ? api.replicateConsistency(controlIds[0], controlIds[1])
        : Promise.resolve(null),
    [controlIds?.join(",")]
  );
  const repMirQ = useAsync(
    () =>
      mirIds && mirIds.length === 2
        ? api.replicateConsistency(mirIds[0], mirIds[1])
        : Promise.resolve(null),
    [mirIds?.join(",")]
  );

  const summary = summaryQ.data;

  function goToGene(symbol: string) {
    setSelected(symbol);
    setTab("explore");
  }

  return (
    <div className="min-h-screen">
      <Header active={tab} onChange={setTab} />

      {summaryQ.loading && (
        <div className="max-w-7xl mx-auto px-6 py-24">
          <Spinner label="Loading dataset" />
        </div>
      )}
      {summaryQ.error && (
        <div className="max-w-7xl mx-auto px-6 py-24">
          <ErrorState message={summaryQ.error} />
        </div>
      )}

      {summary && (
        <>
          {tab === "overview" && (
            <div className="fade-in">
              <Hero summary={summary} onExplore={() => setTab("explore")} />
              <div className="max-w-7xl mx-auto px-6 py-12">
                <div className="max-w-3xl mb-8">
                  <div className="eyebrow mb-2">Overview</div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-mist-100 tracking-tightest">
                    The experiment at a glance
                  </h2>
                  <p className="mt-3 text-mist-300 leading-relaxed text-[15px]">
                    Four samples, two conditions, roughly eighteen thousand
                    genes. Here's the shape of what changed before we dive
                    into specifics.
                  </p>
                </div>
                <div className="space-y-6">
                  <SummaryCards summary={summary} />
                  <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                      <FoldChangeDistribution summary={summary} />
                    </div>
                    <div className="panel p-5">
                      <div className="eyebrow mb-2">How to read this</div>
                      <ul className="space-y-3 text-sm text-mist-300 leading-relaxed">
                        <li>
                          <span className="text-down font-medium">Cyan</span>{" "}
                          means a gene is <em>lower</em> in miR-24 cells —
                          likely a target miR-24 silenced.
                        </li>
                        <li>
                          <span className="text-up font-medium">Amber</span>{" "}
                          means a gene is <em>higher</em> — usually an
                          indirect downstream effect.
                        </li>
                        <li>
                          A{" "}
                          <Term explain="log2 fold change: the ratio of miR-24 to control expression, on a log2 scale. −1 means halved, +1 means doubled.">
                            log2 fold change
                          </Term>{" "}
                          near zero means the gene didn't really move.
                        </li>
                      </ul>
                      <p className="mt-4 pt-3 border-t border-ink-600 text-xs text-mist-500 leading-relaxed">
                        n = 2 per group, so treat p-values as exploratory.
                        Fold change is the primary signal here.
                      </p>
                    </div>
                  </div>

                  {/* Transparency / provenance notes - restored */}
                  {summary.notes.length > 0 && (
                    <div className="panel p-5">
                      <div className="eyebrow mb-2">How the data was processed</div>
                      <ul className="space-y-1.5 text-sm text-mist-300 font-mono">
                        {summary.notes.map((n, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="text-mist-500">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <span>{n}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "explore" && (
            <div className="max-w-7xl mx-auto px-6 py-10 fade-in">
              <div className="max-w-3xl mb-6">
                <div className="eyebrow mb-2">Gene by gene</div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-mist-100 tracking-tightest">
                  Which genes changed?
                </h2>
                <p className="mt-3 text-mist-300 leading-relaxed text-[15px]">
                  Every dot is a gene. Genes to the left are suppressed by
                  miR-24; to the right, elevated. Click any gene — in the
                  plot or the heatmap — to inspect it, including its real 3D
                  protein structure where one is known.
                </p>
              </div>

              <div className="mb-5 max-w-md">
                <GeneSearch onSelect={setSelected} />
              </div>

              <div className="grid lg:grid-cols-[1fr_360px] gap-6 mb-6">
                <div className="panel p-4">
                  {volcanoQ.loading && <Spinner label="Plotting genes" />}
                  {volcanoQ.error && <ErrorState message={volcanoQ.error} />}
                  {volcanoQ.data && (
                    <VolcanoPlot
                      points={volcanoQ.data}
                      log2fcThreshold={summary.log2fc_threshold}
                      onSelect={setSelected}
                      selected={selected}
                    />
                  )}
                </div>
                <GeneDetailPanel
                  detail={detailQ.data}
                  loading={!!selected && detailQ.loading}
                  onClose={() => setSelected(null)}
                />
              </div>

              <div className="mb-4">
                <div className="eyebrow mb-2">Pattern across samples</div>
                <h3 className="font-display text-xl font-semibold text-mist-100 mb-2">
                  Do the groups separate?
                </h3>
                <p className="text-sm text-mist-300 max-w-2xl mb-3">
                  Each row is one of the most-changed genes; each column is a
                  sample. The two Control columns should look alike — and
                  differ from the two miR-24 columns.
                </p>
                <Segmented<Direction>
                  label="Show"
                  value={heatDir}
                  onChange={setHeatDir}
                  options={[
                    { value: "down", label: "Suppressed" },
                    { value: "up", label: "Elevated" },
                    { value: "both", label: "Most changed" },
                  ]}
                />
              </div>
              <div className="panel p-4 mb-8">
                {heatmapQ.loading && <Spinner label="Building heatmap" />}
                {heatmapQ.error && <ErrorState message={heatmapQ.error} />}
                {heatmapQ.data && (
                  <Heatmap
                    data={heatmapQ.data}
                    onSelect={setSelected}
                    selected={selected}
                  />
                )}
              </div>

              {/* Replicate consistency - the "can I trust this data" check */}
              <div className="mb-4">
                <div className="eyebrow mb-2">Data quality</div>
                <h3 className="font-display text-xl font-semibold text-mist-100 mb-2">
                  Can this data be trusted?
                </h3>
                <p className="text-sm text-mist-300 max-w-2xl">
                  Both replicates in each group received identical treatment,
                  so their measurements should closely agree. Genes hugging
                  the diagonal line confirm the measurement process is
                  reliable — the foundation every other chart on this page
                  depends on.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-5">
                {repControlQ.loading && <Spinner label="Comparing Control replicates" />}
                {repControlQ.data && <ReplicateScatter data={repControlQ.data} />}
                {repMirQ.loading && <Spinner label="Comparing miR-24 replicates" />}
                {repMirQ.data && <ReplicateScatter data={repMirQ.data} />}
              </div>
            </div>
          )}

          {tab === "pathways" && (
            <div className="max-w-7xl mx-auto px-6 py-10 fade-in">
              <div className="max-w-3xl mb-6">
                <div className="eyebrow mb-2">What it means</div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-mist-100 tracking-tightest">
                  What are these genes doing?
                </h2>
                <p className="mt-3 text-mist-300 leading-relaxed text-[15px]">
                  A list of gene names isn't an insight. Enrichment asks:
                  what do the changed genes have in common? This groups them
                  by biological role and reveals what miR-24 actually
                  affects.
                </p>
              </div>
              <div className="mb-4">
                <Segmented<Direction>
                  label="Analyze"
                  value={enrichDir}
                  onChange={setEnrichDir}
                  options={[
                    { value: "down", label: "Suppressed genes" },
                    { value: "up", label: "Elevated genes" },
                  ]}
                />
              </div>
              {enrichQ.loading && <Spinner label="Running enrichment" />}
              {enrichQ.error && <ErrorState message={enrichQ.error} />}
              {enrichQ.data && (
                <>
                  <div className="panel p-4 mb-5 border-l-2 border-l-down">
                    <p className="text-sm text-mist-300 leading-relaxed">
                      {takeaway(enrichDir, enrichQ.data.panels)}
                    </p>
                  </div>
                  <EnrichmentBubble
                    panels={enrichQ.data.panels}
                    onSelectGene={goToGene}
                  />
                </>
              )}
            </div>
          )}

          <Footer />
        </>
      )}
    </div>
  );
}

function takeaway(
  dir: Direction,
  panels: Record<string, { term: string }[]>
): string {
  const bp = panels["GO:BP"]?.slice(0, 3).map((t) => t.term.toLowerCase());
  if (!bp || bp.length === 0)
    return "No strongly enriched processes in this set.";
  const list =
    bp.length > 1
      ? `${bp.slice(0, -1).join(", ")} and ${bp[bp.length - 1]}`
      : bp[0];
  return dir === "down"
    ? `The genes miR-24 suppresses are concentrated in ${list}. This matches the published finding that miR-24 inhibits cell proliferation by targeting cell-cycle genes.`
    : `The genes elevated under miR-24 relate to ${list}, largely indirect downstream responses.`;
}

function Footer() {
  return (
    <footer className="hairline">
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row justify-between gap-2 text-xs text-mist-500 font-mono">
        <span>GSE17828 Transcriptome Explorer</span>
        <span>
          Data: NCBI GEO · Lal et al., Mol Cell 2009 · Built for exploration,
          not diagnosis
        </span>
      </div>
    </footer>
  );
}
