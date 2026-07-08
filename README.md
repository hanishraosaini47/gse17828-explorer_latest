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
