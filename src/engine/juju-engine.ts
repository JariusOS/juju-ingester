import type { Node, Section, EvidenceType, ModuleId } from '@/lib/types';

// ──────────────────────────────────────────────────────
// Local types used by the engine
// ──────────────────────────────────────────────────────

export interface ParsedElement {
  type:
    | 'paragraph'
    | 'heading'
    | 'list'
    | 'table'
    | 'table-row'
    | 'subtext'
    | 'entity'
    | 'tag'
    | 'number'
    | 'percentage'
    | 'year'
    | 'key-value'
    | 'identifier';
  content: string;
  raw: string;
  metadata?: Record<string, string>;
}

export interface EntityRef {
  name: string;
  exists: boolean;
  nodeId?: string;
  suggestedType?: string;
  suggestedClass?: string;
}

export interface Conflict {
  sectionHeader: string;
  field: string;
  oldValue: string;
  newValue: string;
  confidenceBefore: number;
  confidenceAfter: number;
  evidence: EvidenceType;
}

export interface DerivedValue {
  field: string;
  value: string;
  evidence: 'derived';
  formula: string;
}

export interface MappedSection {
  sectionId: string;
  header: string;
  content: string;
  confidence: number;
  evidence: EvidenceType;
  isSuggested: boolean;
  order: number;
}

export interface TerminalStep {
  step: string;
  status: 'pending' | 'running' | 'done' | 'error';
  detail?: string;
}

export interface IngestionResult {
  terminalSteps: TerminalStep[];
  sections: MappedSection[];
  conflicts: Conflict[];
  entities: EntityRef[];
  markdown: string;
  newSections: MappedSection[];
}

// ──────────────────────────────────────────────────────
// Module schemas
// ──────────────────────────────────────────────────────

const MODULE_SECTIONS: Record<string, string[]> = {
  origins: [
    'Description',
    'Continental Production Snapshot',
    'African Production Ranking',
    'Core Production Belts',
    'Production Structure',
    'Production Drivers',
    'Production Constraints',
    'Production Opportunities',
    'Country Profiles',
    'Intelligence Nuggets',
    'Origin SubNodes',
  ],
  'node-dna': [
    'Global Value',
    'Africa Share',
    'Price',
    'Export Value',
    'Comtrade Code',
    'comID',
    'Reserves Value',
    'YoY Growth',
    'Top3 Reserves',
    'Top5 Producers',
    'Top5 Exporters',
    'Top5 Global Consumers',
    'Top5 Importers',
  ],
  'node-master': [
    'Status',
    'Node ID',
    'Node Name',
    'Node Type',
    'Node Class',
    'Node Weight',
    'Node Confidence',
    'Node Fingerprint',
    'Commodity Tags',
  ],
};

// ──────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────

const AFRICAN_COUNTRIES = new Set([
  'algeria','angola','benin','botswana','burkina faso','burundi','cameroon',
  'cape verde','central african republic','chad','comoros','congo',
  'côte d\'ivoire','djibouti','dr congo','democratic republic of the congo',
  'egypt','equatorial guinea','eritrea','eswatini','ethiopia','gabon',
  'gambia','ghana','guinea','guinea-bissau','kenya','lesotho','liberia',
  'libya','madagascar','malawi','mali','mauritania','mauritius','morocco',
  'mozambique','namibia','niger','nigeria','rwanda','são tomé and príncipe',
  'senegal','seychelles','sierra leone','somalia','south africa',
  'south sudan','sudan','tanzania','togo','tunisia','uganda','zambia',
  'zimbabwe',
]);

