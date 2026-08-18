# JUJU Ingester — Seed Data System

## Overview

The JUJU Ingester ships with pre-seeded data that forms the baseline ontology of Africa's export supply chain. Seed data is split across two files:

| File | Count | Source |
|---|---|---|
| `src/lib/seed-commodities.ts` | 100 commodity nodes | `jujuCOM-final.md` |
| `src/lib/seed-countries.ts` | 54 country nodes | `jujuGEO.md` |

Total: **154 nodes** loaded into IndexedDB on first initialization.

---

## 1. Commodity Seeds (`seed-commodities.ts`)

### Origin

The 100 commodities were parsed from the `jujuCOM-final.md` markdown document, which contained structured tables of Africa's top export commodities ranked by global significance. Each row in the source document was transformed into a complete `Node` object with full module data for the first two commodities (Crude Oil and Copper) as Origins module templates.

### Node Structure

Each commodity node follows this structure:

```typescript
{
  id: 'COM-ENE-OIL-001',        // Format: COM-{category}-{code}-{rank}
  name: 'Crude Oil',
  rank: 1,                       // 1-100, determines weight
  category: 'comNODE',
  type: 'comNODE',
  className: 'Energy',           // Derived from tags
  weight: 10,                    // Derived from rank
  confidence: { value: 60, label: 'Moderate', manualOverride: false, evidence: 'unverified' },
  completeness: 85,              // High for template nodes (Oil, Copper)
  fingerprint: '',
  tags: ['#EnergyCommodity', '#top5com', '#TrillionDollarReserve'],
  description: 'The primary global energy commodity...',
  exportValue: '~$220B',
  globalShare: '~17.5%',
  africaShare: '~17.5%',
  price: '~$80/barrel (2024 Brent average)',
  comtradeCode: 'HS 2709',
  comId: '[[COM-ENE-OIL-001]]',
  yoyGrowth: '+3.2%',
  coverGradient: 'from-amber-900/60 via-orange-900/40 to-red-900/30',
  displayInitial: 'CR',
  modules: [...],                // Origins module for Oil and Copper, empty for others
  edgeList: [],
  unread: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}
```

### ID Format

```
COM-{CATEGORY}-{CODE}-{RANK}
```

| Segment | Description | Example |
|---|---|---|
| `COM` | Commodity prefix | Fixed |
| Category | 3-letter code | `ENE` (Energy), `MET` (Metals), `AGI` (Agriculture) |
| Code | 3-letter commodity code | `OIL`, `COP`, `GAS` |
| Rank | Zero-padded rank | `001`, `002`, ..., `100` |

### Class Mapping Rules (tags → className)

The `className` is derived from the commodity's tags using keyword matching:

| Tag Pattern | className |
|---|---|
| `#EnergyCommodity`, `#oil`, `#gas`, `#coal`, `#uranium` | Energy |
| `#BaseMetals`, `#CriticalMinerals`, `#metal`, `#ore` | Critical Minerals / Metals |
| `#AgriCommodity`, `#crop`, `#food` | Agriculture |
| `#Chemical`, `#fertil` | Chemicals |
| `#Fish`, `#sea`, `#marine` | Marine |
| `#Forest`, `#wood`, `#timber` | Forest Products |
| `#IndustrialMineral` | Industrial Minerals |
| `#PreciousMineral` | Precious Minerals |
| Other | Special Products |

### Weight Assignment Rules

Weight (1-10) is assigned based on rank:

| Rank Range | Weight |
|---|---|
| 1-10 | 10 |
| 11-25 | 9 |
| 26-50 | 7 |
| 51-75 | 5 |
| 76-100 | 3 |

The first two commodities (Crude Oil, Copper) are hardcoded at weight 10 as the primary template nodes.

### Cover Gradient Rules

Gradients are assigned by `className` (mapped through `getCategoryGradient()`):

