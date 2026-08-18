# 04 — Modules

Every node in Juju has exactly three modules. This is a hard architectural constraint enforced by the `ModuleId` type and the `MODULE_SECTIONS` schema in the engine. Modules are not optional — they are the fundamental structure for organizing intelligence.

## Overview

| Module | ID | Purpose | Typical Content |
|--------|-----|---------|-----------------|
| **Node Master** | `node-master` | Identity and classification | Status, type, class, weight, fingerprint, tags |
| **Node DNA** | `node-dna` | Economic, geographic, commercial intelligence | Global value, Africa share, price, trade data, rankings |
| **Origins** | `origins` | Production-specific intelligence | Production snapshots, rankings, belts, drivers, constraints, country profiles |

## Module Sections Schema

The expected sections for each module are defined in `src/engine/juju-engine.ts`:

```typescript
const MODULE_SECTIONS: Record<string, string[]> = {
  'node-master': [
    'Status', 'Node ID', 'Node Name', 'Node Type', 'Node Class',
    'Node Weight', 'Node Confidence', 'Node Fingerprint', 'Commodity Tags',
  ],
  'node-dna': [
    'Global Value', 'Africa Share', 'Price', 'Export Value', 'Comtrade Code',
    'comID', 'Reserves Value', 'YoY Growth', 'Top3 Reserves',
    'Top5 Producers', 'Top5 Exporters', 'Top5 Global Consumers', 'Top5 Importers',
  ],
  origins: [
    'Description', 'Continental Production Snapshot', 'African Production Ranking',
    'Concentration', 'Core Production Belts', 'Production Structure',
    'Production Drivers', 'Production Constraints', 'Production Opportunities',
    'Country Profiles', 'Intelligence Nuggets', 'Origin SubNodes',
  ],
};
```

---

## Node Master

**Purpose:** Identity and strategic summary. The "business card" of a node.

**Module ID:** `node-master`

### Sections

| Section | Description | Example (Crude Oil) |
|---------|-------------|---------------------|
| **Status** | Verification/activation status | "High" (derived from confidence) |
| **Node ID** | Unique identifier | `COM-ENE-OIL-001` |
| **Node Name** | Display name | `Crude Oil` |
| **Node Type** | Category + class | `comNODE: Energy` |
| **Node Class** | Class within category | `Energy` |
| **Node Weight** | Importance weight (1-10) | `10/10` |
| **Node Confidence** | Overall confidence score | `60%` |
| **Node Fingerprint** | Strategic summary paragraph | "The primary global energy commodity, extracted via onshore and offshore drilling to fuel transport, power, and petrochemicals." |
| **Commodity Tags** | Tags for categorization | `#EnergyCommodity, #top5com, #TrillionDollarReserve` |

### Important Notes

- **Node Fingerprint is a FIELD inside Node Master**, not a separate module. It is stored in the `fingerprint` field of the `Node` interface. In the profile view, it is displayed as the "Node Fingerprint" row in the Node Master table.
- The Node Master display in the profile view uses a dedicated `NodeMasterDisplay` component that renders a fixed table of identity fields.
- The Node Master data is derived primarily from the `Node` object fields (`id`, `name`, `category`, `className`, `weight`, `confidence`, `fingerprint`, `tags`), not from module sections.

### UI Rendering

Node Master is rendered as a clean table (not section cards):

```
NODE MASTER — CRUDE OIL
───────────────────────────────────────
Status              │ High
Node ID             │ COM-ENE-OIL-001
Node Name           │ Crude Oil
Node Type           │ comNODE: Energy
Node Weight         │ 10/10
Node Confidence     │ 60%
Node Fingerprint    │ The primary global energy commodity...
Commodity Tags      │ #EnergyCommodity, #top5com, #TrillionDollarReserve
```

---

## Node DNA

**Purpose:** Economic, geographic, commercial intelligence. The "dossier" of a node.

**Module ID:** `node-dna`

### Sections

