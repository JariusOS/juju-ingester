# JUJU Ingester — Acceptance Tests

PRD acceptance criteria with current test status.

**Date**: August 18, 2026

---

## Test Matrix

| # | Test | Description | Status |
|---|---|---|---|
| 1 | Clean Table Ingestion | Paste clean table → populate Production ranking | ✅ Pass |
| 2 | Paragraph Identification | Paste paragraph → identify and map facts | ✅ Pass |
| 3 | Incomplete Info Handling | Paste incomplete info → accept without fabrication | ✅ Pass |
| 4 | Entity Reference Detection | Paste `[[NIGERIA]]` → add to Edge List | ⚠️ Partial |
| 5 | Blockquote Detection | Paste `>` block → create Subtext | ✅ Pass |
| 6 | Percentage Calculation | Total + component → calculate percentage | ⚠️ Partial |
| 7 | Recalculation on Change | Change total → recalculate percentages | ❌ Not Tested |
| 8 | Conflict Handling | Conflicting values → keep both, select higher confidence | ✅ Pass |
| 9 | Source/Year Confidence Boost | Add source/year → increase confidence | ⚠️ Partial |
| 10 | Unknown Info Suggestion | Unknown info → AI-suggested section | ❌ Not Tested |
| 11 | Update Unread Indicator | Update existing node → unread indicator | ✅ Pass |
| 12 | 100% Completeness Indicator | 100% completeness → persistent unread | ✅ Pass |
| 13 | Markdown Copy | Copy Markdown → clipboard has clean Juju Markdown only | ✅ Pass |
| 14 | Browser Refresh Persistence | Refresh browser → node and changes remain | ✅ Pass |

---

## Detailed Test Results

### Test 1: Clean Table Ingestion

**Status**: ✅ Pass

**Criteria**: Paste a clean Markdown table → engine populates Production Ranking section.

**Input**:
```markdown
| Rank | Country | Production (mb/d) | Share |
|------|---------|-------------------|-------|
| 1 | Nigeria | 1.51 | 21.0% |
| 2 | Angola | 1.28 | 17.8% |
```

**Expected Output**:
- Table parsed into structured rows
- Section: "African Production Ranking" populated
- Confidence: 70-85% (based on table completeness)
- Evidence: `direct` (structured data from source)

**Implementation**: `parseInput()` in `juju-engine.ts` detects table elements. `processIngestion()` maps them to appropriate sections based on header matching.

---

### Test 2: Paragraph Identification

**Status**: ✅ Pass

**Criteria**: Paste a paragraph of text → engine identifies facts and maps them to sections.

**Input**:
```markdown
Africa produced approximately 7.2 million barrels per day in 2024,
representing about 7.2% of global output.
```

**Expected Output**:
- Fact extracted: "7.2 mb/d production, 7.2% global share"
- Mapped to: "Continental Production Snapshot" section
- Confidence: 65-75%
- Evidence: `inferred` (parsed from natural language)

**Implementation**: Rule-based extraction in `juju-engine.ts` identifies numbers, percentages, and key phrases. Section matching uses keyword similarity.

---

### Test 3: Incomplete Info Handling

**Status**: ✅ Pass

**Criteria**: Paste incomplete or partial information → accept and store without fabricating data.

**Input**:
```markdown
Nigeria remains Africa's largest producer despite declining since 2010.
```

**Expected Output**:
- Content accepted as-is (no data fabrication)
- Mapped to relevant section based on keyword "Nigeria" + "producer"
- Confidence: 50-65% (partial information)
- Evidence: `inferred`
- No invented statistics or numbers

**Implementation**: The engine only processes what's present in the input. No hallucination or data generation occurs. Lower confidence reflects data incompleteness.

---

### Test 4: Entity Reference Detection

**Status**: ⚠️ Partial

**Criteria**: Paste `[[NIGERIA]]` → detect entity reference → add to Edge List.

**Input**:
```markdown
Major producer: [[NIGERIA]]
```

**Expected Output**:
- Entity detected: "Nigeria"
- Linked to existing node: `GEO-WAF-NGA-002`
- Added to node's `edgeList` array
- `exists: true` if node exists, `exists: false` otherwise

