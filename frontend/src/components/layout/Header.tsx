import { TabId, TabNav } from "./TabNav";

export function Header({
  active,
  onChange,
}: {
  active: TabId;
  onChange: (t: TabId) => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-ink-900/85 backdrop-blur-md border-b border-ink-600">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Signature mark: two states of the experiment, cyan↓ / amber↑ */}
          <div className="flex items-end gap-[3px] h-6" aria-hidden>
            <span className="w-1.5 h-3 bg-down rounded-sm" />
            <span className="w-1.5 h-6 bg-up rounded-sm" />
            <span className="w-1.5 h-4 bg-down rounded-sm" />
            <span className="w-1.5 h-5 bg-mist-500 rounded-sm" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-semibold text-mist-100 tracking-tightest">
              Transcriptome Explorer
            </div>
            <div className="font-mono text-[10px] tracking-widest text-mist-500 uppercase">
              GSE17828 · Control vs miR-24
            </div>
          </div>
        </div>
        <TabNav active={active} onChange={onChange} />
      </div>
    </header>
  );
}
