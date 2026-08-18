# JUJU — Mobile comNODE Intelligence Specification

## 1. Purpose

Reproduce the mobile comNODE interface as a **production-quality intelligence interface** — dense, structured commodity intelligence that puts critical data at the user's fingertips without compromise.

This is NOT a simplified mobile wrapper. It is a **first-class intelligence surface** designed for how commodity professionals actually consume data on mobile: fast, scannable, actionable.

---

## 2. Primary Viewport

| Property | Value |
|---|---|
| **Target Width** | 390-420px (iPhone 14/15/16 Pro) |
| **Target Height** | 850-920px (portrait, excluding browser chrome) |
| **Orientation** | Portrait only |
| **Scroll** | Vertical, single-column |

---

## 3. Design Principle

**Dense, structured commodity intelligence.**

Every pixel carries data. No decorative whitespace. No marketing fluff. The interface should feel like a Bloomberg terminal compressed into a phone — professional, information-rich, instantly scannable.

---

## 4. Global Design System

### 4.1 Visual Character

- Dark mode exclusively
- High contrast text on dark backgrounds
- Subtle borders for visual separation (not heavy dividers)
- Monospace data values for scannability
- Colored accents for status and hierarchy
- Minimal animation — only meaningful transitions

### 4.2 Page Canvas

```
Background: #07111D (deepest navy)
Surface:    #0A1623 (slightly lighter)
Card:       #101F30 (card backgrounds)
Card Alt:   #132437 (alternate cards)
Border:     rgba(255,255,255,0.06) (subtle separators)
```

### 4.3 Typography

| Element | Font | Size | Weight | Color |
|---|---|---|---|---|
| Page title | Sans-serif | 20px | 700 | `#F1F5F9` |
| Section header | Sans-serif | 13px | 600 | `#F1F5F9` |
| Data value | Monospace | 16-20px | 700 | `#F1F5F9` |
| Data label | Sans-serif | 11px | 500 | `#AAB7C6` |
| Body text | Sans-serif | 13px | 400 | `#D5DCE5` |
| Caption | Sans-serif | 11px | 400 | `#8191A4` |
| Badge | Sans-serif | 10px | 600 | Context-dependent |

### 4.4 Accent System

| Accent | Color | Usage |
|---|---|---|
| Primary | `#F59E0B` (amber) | JUJU brand, primary actions, rank indicators |
| Success | `#10B981` (emerald) | Positive metrics, verified status |
| Warning | `#F59E0B` (amber) | Attention needed, moderate confidence |
| Danger | `#EF4444` (red) | Negative metrics, low confidence |
| Info | `#3B82F6` (blue) | Links, informational elements |
| Muted | `#8191A4` | Secondary information |

---

## 5. Page Sections

### Section 1: Global Header

| Property | Value |
|---|---|
| Height | 60px |
| Background | `#0A1623` |
| Border-bottom | `1px rgba(255,255,255,0.06)` |
| Position | Fixed top |

**Layout:**
```
┌──────────────────────────────────────────┐
│ [☰]  JUJU  ▾    Crude Oil > Home   [⋯] │
└──────────────────────────────────────────┘
```

**Components:**
- **Hamburger menu** (left): Opens sidebar navigation
- **JUJU logo** (center-left): Amber `#F59E0B`, bold, 14px
- **Dropdown chevron**: After "JUJU", opens commodity switcher
- **Breadcrumb** (center-right): `Crude Oil > Home` — tap segments to navigate
- **Overflow menu** (right): `⋯` — additional actions (Share, Export, Settings)

**Interactions:**
- Hamburger: slide-in sidebar from left
- JUJU ▾: dropdown with recent commodities
- Breadcrumb segments: tap to navigate back
- Overflow: bottom sheet with options

---

### Section 2: Commodity Hero

| Property | Value |
|---|---|
| Height | 270-285px |
| Background | Gradient card (`#101F30` base) |
| Border-radius | 16px |
| Margin | 16px horizontal |

**Layout:**
```
┌──────────────────────────────────────────┐
│ [Commodity Image / Icon]                 │
│                                          │
│ CRUDE OIL                                │
│ #1 Africa Energy                         │
│ [[COM-ENE-OIL-001]]                     │
│                                          │
│ #EnergyCommodity  #top5com              │
│                                          │
│ $80/Bbl    7.2mb/d    17.5%            │
│ Price      Production  Africa Share      │
│                                          │
│ ❤ 1.2K followers                        │
└──────────────────────────────────────────┘
```

