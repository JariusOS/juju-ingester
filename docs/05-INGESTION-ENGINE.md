# 05 — Ingestion Engine

The Juju Engine is defined in `src/engine/juju-engine.ts` (1034 lines). It is a deterministic, rule-based extraction pipeline that converts raw text into structured, confidence-scored Juju Markdown. It does NOT use any LLM — all extraction is done via regex, heuristics, and fuzzy matching.

## Overview

The engine processes input through 6 stages:

```
parseInput → extractEntities → detectConflicts → deriveValues → mapToSections → formatAsJujuMarkdown
```

The main orchestrator `processIngestion()` runs all stages sequentially and returns an `IngestionResult`.

## Exported Types

### `ParsedElement`

```typescript
interface ParsedElement {
  type:
    | 'paragraph'    // Regular text paragraph
    | 'heading'       // Markdown heading (#, ##, etc.)
    | 'list'          // Bullet list item (- or *)
    | 'table'         // Table header row
    | 'table-row'     // Table data row
    | 'subtext'       // Blockquote (> ...)
    | 'entity'        // Entity reference ([[...]])
    | 'tag'           // Hashtag (#Tag)
    | 'number'        // Numeric value (with optional unit)
    | 'percentage'    // Percentage value
    | 'year'          // Year (19xx or 20xx)
    | 'key-value'     // Key-value pair (Key — Value)
    | 'identifier';   // Identifier
  content: string;              // Extracted content
  raw: string;                  // Original raw text
  metadata?: Record<string, string>; // Additional context (e.g., { key: "Production" })
}
```

The fundamental unit of parsed content. Every line of input produces one or more `ParsedElement` objects.

### `EntityRef`

```typescript
interface EntityRef {
  name: string;           // Entity name
  exists: boolean;        // Whether this entity exists as a node
  nodeId?: string;        // Existing node ID (if exists)
  suggestedType?: string; // Suggested node type (e.g., "comNODE")
  suggestedClass?: string; // Suggested class (e.g., "energy")
}
```

Represents an entity reference found in the input text.

### `Conflict`

```typescript
interface Conflict {
  sectionHeader: string;    // Which section has the conflict
  field: string;            // Which field is conflicted
  oldValue: string;         // Existing value
  newValue: string;         // New value from ingestion
  confidenceBefore: number; // Confidence before conflict
  confidenceAfter: number;  // Confidence after conflict (reduced)
  evidence: EvidenceType;   // Always 'conflict' for detected conflicts
}
```

### `DerivedValue`

```typescript
interface DerivedValue {
  field: string;           // What was derived
  value: string;           // The derived value
  evidence: 'derived';     // Always 'derived'
  formula: string;         // Human-readable calculation formula
}
```

### `MappedSection`

```typescript
interface MappedSection {
  sectionId: string;       // Normalized section ID
  header: string;          // Display header
  content: string;         // Section content (Markdown)
  confidence: number;      // 0-100 confidence score
  evidence: EvidenceType;  // Evidence type
  isSuggested: boolean;    // True if AI-suggested (not mapped to known section)
  order: number;           // Sort order (lower = earlier)
}
```

### `TerminalStep`

```typescript
interface TerminalStep {
  step: string;                           // Step description
  status: 'pending' | 'running' | 'done' | 'error';
  detail?: string;                        // Additional detail
}
```

### `IngestionResult`

```typescript
interface IngestionResult {
  terminalSteps: TerminalStep[];  // Processing steps for terminal display
  sections: MappedSection[];      // All mapped sections
  conflicts: Conflict[];          // Detected conflicts
  entities: EntityRef[];          // Entity references
  markdown: string;               // Formatted Juju Markdown output
  newSections: MappedSection[];   // AI-suggested sections only
}
```

The return type of `processIngestion()`. Contains everything needed for the UI to display results, resolve conflicts, and apply changes.

---

## Exported Functions

### `parseInput(text: string): ParsedElement[]`

**Signature:** `(text: string) => ParsedElement[]`

**Purpose:** Parses raw input text into structured `ParsedElement` objects.

**How it works:**
1. Splits input by newlines
2. For each non-empty line, determines type by pattern matching:
   - Lines starting with `#` → heading
   - Lines starting with `|` → table rows (accumulated into table blocks)
   - Lines starting with `>` → subtext/quote
   - Lines starting with `-` or `*` → list items
   - Lines matching `Key — Value` or `Key: Value` → key-value pairs
   - Everything else → paragraph
