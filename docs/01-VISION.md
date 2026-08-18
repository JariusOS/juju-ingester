# 01 — Product Vision

## What Juju Is

Juju Node Ingester is a **Markdown-native intelligence ingestion and publishing tool** built for African commodity and geographic supply chain intelligence. It is the first component of the Juju Platform — a foundational operating system for African economic intelligence.

The core promise: **the user works with Markdown. Juju understands the structure behind the Markdown without requiring the user to work with a complex database interface.**

## What Juju Is NOT

- **Not a summarizer.** Juju doesn't shorten text — it structures it.
- **Not a generic CMS.** Juju has a fixed schema (Node + Module + Section) purpose-built for supply chain intelligence.
- **Not a chatbot.** Juju processes pasted material through a deterministic engine, not a conversational AI.
- **Not a data warehouse.** Juju operates in the browser with IndexedDB — no server infrastructure required for the MVP.
- **Not a visualization tool.** Juju produces structured Markdown, not charts or dashboards.

## The Core Loop

```
PASTE → TARGET → JUJU IT → ANALYSE → REVIEW → COPY MARKDOWN
```

1. **PASTE** — The user pastes arbitrary source material into the engine. This can be copied tables, ChatGPT output, research reports, bullet lists, prose fragments, or any combination thereof. No formatting is required.

2. **TARGET** — The user selects a target node (e.g., "Crude Oil") and a target module (e.g., "Origins"). This tells Juju where the intelligence belongs.

3. **JUJU IT** — The engine processes the input through a 6-stage pipeline: parse → extract entities → detect conflicts → derive values → map to sections → format as Markdown.

4. **ANALYSE** — The user reviews the engine's output: which sections were populated, what confidence scores were assigned, which conflicts were detected, which new entities were suggested.

5. **REVIEW** — The user resolves conflicts (keep existing / use new / keep both), reviews AI-suggested sections, and accepts or rejects extracted content.

6. **COPY MARKDOWN** — The user copies the clean Juju Markdown output to clipboard, or applies it directly to the node. The Markdown is the deliverable.

## Product Philosophy

### Fast
The engine processes inputs in under 2 seconds. The UI provides immediate feedback via a terminal-style progress display. There is no loading spinner purgatory — every step is visible and accountable.

### Forgiving
Juju accepts messy input. Tables with inconsistent delimiters, prose with inline numbers, bullet lists with nested formatting, fragments with no clear structure — the parser handles all of it. The user does not need to pre-format anything.

### Intelligent
The engine doesn't just extract — it understands context. It recognizes African countries by name, suggests entity types for commodities, derives missing percentages from totals, and detects conflicts with existing data. It marks uncertain extractions as "AI Suggested" so the human always knows what was inferred vs. what was directly extracted.

### Conservative
Juju would rather under-extract than over-extract. Sections that cannot be confidently mapped to the schema are flagged as suggestions, not commitments. Confidence scores are penalized for conflicts, not inflated. The evidence hierarchy (Direct > Derived > Inferred > Unknown) ensures the user always knows the provenance of a value.

### Transparent
Every value carries a confidence score, an evidence type, and optionally a source and year. The user can see exactly how confident the system is in every piece of data, and can override any confidence value manually.

### Markdown-native
The primary output format is Juju Markdown — clean, readable, portable Markdown that can be consumed by any Markdown renderer. The user copies Markdown, not database rows. The system is designed so that the Markdown is the interface, not the database.

### Extensible
The section schema for each module is defined in code (`MODULE_SECTIONS` in `juju-engine.ts`) and can be extended. New modules can be added. New node types and classes can be defined via the `nodeTypes` object store. The engine's fuzzy matching means new sections are recognized even without exact name matches.

## The Three Modules

Every node in Juju has exactly three modules. This is a hard constraint — not a suggestion.

### Node Master
**Purpose:** Identity and strategic summary.

Contains the fields that define what a node *is*: its status, classification, weight, confidence, fingerprint (strategic summary), and commodity tags. Node Master is the "business card" of a node — it answers the question "what is this?"

The Node Fingerprint is a field within Node Master, not a separate module. It is a one-paragraph strategic summary of the node's significance.

### Node DNA
**Purpose:** Economic, geographic, commercial intelligence.

Contains the quantitative and qualitative data that defines a node's position in the global economy: global value, Africa share, price, export value, Comtrade code, reserves, YoY growth, and rankings (Top 3 reserves, Top 5 producers/exporters/consumers/importers). Node DNA is the "dossier" of a node — it answers the question "what do we know about this?"