**Components:**
1. **Commodity image/icon**: 64×64, rounded, left-aligned
2. **Title**: "CRUDE OIL", 20px bold, `#F1F5F9`
3. **Rank + Category**: "#1 Africa Energy", 13px, `#AAB7C6`
4. **Node ID**: `[[COM-ENE-OIL-001]]`, 11px monospace, `#8191A4`
5. **Tags**: Horizontal scrollable chip row
6. **Key metrics row**: 3 metrics in a row
   - Price: `$80/Bbl`, 16px mono bold, `#F1F5F9`
   - Production: `7.2mb/d`, 16px mono bold
   - Share: `17.5%`, 16px mono bold
7. **Followers**: Heart icon + count, 13px, `#8191A4`

**Interactions:**
- Image: tap to expand full-screen
- Tags: tap to filter related nodes
- Metrics: tap for detail tooltip
- Followers: tap to see follower list

---

### Section 3: Summary Card Row

| Property | Value |
|---|---|
| Layout | 3-column horizontal row |
| Card height | 72px |
| Card background | `#132437` |
| Card border | `1px rgba(255,255,255,0.06)` |
| Card border-radius | 12px |
| Gap | 8px |

**Layout:**
```
┌─────────┐ ┌─────────┐ ┌─────────┐
│Reserves │ │ Exports │ │  Node   │
│ 125.3B  │ │  $220B  │ │ Health  │
│ bbl     │ │ /year   │ │  ████░  │
└─────────┘ └─────────┘ └─────────┘
```

**Card 1: Reserves**
- Label: "Reserves", 11px, `#AAB7C6`
- Value: "125.3B", 20px mono bold, `#F1F5F9`
- Unit: "bbl", 11px, `#8191A4`

**Card 2: Exports**
- Label: "Exports", 11px, `#AAB7C6`
- Value: "$220B", 20px mono bold, `#F1F5F9`
- Unit: "/year", 11px, `#8191A4`

**Card 3: Node Health**
- Label: "Node Health", 11px, `#AAB7C6`
- Value: Progress bar (colored by completeness)
- Percentage: 85%, 11px, `#8191A4`

**Interactions:**
- Tap any card: expand to full detail view
- Node Health: shows completeness breakdown

---

### Section 4: Module Navigation

| Property | Value |
|---|---|
| Height | 44px |
| Background | `#0A1623` |
| Border-bottom | `1px rgba(255,255,255,0.06)` |
| Position | Sticky below header |

**Layout:**
```
┌──────────────────────────────────────────┐
│ HOME │ MASTER │ ORIGIN │ DNA │ INFO     │
└──────────────────────────────────────────┘
```

**Tabs:**
1. **HOME** — Overview dashboard (default)
2. **MASTER** — Node Master data
3. **ORIGIN** — Origins module (production, trade)
4. **DNA** — Node DNA (characteristics, metrics)
5. **INFO** — Metadata, tags, relationships

**Active state:**
- Text color: `#F59E0B`
- Bottom border: 2px solid `#F59E0B`
- Background: transparent

**Inactive state:**
- Text color: `#8191A4`
- Bottom border: none
- Hover: text `#D5DCE5`

**Interactions:**
- Tap tab: switch content below
- Swipe left/right: navigate between tabs
- Active tab indicator slides smoothly

---

### Section 5: Node Fingerprint + Status Panel

| Property | Value |
|---|---|
| Background | `#101F30` |
| Border-radius | 12px |
| Padding | 16px |

**Layout:**
```
┌──────────────────────────────────────────┐
│ NODE FINGERPRINT                         │
│                                          │
│ The primary global energy commodity,     │
│ extracted via onshore and offshore       │
│ drilling to fuel transport, power, and   │
│ petrochemicals.                          │
│                                          │
│ ┌──────────┬──────────┬──────────┐      │
│ │Status    │Confidence│Weight    │      │
│ │● High    │ 78%      │ 10/10    │      │
│ └──────────┴──────────┴──────────┘      │
└──────────────────────────────────────────┘
```

**Components:**
- Section header: "NODE FINGERPRINT", 11px uppercase, `#8191A4`
- Fingerprint text: 13px body, `#D5DCE5`
- Status panel: 3-column grid
  - Status: colored dot + label
  - Confidence: percentage with color
  - Weight: X/10

---

### Section 6: Reference Price

| Property | Value |
|---|---|
| Background | `#101F30` |
| Border-radius | 12px |
| Padding | 16px |

**Layout:**
```
┌──────────────────────────────────────────┐
│ REFERENCE PRICE                          │
│                                          │
│ $80/Bbl                    +3.2% YoY    │
│ Brent Average (2024)                    │
│                                          │
│ [Sparkline chart — 12 months]           │
└──────────────────────────────────────────┘
```