3. For paragraph lines, additionally extracts:
   - `[[ENTITY]]` references → entity elements
   - `#Tag` patterns → tag elements
   - Numeric values with units (`$1.5 billion`, `200,000 b/d`) → number elements
   - Percentage values (`17.5%`) → percentage elements
   - Year references (`2024`, `1999`) → year elements

**Example:**
```
Input: "Nigeria produced 1.51 mb/d in 2024, representing 21.0% of [[Africa]] output."

Output: [
  { type: 'paragraph', content: 'Nigeria produced 1.51 mb/d...' },
  { type: 'number', content: '1.51 mb/d', metadata: { value: '1.51', unit: 'mb/d' }},
  { type: 'year', content: '2024', metadata: { value: '2024' }},
  { type: 'percentage', content: '21.0%', metadata: { value: '21.0' }},
  { type: 'entity', content: 'Africa' },
]
```

### `extractEntities(text: string, nodes?: Node[]): EntityRef[]`

**Signature:** `(text: string, nodes?: Node[]) => EntityRef[]`

**Purpose:** Scans for `[[ENTITY]]` patterns and checks existence against the node database.

**How it works:**
1. Finds all `[[...]]` patterns in the text
2. Deduplicates by uppercase name
3. For each entity:
   - If a node with matching name exists → `exists: true`, populates `nodeId`
   - If no match → uses `classifyEntityName()` to suggest type and class
4. Returns deduplicated entity references

**Entity Classification:**
- Checks against a hardcoded list of 54 African country names → suggests `geoNODE`
- Checks against commodity keyword hints (energy, oil, gas, gold, copper, etc.) → suggests `comNODE` with appropriate class
- Default → `comNODE` / `industrial`

### `detectConflicts(newData: ParsedElement[], existingSections: Section[]): Conflict[]`

**Signature:** `(newData: ParsedElement[], existingSections: Section[]) => Conflict[]`

**Purpose:** Compares new ingested data against existing section content to detect conflicts.

**How it works:**
1. Extracts key-value pairs and entity-associated numbers/percentages from new data
2. For each existing section, scans content lines for matching keys
3. If a numeric value differs between old and new → conflict with -15 confidence penalty
4. If a non-numeric value differs → conflict with -10 confidence penalty
5. Returns array of conflicts with before/after confidence scores

**Conflict resolution options in UI:**
- **Keep Existing** — discard new value
- **Use New** — replace existing value
- **Keep Both** — concatenate both values

### `deriveValues(elements: ParsedElement[]): DerivedValue[]`

**Signature:** `(elements: ParsedElement[]) => DerivedValue[]`

**Purpose:** Calculates missing values from context (percentages from totals, shares from components, etc.).

**Derivation strategies:**

1. **Total + percentages → component values:** If a "Total" key-value pair exists and percentages are present, derives absolute values (e.g., "Total: 7.2 mb/d" + "21.0%" → "1.51 mb/d")

2. **Total + component numbers → percentages:** If a total exists and individual numbers are present, derives percentages (e.g., "Total: 7.2 mb/d" + "1.51 mb/d" → "21.0%")

3. **Percentage residual:** If multiple percentages sum to less than 100%, derives the remainder (e.g., 69.8% → "Others: 30.2%")

4. **Table row shares:** For table rows with numeric cells near a total, derives share percentages

5. **Cross-entity shares:** For multiple entities with the same field, derives each entity's share of the combined total

### `mapToSections(elements: ParsedElement[], moduleSchema: string[]): MappedSection[]`

**Signature:** `(elements: ParsedElement[], moduleSchema: string[]) => MappedSection[]`

**Purpose:** Maps parsed elements to module sections using heading matching and content heuristics.

**How it works:**
1. Groups elements by detected headings
2. For each heading, scores against known section names:
   - Exact match → 100 score
   - Contains match → 80 score
   - Fuzzy word overlap → up to 60 score
3. If best score ≥ 40 → maps to that section
4. If best score < 40 → creates "AI Suggested: [heading]" section
5. Orphan content (before any heading) is classified via `guessSectionFromContent()` using regex patterns
6. Sections are sorted by predefined order from `MODULE_SECTIONS`

