# JUJU Platform — Tomorrow's Plan (Aug 20, 2026)

## Current State Recap

### What's Built & Working
- **Juju Ingester** (GitHub: JariusOS/juju-ingester) — Full MVP, 41 files, commit `4646134`
- **JUJU IFA** (GitHub: JariusOS/juju-ifa) — v0.1, 9 source files, 1,335 lines, commit `32cfb1d`
- **Neo4j 5.26** — Docker container running (`juju-ifa-neo4j`), credentials `neo4j/jujuifa2026`
- **Graph**: 162 nodes (100 ComNode + 62 GeoNode), 61 relationships (12 PRODUCES + 7 EXPORTS + 6 IMPORTS + 36 ADJACENT_TO)
- **4 API endpoints** all returning 200: health, stats, nodes, node, search, graph
- **Dashboard** with stats cards + top commodities + top countries
- **Node Registry** with search/filter across 162 nodes
- **Node Profile** with HOME/CONNECTIONS/INFO tabs
- **Graph Explorer** with canvas force-directed layout (80 nodes)

### Known Bugs to Fix First
1. **Dashboard sorts alphabetically**, not by rank/weight — `ORDER BY n.name` in API should be `ORDER BY n.weight DESC`
2. **Graph explorer incomplete edges** — edges reference nodes outside the 80-node limit, causing silent skips
3. **Stats endpoint is N+1** — runs separate queries per label/type (slow at scale)
4. **No error handling** — fetch failures silently show empty pages
5. **No active nav state** — current page not highlighted
6. **Hardcoded credentials** — Neo4j password in source code
7. **POST endpoint accepts arbitrary Cypher** — security risk, needs auth or removal

---

## Session 1: Bug Fixes + Polish (1.5 hours)

### Task 1.1: Fix Node Ordering (10 min)
- `src/app/api/neo4j/route.ts` — change `nodes` action to `ORDER BY n.weight DESC` (default) or `ORDER BY n.name` when sort param given
- This makes the dashboard "Top Commodities" actually show top by weight

### Task 1.2: Fix Graph Explorer Edge Completeness (15 min)
- `src/app/explore/page.tsx` — build nodeMap from returned edges' source/target IDs too, not just the 80 fetched nodes
- Or: expand the graph query to include 1-hop neighbors of the top-80 nodes

### Task 1.3: Fix Stats N+1 Query (10 min)
- `src/app/api/neo4j/route.ts` — replace the loop with a single Cypher query that groups by label:
  ```cypher
  MATCH (n) RETURN labels(n) AS label, count(n) AS count ORDER BY count DESC
  ```
  Same for relationship types.

### Task 1.4: Add Error States (15 min)
- Dashboard: show error message when API fails (not just skeleton forever)
- Node Registry: add `.catch()` and error state
- Node Profile: show "Node not found" properly

### Task 1.5: Add Active Nav Highlighting (10 min)
- `src/app/layout.tsx` — use `usePathname()` to detect current route, highlight active nav link with amber underline

### Task 1.6: Security Quick Fixes (15 min)
- Remove POST endpoint (arbitrary Cypher execution) or add a basic auth check
- Move Neo4j credentials to `process.env` only (no hardcoded fallback in production)
- Add `.env.local` with credentials

### Task 1.7: Build & Verify (15 min)
- Run `npm run build` — zero TS errors
- Push to GitHub

---

## Session 2: Enrich Graph Data (2 hours)