const ENTITY_TYPE_HINTS: Record<string, { suggestedType: string; suggestedClass: string }> = {
  energy:    { suggestedType: 'comNODE', suggestedClass: 'energy' },
  oil:       { suggestedType: 'comNODE', suggestedClass: 'energy' },
  gas:       { suggestedType: 'comNODE', suggestedClass: 'energy' },
  minerals:  { suggestedType: 'comNODE', suggestedClass: 'minerals' },
  gold:      { suggestedType: 'comNODE', suggestedClass: 'precious' },
  diamond:   { suggestedType: 'comNODE', suggestedClass: 'precious' },
  copper:    { suggestedType: 'comNODE', suggestedClass: 'metals' },
  iron:      { suggestedType: 'comNODE', suggestedClass: 'metals' },
  coal:      { suggestedType: 'comNODE', suggestedClass: 'energy' },
  uranium:   { suggestedType: 'comNODE', suggestedClass: 'energy' },
  lithium:   { suggestedType: 'comNODE', suggestedClass: 'minerals' },
  cobalt:    { suggestedType: 'comNODE', suggestedClass: 'metals' },
  platinum:  { suggestedType: 'comNODE', suggestedClass: 'precious' },
  wheat:     { suggestedType: 'comNODE', suggestedClass: 'agriculture' },
  cocoa:     { suggestedType: 'comNODE', suggestedClass: 'agriculture' },
  coffee:    { suggestedType: 'comNODE', suggestedClass: 'agriculture' },
  tea:       { suggestedType: 'comNODE', suggestedClass: 'agriculture' },
  cotton:    { suggestedType: 'comNODE', suggestedClass: 'agriculture' },
  phosphates:{ suggestedType: 'comNODE', suggestedClass: 'minerals' },
};

function classifyEntityName(name: string): { suggestedType: string; suggestedClass: string } {
  const lower = name.toLowerCase();
  if (AFRICAN_COUNTRIES.has(lower)) {
    return { suggestedType: 'geoNODE', suggestedClass: lower === 'south africa' ? 'elite-country' : 'standard-country' };
  }
  for (const [key, hint] of Object.entries(ENTITY_TYPE_HINTS)) {
    if (lower.includes(key)) return hint;
  }
  return { suggestedType: 'comNODE', suggestedClass: 'industrial' };
}

