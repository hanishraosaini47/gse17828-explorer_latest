# GSE17828 Transcriptome Explorer

An interactive web application for exploring transcriptomic data from GEO
series **GSE17828** — HepG2 liver cells, **Control vs miR-24 over-expression**.
It lets anyone, expert or not, see which genes miR-24 changes, spot the
pattern across samples, inspect any single gene, and understand what the
affected genes *do* through pathway/GO enrichment.

Built as a stand-in for the kind of transcriptome output GenBio's AIDO models
would produce: the data source is isolated behind one loader, so GSE17828
today could become AIDO output tomorrow with no change to the API or UI.

---

## Run it

### Option A — Docker (recommended, one command)

```bash
docker compose up --build
# open http://localhost:8000
```

That's the whole app — API and UI on one port. First start ingests the file
into SQLite (~15s); later starts are instant.

### Option B — local dev (two terminals)

```bash
# terminal 1 — backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# terminal 2 — frontend
cd frontend
npm install
npm run dev
# open http://localhost:5173  (proxies /api to :8000)
```

### Tests

```bash
cd backend && pytest app/tests -q
```

The tests assert real biology — that MYC is suppressed under miR-24 and that
the suppressed-gene set is enriched for cell-cycle processes — so they fail
if the pipeline ever breaks the science.

---

## What you're looking at

The app is a 3-tab workspace — Overview, Explore, Pathways — switched instantly
with no page reload, each with one clear job:

1. **Overview** — a generic product framing ("what this tool does") with the
   specific dataset clearly labeled below it as "currently loaded" (organism,
   cell line, conditions, samples, in a small data table) rather than baked
   into the headline — so the tool reads as reusable, not single-purpose.
   Includes summary cards, a fold-change distribution, and the loader's
   transparency notes (exactly how the raw file was processed).
2. **Explore** — the main analysis workspace. The **volcano plot**, the
   **heatmap**, and the **gene detail panel** (with an embedded real, 3D
   protein structure from the RCSB Protein Data Bank) are all linked to one
   selection — click a gene anywhere and every panel updates together. Below
   that, a **replicate consistency check**: Control Rep 1 plotted against
   Control Rep 2 (and the same for miR-24), one dot per gene. Since both
   replicates in a group received identical treatment, genes should hug the
   diagonal — this is the standard genomics sanity check that answers "can I
   trust this data" before trusting any fold-change number elsewhere in the
   app, backed by a real correlation coefficient (~0.98 for these replicates).
3. **Pathways** — an enrichment **bubble/dot plot** (dot size = gene overlap,
   position = significance, color = GO category), with each category
   plain-language explained, showing suppressed genes concentrated in
   **cell cycle / proliferation / DNA replication** — reproducing the
   published finding (Lal et al., *Mol Cell* 2009). **Click any bubble** to
   expand the actual overlapping genes and their fold change, then click a
   gene to jump straight to its detail (and 3D structure) in Explore — turning
   "this category is enriched" from an assertion into verifiable, connected
   evidence.

---

## Key design decisions

**Layered architecture over synchronous request/response.** The problem is
small, read-heavy, and single-tenant; its real difficulty is turning a messy
scientific file into clear insight. So the backend is split into
`loader → repository → service → router`, dependencies pointing inward toward
a clean domain model. Business logic (differential analysis, enrichment) has
no knowledge of HTTP, the file format, or the database, so it is independently
testable. I deliberately did **not** reach for event-driven, microservices, or
a message queue — there is no load or decoupling problem here that they would
solve, and adding them would signal poor judgment. (If this scaled to many
AIDO-generated datasets, the natural async seams would be ingestion and
enrichment specifically.)

**Two swap seams.** The `loader/` package is the only code that understands
the GEO file; the `repositories/` package is the only code that touches
SQLite. Swap the source (→ AIDO) by writing one new loader; swap the database
(→ Postgres) by changing one package. Nothing else moves.

**SQLite, on purpose.** The dataset is ~18k genes × 4 samples, loaded once and
only read. SQLite fits it perfectly, needs no service, and deploys as a single
file on Fly.io. Postgres would add operational cost for zero benefit at this
size.

