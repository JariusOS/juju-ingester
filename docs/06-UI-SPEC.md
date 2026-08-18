# JUJU Ingester — UI/UX Specification

## 1. Design System

### Color Palette

| Token | Hex | Usage |
|---|---|---|
| `juju-bg` | `#0a0a0f` | Page background, body |
| `juju-surface` | `#111118` | Sidebar, cards, panels |
| `juju-card` | `#16161f` | Section cards, table cells |
| `juju-border` | `#1e1e2a` | All borders, dividers |
| `juju-border-light` | `#2a2a3a` | Scrollbar thumb, hover borders |
| `juju-text` | `#e4e4ef` | Primary text, headings |
| `juju-text-dim` | `#8888a0` | Secondary text, labels |
| `juju-text-muted` | `#555570` | Tertiary text, timestamps |
| `juju-accent` | `#f59e0b` | Primary accent (amber), active states, JUJU IT button |
| `juju-accent-dim` | `#b45309` | Hover accent |
| `juju-success` | `#10b981` | Positive indicators, applied states |
| `juju-warning` | `#f59e0b` | Warning indicators (same as accent) |
| `juju-danger` | `#ef4444` | Errors, destructive actions |
| `juju-info` | `#3b82f6` | Links, informational badges |

### Typography

| Font | CSS Variable | Usage |
|---|---|---|
| **Geist Sans** | `--font-geist-sans` | All body text, UI labels, navigation |
| **Geist Mono** | `--font-geist-mono` | Code blocks, terminal output, data values, section headers |

Loaded via `next/font/google` in `layout.tsx`.

### Scrollbar

- Width: `6px` horizontal / vertical
- Thumb color: `#2a2a3a` (hover: `#3a3a4a`)
- Track: transparent
- Border-radius: `3px`

### Animations

| Class | Animation | Duration |
|---|---|---|
| `animate-slide-in` | Slide up + fade in (`translateY(4px) → 0`) | 0.2s ease-out |
| `animate-fade-in` | Opacity 0 → 1 | 0.3s ease-out |
| `animate-pulse` | Tailwind default pulse | 2s |
| `animate-bounce` | Tailwind default bounce | 1s |
| `terminal-cursor` | Blinking `█` block cursor | 1s step-end infinite |

---

## 2. Layout Structure

### Sidebar (260px fixed)

```
┌──────────────────────────┐
│ JUJU                     │  ← Amber accent, tracking-widest bold
│ NODE INGESTER            │  ← 10px uppercase muted
├──────────────────────────┤
│ [Quick search...       ] │  ← Input: bg #0a0a0f, border #1e1e2a
├──────────────────────────┤
│  Juju Engine             │  ← Nav links, 14px
│  Node Registry           │     Active: bg #f59e0b/10, text #f59e0b
│  Changes                 │     Hover: bg #1e1e2a, text #e4e4ef
│  Schema                  │     Default: text #8888a0
├──────────────────────────┤
│ ALL NODES                │  ← 10px uppercase tracking-widest muted
│ ─────────────────────    │
│  Nigeria          [com] 92%│  ← Clickable node list
│  South Africa    [geo] 80%│     Name: truncate, text #b0b0c0
│  Crude Oil      [com] 60%│     Badge: category colored
│  ...                     │     Confidence: 10px tabular-nums
└──────────────────────────┘
```

- Sidebar background: `#111118`
- Border-right: `1px #1e1e2a`
- Node list: scrollable overflow-y-auto
- Category badges: 9px, rounded, colored by class
  - `Elite Country`: `bg-amber-900/30 text-amber-400`
  - `Standard Country`: `bg-blue-900/30 text-blue-400`
  - Others: `bg-emerald-900/30 text-emerald-400`
- Search filters nodes by name (case-insensitive includes)

### Main Content Area

- Flex-1, overflow-auto
- Max-width varies by page (4xl on ingest, full on others)
- Padding: `p-8` on most pages

---

## 3. Pages

### 3.1 Home / Dashboard (`/`)

The root page is the Sidebar + empty main area. The sidebar itself serves as the dashboard with:

- **Quick Search**: Filters the "All Nodes" list in real-time
- **Navigation Links**: 4 primary routes
- **Recently Created**: Node list ordered by last `accessedAt` timestamp