### Task 2.1: Seed BizNodes — Top 50 Companies (45 min)
Create `scripts/seed-biznodes.js` with ~50 business entities across sectors:
- **Oil & Gas** (~15): Dangote Group, NNPC, Sonatrach, TotalEnergies Africa, Shell Nigeria, Eni Africa, ExxonMobil Africa, Chevron Africa, CNPC Africa, Qatar Energy Africa, SAPEM, Oando, Seplat, Tullow Oil, Kosmos Energy
- **Mining** (~10): Glencore Africa, Rio Tinto Africa, Anglo American, De Beers, Barrick Gold, Newmont Africa, China Molybdenum, Ivanhoe Mines, African Rainbow Minerals, EQUINOR
- **Agriculture** (~8): Olam International, Cargill Africa, Barry Callebaut, Société Africaine de Cacao, Touton, EBROS Group, Presco Plc, Export Trading Group
- **Infrastructure/Logistics** (~7): DP World Africa, Bolloré Africa Logistics, Maersk Africa, MSC Africa, Imperial Logistics, Aramex Africa, DHL Africa
- **Financial** (~5): Standard Bank Africa, Ecobank, Absa Africa, Rand Merchant Bank, Africa Finance Corporation
- **Telecom** (~5): MTN Group, Airtel Africa, Safaricom, Vodacom, MainOne

Each with: id (`BIZ-SECTOR-NNN`), name, type (NOC/IOC/Independent/Trader/Logistics/Financial/Telecom), country, sector, revenue, employees, weight, confidence, description, fingerprint

### Task 2.2: Seed EventNodes — Top 25 Events (30 min)
Create `scripts/seed-events.js` with historical events:
- Pipeline attacks, production disruptions, policy changes
- Examples: Niger Delta Pipeline Attacks (2016-2024), OPEC+ Cuts 2022, Libya Civil War Production Impact, DRC Mining Reform 2018, Nigeria PIA 2021, Mozambique LNG Suspension 2021, etc.

Each with: id (`EVT-CCC-NNN`), name, type (Security/Regulatory/Market/Environmental), date, impact, affectedCommodities, affectedCountries, weight, confidence

### Task 2.3: Connect BizNodes to ComNodes (30 min)
- PRODUCES/EXTRACTS: Oil companies → Crude Oil, Mining companies → their metals
- PROCESSES: Refineries → refined products
- EXPORTS: Trading houses → commodities they trade

### Task 2.4: Connect BizNodes to GeoNodes (15 min)
- OPERATES_IN: Companies → countries they operate in
- HEADQUARTERED_IN: Companies → HQ country

### Task 2.5: Verify Full Graph (15 min)
- Target: ~240 nodes, ~300+ relationships
- Run seed scripts, verify with Cypher queries
- Update dashboard to show new counts
- Push to GitHub

---

## Session 3: Origins Module (2 hours)

### Task 3.1: Create Origins API Endpoint (30 min)
- New API action: `?action=origins&id=COM-ENE-OIL-001`
- Returns: commodity + its producers, exporters, importers + production stats
- HHI concentration index calculation
- Country rankings for that commodity

### Task 3.2: Build Origins Page Component (45 min)
- New page: `/nodes/[id]/origins` or as a tab in node profile
- Sections per the PRD spec:
  - Continental Production Snapshot (total African production, share of global)
  - African Production Ranking (table with country, volume, share, YoY)
  - Concentration index (HHI)
  - Core Production Belts (regions)
  - Production Drivers & Constraints
  - Country Deepdives (top 3-5 producers expanded)
  - Intelligence Nuggets (key insights)
  - Origin SubNodes (connected infrastructure)

### Task 3.3: Populate Crude Oil Origins Data (30 min)
- Nigeria: 1.51 mb/d, 21% of African total
- Libya: 1.18 mb/d, 16.4%
- Angola: 1.28 mb/d, 17.8%
- Algeria: 1.05 mb/d, 14.6%
- Egypt: 0.63 mb/d, 8.8%
- Plus: Ghana, Gabon, Eq. Guinea, Rep. Congo, S. Sudan
- Export flows: China 1.25M, India 0.75M, Europe (NL 0.52M, France 0.36M, USA 0.31M)
- HHI index, concentration analysis

### Task 3.4: Populate Copper Origins Data (15 min)
- DRC: 75% of African output
- Zambia: 24.3%
- Top 3 = 99.3% concentration