| Section | Description | Example (Crude Oil) |
|---------|-------------|---------------------|
| **Global Value** | Total global market value | `~$220B` |
| **Africa Share** | Africa's share of global production | `~17.5%` |
| **Price** | Current/reference price | `~$80/barrel (2024 Brent average)` |
| **Export Value** | African export value | `~$220B` |
| **Comtrade Code** | HS classification code | `HS 2709` |
| **comID** | Commodity node reference | `[[COM-ENE-OIL-001]]` |
| **Reserves Value** | Estimated reserve value | — |
| **YoY Growth** | Year-over-year growth | `+3.2%` |
| **Top3 Reserves** | Top 3 reserve holders | — |
| **Top5 Producers** | Top 5 producing countries | — |
| **Top5 Exporters** | Top 5 exporting countries | — |
| **Top5 Global Consumers** | Top 5 consuming countries | — |
| **Top5 Importers** | Top 5 importing countries | — |

### Notes

- Node DNA is extensible — the engine's fuzzy matching will accept section headings that approximate the expected names.
- Many of these sections are pre-populated as top-level fields on the `Node` interface (`exportValue`, `globalShare`, `africaShare`, `price`, `comtradeCode`, `yoyGrowth`, `top3Reserves`).
- The engine maps content to these sections using heading matching and content-based heuristics (e.g., content containing "production" maps to "Continental Production Snapshot").

---

## Origins

**Purpose:** Production-specific intelligence. The "field report" of a node.

**Module ID:** `origins`

### Full Section List

| # | Section | Description | Typical Content |
|---|---------|-------------|-----------------|
| 1 | **Description** | Brief overview of the commodity's production context | Prose paragraph |
| 2 | **Continental Production Snapshot** | Africa-wide production totals | "Africa produced approximately 7.2 million barrels per day..." |
| 3 | **African Production Ranking** | Country-by-country production table | Markdown table with Rank, Country, Production, Share, YoY |
| 4 | **Concentration** | HHI analysis and concentration metrics | "The top 4 producers account for approximately 69.8%..." |
| 5 | **Core Production Belts** | Geological/infrastructure production zones | Numbered list of belts with descriptions |
| 6 | **Production Structure** | Ownership and operational models | IOC/NOC split, PSA vs JV frameworks |
| 7 | **Production Drivers** | Factors increasing production | Price environment, investment cycles, security, regulation |
| 8 | **Production Constraints** | Factors limiting production | Aging infrastructure, underinvestment, fiscal instability |
| 9 | **Production Opportunities** | Growth potential | New discoveries, expansion projects, EOR potential |
| 10 | **Country Profiles** | Deep-dive per major producing country | Detailed per-country analysis with key assets |
| 11 | **Intelligence Nuggets** | Notable facts and insights | Bullet-pointed key facts |
| 12 | **Origin SubNodes** | Links to related geographic nodes | `[[GEO-WAF-NGA-002]]` references |

### Origins Data: Crude Oil Example

The Crude Oil node has a fully seeded Origins module. Key content includes:

**Continental Production Snapshot:**
> Africa produced approximately 7.2 million barrels per day (mb/d) in 2024, representing about 7.2% of global output. The continent holds an estimated 125.3 billion barrels of proven reserves, concentrated heavily in a handful of nations.

**African Production Ranking (table):**
```
| Rank | Country          | Production (mb/d) | Share of Africa | YoY Change |
|------|------------------|-------------------|-----------------|------------|
| 1    | Nigeria          | 1.51              | 21.0%           | +2.1%      |
| 2    | Angola           | 1.28              | 17.8%           | -1.3%      |
| 3    | Libya            | 1.18              | 16.4%           | +5.7%      |
| 4    | Algeria          | 1.05              | 14.6%           | -0.8%      |
| 5    | Egypt            | 0.63              | 8.8%            | -2.1%      |
```

**Country Deepdives:** Nigeria, Angola (with detailed analysis of key assets, regulatory frameworks, and challenges)

**Concentration subsection:** HHI Index analysis (HHI ~1,420 for African crude production)