function stripLeadingHash(s: string): string {
  return s.replace(/^#+\s*/, '');
}

function clampConfidence(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

// ──────────────────────────────────────────────────────
// 1. parseInput
// ──────────────────────────────────────────────────────

export function parseInput(text: string): ParsedElement[] {
  const elements: ParsedElement[] = [];
  const lines = text.split('\n');

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // blank line → skip
    if (trimmed === '') {
      i++;
      continue;
    }

    // ── heading ──
    if (/^#{1,6}\s/.test(trimmed)) {
      elements.push({
        type: 'heading',
        content: stripLeadingHash(trimmed),
        raw: trimmed,
      });
      i++;
      continue;
    }

    // ── table (pipe-delimited) ──
    if (trimmed.includes('|') && trimmed.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      elements.push(...parseTableBlock(tableLines));
      continue;
    }

    // ── subtext / quote ──
    if (/^>\s?/.test(trimmed)) {
      elements.push({
        type: 'subtext',
        content: trimmed.replace(/^>\s?/, ''),
        raw: trimmed,
      });
      i++;
      continue;
    }

    // ── list item ──
    if (/^[-*]\s+/.test(trimmed)) {
      const content = trimmed.replace(/^[-*]\s+/, '');
      elements.push({ type: 'list', content, raw: trimmed });
      i++;
      continue;
    }

    // ── key-value pair ──
    const kvMatch = trimmed.match(/^(.+?)\s*[—–:]\s*(.+)$/);
    if (kvMatch) {
      elements.push({
        type: 'key-value',
        content: kvMatch[2].trim(),
        raw: trimmed,
        metadata: { key: kvMatch[1].trim() },
      });
      i++;
      continue;
    }

    // ── paragraph (default) ──
    elements.push({
      type: 'paragraph',
      content: trimmed,
      raw: trimmed,
    });

    // extract inline entities, tags, numbers, percentages, years from the paragraph
    extractInlineEntities(elements, trimmed);
    extractTags(elements, trimmed);
    extractNumbers(elements, trimmed);
    extractPercentages(elements, trimmed);
    extractYears(elements, trimmed);

    i++;
  }

  return elements;
}

function parseTableBlock(lines: string[]): ParsedElement[] {
  const elements: ParsedElement[] = [];
  if (lines.length === 0) return elements;

  // first line is header
  const headers = splitTableRow(lines[0]);
  elements.push({
    type: 'table',
    content: headers.join(' | '),
    raw: lines[0],
    metadata: { columns: String(headers.length) },
  });

  // skip separator row if present
  const startIdx = lines.length > 1 && /^[\s|:-]+$/.test(lines[1]) ? 2 : 1;

  for (let r = startIdx; r < lines.length; r++) {
    const cells = splitTableRow(lines[r]);
    const rowMeta: Record<string, string> = {};
    for (let c = 0; c < headers.length && c < cells.length; c++) {
      rowMeta[headers[c].toLowerCase()] = cells[c].trim();
    }
    elements.push({
      type: 'table-row',
      content: cells.join(' | '),
      raw: lines[r],
      metadata: rowMeta,
    });
  }

  return elements;
}

function splitTableRow(line: string): string[] {
  return line
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(c => c.trim());
}

function extractInlineEntities(target: ParsedElement[], text: string): void {
  const re = /\[\[([^\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    target.push({
      type: 'entity',
      content: m[1],
      raw: m[0],
    });
  }
}

function extractTags(target: ParsedElement[], text: string): void {
  const re = /#([A-Za-z][A-Za-z0-9_]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    target.push({
      type: 'tag',
      content: m[1],
      raw: m[0],
    });
  }
}

const NUMBER_RE = /~?(\$?[\d,]*\.?\d+)\s*(b\/d|mbd|mmbpd|MT|kt|tonnes?|billion|million|trillion|B|M|T|%)?/gi;

function extractNumbers(target: ParsedElement[], text: string): void {
  let m: RegExpExecArray | null;
  while ((m = NUMBER_RE.exec(text)) !== null) {
    const value = m[1].replace(/,/g, '');
    const unit = m[2] || '';
    if (value === '' || (value === '.' && !unit)) continue;
    target.push({
      type: 'number',
      content: `${value}${unit ? ' ' + unit : ''}`,
      raw: m[0],
      metadata: { value, unit: unit.toLowerCase() },
    });
  }
}

function extractPercentages(target: ParsedElement[], text: string): void {
  const re = /~?([\d,]*\.?\d+)\s*%/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const val = m[1].replace(/,/g, '');
    if (val === '') continue;
    target.push({
      type: 'percentage',
      content: `${val}%`,
      raw: m[0],
      metadata: { value: val },
    });
  }
}

function extractYears(target: ParsedElement[], text: string): void {
  const re = /\b((?:19|20)\d{2})\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    target.push({
      type: 'year',
      content: m[1],
      raw: m[0],
      metadata: { value: m[1] },
    });
  }
}

// ──────────────────────────────────────────────────────
// 2. extractEntities
// ──────────────────────────────────────────────────────

export function extractEntities(text: string, nodes?: Node[]): EntityRef[] {
  const seen = new Map<string, EntityRef>();
  const re = /\[\[([^\]]+)\]\]/g;
  let m: RegExpExecArray | null;

  while ((m = re.exec(text)) !== null) {
    const name = m[1];
    if (seen.has(name.toUpperCase())) continue;

    const existing = nodes?.find(
      n => n.name.toLowerCase() === name.toLowerCase(),
    );

    if (existing) {
      seen.set(name.toUpperCase(), {
        name,
        exists: true,
        nodeId: existing.id,
        suggestedType: existing.category,
        suggestedClass: existing.className,
      });
    } else {
      const hint = classifyEntityName(name);
      seen.set(name.toUpperCase(), {
        name,
        exists: false,
        suggestedType: hint.suggestedType,
        suggestedClass: hint.suggestedClass,
      });
    }
  }

  return Array.from(seen.values());
}

// ──────────────────────────────────────────────────────
// 3. detectConflicts
// ──────────────────────────────────────────────────────

