# 02 — Technical Architecture

## Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Next.js** | 16.3.1 | App Router framework, React SSR/CSR |
| **React** | 19.2.8 | UI component rendering |
| **TypeScript** | ^5 | Static type safety |
| **Tailwind CSS** | ^4 | Utility-first styling |
| **idb** | ^8.0.3 | Promise-based IndexedDB wrapper |
| **react-markdown** | ^10.1.0 | Markdown rendering in node profiles |
| **remark-gfm** | ^4.0.1 | GitHub-flavored Markdown (tables, strikethrough, etc.) |
| **Lucide React** | ^1.31.0 | Icon components |

## Core Design Decisions

### 1. No Server Required

All persistence is handled via **IndexedDB** through the `idb` library. There are no API routes, no server-side database, no external services. The entire application runs in the browser.

**Why:** MVP simplicity. Zero deployment infrastructure. Works offline. Portable.

**Trade-off:** Data is browser-local only. No multi-user sync. Data loss on cache clear (mitigated by seed data and re-seeding capability).

### 2. Mock Rule-Based Engine

The Juju Engine (`src/engine/juju-engine.ts`) is a deterministic, regex-based extraction pipeline. It does NOT call any LLM API.

**Why:** Predictability. Zero cost. No API key management. Instant processing. Deterministic output.

**Trade-off:** Less flexible than an LLM. Cannot handle truly ambiguous content. Limited to pattern-based extraction. Future versions may add optional LLM enhancement.

### 3. Client Components Only

Every page component is marked `'use client'`. There are no server components in the current implementation.

**Why:** The app needs full client-side interactivity — IndexedDB access, state management, real-time UI updates during processing.

### 4. Dark Theme Design System

The UI uses a dark color palette defined by CSS variables and Tailwind utility classes:
- Background: `#0a0a0f` (near-black)
- Surface: `#111118` (dark card)
- Border: `#1e1e2a` (subtle separator)
- Text primary: `#e4e4ef` (light gray)
- Text secondary: `#8888a0` (muted)
- Text tertiary: `#555570` (dim)
- Accent: `#f59e0b` (amber)

## Data Flow

```
User Paste (raw text)
    │
    ▼
┌─────────────────┐
│   parseInput()   │  → ParsedElement[] (headings, tables, lists, numbers, entities, etc.)
└────────┬────────┘
         │
         ▼
┌─────────────────────┐
│  extractEntities()   │  → EntityRef[] (entities with existence checks)
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│  detectConflicts()   │  → Conflict[] (new vs existing data differences)
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│    deriveValues()    │  → DerivedValue[] (calculated percentages, shares, totals)
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│  mapToSections()     │  → MappedSection[] (content mapped to module schema)
└────────┬────────────┘
         │
         ▼
┌──────────────────────┐
│ formatAsJujuMarkdown │  → string (clean Juju Markdown output)
└──────────────────────┘
```

The main orchestrator `processIngestion()` runs all 6 stages sequentially and returns an `IngestionResult` containing terminal steps, mapped sections, conflicts, entities, and the formatted markdown.

## IndexedDB Schema

The database is named `juju-ingester` with version `1`. It contains 5 object stores:

### `nodes`
- **Key path:** `id`
- **Indexes:** `category`, `type`, `className`
- **Contents:** Full `Node` objects including all modules, sections, and edge lists
- **Size:** Stores the entire node hierarchy (nodes → modules → sections → subsections)

### `changes`
- **Key path:** `id`
- **Indexes:** `nodeId`, `timestamp`
- **Contents:** `Change` objects recording every modification to any node
- **Sorted by:** timestamp descending (newest first)

### `recentlyCreated`
- **Key path:** `nodeId`
- **Contents:** `RecentlyCreated` records tracking which nodes were accessed recently
- **Sorted by:** accessedAt descending (newest first)

### `presets`
- **Key path:** `id`
- **Contents:** `PresetState` objects remembering the user's last-used ingestion targets
- **Single record:** Uses `'default'` as the key