**Components:**
- Price: 24px mono bold, `#F1F5F9`
- Unit: 13px, `#8191A4`
- Change: 13px mono, green (`+3.2%`) or red (`-X%`)
- Label: 11px, `#8191A4`
- Sparkline: mini line chart, 12 data points

**Interactions:**
- Tap price: toggle between USD and local currency
- Tap chart: expand to full price history

---

### Section 7: Production Highlight

| Property | Value |
|---|---|
| Background | `#101F30` |
| Border-radius | 12px |
| Padding | 16px |

**Layout:**
```
┌──────────────────────────────────────────┐
│ PRODUCTION HIGHLIGHT                     │
│                                          │
│ ┌──────────────┐ ┌──────────────┐       │
│ │  Donut 1     │ │  Donut 2     │       │
│ │  Top 3 = 59% │ │  Top 6 = 86% │       │
│ │              │ │              │       │
│ │ Nigeria      │ │ + Algeria    │       │
│ │ Libya        │ │ + Egypt      │       │
│ │ Angola       │ │ + Congo      │       │
│ └──────────────┘ └──────────────┘       │
└──────────────────────────────────────────┘
```

**Chart 1: Top 3 Producers**
- Donut chart: 59% filled
- Center: "59%", 16px mono bold, `#F1F5F9`
- Legend: Nigeria 🇳🇬, Libya 🇱🇾, Angola 🇦🇴
- Colors: `#F59E0B` (filled), `#1E293B` (unfilled)

**Chart 2: Top 6 Producers**
- Donut chart: 86% filled
- Center: "86%", 16px mono bold, `#F1F5F9`
- Legend: Above 4 + Algeria 🇩🇿, Egypt 🇪🇬, Congo 🇨🇬
- Colors: `#F59E0B` (filled), `#1E293B` (unfilled)

**Data Values (EXACT):**
- Top 3: Nigeria, Libya, Angola → **~59%**
- Top 6: + Algeria, Egypt, Congo → **~86%**

---

### Section 8: Trade Highlights

| Property | Value |
|---|---|
| Background | `#101F30` |
| Border-radius | 12px |
| Padding | 16px |

**Layout:**
```
┌──────────────────────────────────────────┐
│ TRADE HIGHLIGHTS                         │
│                                          │
│ TOP 5 EXPORTERS (mb/d)                  │
│ Nigeria    ████████████████  1.38M       │
│ Libya      ██████████████    1.12M       │
│ Angola     ████████████      1.01M       │
│ Algeria    ██████            0.52M       │
│ Egypt      █                 0.10M       │
│                                          │
│ TOP 5 IMPORTERS (mb/d)                  │
│ China      ████████████████  1.25M       │
│ India      ██████████        0.75M       │
│ Netherlands ███████         0.52M       │
│ France     █████             0.36M       │
│ USA        ████              0.31M       │
└──────────────────────────────────────────┘
```

**Chart 1: Top 5 Exporters**
- Horizontal bar chart
- Bar color: `#F59E0B` (amber)
- Country name: 13px, `#D5DCE5`
- Value: 11px mono, `#AAB7C6`

**Chart 2: Top 5 Importers**
- Horizontal bar chart
- Bar color: `#3B82F6` (blue)
- Country name: 13px, `#D5DCE5`
- Value: 11px mono, `#AAB7C6`

**Data Values (EXACT):**

Top 5 Exporters:
| Country | Volume (mb/d) |
|---|---|
| Nigeria | ~1.38M |
| Libya | ~1.12M |
| Angola | ~1.01M |
| Algeria | ~0.52M |
| Egypt | ~0.10M |

Top 5 Importers:
| Country | Volume (mb/d) |
|---|---|
| China | ~1.25M |
| India | ~0.75M |
| Netherlands | ~0.52M |
| France | ~0.36M |
| USA | ~0.31M |

---

### Section 9: Connected Entities

| Property | Value |
|---|---|
| Background | `#101F30` |
| Border-radius | 12px |
| Padding | 16px |

**Layout:**
```
┌──────────────────────────────────────────┐
│ CONNECTED ENTITIES                       │
│ 325 tracked                              │
│                                          │
│ 🇳🇬 Nigeria         ● exists    12     │
│ 🇱🇾 Libya           ● exists     8     │
│ 🇦🇴 Angola          ● exists     9     │
│ 🇩🇿 Algeria         ● exists     7     │
│ 🇪🇬 Egypt           ● exists     6     │
│ 🇨🇬 Congo           ● exists     4     │
│ Shell              ● exists     5     │
│ TotalEnergies      ● exists     4     │
│ ... (top 10 shown)                      │
│                                          │
│ [View Full Graph →]                     │
└──────────────────────────────────────────┘
```