function extractValuesFromElements(elements: ParsedElement[]): Map<string, string> {
  const map = new Map<string, string>();

  for (const el of elements) {
    if (el.type === 'key-value' && el.metadata?.['key']) {
      map.set(el.metadata['key'].toLowerCase(), el.content);
    }
    if (el.type === 'percentage' && el.metadata?.['value']) {
      const parent = findNearestEntity(elements, el);
      if (parent) {
        map.set(`${parent.toLowerCase()} percentage`, el.content);
      }
    }
    if (el.type === 'number' && el.metadata?.['value']) {
      const parent = findNearestEntity(elements, el);
      if (parent) {
        map.set(`${parent.toLowerCase()} value`, el.content);
      }
    }
  }

  return map;
}

function findNearestEntity(elements: ParsedElement[], target: ParsedElement): string | null {
  const targetIdx = elements.indexOf(target);
  if (targetIdx === -1) return null;

  for (let j = targetIdx - 1; j >= 0; j--) {
    if (elements[j].type === 'entity') return elements[j].content;
  }
  for (let j = targetIdx + 1; j < elements.length; j++) {
    if (elements[j].type === 'entity') return elements[j].content;
  }
  return null;
}

export function detectConflicts(
  newData: ParsedElement[],
  existingSections: Section[],
): Conflict[] {
  const conflicts: Conflict[] = [];
  const newValues = extractValuesFromElements(newData);

  for (const section of existingSections) {
    const sectionLines = section.content.split('\n');

    for (const [key, newVal] of newValues) {
      for (const line of sectionLines) {
        const lower = line.toLowerCase();
        if (!lower.includes(key.toLowerCase())) continue;

        const numRe = /~?([\d,]+\.?\d*)\s*(%|b\/d|mbd|MT|kt|billion|million|trillion|B|M|T)?/i;
        const oldMatch = numRe.exec(line);
        const newMatch = numRe.exec(newVal);

        if (oldMatch && newMatch) {
          const oldNum = parseFloat(oldMatch[1].replace(/,/g, ''));
          const newNum = parseFloat(newMatch[1].replace(/,/g, ''));

          if (oldNum !== newNum && !isNaN(oldNum) && !isNaN(newNum)) {
            conflicts.push({
              sectionHeader: section.header,
              field: key,
              oldValue: line.trim(),
              newValue: newVal,
              confidenceBefore: section.confidence.value,
              confidenceAfter: clampConfidence(section.confidence.value - 15),
              evidence: 'conflict',
            });
          }
        } else if (lower !== newVal.toLowerCase()) {
          conflicts.push({
            sectionHeader: section.header,
            field: key,
            oldValue: line.trim(),
            newValue: newVal,
            confidenceBefore: section.confidence.value,
            confidenceAfter: clampConfidence(section.confidence.value - 10),
            evidence: 'conflict',
          });
        }
      }
    }
  }

  return conflicts;
}

// ──────────────────────────────────────────────────────
// 4. deriveValues
// ──────────────────────────────────────────────────────

function parseNumericValue(s: string): number | null {
  const cleaned = s.replace(/[~$,]/g, '').trim();
  const match = cleaned.match(/^([\d.]+)\s*(%|b\/d|mbd|billion|million|trillion|mt|kt|b|m|t)?/i);
  if (!match) return null;
  return parseFloat(match[1]);
}

function detectUnit(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('b/d') || lower.includes('mbd') || lower.includes('mmbpd')) return 'b/d';
  if (lower.includes('billion')) return 'billion';
  if (lower.includes('million')) return 'million';
  if (lower.includes('%')) return '%';
  if (lower.includes('mt')) return 'mt';
  if (lower.includes('kt')) return 'kt';
  if (lower.includes('trillion')) return 'trillion';
  return '';
}

