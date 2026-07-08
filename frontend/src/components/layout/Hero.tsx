import type { Summary } from "../../api/types";
import { Term } from "../common";

export function Hero({
  summary,
  onExplore,
}: {
  summary: Summary;
  onExplore: () => void;
}) {
  return (
    <div className="relative overflow-hidden border-b border-ink-600">
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-10">
        {/* Generic product framing - what this tool does, independent of
            which dataset happens to be loaded right now. */}
        <div className="eyebrow mb-4">A virtual look inside the cell</div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-mist-100 max-w-3xl leading-[1.05]">
          See what genes are really doing —{" "}
          <span className="text-signal">and why it matters</span>
        </h1>
        <p className="mt-5 max-w-2xl text-mist-300 text-[15px] leading-relaxed">
          This tool takes a{" "}
          <Term explain="The full set of RNA copies a cell is making — a snapshot of which genes are switched on, and how strongly, at one moment.">
            transcriptome
          </Term>{" "}
          — a snapshot of which genes a cell is actively using — and turns it
          into something you can explore, gene by gene, all the way down to
          the real 3D protein a gene builds.
        </p>

        <div className="mt-6">
          <button
            onClick={onExplore}
            className="px-5 py-2.5 rounded-lg bg-signal/15 border border-signal/40 text-signal hover:bg-signal/25 transition-colors text-sm font-medium"
          >
            Explore the genes →
          </button>
        </div>
      </div>

      {/* Specific dataset framing - clearly labeled as "what's loaded now",
          not the tool's only capability. This is where liver/miR-24 lives. */}
      <div className="bg-ink-800/60 border-t border-ink-600">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-signal" />
            <span className="eyebrow">Currently loaded dataset</span>
          </div>
          <p className="text-mist-300 text-sm leading-relaxed max-w-3xl mb-4">
            Right now you're viewing HepG2 liver cells, comparing normal
            controls against cells forced to over-produce{" "}
            <Term explain="A microRNA — a tiny molecule that binds to messenger RNA and silences specific genes, lowering how much of their protein gets made.">
              miR-24
            </Term>
            . The loader that reads this data is swappable — the same tool
            could just as easily explore a different experiment.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-ink-600 rounded-lg overflow-hidden max-w-2xl">
            <DataCell label="Organism" value="Human" />
            <DataCell label="Cell line" value="HepG2 (liver)" />
            <DataCell label="Conditions" value="Control vs miR-24" />
            <DataCell label="Samples" value={`${summary.total_samples} (2 + 2)`} />
          </div>
          <p className="font-mono text-[11px] text-mist-500 mt-3">
            {summary.source_description}
          </p>
        </div>
      </div>
    </div>
  );
}

function DataCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-ink-800 px-4 py-3">
      <div className="text-[10px] uppercase tracking-wide text-mist-500">
        {label}
      </div>
      <div className="text-sm text-mist-100 font-medium mt-0.5">{value}</div>
    </div>
  );
}