### `nodeTypes`
- **Key path:** `id`
- **Contents:** `NodeTypeDefinition` objects defining available node types and their classes
- **Pre-seeded with:** `comNODE` (10 classes) and `geoNODE` (4 classes)

## File Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout — sidebar nav, node list, search
│   ├── page.tsx                # Home dashboard — stats, quick actions, recently created
│   ├── globals.css             # Global styles, CSS animations, markdown render styles
│   │
│   ├── ingest/
│   │   └── page.tsx            # Juju Engine UI (906 lines)
│   │                           # 8-section layout: paste, targeting, juju-it button,
│   │                           # terminal, output, action bar, conflicts, entities
│   │
│   ├── nodes/
│   │   ├── page.tsx            # Node Registry (360 lines)
│   │   │                       # Grouped and grid views, search, type/class filters
│   │   └── [nodeId]/
│   │       ├── page.tsx        # Node Profile (501 lines)
│   │       │                   # Cover banner, profile section, stats, module tabs,
│   │       │                   # section cards with ReactMarkdown, edge list
│   │       └── edit/
│   │           └── page.tsx    # Node Editor (1071 lines)
│   │                           # Mini terminal ingester, section CRUD, confidence
│   │                           # override, context menu, conflict resolution
│   │
│   ├── changes/
│   │   └── page.tsx            # Changes Log (228 lines)
│   │                           # Audit trail with timestamps, confidence deltas,
│   │                           # search, module filter
│   │
│   └── schema/
│       └── page.tsx            # Schema Viewer (261 lines)
│                               # Node types, module schemas, confidence levels,
│                               # evidence types
│
├── engine/
│   └── juju-engine.ts          # Core engine (1034 lines)
│                               # 7 exported functions + types + module schemas
│                               # + helper functions for entity classification
│
└── lib/
    ├── types.ts                # All TypeScript interfaces (202 lines)
    │                           # Node, Module, Section, Confidence, Entity,
    │                           # Change, RecentlyCreated, PresetState,
    │                           # NodeTypeDefinition, NodeClassDefinition,
    │                           # ModuleSchema, CONFIDENCE_LEVELS,
    │                           # GRADIENT_MAP, helper functions
    │
    ├── store.ts                # IndexedDB operations (172 lines)
    │                           # CRUD for nodes, changes, recentlyCreated,
    │                           # presets, nodeTypes. Seed and initialization.
    │
    ├── seed-commodities.ts     # 33 commodity node definitions
    │                           # Full Origins data for Crude Oil and Copper
    │                           # Metadata-only for remaining 31 commodities
    │
    └── seed-countries.ts       # 54 country node definitions
                                # Metadata only (no module data seeded)
