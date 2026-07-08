import { useEffect, useRef, useState } from "react";
import { api } from "../../api/client";
import type { SearchHit } from "../../api/types";
import { DirectionPill } from "../common";

export function GeneSearch({ onSelect }: { onSelect: (s: string) => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length === 0) {
      setHits([]);
      return;
    }
    const t = setTimeout(() => {
      api
        .search(q.trim())
        .then((h) => {
          setHits(h);
          setOpen(true);
        })
        .catch(() => setHits([]));
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div className="relative" ref={box}>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => hits.length && setOpen(true)}
        placeholder="Search a gene (e.g. MYC, CCNB1)…"
        className="w-full bg-ink-800 border border-ink-600 rounded-lg px-4 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 focus:outline-none focus:border-signal/60 focus:ring-1 focus:ring-signal/30 font-mono"
      />
      {open && hits.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full panel max-h-72 overflow-auto py-1">
          {hits.map((h) => (
            <li key={h.symbol}>
              <button
                onClick={() => {
                  onSelect(h.symbol);
                  setOpen(false);
                  setQ("");
                }}
                className="w-full flex items-center justify-between px-4 py-2 hover:bg-ink-700 text-left"
              >
                <span className="font-mono text-mist-100">{h.symbol}</span>
                <DirectionPill value={h.log2_fold_change} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
