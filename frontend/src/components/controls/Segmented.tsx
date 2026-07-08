interface Option<T> {
  value: T;
  label: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      {label && (
        <span className="text-xs text-mist-500 uppercase tracking-wide">
          {label}
        </span>
      )}
      <div className="inline-flex bg-ink-800 border border-ink-600 rounded-lg p-0.5">
        {options.map((o) => (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
              value === o.value
                ? "bg-ink-600 text-mist-100"
                : "text-mist-500 hover:text-mist-300"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
