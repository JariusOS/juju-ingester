# JUJU IFA — Vision & Roadmap

## What is IFA?

**IFA** (Intelligent Financial Architecture) is the pre-mapped ontology of Africa's export supply chain. It transforms the flat data stored in the Ingester into a rich, queryable knowledge graph that connects commodities, countries, businesses, and infrastructure into a unified intelligence layer.

IFA is the **graph brain** behind the JUJU platform — where the Ingester captures and structures individual data points, IFA maps the **relationships between them** to reveal the full picture of Africa's trade ecosystem.

---

## 1. Vision

### "Bloomberg Terminal for Ordinary People"

IFA's north star is building a **Bloomberg Terminal for ordinary people** — professional-grade commodity intelligence that is:

- **Accessible**: No financial terminal subscription required
- **Visual**: Graph-based exploration instead of raw spreadsheets
- **African-first**: Built on African data, for African stakeholders
- **Real-time**: Live data feeds + community intelligence
- **Actionable**: Not just data, but insights that drive decisions

### UX Inspiration

The consumer-facing IFA app draws UX inspiration from:

- **Dexscreener**: Real-time token/asset dashboards with clean data visualization, live charts, and alert systems
- **CoinGecko**: Structured asset profiles with market data, social metrics, and multi-source data aggregation
- **Bloomberg Terminal**: Dense, information-rich interfaces with nested data views and professional data density

### The Platform Stack

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   INGESTER   │ ──▶ │     IFA     │ ──▶ │     ISR     │ ──▶ │     OBI     │
│  (Capture)   │     │  (Graph)    │     │ (Consumer)  │     │  (Trust)    │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

| Layer | Role | Description |
|---|---|---|
| **Ingester** | Data Capture | Paste, structure, and validate commodity intelligence |
| **IFA** | Knowledge Graph | Map relationships between entities in Neo4j |
| **ISR** | Consumer Interface | Mobile + web app for end users to explore data |
| **OBI** | Trust Layer | On-chain verification, reputation, and provenance |

---

## 2. Tech Stack

### Core

| Technology | Version | Purpose |
|---|---|---|
| **Neo4j** | 5.x (Desktop) | Graph database for IFA |
| **Next.js** | 16.x | Frontend framework |
| **TypeScript** | 5.x | Type safety |

### Why Neo4j?

- Natural fit for relationship-heavy data (commodity → country → business → infrastructure)
- Cypher query language is intuitive for graph traversal
- Visual browser for debugging and exploration
- ACID compliance for data integrity
- Local Desktop = no cloud dependency for MVP

### Why Local Neo4j Desktop (not Cloud)?

- Zero hosting costs during development
- No internet dependency for core functionality
- Data sovereignty — all data stays on the user's machine
- Fast iteration — no network latency
- Can migrate to Neo4j Aura (cloud) later for production

---

## 3. Graph Schema Design

### Node Labels

#### GeoNode (Geographic Entity)

```cypher
CREATE (n:GeoNode {
  id: 'GEO-SAF-ZAF-001',
  name: 'South Africa',
  iso3: 'ZAF',
  region: 'Southern Africa',
  tier: 'Elite',
  exportValue: 116.7,
  globalShare: 17.8,
  tags: ['#OceanAccess', '#RiverAccess'],
  weight: 10,
  confidence: 80,
  createdAt: datetime(),
  updatedAt: datetime()
})
```

| Property | Type | Description |
|---|---|---|
| `id` | String | Unique identifier (GEO-XXX-XXX-NNN) |
| `name` | String | Country name |
| `iso3` | String | ISO 3166-1 alpha-3 |
| `region` | String | African sub-region |
| `tier` | String | Elite / Standard / Emerging |
| `exportValue` | Float | Total export value in billions USD |
| `globalShare` | Float | Percentage of global exports |
| `tags` | List | Geographic and access tags |
| `weight` | Integer | Importance weight (1-10) |
| `confidence` | Integer | Data confidence (0-100) |

#### ComNode (Commodity Entity)

```cypher
CREATE (n:ComNode {
  id: 'COM-ENE-OIL-001',
  name: 'Crude Oil',
  rank: 1,
  class: 'Energy',
  comtradeCode: 'HS 2709',
  exportValue: 220,
  globalShare: 17.5,
  price: 80,
  priceUnit: 'USD/barrel',
  tags: ['#EnergyCommodity', '#top5com'],
  weight: 10,
  confidence: 60,
  createdAt: datetime(),
  updatedAt: datetime()
})
```

| Property | Type | Description |
|---|---|---|
| `id` | String | Unique identifier (COM-XXX-XXX-NNN) |
| `name` | String | Commodity name |
| `rank` | Integer | Global significance rank (1-100) |
| `class` | String | Commodity class (Energy, Metals, etc.) |
| `comtradeCode` | String | HS trade code |
| `exportValue` | Float | Annual export value in billions USD |
| `globalShare` | Float | Percentage of global market |
| `price` | Float | Reference price |
| `priceUnit` | String | Price unit |
| `tags` | List | Classification tags |
| `weight` | Integer | Importance weight (1-10) |
| `confidence` | Integer | Data confidence (0-100) |