```

## Dependencies

### Runtime Dependencies

| Package | Version | Why |
|---------|---------|-----|
| `idb` | ^8.0.3 | Promise-based IndexedDB API. Used in `store.ts` for all persistence. |
| `lucide-react` | ^1.31.0 | Icon library. Listed as dependency but not heavily used in current UI. |
| `next` | 16.3.1 | App Router framework. |
| `react` | 19.2.8 | UI library. |
| `react-dom` | 19.2.8 | React DOM rendering. |
| `react-markdown` | ^10.1.0 | Renders Markdown in node profile section cards. |
| `remark-gfm` | ^4.0.1 | Enables table rendering in Markdown output. |

### Dev Dependencies

| Package | Version | Why |
|---------|---------|-----|
| `@tailwindcss/postcss` | ^4 | PostCSS plugin for Tailwind CSS |
| `@types/node` | ^20 | Node.js type definitions |
| `@types/react` | ^19 | React type definitions |
| `@types/react-dom` | ^19 | ReactDOM type definitions |
| `eslint` | ^9 | Linting |
| `eslint-config-next` | 16.3.1 | Next.js ESLint config |
| `tailwindcss` | ^4 | Utility-first CSS framework |
| `typescript` | ^5 | TypeScript compiler |

## CSS Design System

### Color Palette (Dark Theme)

```css
--bg-primary: #0a0a0f;      /* Page background */
--bg-surface: #111118;       /* Card background */
--bg-elevated: #16161f;      /* Hover state background */
--border-primary: #1e1e2a;   /* Default borders */
--border-hover: #2a2a3a;     /* Hover borders */
--border-accent: #f59e0b40;  /* Amber accent border (40% opacity) */
--text-primary: #e4e4ef;     /* Main text */
--text-secondary: #8888a0;   /* Supporting text */
--text-tertiary: #555570;    /* Labels, hints */
--accent: #f59e0b;           /* Primary amber accent */
--accent-hover: #d97706;     /* Amber hover state */
```

### Confidence Colors

```css
--confidence-95: text-emerald-400;  /* Verified */
--confidence-85: text-green-400;    /* Very High */
--confidence-75: text-lime-400;     /* High */
--confidence-60: text-yellow-400;   /* Moderate */
--confidence-40: text-amber-400;    /* Unverified */
--confidence-20: text-orange-400;   /* Very Low */
--confidence-0:  text-red-400;      /* Unknown */
```

### Category Gradients

Each commodity category has a gradient for cover banners:

| Category | Gradient |
|----------|----------|
| Energy | `from-amber-900/60 via-orange-900/40 to-red-900/30` |
| Metals/Minerals | `from-slate-800/60 via-zinc-800/40 to-stone-900/30` |
| Agriculture | `from-emerald-900/60 via-green-900/40 to-lime-900/30` |
| Metals | `from-blue-900/60 via-indigo-900/40 to-violet-900/30` |
| Chemicals | `from-purple-900/60 via-fuchsia-900/40 to-pink-900/30` |
| Marine | `from-cyan-900/60 via-teal-900/40 to-sky-900/30` |
| Forest | `from-emerald-900/60 via-teal-900/40 to-cyan-900/30` |
| Default | `from-gray-800/60 via-neutral-800/40 to-zinc-900/30` |

### Fonts

- **Primary:** Geist Sans (`--font-geist-sans`) — used for all UI text
- **Monospace:** Geist Mono (`--font-geist-mono`) — used for terminal output, code, statistics

### Animations

```css
@keyframes slide-in { /* Used for section cards appearing */ }
@keyframes fade-in  { /* Used for output sections appearing */ }
.terminal-cursor     /* Blinking cursor during processing */
```

## Page-by-Page Summary

### Home (`/`)
Dashboard showing total nodes, modules, changes, average confidence. Quick actions to Ingest, View Registry, or View Changes. Recently created nodes list. Re-seed button.

### Juju Engine (`/ingest`)
8-section flow: paste area (terminal-style with traffic light dots), target selection (4-column grid of dropdowns), JUJU IT button (amber, full-width), terminal output (live progress), stats bar (4 metrics), output tabs (rendered/raw), action bar (Copy/Apply/Clear), conflict resolution panel, new entity detection panel.

### Node Registry (`/nodes`)
Two view modes: Grouped (collapsible type → class → node hierarchy) and Grid (card layout with cover gradients, avatars, confidence bars). Search, type filter, class filter. Statistics bar.

### Node Profile (`/nodes/[nodeId]`)
Cover banner with gradient, profile section with avatar (flag for geoNODE, initial for comNODE), stats (confidence, completeness, weight, growth), module tabs (Node DNA, Node Master, Origins), section cards with Markdown rendering and evidence icons, edge list.

### Node Editor (`/nodes/[nodeId]/edit`)
Mini terminal ingester at top, conflict resolution panel, extracted sections with accept/reject, current section list with inline editing, confidence override (slider + evidence type selector), source/year inputs, context menu (edit, move, add subsection, duplicate, delete).

### Changes Log (`/changes`)
Table of all changes with relative timestamps, node links, module labels, old→new value comparison, confidence deltas (arrow + color-coded), expandable full values, search and module filter.

### Schema Viewer (`/schema`)
Read-only reference page showing: node types and their classes, module schemas with expected sections, confidence level table with visual bars, evidence type cards with icons and descriptions.
