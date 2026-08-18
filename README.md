# JUJU NODE INGESTER

> Markdown-native intelligence ingestion and publishing tool for African commodity and geographic supply chain intelligence.

## What is Juju?

Juju Node Ingester is the first component of the Juju Platform — a foundational operating system for African economic intelligence. It converts messy, arbitrary source material (copied tables, ChatGPT output, reports, prose, bullet lists, fragments) into structured, confidence-scored Juju Markdown according to a predefined Node + Module schema.

**Core principle:** The user works with Markdown. Juju understands the structure behind the Markdown without requiring the user to work with a complex database interface.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open browser at http://localhost:3000
# Click "Initialize Database" to seed commodity and country data
```

**First-time setup:**
1. Open the app in your browser
2. Click the amber **Initialize Database** button on the home screen
3. This seeds 33 commodity nodes and 54 country nodes into IndexedDB
4. Navigate to **Juju Engine** to start ingesting intelligence

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Next.js 16 (App Router)                 │
│                     TypeScript + Tailwind CSS 4             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  /ingest  │  │  /nodes  │  │ /changes │  │ /schema  │   │
│  │  (Juju    │  │  (Node   │  │ (Change  │  │ (Schema  │   │
│  │  Engine)  │  │ Registry)│  │  Log)    │  │ Viewer)  │   │
│  └─────┬────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
│        │             │             │             │           │
│  ┌─────▼─────────────▼─────────────▼─────────────▼─────┐   │
│  │              IndexedDB (via idb library)             │   │
│  │         Object Stores: nodes, changes,              │   │
│  │         recentlyCreated, presets, nodeTypes          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │        Juju Engine (src/engine/juju-engine.ts)       │   │
│  │   parseInput → extractEntities → detectConflicts    │   │
│  │   → deriveValues → mapToSections → formatMarkdown   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

**Key architectural decisions:**
- **No server required** — all persistence via browser IndexedDB (zero backend for MVP)
- **Mock rule-based engine** — no LLM dependency; deterministic extraction via regex and heuristics
- **Client components only** — every page is `'use client'` for full interactivity
- **Markdown-native output** — the engine produces clean Juju Markdown, not raw database rows

## Folder Structure

```
juju-ingester/
├── src/
│   ├── app/                          # Next.js App Router pages
│   │   ├── layout.tsx                # Root layout with sidebar nav
│   │   ├── page.tsx                  # Home dashboard
│   │   ├── globals.css               # Global styles + CSS variables
│   │   ├── ingest/
│   │   │   └── page.tsx              # Juju Engine — paste/target/process flow
│   │   ├── nodes/
│   │   │   ├── page.tsx              # Node Registry — browse/filter all nodes
│   │   │   └── [nodeId]/
│   │   │       ├── page.tsx          # Node Profile — view node detail
│   │   │       └── edit/
│   │   │           └── page.tsx      # Node Editor — edit sections/confidence
│   │   ├── changes/
│   │   │   └── page.tsx              # Changes Log — full audit trail
│   │   └── schema/
│   │       └── page.tsx              # Schema Viewer — data model reference
│   ├── engine/
│   │   └── juju-engine.ts            # Core ingestion engine (1034 lines)
│   └── lib/
│       ├── types.ts                  # All TypeScript interfaces + helpers
│       ├── store.ts                  # IndexedDB CRUD operations
│       ├── seed-commodities.ts       # 33 pre-built commodity nodes
│       └── seed-countries.ts         # 54 pre-built country nodes
├── docs/                             # Project documentation
│   ├── 01-VISION.md                  # Product vision and philosophy
│   ├── 02-ARCHITECTURE.md            # Technical architecture
│   ├── 03-DATA-MODEL.md             # TypeScript interfaces documented
│   ├── 04-MODULES.md                # The three modules in detail
│   ├── 05-INGESTION-ENGINE.md       # Engine pipeline documentation
│   └── 06-UI-SPEC.md                # UI patterns and design system
├── package.json
├── tsconfig.json
└── README.md                         # This file
```

## Modules

Every node has exactly three modules, each serving a distinct intelligence purpose:

| Module | ID | Purpose |
|--------|-----|---------|
| **Node Master** | `node-master` | Identity and classification data — status, type, class, weight, fingerprint, tags |
| **Node DNA** | `node-dna` | Economic, geographic, commercial intelligence — global value, Africa share, trade data, rankings |
| **Origins** | `origins` | Production-specific intelligence — production snapshots, rankings, belts, drivers, constraints, country profiles |

See [docs/04-MODULES.md](docs/04-MODULES.md) for full section-level detail.

## Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| Next.js | 16.3.1 | App Router, React framework |
| React | 19.2.8 | UI rendering |
| TypeScript | ^5 | Type safety |
| Tailwind CSS | ^4 | Utility-first styling |
| idb | ^8.0.3 | IndexedDB wrapper (browser persistence) |
| react-markdown | ^10.1.0 | Markdown rendering in node profiles |
| remark-gfm | ^4.0.1 | GitHub-flavored Markdown support |
| Lucide React | ^1.31.0 | Icon library |

**No database server. No API routes. No LLM API calls.**

## Seed Data

The app ships with pre-built intelligence for 87 nodes:

**33 Commodity Nodes (comNODE):**
Ranked by African economic significance. Top 10 include Crude Oil, Copper, Gold, Natural Gas & LNG, Cocoa Beans, Platinum Group Metals, Diamonds, Iron Ore, Phosphates, and Cobalt. Each carries export value, global share, price benchmarks, Comtrade codes, and YoY growth.

**54 Country Nodes (geoNODE):**
All 54 African sovereign states. Classified as Elite Country (top 7: South Africa, Nigeria, Egypt, Morocco, Algeria, DR Congo, Angola), Standard Country (8-27), or Emerging Country (28-54). Each carries export value, global share, geographic tags, and strategic fingerprint.

Only Crude Oil and Copper have full Origins module data seeded. All others are ready for ingestion.

## Current Status

**Sprint 1-3 Complete:**

| Feature | Status |
|---------|--------|
| IndexedDB persistence layer | Complete |
| Node CRUD operations | Complete |
| 87 seed nodes (33 commodities + 54 countries) | Complete |
| Juju Engine — full 6-stage pipeline | Complete |
| Paste/Target/Process UI flow | Complete |
| Terminal output with step-by-step progress | Complete |
| Conflict detection and resolution | Complete |
| Entity extraction (`[[ENTITY]]` syntax) | Complete |
| Value derivation (percentages, shares, totals) | Complete |
| Node Registry with grouped/grid views | Complete |
| Node Profile with module tabs | Complete |
| Node Editor with section management | Complete |
| Changes Log with audit trail | Complete |
| Schema Viewer | Complete |
| Copy Markdown to clipboard | Complete |
| Dark theme design system | Complete |

**Pending:**
- OrgNODE and infraNODE seed data
- Additional commodity Origins modules
- Real-time collaboration
- Export/import functionality

## Documentation

- [01-VISION.md](docs/01-VISION.md) — Product vision, philosophy, and the broader Juju Platform
- [02-ARCHITECTURE.md](docs/02-ARCHITECTURE.md) — Technical architecture and data flow
- [03-DATA-MODEL.md](docs/03-DATA-MODEL.md) — Every TypeScript interface documented
- [04-MODULES.md](docs/04-MODULES.md) — Node Master, Node DNA, and Origins in detail
- [05-INGESTION-ENGINE.md](docs/05-INGESTION-ENGINE.md) — Engine pipeline and all functions

## The Juju Platform

Juju Node Ingester is one part of a larger platform:

| Component | Status | Description |
|-----------|--------|-------------|
| **Juju Ingester** | **This project** | Structured intelligence ingestion and publishing |
| **JUJU IFA** | Forthcoming | Knowledge graph of African supply chain ontology |
| **Juju ISR** | Forthcoming | Consumer-facing intelligence interface |
| **Juju OBI** | Forthcoming | Trust and verification layer |

## Node ID Conventions

```
COM-ENE-OIL-001  →  Commodity / Energy / Oil / Sequence
COM-MET-COP-002  →  Commodity / Metal / Copper / Sequence
COM-AGR-COC-005  →  Commodity / Agriculture / Cocoa / Sequence
GEO-SAF-ZAF-001  →  Geographic / Southern Africa / South Africa / Sequence
GEO-WAF-NGA-002  →  Geographic / West Africa / Nigeria / Sequence
GEO-NAF-EGY-003  →  Geographic / North Africa / Egypt / Sequence
```

## License

Private — JariusOS / Amakilielora
