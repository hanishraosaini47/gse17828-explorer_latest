import { ReactNode, useState } from "react";

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-mist-500 py-10 justify-center">
      <span className="inline-block h-4 w-4 rounded-full border-2 border-ink-500 border-t-signal animate-spin" />
      <span className="font-mono text-sm">{label}…</span>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="panel p-6 text-mist-300">
      <p className="font-display text-up mb-1">Couldn't load this view</p>
      <p className="text-sm text-mist-500">{message}</p>
      <p className="text-sm text-mist-500 mt-2">
        Try reloading. If the API just started, the dataset may still be
        ingesting.
      </p>
    </div>
  );
}

/** Inline term explainer — teaches the biology to non-experts on hover. */
export function Term({
  children,
  explain,
}: {
  children: ReactNode;
  explain: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="border-b border-dotted border-mist-500 cursor-help focus:outline-none focus:text-signal"
      >
        {children}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute z-30 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 panel p-3 text-xs text-mist-300 leading-relaxed shadow-xl"
        >
          {explain}
        </span>
      )}
    </span>
  );
}

export function DirectionPill({ value }: { value: number }) {
  const up = value >= 0;
  return (
    <span
      className={`font-mono text-xs px-2 py-0.5 rounded-full border ${
        up
          ? "text-up border-up/40 bg-up/10"
          : "text-down border-down/40 bg-down/10"
      }`}
    >
      {up ? "▲" : "▼"} {value.toFixed(2)}
    </span>
  );
}