| Class | Gradient | Colors |
|---|---|---|
| Energy | `from-amber-900/60 via-orange-900/40 to-red-900/30` | Amber → Orange → Red |
| Metals, Critical Minerals | `from-blue-900/60 via-indigo-900/40 to-violet-900/30` | Blue → Indigo → Violet |
| Agriculture | `from-emerald-900/60 via-green-900/40 to-lime-900/30` | Emerald → Green → Lime |
| Chemicals | `from-purple-900/60 via-fuchsia-900/40 to-pink-900/30` | Purple → Fuchsia → Pink |
| Marine | `from-cyan-900/60 via-teal-900/40 to-sky-900/30` | Cyan → Teal → Sky |
| Forest Products | `from-emerald-900/60 via-teal-900/40 to-cyan-900/30` | Emerald → Teal → Cyan |
| Default | `from-gray-800/60 via-neutral-800/40 to-zinc-900/30` | Gray → Neutral → Zinc |

### Origins Module Data (Template Nodes)

Only **Crude Oil** (`COM-ENE-OIL-001`) and **Copper** (`COM-MET-COP-002`) have full Origins module sections. These serve as templates for the Origins module pattern.

#### Crude Oil Sections (10 sections)

| # | Section ID | Header | Confidence | Evidence |
|---|---|---|---|---|
| 1 | `continental-production-snapshot` | Continental Production Snapshot | 78% | direct |
| 2 | `african-production-ranking` | African Production Ranking | 82% | direct |
| 3 | `concentration` | Concentration | 75% | derived |
| 4 | `core-production-belts` | Core Production Belts | 80% | direct |
| 5 | `production-structure` | Production Structure | 65% | inferred |
| 6 | `production-drivers` | Production Drivers | 72% | derived |
| 7 | `production-constraints` | Production Constraints | 75% | direct |
| 8 | `production-opportunities` | Production Opportunities | 60% | inferred |
| 9 | `country-deepdive-nigeria` | Country Deepdive: Nigeria | 80% | direct |
| 10 | `country-deepdive-angola` | Country Deepdive: Angola | 78% | direct |
| 11 | `intelligence-nuggets` | Intelligence Nuggets | 55% | inferred |
| 12 | `origin-subnodes` | Origin SubNodes | 40% | unverified |

Plus subsections (e.g., HHI Index under Concentration).

#### Copper Sections

Same structural pattern as Crude Oil, adapted for copper mining context with DRC, Zambia, and South Africa deepdives.

---

## 2. Country Seeds (`seed-countries.ts`)

### Origin

The 54 countries were parsed from `jujuGEO.md`, which contained Africa's 54 sovereign nations ranked by total export value. Each country was mapped to a tier based on export value thresholds.

### Node Structure

```typescript
{
  id: 'GEO-SAF-ZAF-001',        // Format: GEO-{REGION}-{ISO}-{RANK}
  name: 'South Africa',
  rank: 1,
  category: 'geoNODE',
  type: 'geoNODE',
  className: 'Elite Country',    // Tier-based classification
  weight: 10,                    // Tier-based
  confidence: { value: 80, label: 'High', manualOverride: false, evidence: 'unverified' },
  completeness: 20,              // Low — no module data yet
  fingerprint: "Africa's largest diversified economy...",
  tags: ['#SouthernAfrica', '#OceanAccess', '#RiverAccess'],
  description: "Africa's largest diversified economy...",
  geoId: 'GEO-SAF-ZAF-001',
  exportValue: '$116.7bn',
  globalShare: '~17.8%',
  coverGradient: 'from-amber-900/60 via-orange-900/40 to-red-900/30',
  displayInitial: 'ZA',
  modules: [],                   // Empty — awaiting user ingestion
  edgeList: [],
  unread: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}
```

### ID Format

```
GEO-{REGION}-{ISO3}-{RANK}
```

| Segment | Description | Example |
|---|---|---|
| `GEO` | Geographic prefix | Fixed |
| Region | 3-letter region code | `SAF` (Southern), `WAF` (West), `NAF` (North), `CAF` (Central), `EAF` (East) |
| ISO3 | ISO 3166-1 alpha-3 | `ZAF`, `NGA`, `EGY` |
| Rank | Zero-padded rank | `001`, `002`, ..., `054` |

### Elite / Standard / Emerging Classification

Countries are classified into three tiers based on total export value:

| Tier | Export Value Threshold | Weight | Confidence | Count |
|---|---|---|---|---|
| **Elite Country** | > $30B annual exports | 10 | 80% (High) | ~12 |
| **Standard Country** | $10B - $30B annual exports | 8 | 70% (Medium-High) | ~15 |
| **Emerging Country** | < $10B annual exports | 6 | 60% (Moderate) | ~27 |