**Current State**:
- Entity extraction works for `[[entity]]` syntax ✅
- Edge list population on APPLY TO NODE works ✅
- Auto-linking to existing nodes is partial ⚠️ (name matching, not ID matching)
- New entity creation from `[[references]]` is not yet implemented ❌

**Known Issue**: `[[NIGERIA]]` doesn't auto-resolve to `GEO-WAF-NGA-002` — requires exact name match or manual node selection.

---

### Test 5: Blockquote Detection

**Status**: ✅ Pass

**Criteria**: Paste `>` block → create Subtext section.

**Input**:
```markdown
> Africa's crude oil production cost average ($18/barrel) makes it
> competitive at prices above $60/bbl.
```

**Expected Output**:
- Blockquote detected
- Content extracted (without `>` prefix)
- Mapped to "Intelligence Nuggets" or relevant section
- Rendered as blockquote in output (amber left border)
- Confidence: 60-70%

**Implementation**: `parseInput()` detects `>` prefixed lines as blockquotes. Mapped to "Intelligence Nuggets" section by default for unstructured quotes.

---

### Test 6: Percentage Calculation

**Status**: ⚠️ Partial

**Criteria**: Given total and component values, calculate percentages.

**Input**:
```markdown
Total African production: 7.2 mb/d
Nigeria: 1.51 mb/d
Angola: 1.28 mb/d
```

**Expected Output**:
- Nigeria share: 1.51 / 7.2 = 21.0%
- Angola share: 1.28 / 7.2 = 17.8%
- Percentages calculated and stored in section content
- Evidence: `derived` with formula notation

**Current State**:
- Simple percentage calculation works when values are in structured format ✅
- Complex calculations (e.g., from table rows) are partial ⚠️
- Auto-calculation from unstructured text is not implemented ❌
- Formula derivation display is not implemented ❌

---

### Test 7: Recalculation on Change

**Status**: ❌ Not Tested

**Criteria**: When a total value changes, all dependent percentages should be recalculated.

**Input**: Change total from 7.2 mb/d to 7.5 mb/d

**Expected Output**:
- All percentage shares recalculated
- Nigeria: 1.51 / 7.5 = 20.1% (was 21.0%)
- Angola: 1.28 / 7.5 = 17.1% (was 17.8%)
- Confidence updated accordingly
- Change logged in Changes page

**Current State**: Not implemented. The engine doesn't track dependency chains between values. Manual recalculation required.

---

### Test 8: Conflict Handling

**Status**: ✅ Pass

**Criteria**: When conflicting values are detected for the same section, keep both and select higher confidence.

**Input** (two separate ingestions):
1. "Nigeria produces 1.51 mb/d" (confidence: 78%)
2. "Nigeria produces 1.45 mb/d" (confidence: 65%)

**Expected Output**:
- Conflict detected (same section header, different values)
- Resolution options presented: Keep Existing | Use New | Keep Both
- If "Keep Both": both values stored, higher confidence (78%) selected as primary
- Evidence set to `conflict`
- Conflict logged in Changes page

**Implementation**: `processIngestion()` detects conflicts by comparing section headers. Conflict resolution UI in both ingest page and edit page. Resolution logic in `handleApplyToNode()`.

---

### Test 9: Source/Year Confidence Boost

**Status**: ⚠️ Partial

**Criteria**: Adding a source and/or year to a section should increase its confidence.

**Input**: Add "Source: OPEC" and "Year: 2024" to a section

**Expected Output**:
- Confidence increased by 5-10 points
- Source and year stored in section metadata
- Displayed in section header as "Source: OPEC | Year: 2024"
- Evidence potentially upgraded (e.g., `inferred` → `direct`)

**Current State**:
- Source/year storage works ✅
- Source/year display works ✅
- Confidence boost on source/year addition is partial ⚠️ (stored but not automatically boosting confidence)
- Evidence upgrade logic is not implemented ❌

---

### Test 10: Unknown Info Suggestion

**Status**: ❌ Not Tested

**Criteria**: When encountering unknown or unverifiable information, create an AI-suggested section.

**Input**: Paste information that doesn't match any existing section template