**Section guessing patterns:**
```typescript
[/production|output|barrel/i, 'Continental Production Snapshot'],
[/ranking|top\s*(3|5|10)/i, 'African Production Ranking'],
[/belt|basin|region/i, 'Core Production Belts'],
[/constraint|challenge|risk/i, 'Production Constraints'],
[/opportunity|potential|expansion/i, 'Production Opportunities'],
// ... and 15 more patterns
```

### `formatAsJujuMarkdown(sections: MappedSection[], nodeName: string): string`

**Signature:** `(sections: MappedSection[], nodeName: string) => string`

**Purpose:** Formats mapped sections as clean Juju Markdown.

**Output format:**
```markdown
NODE MASTER — [NODE NAME UPPERCASED]

## [Section Header]

[Section content, preserving tables, lists, subtext, entities]

## [Next Section Header]

[Content]
```

Trailing blank lines are stripped. Table rows preserve `|` formatting. List items preserve `- ` formatting. Entity references preserve `[[...]]` formatting.

### `calculateCompleteness(node: Node): { overall: number; modules: Record<string, number> }`

**Signature:** `(node: Node) => { overall: number; modules: Record<string, number> }`

**Purpose:** Calculates completeness percentage for the node and each module.

**How it works:**
1. For each module, counts sections where content is non-empty and not `—`
2. Divides by the number of expected sections from `MODULE_SECTIONS`
3. Returns per-module completeness and overall completeness

### `processIngestion(text: string, targetNode: Node | null, targetModule: string, allNodes: Node[]): Promise<IngestionResult>`

**Signature:** `(text: string, targetNode: Node | null, targetModule: string, allNodes: Node[]) => Promise<IngestionResult>`

**Purpose:** Main orchestrator that runs the full 6-stage pipeline.

**Pipeline stages:**

1. **Parse** — `parseInput(text)` → parsed elements
2. **Extract Entities** — `extractEntities(text, allNodes)` → entity references
3. **Detect Conflicts** — `detectConflicts(parsed, existingSections)` → conflicts
4. **Derive Values** — `deriveValues(parsed)` → derived values
5. **Map to Sections** — `mapToSections(parsed, moduleSchema)` → mapped sections
6. **Format Output** — `formatAsJujuMarkdown(sections, nodeName)` → Markdown string

Each stage produces a `TerminalStep` with status updates for the UI terminal display.

---

## Internal Types

### `EntityRef` (engine-local)

```typescript
interface EntityRef {
  name: string;
  exists: boolean;
  nodeId?: string;
  suggestedType?: string;
  suggestedClass?: string;
}
```

### `Conflict` (engine-local)

Same as exported `Conflict` — sectionHeader, field, oldValue, newValue, confidenceBefore, confidenceAfter, evidence.

### `DerivedValue` (engine-local)

Same as exported — field, value, evidence ('derived'), formula.

### `MappedSection` (engine-local)

Same as exported — sectionId, header, content, confidence, evidence, isSuggested, order.

### `TerminalStep` (engine-local)

Same as exported — step, status, detail.

---

## Module Section Schemas

Defined in `MODULE_SECTIONS` constant within the engine:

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

Section ordering is pre-built into `SECTION_ORDER` map using the array indices.

---

## Helper Functions (Internal)

### `classifyEntityName(name: string): { suggestedType: string; suggestedClass: string }`

Classifies an entity name by checking:
1. Against `AFRICAN_COUNTRIES` Set (54 countries) → `geoNODE` / `elite-country` or `standard-country`
2. Against `ENTITY_TYPE_HINTS` (20 commodity keywords) → `comNODE` with appropriate class
3. Default → `comNODE` / `industrial`

### `stripLeadingHash(s: string): string`

Removes leading `#` characters and trailing space from heading text.

### `clampConfidence(v: number): number`

Clamps a number to the 0-100 range and rounds it.

### `parseTableBlock(lines: string[]): ParsedElement[]`

Parses a block of pipe-delimited table lines into a `table` element (headers) and `table-row` elements (data rows with metadata keyed by header names).

### `splitTableRow(line: string): string[]`

Splits a pipe-delimited table row into cell values, stripping leading/trailing pipes and trimming whitespace.