#### BizNode (Business Entity)

```cypher
CREATE (n:BizNode {
  id: 'BIZ-NGA-001',
  name: 'Dangote Group',
  type: 'NOC/IOC/Independent',
  country: 'Nigeria',
  sector: 'Oil & Gas',
  revenue: 15.2,
  employees: 30000,
  weight: 8,
  confidence: 70,
  createdAt: datetime(),
  updatedAt: datetime()
})
```

| Property | Type | Description |
|---|---|---|
| `id` | String | Unique identifier (BIZ-XXX-NNN) |
| `name` | String | Company name |
| `type` | String | NOC / IOC / Independent / Trader |
| `country` | String | Primary country of operation |
| `sector` | String | Business sector |
| `revenue` | Float | Annual revenue in billions USD |
| `employees` | Integer | Employee count |
| `weight` | Integer | Importance weight (1-10) |
| `confidence` | Integer | Data confidence (0-100) |

#### EventNode (Event / Incident)

```cypher
CREATE (n:EventNode {
  id: 'EVT-NGA-001',
  name: 'Niger Delta Pipeline Attack',
  type: 'Security/Regulatory/Market',
  date: date('2024-03-15'),
  impact: 'Production disruption of 200,000 b/d',
  affectedCommodities: ['Crude Oil'],
  affectedCountries: ['Nigeria'],
  weight: 6,
  confidence: 85,
  createdAt: datetime(),
  updatedAt: datetime()
})
```

### Edge Types

| Edge | From → To | Description |
|---|---|---|
| `CONTAINS` | GeoNode → GeoNode | Country contains region / region contains city |
| `PRODUCES` | GeoNode → ComNode | Country produces commodity |
| `EXPORTS_THROUGH` | GeoNode → GeoNode (via infra) | Trade route |
| `SOURCES_FROM` | ComNode → GeoNode | Commodity sourced from geography |
| `PROCESSES` | BizNode → ComNode | Company processes commodity |
| `TRANSPORTS` | BizNode → BizNode | Logistics relationship |
| `REGULATES` | GeoNode → BizNode | Government regulates company |
| `FINANCES` | BizNode → BizNode | Financial relationship |
| `ADJACENT_TO` | GeoNode → GeoNode | Geographic adjacency |

#### Edge Properties

```cypher
CREATE (a)-[:PRODUCES {
  volume: 1.51,
  unit: 'mb/d',
  shareOfTotal: 21.0,
  year: 2024,
  confidence: 82,
  source: 'OPEC'
}]->(b)
```

All edges carry:
- `confidence`: Integer (0-100)
- `source`: String (data source)
- `year`: Integer (data year)
- Type-specific properties (volume, share, etc.)

---

## 4. The "Top 25 Rule"

For each of the 100 commodities, IFA maps the **Top 25 entities** involved:

| Rank | What's Mapped |
|---|---|
| 1-5 | Top producing countries |
| 6-10 | Top exporting countries |
| 11-15 | Top importing countries |
| 16-20 | Top processing companies |
| 21-25 | Key infrastructure (ports, pipelines, refineries) |

This creates a **dense subgraph** around each commodity with ~25 connected nodes, yielding:

- 100 commodities × 25 connections = **2,500 core edges**
- Plus cross-commodity connections = **~3,500 total edges**
- ~300 total nodes (100 commodities + 54 countries + ~100 geo sub-nodes + ~50 business entities)

---

## 5. Seed Data Plan

### Leveraging Ingester Data

IFA directly consumes the 154 nodes from the Ingester:

| Source | Nodes | IFA Labels |
|---|---|---|
| `seed-commodities.ts` | 100 | ComNode |
| `seed-countries.ts` | 54 | GeoNode |

### Additional Nodes to Create

| Type | Count | Description |
|---|---|---|
| Geo sub-nodes | ~100 | Petroleum basins, mining regions, ports, corridors |
| Business entities | ~50 | NOCs, IOCs, traders, logistics companies |
| Event nodes | ~25 | Historical disruptions, policy changes, market events |

### Total IFA Graph Size (MVP)

- **Nodes**: ~330
- **Edges**: ~3,500
- **Relationships**: 9 types

---

## 6. Development Phases

### Phase 1: Neo4j Setup + Schema

**Duration**: 1-2 weeks

- Install Neo4j Desktop (local)
- Create database instance
- Define node labels and constraints
- Create relationship types
- Set up indexes for performance
- Document schema in Cypher

```cypher
// Constraints
CREATE CONSTRAINT comnode_id IF NOT EXISTS FOR (n:ComNode) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT geonode_id IF NOT EXISTS FOR (n:GeoNode) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT biznode_id IF NOT EXISTS FOR (n:BizNode) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT eventnode_id IF NOT EXISTS FOR (n:EventNode) REQUIRE n.id IS UNIQUE;

// Indexes
CREATE INDEX comnode_name IF NOT EXISTS FOR (n:ComNode) ON (n.name);
CREATE INDEX geonode_name IF NOT EXISTS FOR (n:GeoNode) ON (n.name);
CREATE INDEX geonode_region IF NOT EXISTS FOR (n:GeoNode) ON (n.region);
CREATE INDEX comnode_class IF NOT EXISTS FOR (n:ComNode) ON (n.class);
```

