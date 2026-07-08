import { useEffect, useRef, useState } from "react";
import * as $3Dmol from "3dmol";
import { api } from "../../api/client";
import type { StructureInfo } from "../../api/types";
import { Spinner } from "../common";

/**
 * Renders a real, rotatable 3D protein structure for the given gene symbol,
 * fetched live from the RCSB Protein Data Bank by PDB ID. Only genes with a
 * curated mapping (backend /api/genes/{symbol}/structure) have a structure;
 * others show a plain, honest "not available" state rather than an error.
 *
 * This connects the abstract fold-change number back to the physical
 * molecule the gene actually builds - the gene -> RNA -> protein chain
 * made visible and touchable.
 */
export function ProteinViewer({ symbol }: { symbol: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const [info, setInfo] = useState<StructureInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);

  // Resolve whether this gene has a curated structure.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setInfo(null);
    setRenderError(null);
    api
      .structure(symbol)
      .then((s) => alive && setInfo(s))
      .catch(() => alive && setInfo({ available: false, symbol }))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [symbol]);

  // Render the structure once we know the PDB id and the container exists.
  useEffect(() => {
    if (!info?.available || !info.pdb_id || !containerRef.current) return;
    const el = containerRef.current;
    el.innerHTML = "";
    try {
      const viewer = ($3Dmol as any).createViewer(el, {
        backgroundColor: "#0a0d12",
      });
      viewerRef.current = viewer;
      ($3Dmol as any).download(
        `pdb:${info.pdb_id}`,
        viewer,
        {},
        () => {
          viewer.setStyle({}, { cartoon: { color: "spectrum" } });
          viewer.zoomTo();
          viewer.render();
          viewer.spin(true, 0.6);
        }
      );
    } catch (e) {
      setRenderError("Could not render this structure.");
    }
    return () => {
      try {
        viewerRef.current?.spin(false);
      } catch {}
    };
  }, [info]);

  return (
    <div>
      <div className="eyebrow mb-2">3D structure</div>
      {loading && <Spinner label="Checking for a structure" />}

      {!loading && info && !info.available && (
        <div className="rounded-lg border border-dashed border-ink-600 p-5 text-center">
          <p className="text-sm text-mist-500">
            No curated 3D structure for <span className="font-mono">{symbol}</span> in
            this build.
          </p>
        </div>
      )}

      {!loading && info?.available && (
        <div className="fade-in">
          <div
            ref={containerRef}
            className="w-full h-64 rounded-lg overflow-hidden border border-ink-600 bg-[#0a0d12]"
          />
          <p className="text-xs text-mist-500 mt-2 leading-relaxed">
            <span className="font-mono text-mist-300">{info.pdb_id}</span> —{" "}
            {info.label}. Drag to rotate, scroll to zoom.
          </p>
          {renderError && (
            <p className="text-xs text-up mt-1">{renderError}</p>
          )}
        </div>
      )}
    </div>
  );
}