export function deriveValues(elements: ParsedElement[]): DerivedValue[] {
  const derived: DerivedValue[] = [];
  const numbers = elements.filter(e => e.type === 'number');
  const percentages = elements.filter(e => e.type === 'percentage');
  const kvPairs = elements.filter(e => e.type === 'key-value');
  const entities = elements.filter(e => e.type === 'entity');

  // 1. If we have a total and component percentages → derive component values
  const totalKV = kvPairs.find(
    kv => kv.metadata?.['key']?.toLowerCase().includes('total') ||
          kv.metadata?.['key']?.toLowerCase().includes('production'),
  );
  if (totalKV) {
    const totalVal = parseNumericValue(totalKV.content);
    const unit = detectUnit(totalKV.content);
    if (totalVal !== null) {
      for (const pct of percentages) {
        const pctVal = parseFloat(pct.metadata?.['value'] || '');
        if (!isNaN(pctVal) && pctVal > 0 && pctVal <= 100) {
          const derivedVal = totalVal * (pctVal / 100);
          derived.push({
            field: `Derived value from ${totalKV.metadata?.['key']}`,
            value: `${derivedVal.toFixed(2)}${unit ? ' ' + unit : ''}`,
            evidence: 'derived',
            formula: `${totalVal} × ${pctVal}% = ${derivedVal.toFixed(2)}`,
          });
        }
      }
    }
  }

  // 2. If we have a total and component numbers → derive percentages
  if (totalKV) {
    const totalVal = parseNumericValue(totalKV.content);
    if (totalVal !== null && totalVal > 0) {
      for (const num of numbers) {
        const numVal = parseNumericValue(num.content);
        if (numVal !== null && numVal > 0 && numVal !== totalVal) {
          const pct = ((numVal / totalVal) * 100);
          if (pct > 0 && pct < 100) {
            derived.push({
              field: `Derived percentage of ${totalKV.metadata?.['key']}`,
              value: `${pct.toFixed(1)}%`,
              evidence: 'derived',
              formula: `${numVal} / ${totalVal} × 100 = ${pct.toFixed(1)}%`,
            });
          }
        }
      }
    }
  }

  // 3. Residual: if percentages sum < 100%, the remainder can be derived
  if (percentages.length > 1) {
    let pctSum = 0;
    for (const pct of percentages) {
      const v = parseFloat(pct.metadata?.['value'] || '');
      if (!isNaN(v)) pctSum += v;
    }
    if (pctSum > 0 && pctSum < 99.9) {
      const remainder = 100 - pctSum;
      derived.push({
        field: 'Residual / Others',
        value: `${remainder.toFixed(1)}%`,
        evidence: 'derived',
        formula: `100% - ${pctSum.toFixed(1)}% summed = ${remainder.toFixed(1)}%`,
      });
    }
  }

  // 4. For entity-key combos: if we have a number but no nearby percentage, and
  //    total is available, derive share
  if (totalKV) {
    const totalVal = parseNumericValue(totalKV.content);
    if (totalVal !== null && totalVal > 0) {
      for (const el of elements) {
        if (el.type === 'table-row' && el.metadata) {
          for (const [, cellVal] of Object.entries(el.metadata)) {
            const cellNum = parseNumericValue(cellVal);
            if (cellNum !== null && cellNum > 0 && cellNum !== totalVal) {
              const share = (cellNum / totalVal) * 100;
              if (share > 0 && share <= 100) {
                derived.push({
                  field: `Share from table row`,
                  value: `${share.toFixed(1)}%`,
                  evidence: 'derived',
                  formula: `${cellNum} / ${totalVal} × 100 = ${share.toFixed(1)}%`,
                });
              }
            }
          }
        }
      }
    }
  }

  // 5. Cross-entity: if two entities share the same field name and one is missing
  //    a percentage, derive from sibling
  if (entities.length >= 2) {
    const entityNums = new Map<string, number>();
    for (const el of elements) {
      if (el.type === 'number' && el.metadata?.['value']) {
        const parent = findNearestEntity(elements, el);
        if (parent) {
          entityNums.set(parent, parseFloat(el.metadata['value']));
        }
      }
    }
    const vals = Array.from(entityNums.values());
    if (vals.length >= 2) {
      const sum = vals.reduce((a, b) => a + b, 0);
      if (sum > 0) {
        for (const [name, val] of entityNums) {
          const pct = (val / sum) * 100;
          if (pct > 0 && pct <= 100) {
            derived.push({
              field: `${name} share of combined`,
              value: `${pct.toFixed(1)}%`,
              evidence: 'derived',
              formula: `${val} / ${sum} × 100 = ${pct.toFixed(1)}%`,
            });
          }
        }
      }
    }
  }

  return derived;
}