**Components:**
- Header: "CONNECTED ENTITIES", 11px uppercase
- Count: "325 tracked", 13px, `#8191A4`
- Entity list: top 10, each row:
  - Country flag or company icon
  - Name: 13px, `#D5DCE5`
  - Status: "● exists" (emerald) or nothing
  - Relationship count: 11px mono, `#8191A4`
- "View Full Graph" link: `#F59E0B`, right-aligned

**Interactions:**
- Tap entity: navigate to entity profile
- "View Full Graph": opens IFA graph view
- Scroll: shows more entities (lazy load)

---

### Section 10: News & Events

| Property | Value |
|---|---|
| Background | `#101F30` |
| Border-radius | 12px |
| Padding | 16px |

**Layout:**
```
┌──────────────────────────────────────────┐
│ NEWS & EVENTS                           │
│                                          │
│ ─── ● ─── Pipeline attack in Niger      │
│      │    Delta disrupts 200K b/d       │
│      │    Mar 15, 2024                  │
│      │                                  │
│ ─── ● ─── OPEC+ agrees to extend       │
│      │    cuts through Q2 2024          │
│      │    Feb 28, 2024                  │
│      │                                  │
│ ─── ● ─── Dangote Refinery begins      │
│           phased commissioning          │
│           Jan 10, 2024                  │
└──────────────────────────────────────────┘
```

**Components:**
- Timeline visualization with left border line
- Each event:
  - Dot on timeline (colored by impact)
  - Headline: 13px semibold, `#F1F5F9`
  - Summary: 12px, `#AAB7C6`
  - Date: 11px, `#8191A4`

**Interactions:**
- Tap event: expand to full article
- Scroll: loads older events
- Pull-to-refresh: checks for new events

---

### Section 11: Personalised Intelligence

| Property | Value |
|---|---|
| Type | Floating action button (FAB) |
| Position | Bottom-right, 16px from edges |
| Size | 56×56px |
| Background | `#F59E0B` |
| Border-radius | 28px (full circle) |
| Shadow | `0 4px 12px rgba(245,158,11,0.3)` |
| Icon | `⚡` or lightbulb icon, 24px, `#07111D` |

**Interactions:**
- Tap: opens personalized intelligence panel (bottom sheet)
- Panel contains:
  - AI-generated insights for this commodity
  - Price predictions
  - Supply risk alerts
  - Custom watchlist alerts

---

## 6. Card System Specifications

### Standard Card

| Property | Value |
|---|---|
| Background | `#101F30` |
| Border | `1px solid rgba(255,255,255,0.06)` |
| Border-radius | 12px |
| Shadow | `0 2px 8px rgba(0,0,0,0.2)` |
| Padding | 16px |
| Margin-bottom | 12px |

### Accent Card

| Property | Value |
|---|---|
| Background | `#132437` |
| Border | `1px solid rgba(245,158,11,0.15)` |
| Border-radius | 12px |
| Padding | 16px |

### Compact Card

| Property | Value |
|---|---|
| Background | `#0A1623` |
| Border | `1px solid rgba(255,255,255,0.04)` |
| Border-radius | 8px |
| Padding | 12px |

---

## 7. Spacing Rules

| Context | Value |
|---|---|
| Page horizontal padding | 16px |
| Card internal padding | 16px |
| Section gap (vertical) | 12px |
| Card gap (horizontal) | 8px |
| Element gap (within card) | 6-8px |
| Header padding | 16px horizontal |
| Label to value gap | 4px |
| Row height (list items) | 44-48px |

---

## 8. Interaction Model

### Touch Targets

| Element | Minimum Size |
|---|---|
| Buttons | 44×44px |
| List items | 44px height |
| Tabs | 44px height |
| FAB | 56×56px |
| Icons | 24×24px (with padding) |

### Gestures

| Gesture | Action |
|---|---|
| Tap | Select / navigate |
| Long press | Context menu |
| Swipe left/right | Navigate tabs |
| Pull down | Refresh data |
| Pinch (on chart) | Zoom timeline |

### Loading States

| State | Behavior |
|---|---|
| Initial load | Skeleton screens matching card layout |
| Data refresh | Spinner in header |
| Lazy load | "Loading more..." at bottom |
| Error | Inline error card with retry button |

---

## 9. Critical Corrections

### Navigation Order

