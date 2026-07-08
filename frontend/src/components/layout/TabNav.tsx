export type TabId = "overview" | "explore" | "pathways";

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "explore", label: "Explore" },
  { id: "pathways", label: "Pathways" },
];

export function TabNav({
  active,
  onChange,
}: {
  active: TabId;
  onChange: (t: TabId) => void;
}) {
  return (
    <nav className="flex items-center gap-1">
      {TABS.map((t) => {
        const isActive = t.id === active;
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`relative px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
              isActive
                ? "text-mist-100"
                : "text-mist-500 hover:text-mist-300"
            }`}
          >
            {isActive && (
              <span className="absolute inset-0 rounded-md bg-ink-700 border border-ink-500" />
            )}
            <span className="relative">{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