// ──────────────────────────────────────────────────────
// 5. mapToSections
// ──────────────────────────────────────────────────────

function scoreHeadingForSection(
  heading: string,
  sectionName: string,
): number {
  const h = heading.toLowerCase().trim();
  const s = sectionName.toLowerCase().trim();
  if (h === s) return 100;
  if (h.includes(s) || s.includes(h)) return 80;

  // fuzzy word overlap
  const hWords = new Set(h.split(/\s+/));
  const sWords = new Set(s.split(/\s+/));
  let overlap = 0;
  for (const w of sWords) {
    if (hWords.has(w)) overlap++;
  }
  if (overlap > 0) {
    return Math.round((overlap / sWords.size) * 60);
  }

  return 0;
}

function guessSectionFromContent(content: string, knownSections: string[]): string | null {
  const lower = content.toLowerCase();
  const hints: [RegExp, string][] = [
    [/\b(production|output|barrel|b\/d|mbd)\b/i, 'Continental Production Snapshot'],
    [/\b(ranking|rank|top\s*(3|5|10))\b/i, 'African Production Ranking'],
    [/\b(belt|basin|region|zone)\b/i, 'Core Production Belts'],
    [/\b(structure|segment|upstream|downstream|refin)\b/i, 'Production Structure'],
    [/\b(drive|growth|factor|boost|increase)\b/i, 'Production Drivers'],
    [/\b(constrain|challenge|risk|problem|limit)\b/i, 'Production Constraints'],
    [/\b(opportunity|potential|expansion|prospect)\b/i, 'Production Opportunities'],
    [/\b(country|nigeria|angola|libya|egypt|algeria|ghana|congo)\b/i, 'Country Profiles'],
    [/\b(nugget|insight|note|fact)\b/i, 'Intelligence Nuggets'],
    [/\b(subnode|node|link|connect)\b/i, 'Origin SubNodes'],
    [/\b(description|overview|about|introduction)\b/i, 'Description'],
    [/\b(global\s*value|gdp|market\s*cap)\b/i, 'Global Value'],
    [/\b(africa\s*share|african\s*share)\b/i, 'Africa Share'],
    [/\b(price|brent|wti|cost)\b/i, 'Price'],
    [/\b(export\s*value|export\s*revenue)\b/i, 'Export Value'],
    [/\b(comtrade)\b/i, 'Comtrade Code'],
    [/\b(reserve|reserve)\b/i, 'Reserves Value'],
    [/\b(yoy|year.over.year|growth\s*rate)\b/i, 'YoY Growth'],
    [/\b(consumer|import|export|producer)\b/i, 'Top5 Producers'],
    [/\b(status|active|verified)\b/i, 'Status'],
    [/\b(fingerprint|hash)\b/i, 'Node Fingerprint'],
    [/\b(tag|category|label)\b/i, 'Commodity Tags'],
  ];

  let bestMatch: string | null = null;
  let bestScore = 0;

  for (const [re, section] of hints) {
    if (knownSections.includes(section) && re.test(lower)) {
      // simple scoring: longer match = higher score
      const m = lower.match(re);
      const score = m ? m[0].length : 0;
      if (score > bestScore) {
        bestScore = score;
        bestMatch = section;
      }
    }
  }

  return bestMatch;
}

const SECTION_ORDER: Record<string, number> = {};
(function buildOrder() {
  for (const [mod, sections] of Object.entries(MODULE_SECTIONS)) {
    sections.forEach((s, idx) => {
      SECTION_ORDER[`${mod}::${s}`] = idx;
    });
  }
})();

function sectionOrder(mod: string, sectionId: string): number {
  const key = `${mod}::${sectionId}`;
  return SECTION_ORDER[key] ?? 999;
}