### Origins Data: Copper Example

The Copper node also has a fully seeded Origins module. Key content includes:

**Continental Production Snapshot:**
> Africa produced approximately 2.8 million metric tonnes of refined copper in 2024, with the Democratic Republic of Congo (DRC) dominating at over 75% of continental output.

**Concentration:**
> African copper production is extraordinarily concentrated — the DRC and Zambia together account for 99.3% of continental output. This is the highest single-commodity geographic concentration on the continent.

**Country Deepdives:** DR Congo, Zambia (with details on key mining assets, regulatory frameworks, and production structure)

**HHI Index:** ~6,150 (extreme concentration)

### Section Nesting

Origins sections support subsections. For example, the **Concentration** section contains a nested **HHI Index** subsection:

```
Concentration
├── HHI Index (subsection)
```

This is implemented via the `subsections` array on the `Section` interface. In the profile view, subsections are rendered with a left border indentation.

### Origins Template for Other Commodities

The expected content pattern for a commodity Origins module:

1. **Production Snapshot** — Total African production, reserves, global share, trend
2. **Production Ranking** — Markdown table of top producing countries
3. **Concentration** — HHI analysis, top-N concentration, geographic clustering
4. **Production Belts** — Numbered list of geological/infrastructure zones
5. **Production Structure** — Ownership models (NOC/IOC/ASM), processing chains
6. **Production Drivers** — Price, investment, security, regulation factors
7. **Production Constraints** — Infrastructure, political, environmental limits
8. **Production Opportunities** — New projects, expansion potential, formalization
9. **Country Profiles** — Deep-dive per major producer (assets, regulation, challenges)
10. **Intelligence Nuggets** — Key facts and insights in bullet form
11. **Origin SubNodes** — Links to geographic nodes using `[[GEO-...]]` syntax

---

## Module Confidence and Completeness

### Module-Level Confidence

Each module carries its own `Confidence` object. This is typically derived as the average of its sections' confidences, though it can be manually overridden.

### Completeness Calculation

The `calculateCompleteness()` function in the engine calculates completeness as:

```
completeness = (populated sections / expected sections) × 100
```

Where "populated" means the section has non-empty content that is not just `—`.

For example, if the Origins module has 12 expected sections and 10 are populated:
```
completeness = (10 / 12) × 100 = 83%
```

### Overall Node Completeness

The node's overall completeness is the weighted average across all three modules:

```
overall = total populated sections / total expected sections × 100
```

With 3 modules and approximately 34 total expected sections, a node with all sections populated would have 100% completeness.

---

## Module Rendering

### In the Profile View

- **Node Master** is rendered as a dedicated table component (`NodeMasterDisplay`)
- **Node DNA** and **Origins** are rendered as section cards with:
  - Collapsible headers
  - Evidence type icons (●, ↳, ∑, ≈, ✎, ⚠, 🔒, ?, ⟳)
  - Confidence badges with color coding
  - Source/year attribution
  - Markdown content rendered via `react-markdown` with GFM support
  - Nested subsections with left-border indentation

### In the Editor View

- All three modules are rendered identically as editable section cards
- Each section can be: expanded/collapsed, edited inline, reordered, duplicated, deleted, or have subsections added
- Confidence can be manually overridden via a slider
- Evidence type can be changed via a dropdown selector
- Source and year can be set via inline text inputs
- A mini terminal ingester allows pasting new content directly into the editor

### Copy Markdown

The "Copy Markdown" button on the profile page generates clean Juju Markdown from the current module's sections using `formatAsJujuMarkdown()`. The output format:

```markdown
NODE MASTER — CRUDE OIL

## Continental Production Snapshot

Africa produced approximately 7.2 million barrels per day...

## African Production Ranking

| Rank | Country | Production (mb/d) | Share of Africa | YoY Change |
|------|---------|-------------------|-----------------|------------|
| 1 | Nigeria | 1.51 | 21.0% | +2.1% |

## Concentration

The top 4 producers account for approximately 69.8%...
```
