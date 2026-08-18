# JUJU Ingester — Decisions Log

All significant architectural, design, and product decisions made during development.

**Date**: August 18, 2026

---

## 1. Module Naming: "Origins" Instead of "Production"

**Decision**: The third module is named "Origins" rather than "Production."

**Rationale**: "Production" implies only output/volume data. "Origins" encompasses the full source chain — where commodities come from, how they're produced, who produces them, and the provenance of that intelligence. It better captures the module's purpose of mapping the origin story of Africa's commodity supply chain.

**Impact**: All references throughout the codebase use `origins` as the module ID. The schema page, ingest page, and node profiles all display "Origins" as the tab label.

---

## 2. Starting Fresh: Abandoned Lovable App

**Decision**: Abandon the Lovable-built app and rebuild from scratch using Next.js.

**Rationale**: The Lovable-generated code lacked the architectural foundation needed for the JUJU vision. Starting fresh allowed:
- Proper type system from day one
- IndexedDB-based persistence (not Lovable's default)
- Custom dark theme aligned with the JUJU brand
- Full control over the ingestion engine
- Social media profile-style node pages

**Impact**: Complete rewrite. All code is original, not template-derived.

---

## 3. Node Hierarchy: Node → Node Master → Node DNA → Origins

**Decision**: Three-module hierarchy per node:
1. **Node Master** — Identity, classification, key statistics
2. **Node DNA** — Core characteristics, intrinsic properties
3. **Origins** — Source provenance, production data, trade flows

**Rationale**: Mirrors how intelligence analysts think about entities:
- Who are they? (Master)
- What are they made of? (DNA)
- Where do they come from? (Origins)

**Impact**: Module tab order in UI, section templates in engine, schema definitions.

---

## 4. Tech Stack: Next.js 16 + TypeScript + Tailwind + IndexedDB

**Decision**: 
- Framework: Next.js 16 (App Router)
- Language: TypeScript 5.x
- Styling: Tailwind CSS 4.x (with `@import "tailwindcss"`)
- Storage: IndexedDB via `idb` library

**Rationale**:
- Next.js: React ecosystem, SSR capability for future ISR/IFA, strong TypeScript support
- TypeScript: Type safety for complex node/module/section structures
- Tailwind: Rapid dark theme development, consistent design tokens via `@theme`
- IndexedDB: Client-side persistence, no server required for MVP, works offline

**Impact**: All page components are `'use client'` (SPA-like behavior). No API routes yet — all data operations go through IndexedDB.

---

## 5. No LLM Dependency for MVP

**Decision**: The Juju Engine uses a mock rule-based engine, not an LLM, for text processing.

**Rationale**: 
- Eliminates API costs during development
- Removes latency for rapid iteration
- Allows offline development
- The rule-based engine (heading detection, table parsing, entity extraction) handles the core use cases
- LLM integration planned for Phase 2

**Impact**: `src/engine/juju-engine.ts` contains `mockExtract()` and rule-based parsing. Quality of extraction is lower than LLM-powered but sufficient for MVP testing.

---

## 6. Seed Data: 100 Commodities + 54 Countries

**Decision**: Ship with 100 commodity nodes and 54 country nodes as seed data.

**Rationale**:
- 100 commodities: Covers Africa's top export goods ranked by global significance
- 54 countries: All 54 African sovereign nations
- Provides a realistic dataset for testing UI, navigation, and search
- First two commodities (Crude Oil, Copper) include full Origins module data as templates

**Impact**: `seed-commodities.ts` (2975 lines) and `seed-countries.ts` (1300 lines). Combined ~154 nodes on initial load.

---

## 7. Origins Module Template: Oil + Copper

**Decision**: Crude Oil and Copper are the only seed nodes with complete Origins module data.

**Rationale**: These two commodities represent the template pattern for how Origins modules should be structured. They demonstrate:
- Continental Production Snapshot
- African Production Ranking (table)
- Concentration analysis (with HHI subsection)
- Core Production Belts
- Production Structure, Drivers, Constraints, Opportunities
- Country Deepdives
- Intelligence Nuggets
- Origin SubNodes (cross-references)

**Impact**: Other commodities have empty `modules: []` and rely on user ingestion to populate. The Oil/Copper templates serve as reference patterns.

---

## 8. Social Media Profile Style for Node Pages

**Decision**: Node profile pages use a social media profile layout with cover banner, avatar, and tabbed content.

**Rationale**: The social media profile pattern is universally understood and provides:
- Visual identity (cover gradient + avatar)
- Quick stats at a glance
- Tabbed deep-dive content
- Familiar navigation metaphor

**Impact**: Cover banner (180px gradient), profile section with avatar, quick stats bar, module tabs. Implemented in `src/app/nodes/[nodeId]/page.tsx`.

---

## 9. Ingest Page Workflow: Paste → Target → JUJU IT → Terminal → Output → Copy

**Decision**: Six-phase linear workflow for data ingestion.

**Phases**:
1. **Paste** — Source material goes into terminal-style textarea
2. **Target** — Select node type, class, node, and module
3. **JUJU IT** — Click the amber button to process
4. **Terminal** — Watch processing steps in real-time terminal
5. **Output** — Review extracted sections with confidence scores
6. **Copy/Apply** — Copy markdown to clipboard or apply to target node

**Rationale**: Linear workflow reduces cognitive load. Each phase is clearly defined. The terminal output provides transparency into what the engine is doing.

**Impact**: `src/app/ingest/page.tsx` (906 lines) — the most complex page in the application.

---

## 10. Grouped Node Registry (Type → Class → Node)

**Decision**: Default view in Node Registry groups nodes by Type, then by Class, then shows individual nodes.

**Hierarchy**:
```
comNODE
  ├── Energy
  │     ├── Crude Oil (60%)
  │     └── Natural Gas (45%)
  ├── Metals
  │     ├── Copper (80%)
  │     └── Gold (70%)
geoNODE
  ├── Elite Country
  │     ├── South Africa (80%)
  │     └── Nigeria (80%)
```

**Rationale**: The Type → Class → Node hierarchy mirrors the ontological structure of the data. Users can collapse/expand at each level to navigate efficiently.

**Impact**: `src/app/nodes/page.tsx` implements grouped view with collapsible types and classes. Grid view is available as alternative.

---

## 11. Manual Confidence Override with ✎ Indicator

**Decision**: Users can manually override confidence values on any section, indicated by a ✎ pencil icon.

**Rationale**: Not all intelligence comes from automated processing. Domain experts may have knowledge that contradicts calculated confidence. Manual overrides:
- Set `confidence.manualOverride = true`
- Display `✎ Manual Override` badge in amber
- Are preserved across re-ingestions

**Impact**: Edit page has confidence override panel (slider + number input + evidence selector). Profile page shows ✎ indicator on sections with manual overrides.

---

## 12. Evidence Icon Tooltips

**Decision**: Each evidence type has a single-character icon with a hover tooltip explaining its meaning.

**Icons**:
| Icon | Type | Tooltip |
|---|---|---|
| ● | direct | First-hand sourced value |
| ↱ | inherited | From parent node |
| ∑ | derived | Calculated from related values |
| ≈ | inferred | Logical deduction |
| ✎ | manual | Set by human |
| ⚠ | conflict | Disputed values |
| 🔒 | locked | Cannot be changed |
| ? | unverified | Pending review |
| ⟳ | recalculated | Recently updated |

**Rationale**: Icons save space (critical on mobile). Tooltips provide on-demand explanation. The icon set is consistent across profile and edit pages.

**Impact**: `EVIDENCE_ICONS` and `EVIDENCE_TOOLTIPS` constants in both `page.tsx` and `edit/page.tsx`.

---

## 13. IFA Tech Stack: Neo4j + Next.js

**Decision**: IFA (Intelligent Financial Architecture) uses Neo4j as the graph database and Next.js for the frontend.

**Rationale**:
- Neo4j: Natural fit for relationship-heavy data, Cypher query language, visual browser
- Next.js: Shared codebase with Ingester, SSR for ISR consumer app
- Local Neo4j Desktop: No cloud dependency, zero cost, data sovereignty

**Impact**: IFA is a separate application that reads from Ingester exports. Documented in `docs/08-IFA-ROADMAP.md`.

---

## 14. IFA Starting with Geo + Commodity Nodes First

**Decision**: IFA graph development starts with Geographic (GeoNode) and Commodity (ComNode) nodes before adding Business (BizNode) and Event (EventNode) nodes.

**Rationale**: 
- Geo + Commodity nodes are already defined in seed data (154 nodes)
- The PRODUCES and SOURCES_FROM relationships are the core of the supply chain
- Business entities require more research and data collection
- Events are dynamic and require ongoing population

**Impact**: Phase 2 of IFA roadmap focuses on Geo + Commodity ingestion. BizNode and EventNode are Phase 2.5+.

---

## 15. Local Neo4j Desktop (Not Cloud)

**Decision**: IFA runs on local Neo4j Desktop, not Neo4j Aura (cloud).

**Rationale**:
- Zero hosting costs during development
- No internet dependency for core functionality
- Data sovereignty — all data stays on the user's machine
- Fast iteration — no network latency
- Can migrate to Aura later for production multi-user

**Impact**: IFA setup requires downloading Neo4j Desktop. Database connection string is `bolt://localhost:7687`.

---

## 16. Naming Conventions: comNODE, geoNODE, orgNODE, infraNODE

**Decision**: Node types use lowercase prefix + uppercase NODE suffix.

**Conventions**:
| Type | Prefix | Description |
|---|---|---|
| comNODE | COM- | Commodity |
| geoNODE | GEO- | Geographic |
| orgNODE | ORG- | Organization (planned) |
| infraNODE | INFRA- | Infrastructure (planned) |

**Rationale**: The naming convention is distinctive and instantly communicates the entity type. The prefix pattern (`COM-`, `GEO-`) is used in node IDs for easy identification.

**Impact**: All seed data, UI labels, and type definitions use this convention.

---

## 17. ID Format: COM-ENE-OIL-001, GEO-SAF-ZAF-001

**Decision**: Structured ID format with meaningful segments.

**Commodity IDs**: `COM-{CATEGORY}-{CODE}-{RANK}`
- Category: 3-letter commodity category (ENE, MET, AGI, etc.)
- Code: 3-letter commodity code (OIL, COP, GAS, etc.)
- Rank: Zero-padded 3-digit rank

**Geographic IDs**: `GEO-{REGION}-{ISO3}-{RANK}`
- Region: 3-letter region code (SAF, WAF, NAF, CAF, EAF)
- ISO3: ISO 3166-1 alpha-3 country code
- Rank: Zero-padded 3-digit rank

**Rationale**: IDs are human-readable and carry meaning. You can decode the entity type, category, and rank from the ID alone.

**Impact**: Used throughout the application. Displayed in UI, used in cross-references (`[[COM-ENE-OIL-001]]`).

---

## 18. Module IDs: 'node-master', 'node-dna', 'origins'

**Decision**: Module IDs use kebab-case strings.

| ID | Display Name |
|---|---|
| `node-master` | Node Master |
| `node-dna` | Node DNA |
| `origins` | Origins |

**Rationale**: Simple, URL-safe strings. Consistent with Next.js routing conventions.

**Impact**: Used as `ModuleId` type union in TypeScript. Referenced in all module-related code.

---

## 19. Confidence Levels: 7 Tiers

**Decision**: Seven confidence tiers from Unknown (0-19%) to Verified (95-100%).

| Tier | Range | Color |
|---|---|---|
| Unknown | 0-19% | Red |
| Very Low | 20-39% | Orange |
| Unverified | 40-59% | Amber |
| Moderate | 60-74% | Yellow |
| High | 75-84% | Lime |
| Very High | 85-94% | Green |
| Verified | 95-100% | Emerald |

**Rationale**: Seven tiers provide enough granularity to distinguish between data quality levels without being overwhelming. The color scale (red → green) provides instant visual feedback.

**Impact**: Defined in `CONFIDENCE_LEVELS` array in `types.ts`. Used in all confidence displays across the application.

---

## 20. Evidence Types: 9 Types with Icons

**Decision**: Nine evidence types, each with a single-character icon.

| Type | Icon | Description |
|---|---|---|
| direct | ● | First-hand sourced value |
| inherited | ↱ | From parent node |
| derived | ∑ | Calculated from related values |
| inferred | ≈ | Logical deduction |
| manual | ✎ | Set by human |
| conflict | ⚠ | Disputed values |
| locked | 🔒 | Cannot be changed |
| unverified | ? | Pending review |
| recalculated | ⟳ | Recently updated |

**Rationale**: Nine types cover the full spectrum of data provenance. Icons enable space-efficient display. The types support the confidence system by explaining how each value was determined.

**Impact**: `EvidenceType` union in `types.ts`. Icons defined in `EVIDENCE_ICONS` maps in profile and edit pages. Tooltips in `EVIDENCE_TOOLTIPS`.

---

## 21. Cover Gradient Rules

**Decision**: Each commodity class maps to a specific gradient pattern for node cover banners.

| Class | Gradient |
|---|---|
| Energy | amber → orange → red |
| Metals | blue → indigo → violet |
| Agriculture | emerald → green → lime |
| Chemicals | purple → fuchsia → pink |
| Marine | cyan → teal → sky |
| Forest Products | emerald → teal → cyan |
| Default | gray → neutral → zinc |

**Rationale**: Color-coding by class provides instant visual recognition. Users can identify commodity type from the cover gradient alone.

**Impact**: `GRADIENT_MAP` and `getCategoryGradient()` in `types.ts`. Applied to cover banners on node profiles and grid cards.

---

## 22. Unread Indicator Behavior

**Decision**: Two states for unread indicators:

1. **Normal unread**: Small amber dot (3.5px)
2. **100% complete + unread**: Larger pulsing dot (5px) with glow shadow

**Rationale**: When a node reaches 100% completeness AND has new data, it deserves more visual attention. The pulsing glow signals "fully informed, needs review."

**Impact**: Profile page avatar shows the appropriate indicator. Node list shows small dot. Grid cards show small dot.

---

## 23. Changes Log: Confidence Delta Display

**Decision**: Changes log shows confidence before → after with directional arrow and signed difference.

Format: `78% → 83% (+5)`

- Green arrow ↑ for increases
- Red arrow ↓ for decreases
- Muted arrow → for no change

**Rationale**: Confidence deltas are the key metric for understanding the impact of each change. The visual format makes it instantly scannable.

**Impact**: `ConfidenceDelta` component in `changes/page.tsx`.

---

## 24. Preset Persistence for Ingest Page

**Decision**: The ingest page saves the last-used target selection (type, class, node, module) and restores it on next visit.

**Rationale**: Users typically ingest data into the same node repeatedly. Saving presets eliminates repetitive dropdown selection.

**Impact**: `PresetState` type in `types.ts`. `savePreset()` and `getPreset()` in `store.ts`. Loaded on ingest page mount.

---

## 25. Right-Click Context Menu in Edit Page

**Decision**: Section cards in the edit page support right-click context menus with actions: Edit, Move Up/Down, Add Subsection, Duplicate, Delete.

**Rationale**: Power users need quick access to section management without cluttering the UI with visible buttons. Right-click is the standard desktop interaction for context actions.

**Impact**: Context menu positioned at cursor coordinates, with click-outside-to-dismiss behavior. Implemented in `src/app/nodes/[nodeId]/edit/page.tsx`.

---

## Summary Table

| # | Decision | Key Choice |
|---|---|---|
| 1 | Module naming | "Origins" not "Production" |
| 2 | Starting fresh | Abandoned Lovable, built in Next.js |
| 3 | Node hierarchy | Master → DNA → Origins |
| 4 | Tech stack | Next.js 16 + TS + Tailwind + IndexedDB |
| 5 | No LLM for MVP | Rule-based engine |
| 6 | Seed data volume | 100 commodities + 54 countries |
| 7 | Template nodes | Crude Oil + Copper |
| 8 | Profile style | Social media profile layout |
| 9 | Ingest workflow | 6-phase linear |
| 10 | Registry grouping | Type → Class → Node |
| 11 | Manual confidence | ✎ override indicator |
| 12 | Evidence icons | Single-char + tooltips |
| 13 | IFA stack | Neo4j + Next.js |
| 14 | IFA priority | Geo + Commodity first |
| 15 | Neo4j deployment | Local Desktop |
| 16 | Naming convention | comNODE, geoNODE, etc. |
| 17 | ID format | COM-ENE-OIL-001 pattern |
| 18 | Module IDs | node-master, node-dna, origins |
| 19 | Confidence tiers | 7 levels |
| 20 | Evidence types | 9 types with icons |
| 21 | Cover gradients | Class-based color mapping |
| 22 | Unread behavior | Two-state pulsing indicator |
| 23 | Confidence deltas | Arrow + signed difference |
| 24 | Ingest presets | Auto-save last selection |
| 25 | Context menu | Right-click on sections |