export function mapToSections(
  elements: ParsedElement[],
  moduleSchema: string[],
): MappedSection[] {
  const sections: MappedSection[] = [];
  const used = new Set<number>();

  // Group elements by detected headings
  const groups: { heading: string | null; elements: ParsedElement[] }[] = [];
  let currentGroup: { heading: string | null; elements: ParsedElement[] } = { heading: null, elements: [] };

  for (const el of elements) {
    if (el.type === 'heading') {
      if (currentGroup.elements.length > 0 || currentGroup.heading) {
        groups.push(currentGroup);
      }
      currentGroup = { heading: el.content, elements: [] };
    } else {
      currentGroup.elements.push(el);
    }
  }
  if (currentGroup.elements.length > 0 || currentGroup.heading) {
    groups.push(currentGroup);
  }

  for (const group of groups) {
    if (!group.heading) continue;

    // Find best matching known section
    let bestMatch: string | null = null;
    let bestScore = 0;

    for (const ks of moduleSchema) {
      const score = scoreHeadingForSection(group.heading, ks);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = ks;
      }
    }

    const contentParts = group.elements.map(el => {
      if (el.type === 'table-row') return `| ${el.content} |`;
      if (el.type === 'subtext') return `> ${el.content}`;
      if (el.type === 'list') return `- ${el.content}`;
      if (el.type === 'entity') return `[[${el.content}]]`;
      if (el.type === 'tag') return `#${el.content}`;
      return el.content;
    });

    const content = contentParts.join('\n');

    if (bestMatch && bestScore >= 40) {
      const sectionId = bestMatch
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      sections.push({
        sectionId,
        header: bestMatch,
        content,
        confidence: clampConfidence(50 + bestScore / 2),
        evidence: 'inferred',
        isSuggested: false,
        order: sectionOrder(moduleSchema === MODULE_SECTIONS['origins'] ? 'origins' : moduleSchema === MODULE_SECTIONS['node-dna'] ? 'node-dna' : 'node-master', bestMatch),
      });
    } else {
      // Create suggested section
      sections.push({
        sectionId: `ai-suggested-${group.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
        header: `AI Suggested: ${group.heading}`,
        content,
        confidence: 30,
        evidence: 'inferred',
        isSuggested: true,
        order: 900,
      });
    }
  }

  // Handle elements that came before any heading
  const orphanGroup = groups.find(g => !g.heading && g.elements.length > 0);
  if (orphanGroup) {
    const content = orphanGroup.elements.map(el => el.content).join('\n');
    if (content.trim()) {
      const guessed = guessSectionFromContent(content, moduleSchema);
      if (guessed) {
        const sectionId = guessed
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        sections.push({
          sectionId,
          header: guessed,
          content,
          confidence: 40,
          evidence: 'inferred',
          isSuggested: false,
          order: sectionOrder(moduleSchema === MODULE_SECTIONS['origins'] ? 'origins' : moduleSchema === MODULE_SECTIONS['node-dna'] ? 'node-dna' : 'node-master', guessed),
        });
      } else {
        sections.push({
          sectionId: 'ai-suggested-unclassified',
          header: 'AI Suggested: Unclassified Content',
          content,
          confidence: 20,
          evidence: 'inferred',
          isSuggested: true,
          order: 901,
        });
      }
    }
  }

  // Sort by order
  sections.sort((a, b) => a.order - b.order);

  // Mark elements as used
  for (let idx = 0; idx < elements.length; idx++) {
    used.add(idx);
  }

  return sections;
}

// ──────────────────────────────────────────────────────
// 6. formatAsJujuMarkdown
// ──────────────────────────────────────────────────────

export function formatAsJujuMarkdown(sections: MappedSection[], nodeName: string): string {
  const lines: string[] = [];

  lines.push(`NODE MASTER — ${nodeName.toUpperCase()}`);
  lines.push('');

  for (const section of sections) {
    // Section header
    if (section.isSuggested) {
      lines.push(`## ${section.header}`);
    } else {
      lines.push(`## ${section.header}`);
    }
    lines.push('');

    const contentLines = section.content.split('\n');
    for (const line of contentLines) {
      const trimmed = line.trim();
      if (trimmed === '') continue;

      // Already formatted lines (tables, lists, subtext, entities)
      if (trimmed.startsWith('|') || trimmed.startsWith('- ') || trimmed.startsWith('> ') || trimmed.startsWith('#')) {
        lines.push(trimmed);
      } else if (trimmed.startsWith('[[') && trimmed.endsWith(']]')) {
        lines.push(trimmed);
      } else {
        lines.push(trimmed);
      }
    }

    lines.push('');
  }

  // Remove trailing blank lines
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  return lines.join('\n');
}

// ──────────────────────────────────────────────────────
// 7. calculateCompleteness
// ──────────────────────────────────────────────────────

export function calculateCompleteness(node: Node): {
  overall: number;
  modules: Record<string, number>;
} {
  const moduleCompleteness: Record<string, number> = {};
  let totalPopulated = 0;
  let totalExpected = 0;

  for (const mod of node.modules) {
    const expected = MODULE_SECTIONS[mod.id] || [];
    const populated = mod.sections.filter(s => {
      const content = s.content.trim();
      return content.length > 0 && content !== '—';
    });

    const ratio = expected.length > 0
      ? Math.round((populated.length / expected.length) * 100)
      : 0;

    moduleCompleteness[mod.id] = clampConfidence(ratio);
    totalPopulated += populated.length;
    totalExpected += expected.length;
  }

  const overall = totalExpected > 0
    ? Math.round((totalPopulated / totalExpected) * 100)
    : 0;

  return {
    overall: clampConfidence(overall),
    modules: moduleCompleteness,
  };
}

// ──────────────────────────────────────────────────────
// Main orchestrator
// ──────────────────────────────────────────────────────

export async function processIngestion(
  text: string,
  targetNode: Node | null,
  targetModule: string,
  allNodes: Node[],
): Promise<IngestionResult> {
  const steps: TerminalStep[] = [];

  // Step 1: Parse
  steps.push({ step: 'Parsing input text', status: 'running' });
  const parsed = parseInput(text);
  steps[steps.length - 1] = { ...steps[steps.length - 1], status: 'done', detail: `${parsed.length} elements extracted` };

  // Step 2: Entity extraction
  steps.push({ step: 'Extracting entity references', status: 'running' });
  const entities = extractEntities(text, allNodes);
  steps[steps.length - 1] = {
    ...steps[steps.length - 1],
    status: 'done',
    detail: `${entities.length} entities found (${entities.filter(e => e.exists).length} existing, ${entities.filter(e => !e.exists).length} new)`,
  };

  // Step 3: Detect conflicts
  steps.push({ step: 'Detecting conflicts with existing data', status: 'running' });
  const existingSections = targetNode?.modules
    .find(m => m.id === targetModule)
    ?.sections || [];
  const conflicts = detectConflicts(parsed, existingSections);
  steps[steps.length - 1] = {
    ...steps[steps.length - 1],
    status: conflicts.length > 0 ? 'error' : 'done',
    detail: conflicts.length > 0 ? `${conflicts.length} conflicts detected` : 'No conflicts found',
  };

  // Step 4: Derive values
  steps.push({ step: 'Deriving values from context', status: 'running' });
  const derived = deriveValues(parsed);
  steps[steps.length - 1] = {
    ...steps[steps.length - 1],
    status: 'done',
    detail: `${derived.length} values derived`,
  };

  // Step 5: Map to sections
  steps.push({ step: 'Mapping to module sections', status: 'running' });
  const moduleSchema = MODULE_SECTIONS[targetModule] || [];
  let sections = mapToSections(parsed, moduleSchema);
  steps[steps.length - 1] = {
    ...steps[steps.length - 1],
    status: 'done',
    detail: `${sections.length} sections mapped (${sections.filter(s => s.isSuggested).length} suggested)`,
  };

  // Step 6: Format output
  steps.push({ step: 'Formatting Juju Markdown', status: 'running' });
  const nodeName = targetNode?.name || 'Unknown Node';
  const markdown = formatAsJujuMarkdown(sections, nodeName);
  steps[steps.length - 1] = { ...steps[steps.length - 1], status: 'done', detail: 'Markdown generated' };

  const newSections = sections.filter(s => s.isSuggested);

  return {
    terminalSteps: steps,
    sections,
    conflicts,
    entities,
    markdown,
    newSections,
  };
}