### Weight Rules

| Tier | Weight |
|---|---|
| Elite Country | 10 |
| Standard Country | 8 |
| Emerging Country | 6 |

### Gradient Rules

All country nodes use the same gradient by default:
```
from-amber-900/60 via-orange-900/40 to-red-900/30
```

This is the amber/orange/red gradient, consistent across all geoNODEs regardless of tier.

### Country Tags

Tags include geographic region + access type:

| Tag Category | Values |
|---|---|
| Region | `#SouthernAfrica`, `#WestAfrica`, `#NorthAfrica`, `#CentralAfrica`, `#EastAfrica` |
| Water Access | `#OceanAccess`, `#SeaAccess`, `#RiverAccess`, `#LakeAccess` |

### Country Metadata Fields

| Field | Source | Example |
|---|---|---|
| `exportValue` | jujuGEO.md | `$116.7bn` |
| `globalShare` | Calculated | `~17.8%` |
| `fingerprint` | Derived from description | One-liner summary |
| `comId` | Not present for countries | — |

---

## 3. Database Initialization Flow

### First Load

1. App checks `isDatabaseSeeded()` — counts nodes in IndexedDB `nodes` store
2. If count === 0, calls `seedDatabase(nodes)` with combined commodity + country seeds
3. Also calls `initializeDefaultNodeTypes()` to create node type definitions

### Manual Re-seed

User clicks "Initialize Database" or "Re-seed" button:
1. Clears existing IndexedDB data
2. Re-imports all 154 seed nodes
3. Resets node type definitions
4. All changes and recently created records are preserved (separate stores)

### IndexedDB Storage Structure

Database name: `juju-ingester`, version: `1`

| Object Store | Key Path | Indexes | Purpose |
|---|---|---|---|
| `nodes` | `id` | `category`, `type`, `className` | All node data |
| `changes` | `id` | `nodeId`, `timestamp` | Audit trail |
| `recentlyCreated` | `nodeId` | — | Recently accessed nodes |
| `presets` | `id` | — | Ingest page presets (singleton) |
| `nodeTypes` | `id` | — | Node type + class definitions |

### Node Type Definitions

Pre-configured types and classes:

**comNODE classes:**
- Energy, Minerals, Metals, Agriculture, Chemicals, Marine, Forest Products, Industrial Minerals, Precious Minerals, Special Products

**geoNODE classes:**
- Elite Country, Standard Country, Emerging Country, Petroleum Basins

---

## 4. How to Update Seed Data

### Adding New Commodities

1. Edit `src/lib/seed-commodities.ts`
2. Add new `Node` object to `commoditySeeds` array
3. Follow existing ID format: `COM-{CAT}-{CODE}-{RANK}`
4. Assign appropriate `className`, `weight`, `tags`, and `coverGradient`
5. Set `modules: []` unless providing Origins template data

### Adding New Countries

1. Edit `src/lib/seed-countries.ts`
2. Add new `Node` object to `countrySeeds` array
3. Follow existing ID format: `GEO-{REGION}-{ISO3}-{RANK}`
4. Assign tier based on export value thresholds
5. Set appropriate `tags` for region and water access

### Updating Existing Seeds

1. Modify the relevant seed file
2. User must click "Re-seed" or clear IndexedDB to reload
3. Any user edits to nodes will be lost on re-seed

### Adding Origins Module Data

1. Use the Crude Oil or Copper entry as template
2. Add `modules` array with `id: 'origins'`
3. Include `sections` array with structured section objects
4. Each section needs: `id`, `header`, `content`, `confidence`, `evidence`
5. Subsections are nested in `subsections` array within parent section

---

## 5. Data Volume Summary

| Metric | Count |
|---|---|
| Total seed nodes | 154 |
| Commodity nodes | 100 |
| Country nodes | 54 |
| Nodes with Origins data | 2 (Crude Oil, Copper) |
| Node type definitions | 2 (comNODE, geoNODE) |
| comNODE classes | 10 |
| geoNODE classes | 4 |
| Confidence tiers | 7 |
| Evidence types | 9 |