### Origins (called "Production" in the original PRD)
**Purpose:** Production-specific intelligence.

Contains the deep-dive intelligence on how a commodity is produced across Africa: continental production snapshot, African production ranking, concentration analysis, core production belts, production structure, drivers, constraints, opportunities, country profiles/deepdives, intelligence nuggets, and origin sub-nodes. Origins is the "field report" of a node — it answers the question "how does this actually work on the ground?"

## The Confidence System

Every piece of data in Juju carries a confidence score (0-100) that maps to a labeled level:

| Range | Label | Meaning |
|-------|-------|---------|
| 0-19 | Unknown | No data or completely unverified |
| 20-39 | Very Low | Minimal evidence, high uncertainty |
| 40-59 | Unverified | Some evidence but not confirmed |
| 60-74 | Moderate | Reasonable evidence, likely accurate |
| 75-84 | High | Strong evidence, well-supported |
| 85-94 | Very High | Extensively verified, near-certain |
| 95-100 | Verified | Confirmed by multiple independent sources |

Confidence is color-coded:
- **Red (0-19)** → **Orange (20-39)** → **Amber (40-59)** → **Yellow (60-74)** → **Lime (75-84)** → **Green (85-94)** → **Emerald (95-100)**

### Evidence Hierarchy

Every confidence score is backed by an evidence type:

| Type | Icon | Meaning |
|------|------|---------|
| Direct | ● | First-hand sourced value |
| Inherited | ↳ | From parent node |
| Derived | ∑ | Calculated from related values |
| Inferred | ≈ | Logical deduction |
| Manual | ✎ | Set by human (override) |
| Conflict | ⚠ | Disputed values |
| Locked | 🔒 | Cannot be changed |
| Unverified | ? | Pending review |
| Recalculated | ⟳ | Recently updated |

### Confidence Inheritance

Confidence flows downward: **Node → Module → Section → Fact**. A node's overall confidence is derived from its modules' confidences, which are derived from their sections' confidences. The engine's `calculateCompleteness()` function tracks what percentage of expected sections are populated with non-empty content.

## The Broader Juju Platform

Juju Node Ingester is the first of four planned components:

```
Juju Ingester → JUJU IFA → Juju ISR → Juju OBI
```

### Juju Ingester (this project)
Structured intelligence ingestion. Converts raw source material into confidence-scored Juju Markdown. The "factory floor" of the platform.

### JUJU IFA (forthcoming)
Knowledge graph of African supply chain ontology. Maps the relationships between commodities, countries, organizations, and infrastructure. The "brain" of the platform.

### Juju ISR (forthcoming)
Consumer-facing intelligence interface. Presents curated intelligence to end users in an accessible format. The "display" of the platform.

### Juju OBI (forthcoming)
Trust and verification layer. Validates intelligence claims, tracks provenance, and manages the confidence lifecycle. The "quality control" of the platform.

## Connecting to African Economic Intelligence

Africa holds:
- ~30% of the world's mineral reserves
- ~60% of the world's uncultivated arable land
- The youngest and fastest-growing population on Earth
- $1.5 trillion in annual trade flows

Yet African economic intelligence is fragmented, unreliable, and locked in proprietary databases. Juju aims to democratize this intelligence by making it structured, portable, and Markdown-native.

## The "Bloomberg Terminal for Ordinary People" Concept

The Bloomberg Terminal is the gold standard for financial intelligence — but it costs $24,000/year and requires specialized training. Juju aims to provide a similar depth of structured intelligence about African supply chains, but at:
- **Zero cost** (open-source tool, browser-based)
- **Zero infrastructure** (no server, no database)
- **Zero learning curve** (paste Markdown, get structured intelligence)
- **Maximum portability** (the output is Markdown — it goes anywhere)

## Target Audiences

| Audience | Use Case |
|----------|----------|
| **Researchers** | Ingest academic papers, reports, and data into structured node profiles |
| **Intelligence Curators** | Build and maintain a living intelligence database on African supply chains |
| **Data Editors** | Convert messy source material into clean, confidence-scored intelligence |
| **Businesses** | Understand commodity supply chains for procurement, investment, or market analysis |
| **Governments** | Map national economic dependencies and strategic commodity positions |
| **Journalists** | Structure source material for data-driven reporting on African economics |
| **Students** | Learn about African supply chains through structured, confidence-scored intelligence |
