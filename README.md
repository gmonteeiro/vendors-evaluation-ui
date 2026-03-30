# Vendor Evaluation UI

Frontend for the LLM Observability Vendor Research Tool. Displays a scored comparison matrix of LLM observability vendors with drilldown into evidence and sources.

## Stack

- **React + TypeScript + Vite** — SPA
- **Tailwind CSS v4** — styling
- **Vitest + React Testing Library** — unit tests

## Setup

**Requirements:** Node 18+. The API must be running at `http://localhost:8000`.

```bash
git clone <repo-url>
cd vendors-evaluation-ui

npm install
npm run dev
```

UI available at `http://localhost:5173`. Requests to `/api/*` are proxied to the API automatically.

> See [vendors-evaluation-api](../vendors-evaluation-api) for API setup instructions.

## Features

- **Score matrix** — vendors as rows, requirements as columns, cells colored by score (green/yellow/red)
- **Unknown state** — cells with no evidence show `?` in grey, distinct from a score of 0
- **Live streaming** — cells populate in real time via SSE as research runs, sorted by score as results arrive
- **Expand row** — click any vendor row to see a summary card for each requirement
- **Detail drawer** — click any cell or card to see the full assessment, evidence status, confidence, and all sources with links
- **Auto-load cache** — results from the last research run load automatically on page open
- **Add vendor** — add a new vendor inline; it is researched and streamed immediately
- **Remove vendor** — remove a vendor from the matrix and cache
- **Recalculate all** — re-runs the full research from scratch for all vendors
- **Recalculate vendor** — re-runs research for a single vendor without affecting others

## Testing

```bash
npm test          # run once
npm run test:watch  # watch mode
```

Tests cover:

- **`src/utils/scores.test.ts`** — all utility functions (`scoreColorClass`, `scoreBorderClass`, `confidenceDotClass`, `priorityTextClass`, badge style maps, `PRIORITY_WEIGHTS`)
- **`src/utils/readSSEStream.test.ts`** — SSE parser (single/multi-line events, chunked data, non-data lines, empty stream, missing body)
- **`src/components/Header.test.tsx`** — button states (`Run research` / `Recalculate` / `Researching…`), disabled while loading, callback routing, timestamp display
- **`src/components/DetailDrawer.test.tsx`** — renders nothing when props missing, score display, unknown `?` state, sources list, close callbacks
- **`src/hooks/useResearch.test.ts`** — initialization, `runResearch` streaming/errors/`force` flag, `removeVendor`, `clearError`

## How to run a research

1. Start the API (`uvicorn main:app --reload`)
2. Start the UI (`npm run dev`)
3. Open `http://localhost:5173`
4. Click **"Run research"** — cells stream in as each vendor is evaluated
5. Results persist in the API cache — subsequent loads are instant