**Duplicate probes: keep the best-detected.** ~4k probes map to a gene symbol
that appears more than once. I collapse to one row per gene, keeping the probe
with the lowest mean detection p-value (the most reliably measured). This is
stated in the app's Transparency section and in the loader's returned notes.

**Raw values stored, log2 at analysis time.** Stored data stays faithful to
source; the log2 transform (standard for visualizing intensity data) is
applied when computing fold change and z-scores.

**Honest statistics for n=2.** With two replicates per group, p-values are
weak. Fold change is treated as the primary signal and the p-value as a light
secondary filter — and the UI says so. Over-claiming significance on n=2 would
be wrong, and the app avoids it.

**Enrichment is bundled and deterministic.** Rather than a live Enrichr/gseapy
call, GO gene sets relevant to this experiment's biology are bundled, and
over-representation is computed with Fisher's exact test against the measured
gene background. The app therefore runs fully offline in one container, with
reproducible results. The same `EnrichmentService` interface could point at a
full GO release in production.

**UX as the product.** The brief's stated priority is a delightful, intuitive
experience, benchmarked against TCGA tools. So the interface is a 3-tab
workspace (Overview / Explore / Pathways) with sensible defaults (never a
blank screen), inline term explainers for non-experts, linked selection
across the volcano plot, heatmap, and gene detail so clicking one gene
updates every view together, a direction-encoded palette (cyan = suppressed,
amber = elevated), and a dark instrument aesthetic rather than a generic
dashboard.

**Fold-change as the primary "changed" criterion.** With only 2 replicates per
group, a strict p-value cutoff isn't statistically honest, so "changed" is
defined primarily by fold-change magnitude, with a loose p-value sanity check
rather than a strict significance gate. This is stated in the UI, not hidden.

**3D protein structures via a curated, bundled mapping, not a live search.**
Genes are mapped to real PDB structures for the ~18 genes that actually
appear in this experiment's changed-gene lists (fetched live from RCSB at
render time). This is intentionally scoped, not a full genome-wide structure
database — most genes correctly show "no structure available" rather than a
broken or fabricated result. It connects the abstract fold-change number
back to the physical molecule the gene builds — the gene→RNA→protein chain,
made visible.

**All libraries bundled, none loaded from a CDN at runtime.** Fonts and the
3Dmol.js viewer are npm dependencies compiled into the build, so the only
runtime network dependency is fetching the PDB structure file itself from
RCSB — everything else works fully offline in the container.

**Enrichment as a single bubble/dot plot, not three separate bar charts.**
This matches the format used in real published figures (dot size = gene
overlap, x = significance, color = GO category), which reads as an authentic
research output rather than a generic dashboard chart.

---

## Tech stack

- **Backend:** FastAPI, SQLAlchemy, pandas, numpy, scipy (Python owns
  bioinformatics; FastAPI gives typed contracts and auto API docs at
  `/docs`).
- **Frontend:** React + TypeScript, Plotly.js (interactive charts with
  hover/zoom/select out of the box), Tailwind CSS.
- **Storage:** SQLite. **Packaging:** Docker (multi-stage). **Deploy:** Fly.io.

## Project layout

```
backend/app/
  loader/        # GEO parsing + ingestion   ← data-source swap seam
  repositories/  # SQLite access             ← database swap seam
  services/      # differential + enrichment (pure logic)
  routers/       # thin HTTP endpoints
  schemas/       # pydantic API contracts
  db/            # engine + ORM models
frontend/src/
  components/charts/    # the 5 visualizations
  components/controls/  # search, segmented toggles
  api/                  # typed client mirroring backend schemas
```

## API

Interactive docs at `/docs`. Main endpoints: `/api/summary`, `/api/volcano`,
`/api/heatmap`, `/api/genes/{symbol}`, `/api/search`, `/api/enrichment`.

---

Data: NCBI GEO GSE17828 (Lal et al., *Molecular Cell*, 2009). Built for
exploration, not clinical diagnosis.
