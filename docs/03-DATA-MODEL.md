# 03 — Data Model

All TypeScript interfaces are defined in `src/lib/types.ts`. This document covers every interface, type, enum, constant, and helper function.

## Core Types

### `NodeCategory`

```typescript
type NodeCategory = 'comNODE' | 'geoNODE' | 'orgNODE' | 'infraNODE';
```

The four primary categories of intelligence nodes:
- **`comNODE`** — Commodity nodes (Crude Oil, Copper, Gold, etc.)
- **`geoNODE`** — Geographic nodes (Nigeria, South Africa, etc.)
- **`orgNODE`** — Organization nodes (not yet seeded)
- **`infraNODE`** — Infrastructure nodes (not yet seeded)

### `ModuleId`

```typescript
type ModuleId = 'node-master' | 'node-dna' | 'origins';
```

The three fixed module identifiers. Every node must have exactly these three modules.

### `EvidenceType`

```typescript
type EvidenceType =
  | 'direct'       // ● First-hand sourced value
  | 'inherited'    // ↳ From parent node
  | 'derived'      // ∑ Calculated from related values
  | 'inferred'     // ≈ Logical deduction
  | 'manual'       // ✎ Set by human (override)
  | 'conflict'     // ⚠ Disputed values
  | 'locked'       // 🔒 Cannot be changed
  | 'unverified'   // ? Pending review
  | 'recalculated'; // ⟳ Recently updated
```

Every piece of data in the system carries an evidence type indicating how it was obtained. The evidence hierarchy is: **Direct > Derived > Inferred > Unknown**.

## Interfaces

### `Confidence`

```typescript
interface Confidence {
  value: number;           // 0-100 confidence score
  label: string;           // Human-readable label (auto-derived from value)
  manualOverride: boolean; // True if manually set by human
  evidence: EvidenceType;  // How this confidence was determined
  source?: string;         // Data source (e.g., "OPEC", "World Bank")
  year?: string;           // Reference year (e.g., "2024")
}
```

Used at every level: node confidence, module confidence, and section confidence. The `manualOverride` flag is set to `true` when a user manually adjusts a confidence value via the slider in the edit page.

### `Section`

```typescript
interface Section {
  id: string;                    // Unique ID (e.g., "continental-production-snapshot")
  header: string;                // Display header (e.g., "Continental Production Snapshot")
  content: string;               // Markdown content body
  confidence: Confidence;        // Section-level confidence
  source?: string;               // Data source attribution
  year?: string;                 // Reference year
  evidence: EvidenceType;        // Evidence type for the section content
  isNew?: boolean;               // True if AI-suggested (not yet accepted)
  isCollapsed?: boolean;         // UI state: collapsed in profile view
  subsections?: Section[];       // Nested sections (recursive)
}
```

Sections are the atomic unit of intelligence in Juju. Each section belongs to a module and contains Markdown content with full confidence tracking. The `subsections` array allows nesting (e.g., HHI Index nested under Concentration).

### `Module`

```typescript
interface Module {
  id: ModuleId;            // 'node-master' | 'node-dna' | 'origins'
  name: string;            // Display name (e.g., "Node DNA")
  markdown: string;        // Full rendered Markdown for the module
  confidence: Confidence;  // Module-level confidence
  completeness: number;    // 0-100 percentage of expected sections filled
  sections: Section[];     // Array of section objects
}
```

The `markdown` field contains the full Juju Markdown output for the module. It is regenerated whenever sections are updated (via `formatAsJujuMarkdown()`). The `completeness` field is calculated by `calculateCompleteness()` based on how many of the module's expected sections are populated.

### `Entity`

```typescript
interface Entity {
  reference: string;           // Raw reference (e.g., "COM-ENE-OIL-001")
  displayName: string;         // Human-readable name (e.g., "Crude Oil")
  exists: boolean;             // Whether this entity exists as a node
  nodeId?: string;             // ID of the existing node (if exists)
  relationshipCount: number;   // Number of relationships to this entity
  sourceSections: string[];    // Which sections reference this entity
}
```

Entities represent cross-references between nodes. The `[[ENTITY]]` syntax in Markdown denotes an entity reference. The engine checks whether the referenced entity exists in the database and populates the `nodeId` accordingly.

### `Change`

```typescript
interface Change {
  id: string;                  // Unique ID (e.g., "change-1693000000000")
  nodeId: string;              // ID of the affected node
  moduleName: string;          // Which module was changed
  sectionHeader: string;       // Which section(s) were changed
  oldValue: string;            // Previous content
  newValue: string;            // New content
  reason: string;              // Human-readable reason
  confidenceBefore: number;    // Confidence before the change
  confidenceAfter: number;     // Confidence after the change
  evidence: EvidenceType;      // Evidence type for this change
  timestamp: string;           // ISO 8601 timestamp
}
```