**Re-seed functionality** is triggered via the ingest page or database initialization on first load.

---

### 3.2 Juju Engine (`/ingest`)

**Workflow: Paste → Target → JUJU IT → Terminal → Output → COPY**

#### Section 1: Source Paste Area

Terminal-style textarea with macOS traffic light dots:
- Header bar: red / yellow / green dots + label `juju-engine — source.md`
- Textarea: `bg transparent`, text `emerald-400/90`, font-mono
- Placeholder: "Paste source material here..."
- Footer bar: char count + element count + FOCUS button
- Min-height: `200px`

#### Section 2: Target Selection

4-column grid of dropdowns:
1. **Node Type**: All / comNODE / geoNODE / orgNODE / infraNODE
2. **Node Class**: Populated dynamically from NodeTypeDefinition store
3. **Node**: Filtered by type + class, shows name + category
4. **Module**: Node DNA / Node Master / Origins

Below selects: "Analyzing input..." chips or target info bar (amber dot + target name + module + confidence).

#### Section 3: JUJU IT Button

- Full-width, `py-4`, `bg-#f59e0b`, text `#0a0a0f`
- Bold uppercase tracking-widest
- Disabled state: `opacity-30 cursor-not-allowed`
- Processing state: pulsing "PROCESSING" + bouncing dot
- Requires: selectedNodeId + selectedModule + non-empty input

#### Section 4: Terminal Output

Scrollable terminal panel (`max-height: 300px`):
- Background: `#0a0a0f`
- Lines prefixed with `>` (muted) or `✓` (emerald) or `⚠` (red)
- `> COMPLETE` in amber bold
- Blinking amber cursor during processing
- Each line animates in with `slide-in`

#### Section 5: Output Display

**Stats bar**: 4-column grid
- Sections Populated (emerald)
- Conflicts Found (red if > 0, else emerald)
- Entities Detected (amber)
- Confidence Average (blue)

**Output tabs**: Rendered | Raw Markdown
- Tab bar with amber underline for active
- Rendered: markdown-render class content
- Raw: monospace pre-formatted text

#### Section 6: Action Bar

3 buttons:
- **COPY MARKDOWN** (amber, copies to clipboard)
- **APPLY TO NODE** (emerald, applies to target node, disabled if no target)
- **CLEAR** (surface color, resets everything)

#### Section 7: Conflicts

Red-themed conflict cards with side-by-side comparison:
- Existing value (with confidence) vs New value (with confidence)
- 3 resolution buttons: Keep Existing | Use New | Keep Both

#### Section 8: New Entities

Amber-themed entity cards for detected but non-existing entities:
- Shows suggested type/class
- Action buttons: Create Node | Ignore

---

### 3.3 Node Registry (`/nodes`)

**Header**: "Node Registry" + count "X of Y nodes"

**Controls row**:
- Search input (48px width)
- Type filter dropdown (All Types + dynamic)
- Class filter dropdown (All Classes + dynamic)
- View toggle: Grouped | Grid (segmented button)

**Stats bar**: 4-column grid
- Total Nodes, comNODEs (amber), geoNODEs (blue), Avg Completeness

#### Grouped View

Hierarchical collapsible tree:

```
[▶ comNODE] (54 nodes)
  [▶ Energy]
    Name          Confidence   Completeness        Modules  Entities
    Crude Oil     ████░░░ 60%  ████░░░░░ 85%  ●   3        12
    Natural Gas   ████░░░ 45%  ███░░░░░░ 60%      2         8
  [▶ Metals]
    ...
[▶ geoNODE] (54 nodes)
  [▶ Elite Country]
    ...
```

- Type headers: collapsible, show node count, colored badge
- Class headers: nested collapse, indented
- Column grid: `1fr 140px 140px 12px 60px 60px`
- Unread indicator: 2px amber dot
- Row hover: bg `#16161f`, name text `#f59e0b`

#### Grid View

3-column card grid:
- Cover gradient bar (h-16)
- Avatar circle with displayInitial (mono, amber)
- Name + unread dot
- Class label
- Category badge (amber/blue)
- Rank number
- Confidence bar
- Module + entity count footer
- Card hover: border `#f59e0b/30`

#### Loading State

Skeleton cards with `animate-pulse`:
- 6 placeholder cards with gradient bars and text blocks