### `extractInlineEntities(target: ParsedElement[], text: string): void`

Finds `[[...]]` patterns in text and pushes entity elements to the target array.

### `extractTags(target: ParsedElement[], text: string): void`

Finds `#Tag` patterns (starting with letter, containing alphanumeric/underscore) and pushes tag elements.

### `extractNumbers(target: ParsedElement[], text: string): void`

Finds numeric values with optional units using regex: `~?($?[\d,]*\.?\d+)\s*(b/d|mbd|MT|kt|billion|million|trillion|%)?`

### `extractPercentages(target: ParsedElement[], text: string): void`

Finds percentage values: `~?([\d,]*\.?\d+)\s*%`

### `extractYears(target: ParsedElement[], text: string): void`

Finds year references: `((?:19|20)\d{2})`

### `scoreHeadingForSection(heading: string, sectionName: string): number`

Scores how well a heading matches a known section name:
- Exact match → 100
- Contains match → 80
- Word overlap → proportional score up to 60
- No match → 0

### `guessSectionFromContent(content: string, knownSections: string[]): string | null`

For orphan content (no heading), guesses the best section based on regex patterns matching keywords in the content.

### `findNearestEntity(elements: ParsedElement[], target: ParsedElement): string | null`

Finds the closest entity element to a target element (searching backward then forward) for associating numbers/percentages with entities.

### `extractValuesFromElements(elements: ParsedElement[]): Map<string, string>`

Extracts key-value pairs and entity-associated values from parsed elements into a map for conflict detection.

### `parseNumericValue(s: string): number | null`

Cleans and parses a numeric string, stripping currency symbols, commas, and unit suffixes.

### `detectUnit(text: string): string`

Detects the unit of measurement from text (b/d, billion, million, %, mt, kt, etc.).

---

## Terminal Output During Processing

The ingest page displays a terminal-style progress view during processing:

```
> Reading source...
> Parsing structure...
✓ Parsing input text — 47 elements extracted
✓ Extracting entity references — 5 entities found (2 existing, 3 new)
✓ Detecting conflicts with existing data — No conflicts found
✓ Deriving values from context — 8 values derived
✓ Mapping to module sections — 11 sections mapped (2 suggested)
✓ Formatting Juju Markdown — Markdown generated
> 47 structural elements detected
> 5 entities identified
> 11 sections populated
> 0 conflicts detected
> 2 new sections detected
> 3 new entities detected
> 72% average confidence
> Rendering Markdown...
> COMPLETE
```

Steps with conflicts show `⚠` instead of `✓` and are color-coded red.

---

## Processing Pipeline Stages (PRD Alignment)

The engine implements the processing pipeline defined in the original PRD:

| PRD Stage | Engine Function | Description |
|-----------|----------------|-------------|
| **Parse** | `parseInput()` | Tokenize raw text into structural elements |
| **Identify** | (within parseInput) | Identify entity references, tags, numbers |
| **Target Map** | `mapToSections()` | Map extracted content to module sections |
| **Entity Detect** | `extractEntities()` | Scan for entity references and check existence |
| **Normalize** | (within mapToSections) | Normalize content to Markdown format |
| **Derive** | `deriveValues()` | Calculate missing values from context |
| **Format** | `formatAsJujuMarkdown()` | Output clean Juju Markdown |

---

## Evidence Hierarchy

The engine assigns evidence types based on how values are obtained:

| Priority | Evidence Type | Assignment Logic |
|----------|--------------|-----------------|
| 1 (highest) | `direct` | Values extracted directly from input text |
| 2 | `derived` | Values calculated by `deriveValues()` |
| 3 | `inferred` | Values guessed by content heuristics |
| 4 (lowest) | `unverified` | Default for unmapped content |

Conflicts always receive `conflict` evidence type, regardless of source.

## Confidence Inheritance

```
Node Confidence (weighted average of modules)
  └── Module Confidence (weighted average of sections)
        └── Section Confidence (assigned by engine or manually overridden)
              └── Fact Confidence (individual data points)
```

- Engine-assigned section confidence: `50 + (matchScore / 2)` where matchScore is 0-100
- AI-suggested sections: fixed at 30 confidence
- Conflict penalty: -15 for numeric conflicts, -10 for text conflicts
- Manual override: sets `manualOverride: true`, bypassing engine calculations