Every modification to a node creates a Change record. This provides a complete audit trail. The changes page displays these sorted by timestamp (newest first) with confidence delta visualization.

### `Node`

```typescript
interface Node {
  id: string;                // Unique ID (e.g., "COM-ENE-OIL-001")
  name: string;              // Display name (e.g., "Crude Oil")
  category: NodeCategory;    // 'comNODE' | 'geoNODE' | 'orgNODE' | 'infraNODE'
  type: string;              // Same as category (legacy field)
  className: string;         // Class within category (e.g., "Energy", "Elite Country")
  rank?: number;             // Rank within category (1 = highest)
  weight: number;            // Importance weight (1-10)
  confidence: Confidence;    // Node-level confidence
  completeness: number;      // 0-100 percentage of modules fully populated
  fingerprint?: string;      // Strategic summary paragraph
  tags: string[];            // Tags (e.g., ["#EnergyCommodity", "#top5com"])
  description?: string;      // One-line description
  geoId?: string;            // Geographic node ID (for geoNODEs)
  comId?: string;            // Commodity node ID (for comNODEs, self-reference)
  modules: Module[];         // Array of module objects
  edgeList: Entity[];        // Related entities/edges
  unread: boolean;           // Unread indicator (set on update)
  exportValue?: string;      // Export value string (e.g., "~$220B")
  globalShare?: string;      // Global share string (e.g., "~17.5%")
  africaShare?: string;      // Africa share string (e.g., "~17.5%")
  price?: string;            // Price string (e.g., "~$80/barrel")
  comtradeCode?: string;     // Comtrade HS code (e.g., "HS 2709")
  yoyGrowth?: string;        // Year-over-year growth (e.g., "+3.2%")
  top3Reserves?: string;     // Top 3 reserves string
  coverGradient: string;     // Tailwind gradient class for cover banner
  displayInitial: string;    // 1-2 letter initial for avatar (e.g., "CR", "ZA")
  createdAt: string;         // ISO 8601 creation timestamp
  updatedAt: string;         // ISO 8601 last update timestamp
}
```

The central data type. Every node carries its full hierarchy of modules and sections. The node also stores denormalized fields (`exportValue`, `globalShare`, etc.) that are displayed in the registry and profile views.

### `RecentlyCreated`

```typescript
interface RecentlyCreated {
  nodeId: string;          // ID of the accessed node
  nodeName: string;        // Display name
  nodeCategory: NodeCategory; // Category badge
  accessedAt: string;      // ISO 8601 timestamp
}
```

Tracks recently accessed nodes for the home dashboard. Updated via `touchRecentlyCreated()` whenever a node is viewed or modified.

### `PresetState`

```typescript
interface PresetState {
  nodeType?: string;      // Last-used node type filter
  nodeClass?: string;     // Last-used node class filter
  nodeId?: string;        // Last-used target node
  moduleName?: string;    // Last-used target module
  lastUsedAt: string;     // ISO 8601 timestamp
}
```

Remembers the user's last ingestion target selections so they don't have to re-select every time. Stored as a single `'default'` record in the `presets` object store.

### `NodeTypeDefinition`

```typescript
interface NodeTypeDefinition {
  id: string;                    // e.g., "comNODE"
  name: string;                  // e.g., "comNODE"
  classes: NodeClassDefinition[]; // Available classes
}
```

Defines a node type and its available classes. Seeded via `initializeDefaultNodeTypes()`.

### `NodeClassDefinition`

```typescript
interface NodeClassDefinition {
  id: string;           // e.g., "energy"
  name: string;         // e.g., "Energy"
  nodeTypeId: string;   // Parent type (e.g., "comNODE")
}
```

A class within a node type. Used for the type → class → node hierarchy in the registry.

### `ModuleSchema`

```typescript
interface ModuleSchema {
  id: ModuleId;             // Module identifier
  name: string;             // Display name
  description: string;      // Human-readable description
  expectedSections: string[]; // Which sections should exist
  sectionOrder: string[];   // Display order
}
```

Defines the expected sections for each module. Used by the Schema Viewer page and the engine's mapping logic.

## Constants

### `CONFIDENCE_LEVELS`

```typescript
const CONFIDENCE_LEVELS = [
  { min: 0,  max: 19,  label: 'Unknown' },
  { min: 20, max: 39,  label: 'Very Low' },
  { min: 40, max: 59,  label: 'Unverified' },
  { min: 60, max: 74,  label: 'Moderate' },
  { min: 75, max: 84,  label: 'High' },
  { min: 85, max: 94,  label: 'Very High' },
  { min: 95, max: 100, label: 'Verified' },
];
```

Defines the 7 confidence levels and their numeric ranges.

### `GRADIENT_MAP`