---

### 3.4 Node Profile (`/nodes/[nodeId]`)

**Social media profile-style layout.**

#### Cover Banner
- Height: 180px
- Gradient: node's `coverGradient` (e.g., amber→orange→red for energy)
- Dot pattern overlay: `radial-gradient(circle at 2px 2px, rgba(245,158,11,0.3) 1px, transparent 0)` on 24px grid
- Bottom fade: gradient from transparent to `#0a0a0f`

#### Profile Section
- Negative margin: `-mt-12`
- Avatar (96px circle):
  - geoNODE: country flag emoji in `#111118` circle
  - comNODE: displayInitial in `#1e1e2a` circle with amber text
  - Border: 4px solid `#0a0a0f`
- Unread indicator: amber dot on avatar top-right
  - Normal: `w-3.5 h-3.5`
  - 100% complete: `w-5 h-5 animate-pulse` with glow shadow
- Name: 2xl bold + "Unread" badge (if 100% complete + unread)
- Category + Class: xs dimmed text
- Status dot + label: colored by confidence level

#### Edit Button
- Top-right of profile section
- `bg-amber/10`, border `amber/20`, uppercase tracking-wider

#### Quick Stats Bar
4-column grid, each card:
- Confidence: color-coded value + progress bar
- Completeness: color-coded value + progress bar
- Weight: `X/10`
- Growth: green/red/neutral with +/- prefix

#### Module Tabs
- 3 tabs: Node DNA | Node Master | Origins
- Active: amber text + amber underline (h-0.5)
- Inactive: `#555570`, hover `#8888a0`
- Right-aligned: "Copy Markdown" button

#### Tab Content

**Node Master tab**: Structured display card
- Header: "NODE MASTER — NODE NAME" in amber
- Rows: label (uppercase 11px) | value (mono)
- Fields: Status, Node ID, Node Name, Node Type, Weight, Confidence, Fingerprint, Tags

**Other tabs (DNA / Origins)**: Section cards
- Collapsible with ▶/▼ indicator
- Header: `#section-header` (hash-prefixed, bold)
- Evidence icon (with tooltip) + confidence badge (color-coded)
- Manual override indicator: `✎ Manual Override` in amber
- Source / Year line (if present)
- Content: ReactMarkdown rendered
- Subsections: nested with left border `#f59e0b/20`, indented

#### Related Nodes (Edge List)
- 2-3 column grid
- Each card: entity name + relationship count
- "● exists" indicator for known nodes
- Link to node profile if `nodeId` is present

---

### 3.5 Node Edit (`/nodes/[nodeId]/edit`)

**Header bar** (sticky):
- ← Back to Node link
- "EDIT: Node Name — Module Name"
- Unsaved indicator: pulsing amber dot
- Discard button (surface) + Save Changes button (amber)

**Module selector tabs**: same as profile

#### Conflict Resolution Panel
- Red-themed card with ⚠ icon
- Side-by-side: Existing vs New values
- 3 buttons: Keep Existing | Use New | Keep Both
- Dismiss button

#### Mini Terminal Ingester
- Same terminal styling as main ingest page
- `juju-engine — quick ingest` label
- Textarea (h-32) + char count + Ingest button
- Parses markdown headings into sections

#### Extracted Sections (New)
- Amber-bordered cards with "NEW" badge
- Section header + evidence icon + confidence badge
- Content preview (monospace)
- Accept (emerald) | Reject (red) buttons

#### Current Sections
- Editable section cards with context menu (right-click)
- Section header with:
  - Collapse toggle
  - NEW badge (if newly added)
  - Evidence icon
  - Confidence badge
  - Manual override indicator (✎)
  - Confidence override button (✎)
  - Edit button (✐)
- Source / Year inline inputs
- Content: ReactMarkdown or textarea (when editing)
- Subsections: nested with border-left

#### Context Menu
Right-click on any section shows:
- ✎ Edit Section
- ↑ Move Up
- ↓ Move Down
- + Add Subsection
- ⧉ Duplicate
- 🗑 Delete (red)

Positioned at cursor coordinates, fixed z-50.

#### Confidence Override Panel
- Range slider (0-100) with accent color
- Number input (0-100)
- Evidence type dropdown (9 options)
- "✎ Manual Override Active" indicator