The correct tab order is:
```
HOME → MASTER → ORIGIN → DNA → INFO
```

NOT: HOME → DNA → MASTER → ORIGIN → INFO

### Data Values

These values are EXACT and must not be changed:

**Production (Top 3):**
- Nigeria: ~1.51 mb/d
- Libya: ~1.18 mb/d
- Angola: ~1.28 mb/d
- **Total Top 3: ~59%**

**Production (Top 6):**
- Above 3 + Algeria (~1.05), Egypt (~0.63), Congo (~0.27)
- **Total Top 6: ~86%**

**Exports (Top 5):**
- Nigeria: ~1.38M mb/d
- Libya: ~1.12M mb/d
- Angola: ~1.01M mb/d
- Algeria: ~0.52M mb/d
- Egypt: ~0.10M mb/d

**Imports (Top 5):**
- China: ~1.25M mb/d
- India: ~0.75M mb/d
- Netherlands: ~0.52M mb/d
- France: ~0.36M mb/d
- USA: ~0.31M mb/d

### Node IDs

| Node | Correct ID |
|---|---|
| Crude Oil | `COM-ENE-OIL-001` |
| Copper | `COM-MET-COP-002` |
| South Africa | `GEO-SAF-ZAF-001` |
| Nigeria | `GEO-WAF-NGA-002` |
| Egypt | `GEO-NAF-EGY-003` |

---

## 10. Complete Wireframe

```
┌────────────────────────────────────────┐
│ [☰]  JUJU  ▾    Crude Oil > Home  [⋯]│ ← 60px header
├────────────────────────────────────────┤
│ ┌────────────────────────────────────┐ │
│ │ [Image]                            │ │
│ │ CRUDE OIL                          │ │
│ │ #1 Africa Energy                   │ │
│ │ [[COM-ENE-OIL-001]]               │ │ ← 270-285px hero
│ │ #EnergyCommodity #top5com          │ │
│ │ $80/Bbl  7.2mb/d  17.5%          │ │
│ │ ❤ 1.2K followers                   │ │
│ └────────────────────────────────────┘ │
│ ┌──────┐ ┌──────┐ ┌──────┐           │
│ │Reserv│ │Export│ │Health│           │ ← 72px summary cards
│ │125.3B│ │$220B │ │████░ │           │
│ └──────┘ └──────┘ └──────┘           │
├────────────────────────────────────────┤
│ HOME │ MASTER │ ORIGIN │ DNA │ INFO  │ ← 44px module nav
├────────────────────────────────────────┤
│ ┌────────────────────────────────────┐ │
│ │ NODE FINGERPRINT                   │ │
│ │ The primary global energy...       │ │
│ │ ●High   78%    10/10              │ │ ← Fingerprint
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ REFERENCE PRICE                    │ │
│ │ $80/Bbl              +3.2% YoY   │ │ ← Price
│ │ [sparkline]                        │ │
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ PRODUCTION HIGHLIGHT               │ │
│ │ (donut 59%)  (donut 86%)          │ │ ← Donuts
│ │ Nigeria      +Algeria             │ │
│ │ Libya        +Egypt               │ │
│ │ Angola       +Congo               │ │
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ TRADE HIGHLIGHTS                   │ │
│ │ TOP 5 EXPORTERS:                   │ │
│ │ Nigeria  ████ 1.38M               │ │ ← Bar charts
│ │ Libya    ███  1.12M               │ │
│ │ Angola   ██   1.01M               │ │
│ │ TOP 5 IMPORTERS:                   │ │
│ │ China    ████ 1.25M               │ │
│ │ India    ███  0.75M               │ │
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ CONNECTED ENTITIES (325 tracked)   │ │
│ │ 🇳🇬 Nigeria     ● 12             │ │ ← Entity list
│ │ 🇱🇾 Libya       ●  8             │ │
│ │ [View Full Graph →]               │ │
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ NEWS & EVENTS                     │ │
│ │ ───● Pipeline attack...           │ │ ← Timeline
│ │ ───● OPEC+ extends cuts...        │ │
│ └────────────────────────────────────┘ │
│                              [⚡ FAB] │ ← Floating button
└────────────────────────────────────────┘
```

---

## 11. Core Implementation Principle

> **Every pixel carries data. No decorative whitespace. No marketing fluff.**
>
> The interface should feel like a Bloomberg terminal compressed into a phone —
> professional, information-rich, instantly scannable.

This is a **data-dense intelligence tool**, not a consumer social app. Every element must justify its presence by delivering actionable information to the user. If an element doesn't help the user make a faster, better decision about this commodity, it doesn't belong on the screen.