```typescript
const GRADIENT_MAP: Record<string, string> = {
  energy:     'from-amber-900/60 via-orange-900/40 to-red-900/30',
  minerals:   'from-slate-800/60 via-zinc-800/40 to-stone-900/30',
  agriculture:'from-emerald-900/60 via-green-900/40 to-lime-900/30',
  metals:     'from-blue-900/60 via-indigo-900/40 to-violet-900/30',
  chemicals:  'from-purple-900/60 via-fuchsia-900/40 to-pink-900/30',
  marine:     'from-cyan-900/60 via-teal-900/40 to-sky-900/30',
  forest:     'from-emerald-900/60 via-teal-900/40 to-cyan-900/30',
  default:    'from-gray-800/60 via-neutral-800/40 to-zinc-900/30',
};
```

Maps commodity categories to Tailwind gradient classes for cover banners. The `getCategoryGradient()` function matches by keyword substring.

## Helper Functions

### `getConfidenceLabel(value: number): string`

Returns the human-readable label for a confidence value. Maps through `CONFIDENCE_LEVELS` to find the matching range.

```typescript
getConfidenceLabel(82)  // → "High"
getConfidenceLabel(95)  // → "Verified"
getConfidenceLabel(30)  // → "Very Low"
```

### `getConfidenceColor(value: number): string`

Returns a Tailwind text color class for a confidence value. Used throughout the UI for color-coded confidence display.

```typescript
getConfidenceColor(95)  // → "text-emerald-400"
getConfidenceColor(75)  // → "text-lime-400"
getConfidenceColor(40)  // → "text-amber-400"
getConfidenceColor(10)  // → "text-red-400"
```

Color scale: Red → Orange → Amber → Yellow → Lime → Green → Emerald

### `getCategoryGradient(category: string): string`

Returns the Tailwind gradient class for a commodity category. Uses keyword matching on the category name:

- Contains "energy", "oil", "gas", "coal", "uranium" → energy gradient
- Contains "metal", "mineral", "ore" → metals gradient
- Contains "agri", "crop", "food" → agriculture gradient
- Contains "chem", "fertil" → chemicals gradient
- Contains "fish", "sea", "marine" → marine gradient
- Contains "forest", "wood", "timber" → forest gradient
- Default → default gradient

### `getCountryFlag(countryName: string): string`

Returns the emoji flag for an African country name. Supports all 54 African sovereign states. Falls back to `🌍` (Earth globe) for unrecognized names.

```typescript
getCountryFlag('South Africa')  // → '🇿🇦'
getCountryFlag('Nigeria')       // → '🇳🇬'
getCountryFlag('France')        // → '🌍'
```

## Node ID Conventions

Node IDs follow a structured format:

```
[TYPE]-[REGION]-[COMMODITY/COUNTRY]-[SEQUENCE]
```

**Commodity examples:**
```
COM-ENE-OIL-001  →  Commodity / Energy / Oil / #001
COM-MET-COP-002  →  Commodity / Metal / Copper / #002
COM-AGR-COC-005  →  Commodity / Agriculture / Cocoa / #005
```

**Geographic examples:**
```
GEO-SAF-ZAF-001  →  Geographic / Southern Africa / South Africa / #001
GEO-WAF-NGA-002  →  Geographic / West Africa / Nigeria / #002
GEO-NAF-EGY-003  →  Geographic / North Africa / Egypt / #003
```

**Region codes:**
- `ENE` = Energy
- `MET` = Metal
- `AGR` = Agriculture
- `MIN` = Mineral
- `SPE` = Special
- `SAF` = Southern Africa
- `WAF` = West Africa
- `NAF` = North Africa
- `EAF` = East Africa
- `CAF` = Central Africa

## Pre-Seeded Node Types

### comNODE Classes (10)

| ID | Name | Example Commodities |
|----|------|---------------------|
| `energy` | Energy | Crude Oil, Natural Gas, Coal, Uranium |
| `minerals` | Minerals | Phosphates, Lithium |
| `metals` | Metals | Copper, Iron Ore, Aluminium, Zinc |
| `agriculture` | Agriculture | Cocoa, Coffee, Cotton, Tea |
| `chemicals` | Chemicals | Fertilizers |
| `marine` | Marine | — |
| `forest` | Forest Products | Rubber |
| `industrial` | Industrial Minerals | Bauxite, Manganese |
| `precious` | Precious Minerals | Gold, Diamonds, Platinum Group Metals |
| `special` | Special Products | — |

### geoNODE Classes (4)

| ID | Name | Example Countries |
|----|------|-------------------|
| `elite-country` | Elite Country | South Africa, Nigeria, Egypt, Morocco, Algeria, DR Congo, Angola |
| `standard-country` | Standard Country | Libya, Côte d'Ivoire, Ghana, Zambia, Kenya, etc. (20 countries) |
| `emerging-country` | Emerging Country | Burkina Faso, Senegal, Madagascar, etc. (27 countries) |
| `petroleum-basins` | Petroleum Basins | — (not yet seeded) |