---

### 3.6 Changes Log (`/changes`)

**Header**: "Changes Log" + count

**Controls**: Search + Module filter dropdown

**Table layout** (5-column grid):
```
Timestamp | Node | Module | Change | Confidence
12m ago   | GEO-SAF-ZAF-001 | origins | Manual Edit → 80% ↑ (+5)
2h ago    | COM-ENE-OIL-001 | node-dna | Previous state → Applied 8 sections → 60%
```

- Timestamp: relative time (e.g., "12m ago", "2h ago", "3d ago")
- Node: clickable link in amber
- Change description: old → new (truncated at 80 chars)
- "Show full" expandable for long values
- Confidence: delta with arrow + signed difference
  - Green: ↑ positive
  - Red: ↓ negative
  - Muted: → no change
- Reason line: small muted text below

**Empty state**: "No changes recorded yet. Edit a node to start tracking changes."

---

### 3.7 Schema Viewer (`/schema`)

**Header**: "Schema Viewer" + subtitle

#### Node Types Section
2-column grid of type definition cards:
- Type ID in amber mono
- Class count
- Class chips: `bg #1e1e2a`, border `#2a2a3a`

#### Module Schemas Section
3-column grid:
- Module name in amber mono
- Description
- Expected sections list (numbered)

#### Confidence Levels Section
Table with 3 columns:
- Level: colored badge (7 levels)
- Range: mono percentage range
- Visual: progress bar with midpoint fill

#### Evidence Types Section
3-column grid of icon cards:
- Large icon in amber
- Label + description
- 9 types: Direct, Inherited, Derived, Inferred, Manual Override, Conflict, Locked, Unverified, Recalculated

---

## 4. Component Patterns

### Cards
- Background: `#111118`
- Border: `1px #1e1e2a`
- Border-radius: `rounded-lg` (8px)
- Hover: border `#f59e0b/30` (context-dependent)

### Badges
- Category: 9px, uppercase, rounded, colored by type
- Confidence: 10px mono, colored text, `px-2 py-0.5 rounded`
- NEW: `bg-#f59e0b/10 text-#f59e0b`
- Unread: amber dot (2-5px)

### Confidence Bars
- Track: `h-1.5 bg-#1e1e2a rounded-full`
- Fill: color varies by value (7-tier color scale)
- Width: inline style `width: ${value}%`
- Label: 10px mono, right-aligned

### Evidence Icons
- Single character glyphs: ● ↱ ∑ ≈ ✎ ⚠ 🔒 ? ⟳
- Tooltip on hover with description
- Size: 11px

### Collapsible Sections
- Toggle button: full-width, flex, hover state
- Arrow indicator: ▶/▼ in 10px muted
- Content area with left border for subsections
- Nested sections: `border-l-2 #f59e0b/20 pl-3`

---

## 5. Responsive Behavior

- **Sidebar**: Fixed 260px on desktop, no collapse/hamburger implementation
- **Node Registry**: Grid adapts from `grid-cols-1` → `md:grid-cols-2` → `lg:grid-cols-3`
- **Stats bar**: `grid-cols-2` → `md:grid-cols-4`
- **Changes page**: Fixed 5-column grid (may overflow on small screens)
- **Node Profile**: Full width, scrollable
- **Ingest page**: Max-width `4xl` centered

Primary design target: Desktop viewport (1280px+).

---

## 6. Markdown Render Styles

Defined in `globals.css` under `.markdown-render`:

| Element | Style |
|---|---|
| `h1` | 1.5rem, bold, 1.5rem margin |
| `h2` | 1.25rem, semibold, border-bottom, padding-bottom |
| `h3` | 1.1rem, semibold, slightly dimmer text |
| `p` | 0.4rem margin, 1.6 line-height, `#b0b0c0` |
| `table` | Full width, collapsed borders, 0.85rem |
| `th` | `#16161f` background, `#8888a0` text |
| `td` | `0.4rem 0.75rem` padding, `#13131d` border-bottom |
| `blockquote` | Left border 3px amber, italic, `#111118` bg |
| `code` | `#16161f` bg, amber text, 0.85em |
| `strong` | `#e4e4ef`, semibold |
| `a` | `#3b82f6` blue, underlined |