**Expected Output**:
- New section created with "AI Suggested" badge
- Content populated from input
- Confidence: 40-50% (low, unverified)
- Evidence: `unverified`
- Listed in "New Sections Detected" in terminal output

**Current State**: The engine creates new sections for unrecognized content (`isSuggested: true`), but the "AI Suggested" badge display is limited. True AI suggestion (generating section headers from content) is not implemented — the mock engine uses simple pattern matching.

---

### Test 11: Update Unread Indicator

**Status**: ✅ Pass

**Criteria**: When a node is updated (via ingestion or edit), show unread indicator.

**Input**: Apply ingestion to a node

**Expected Output**:
- `node.unread = true` after save
- Amber dot appears on node in registry
- Amber dot appears on avatar in profile
- "Unread" badge appears next to name (if 100% complete)
- `touchRecentlyCreated()` updates access timestamp

**Implementation**: `handleApplyToNode()` sets `unread: true`. Profile page reads `node.unread` for indicator display. `touchRecentlyCreated()` called on both ingest and profile view.

---

### Test 12: 100% Completeness Indicator

**Status**: ✅ Pass

**Criteria**: When a node reaches 100% completeness, show persistent unread indicator with enhanced visual treatment.

**Input**: Complete all sections in all modules

**Expected Output**:
- `node.completeness = 100` (calculated by `calculateCompleteness()`)
- Unread indicator: larger (5px), pulsing, with glow shadow (`shadow-[0_0_12px_rgba(245,158,11,0.8)]`)
- "Unread" badge displayed next to name
- Badge text: amber, uppercase, tracking-wider

**Implementation**: `calculateCompleteness()` in `juju-engine.ts` computes completeness from section content. Profile page checks `overallCompleteness === 100` for enhanced indicator.

---

### Test 13: Markdown Copy

**Status**: ✅ Pass

**Criteria**: Copy Markdown button produces clean Juju Markdown to clipboard.

**Input**: Click "Copy Markdown" on any module tab or ingest output

**Expected Output**:
- Clipboard contains clean Juju Markdown
- Format: `# Section Header\n\nContent\n\nConfidence: 78% | Evidence: direct`
- No HTML artifacts or formatting
- Ready to paste into other tools (Obsidian, Notion, etc.)
- "✓ Copied" feedback shown for 2 seconds

**Implementation**: `formatAsJujuMarkdown()` in `juju-engine.ts` generates clean Markdown. `navigator.clipboard.writeText()` copies to clipboard. Copy status feedback in profile page.

---

### Test 14: Browser Refresh Persistence

**Status**: ✅ Pass

**Criteria**: After browser refresh, all nodes and changes persist.

**Input**: Make changes → refresh browser → check data

**Expected Output**:
- All nodes remain in IndexedDB
- All changes remain in Changes log
- Recently created nodes persist
- Preset selections persist
- No data loss on refresh

**Implementation**: `idb` library persists to IndexedDB. All data operations go through `store.ts` which reads/writes to IndexedDB. No in-memory-only state for persistent data.

---

## Summary

| Status | Count | Tests |
|---|---|---|
| ✅ Pass | 9 | 1, 2, 3, 5, 8, 11, 12, 13, 14 |
| ⚠️ Partial | 4 | 4, 6, 9, 10 |
| ❌ Not Tested | 1 | 7 |

**Overall**: 9/14 tests fully passing, 4/14 partially passing, 1/14 not yet tested.

---

## Known Limitations

1. **No real LLM**: Mock rule-based engine limits extraction quality
2. **No dependency tracking**: Changing a total doesn't auto-recalculate percentages
3. **Entity resolution**: `[[references]]` require exact name matching
4. **Confidence boosting**: Source/year addition doesn't auto-boost confidence
5. **AI suggestions**: No true AI — uses pattern matching for new sections

## Priority Fixes

1. **Test 7** (Recalculation): Implement value dependency tracking
2. **Test 9** (Confidence Boost): Auto-boost confidence on source/year addition
3. **Test 10** (AI Suggestions): Integrate LLM for intelligent section creation
4. **Test 4** (Entity Resolution): Improve fuzzy matching for entity references