### Task 3.5: Push to GitHub (10 min)

---

## Session 4: Mobile comNODE Foundation (1.5 hours)

### Task 4.1: Create Mobile Layout (30 min)
- New route: `/mobile/[id]` or `/m/[id]`
- Viewport meta for 390-420px
- Dark theme per spec: bg #07111D, cards #101F30
- 5-tab bottom nav: HOME → MASTER → ORIGIN → DNA → INFO

### Task 4.2: Build HOME Tab (20 min)
- Commodity name, rank, class
- Price, export value, YoY growth
- Confidence pulse dot
- Quick stats grid

### Task 4.3: Build MASTER Tab (20 min)
- Node Master data: all properties in structured grid
- Fingerprint text
- Tags as chips

### Task 4.4: Build ORIGIN Tab (20 min)
- Links to Origins data
- Top 5 producers mini-table
- Production snapshot

### Task 4.5: Build DNA & INFO Tabs (20 min)
- DNA: commodity fingerprint, classification tree
- INFO: metadata, HS code, confidence, source

---

## Session 5: Integration + Polish (1 hour)

### Task 5.1: Ingester → IFA Export Pipeline (30 min)
- Ingester export button: exports IndexedDB nodes as Neo4j-compatible JSON
- IFA import endpoint: `POST /api/neo4j/import` accepts node array, creates in Neo4j
- Test: export from Ingester, import to IFA, verify in graph

### Task 5.2: Search Integration (15 min)
- Add search bar to nav bar (uses existing `?action=search&q=`)
- Dropdown results with node type badges
- Click → navigate to node profile

### Task 5.3: Final Build + Push (15 min)
- `npm run build` in both projects
- Push everything to GitHub
- Tag release: `git tag v0.2.0`

---

## Priority Order (If Time Runs Short)

```
CRITICAL (must do):
  1.1 Fix node ordering (dashboard shows correct "top" items)
  1.2 Fix graph edge completeness
  2.1 Seed BizNodes (makes the graph meaningful)
  2.3 Connect BizNodes to graph
  3.1 Origins API
  3.3 Crude Oil Origins data

HIGH (should do):
  1.3 Fix stats N+1
  1.4 Error states
  1.5 Active nav
  2.2 Seed EventNodes
  3.2 Origins page component
  5.2 Search in nav

MEDIUM (nice to have):
  1.6 Security fixes
  4.x Mobile comNODE
  5.1 Ingester → IFA pipeline

LOW (future):
  Data refresh / SWR
  Responsive design
  404 / error boundaries
  Donut charts (CSS exists, no component)
```

---

## Key Commands for Tomorrow

```bash
# Start Neo4j (if not running)
docker start juju-ifa-neo4j

# Start IFA dev server
cd "C:\Users\Elprof\Documents\Default Project\juju-ifa"
npm run dev

# Run seed scripts
node scripts/seed-biznodes.js
node scripts/seed-events.js

# Build check
npm run build

# Git push
git add -A && git commit -m "description" && git push
```

---

## Architecture Decisions Made
1. **Neo4j over Postgres** — graph relationships are the core value
2. **Docker Neo4j** over Desktop — automated, reproducible
3. **Single API route** `/api/neo4j` with action param — simple, extensible
4. **Client-side rendering** for dashboard — dynamic data, no SSR needed
5. **Canvas force-directed** for graph — no heavy D3 dependency, custom physics
6. **No auth for MVP** — local-only, add later for production
7. **Origins as separate page/tab** — per commodity, not a separate module

---

## Open Questions to Discuss
1. Do we want the mobile comNODE as a separate `/m/` route or a responsive layout on existing pages?
2. Should BizNodes have their own profile page or be shown within connected commodity profiles?
3. Do we seed all 100 commodities with Origins data or just the top 10?
4. When do we start ISR (consumer interface) — after IFA is solid?
5. Should the graph explorer support centering on a specific node (like clicking a node on dashboard → opens graph centered on it)?