### Phase 2: Seed Data Ingestion

**Duration**: 2-3 weeks

- Build Neo4j seed script (TypeScript → Cypher)
- Transform Ingester node format → Neo4j node format
- Create relationship edges from entity references
- Validate graph integrity
- Populate Top 25 connections per commodity

### Phase 3: Next.js Frontend

**Duration**: 3-4 weeks

Features:
- **Search**: Full-text search across all node types
- **Node Profiles**: Rich profile pages (extending Ingester pattern)
- **Graph Canvas**: Interactive force-directed graph visualization
- **Market Dashboard**: Real-time price/volume overview
- **Alert System**: Confidence changes, new data, events

Tech:
- `neo4j-driver` for database connection
- `react-force-graph` or `d3-force` for visualization
- `@tanstack/query` for data fetching
- Shared component library with Ingester

### Phase 4: Mobile comNODE Intelligence

**Duration**: 2-3 weeks

- Dedicated mobile interface for commodity intelligence
- Touch-optimized graph exploration
- Offline-first with sync
- Push notifications for price/alert changes

---

## 7. How IFA Connects to the Ingester

### Data Flow

```
Ingester ───writes to───▶ IndexedDB (local)
    │
    │ (export/sync)
    ▼
IFA ───reads from───▶ Neo4j (local)
    │
    │ (API layer)
    ▼
ISR ───consumes───▶ IFA API
```

### Relationship

| Aspect | Ingester | IFA |
|---|---|---|
| **Role** | Data capture tool | Knowledge graph |
| **Storage** | IndexedDB (browser) | Neo4j (desktop) |
| **Data** | Individual node profiles | Relationship graph |
| **User** | Data analyst / researcher | End consumer / investor |
| **Output** | Structured Juju Markdown | Graph queries + visualizations |

### Integration Points

1. **Export**: Ingester exports nodes as Neo4j-compatible JSON
2. **Import**: IFA imports nodes and creates relationships
3. **Sync**: Periodic sync of node updates from Ingester → IFA
4. **Feedback**: IFA insights flow back to Ingester as enrichment suggestions

---

## 8. Broader Platform Vision

```
┌─────────────────────────────────────────────────────────────────┐
│                        JUJU PLATFORM                             │
├─────────────┬─────────────┬─────────────┬───────────────────────┤
│   INGESTER   │     IFA     │     ISR     │         OBI           │
│             │             │             │                       │
│ Paste data  │ Graph DB    │ Mobile app  │  On-chain trust       │
│ Structure   │ Relationships│ Explore     │  Provenance           │
│ Validate    │ Traverse    │ Alert       │  Reputation           │
│ Export      │ Query       │ Trade       │  Verification         │
│             │ Visualize   │ Intelligence│  Certificates         │
├─────────────┼─────────────┼─────────────┼───────────────────────┤
│ Next.js     │ Neo4j       │ Next.js PWA │  Blockchain           │
│ IndexedDB   │ Cypher      │ React Native│  Smart Contracts      │
│ TypeScript  │ TypeScript  │ TypeScript  │  Solidity/Rust        │
└─────────────┴─────────────┴─────────────┴───────────────────────┘
```

### Layer Descriptions

| Layer | Full Name | Purpose |
|---|---|---|
| **Ingester** | Node Ingester | Capture and structure commodity intelligence |
| **IFA** | Intelligent Financial Architecture | Knowledge graph of Africa's supply chain |
| **ISR** | Intelligence Surface Renderer | Consumer-facing interface (web + mobile) |
| **OBI** | On-Chain Business Intelligence | Trust, verification, and reputation layer |

### Data Flow Through the Platform

1. **Ingester** captures raw data → structures into nodes → stores locally
2. **Ingester** exports to **IFA** → nodes become graph entities with relationships
3. **IFA** processes graph queries → surfaces insights and connections
4. **ISR** consumes IFA API → renders mobile + web interfaces
5. **OBI** verifies data provenance → creates trust scores → feeds back to IFA

---

## 9. Timeline Summary

| Phase | Milestone | Target |
|---|---|---|
| Phase 1 | Neo4j schema + local setup | Week 1-2 |
| Phase 2 | Seed data ingestion (154+ nodes) | Week 3-5 |
| Phase 3 | Next.js frontend (search, profiles, graph) | Week 6-9 |
| Phase 4 | Mobile comNODE intelligence | Week 10-12 |
| Phase 5 | ISR consumer app | TBD |
| Phase 6 | OBI trust layer | TBD |

---

## 10. Open Questions

1. **Data freshness**: How often should IFA sync with external data sources?
2. **Multi-user**: Should IFA support multiple users or stay single-user?
3. **Cloud migration**: When to move from Neo4j Desktop to Aura?
4. **API design**: REST vs GraphQL for IFA → ISR communication?
5. **Mobile framework**: React Native vs PWA for ISR?
