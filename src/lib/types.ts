export type NodeCategory = 'comNODE' | 'geoNODE' | 'orgNODE' | 'infraNODE';

export type ModuleId = 'node-master' | 'node-dna' | 'origins';

export type EvidenceType =
  | 'direct'
  | 'inherited'
  | 'derived'
  | 'inferred'
  | 'manual'
  | 'conflict'
  | 'locked'
  | 'unverified'
  | 'recalculated';

export interface Confidence {
  value: number;
  label: string;
  manualOverride: boolean;
  evidence: EvidenceType;
  source?: string;
  year?: string;
}

export interface Section {
  id: string;
  header: string;
  content: string;
  confidence: Confidence;
  source?: string;
  year?: string;
  evidence: EvidenceType;
  isNew?: boolean;
  isCollapsed?: boolean;
  subsections?: Section[];
}

export interface Module {
  id: ModuleId;
  name: string;
  markdown: string;
  confidence: Confidence;
  completeness: number;
  sections: Section[];
}

export interface Entity {
  reference: string;
  displayName: string;
  exists: boolean;
  nodeId?: string;
  relationshipCount: number;
  sourceSections: string[];
}

export interface Change {
  id: string;
  nodeId: string;
  moduleName: string;
  sectionHeader: string;
  oldValue: string;
  newValue: string;
  reason: string;
  confidenceBefore: number;
  confidenceAfter: number;
  evidence: EvidenceType;
  timestamp: string;
}

export interface Node {
  id: string;
  name: string;
  category: NodeCategory;
  type: string;
  className: string;
  rank?: number;
  weight: number;
  confidence: Confidence;
  completeness: number;
  fingerprint?: string;
  tags: string[];
  description?: string;
  geoId?: string;
  comId?: string;
  modules: Module[];
  edgeList: Entity[];
  unread: boolean;
  exportValue?: string;
  globalShare?: string;
  africaShare?: string;
  price?: string;
  comtradeCode?: string;
  yoyGrowth?: string;
  top3Reserves?: string;
  coverGradient: string;
  displayInitial: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecentlyCreated {
  nodeId: string;
  nodeName: string;
  nodeCategory: NodeCategory;
  accessedAt: string;
}

export interface PresetState {
  nodeType?: string;
  nodeClass?: string;
  nodeId?: string;
  moduleName?: string;
  lastUsedAt: string;
}

export interface NodeTypeDefinition {
  id: string;
  name: string;
  classes: NodeClassDefinition[];
}

export interface NodeClassDefinition {
  id: string;
  name: string;
  nodeTypeId: string;
}

export interface ModuleSchema {
  id: ModuleId;
  name: string;
  description: string;
  expectedSections: string[];
  sectionOrder: string[];
}

export const CONFIDENCE_LEVELS = [
  { min: 0, max: 19, label: 'Unknown' },
  { min: 20, max: 39, label: 'Very Low' },
  { min: 40, max: 59, label: 'Unverified' },
  { min: 60, max: 74, label: 'Moderate' },
  { min: 75, max: 84, label: 'High' },
  { min: 85, max: 94, label: 'Very High' },
  { min: 95, max: 100, label: 'Verified' },
];

export function getConfidenceLabel(value: number): string {
  const level = CONFIDENCE_LEVELS.find(l => value >= l.min && value <= l.max);
  return level?.label || 'Unknown';
}

export function getConfidenceColor(value: number): string {
  if (value >= 95) return 'text-emerald-400';
  if (value >= 85) return 'text-green-400';
  if (value >= 75) return 'text-lime-400';
  if (value >= 60) return 'text-yellow-400';
  if (value >= 40) return 'text-amber-400';
  if (value >= 20) return 'text-orange-400';
  return 'text-red-400';
}

export const GRADIENT_MAP: Record<string, string> = {
  energy: 'from-amber-900/60 via-orange-900/40 to-red-900/30',
  minerals: 'from-slate-800/60 via-zinc-800/40 to-stone-900/30',
  agriculture: 'from-emerald-900/60 via-green-900/40 to-lime-900/30',
  metals: 'from-blue-900/60 via-indigo-900/40 to-violet-900/30',
  chemicals: 'from-purple-900/60 via-fuchsia-900/40 to-pink-900/30',
  marine: 'from-cyan-900/60 via-teal-900/40 to-sky-900/30',
  forest: 'from-emerald-900/60 via-teal-900/40 to-cyan-900/30',
  default: 'from-gray-800/60 via-neutral-800/40 to-zinc-900/30',
};

export function getCategoryGradient(category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes('energy') || lower.includes('oil') || lower.includes('gas') || lower.includes('coal') || lower.includes('uranium')) return GRADIENT_MAP.energy;
  if (lower.includes('metal') || lower.includes('mineral') || lower.includes('ore')) return GRADIENT_MAP.metals;
  if (lower.includes('agri') || lower.includes('crop') || lower.includes('food')) return GRADIENT_MAP.agriculture;
  if (lower.includes('chem') || lower.includes('fertil')) return GRADIENT_MAP.chemicals;
  if (lower.includes('fish') || lower.includes('sea') || lower.includes('marine')) return GRADIENT_MAP.marine;
  if (lower.includes('forest') || lower.includes('wood') || lower.includes('timber')) return GRADIENT_MAP.forest;
  return GRADIENT_MAP.default;
}

export function getCountryFlag(countryName: string): string {
  const flags: Record<string, string> = {
    'South Africa': '🇿🇦', 'Nigeria': '🇳🇬', 'Egypt': '🇪🇬', 'Morocco': '🇲🇦',
    'Algeria': '🇩🇿', 'DR Congo': '🇨🇩', 'Democratic Republic of the Congo': '🇨🇩',
    'Angola': '🇦🇴', 'Libya': '🇱🇾', 'Côte d\'Ivoire': '🇨🇮', 'Ghana': '🇬🇭',
    'Tunisia': '🇹🇳', 'Equatorial Guinea': '🇬🇶', 'Zambia': '🇿🇲', 'Tanzania': '🇹🇿',
    'Kenya': '🇰🇪', 'Republic of the Congo': '🇨🇬', 'Congo': '🇨🇬', 'Gabon': '🇬🇦',
    'Sudan': '🇸🇩', 'Botswana': '🇧🇼', 'Zimbabwe': '🇿🇼', 'Cameroon': '🇨🇲',
    'Mozambique': '🇲🇿', 'Guinea': '🇬🇳', 'Mali': '🇲🇱', 'Ethiopia': '🇪🇹',
    'Namibia': '🇳🇦', 'Uganda': '🇺🇬', 'Burkina Faso': '🇧🇫', 'Senegal': '🇸🇳',
    'Madagascar': '🇲🇬', 'Chad': '🇹🇩', 'Mauritania': '🇲🇷', 'Eswatini': '🇸🇿',
    'Niger': '🇳🇪', 'Mauritius': '🇲🇺', 'Togo': '🇹🇬', 'Benin': '🇧🇯',
    'Rwanda': '🇷🇼', 'Malawi': '🇲🇼', 'Lesotho': '🇱🇸', 'Liberia': '🇱🇷',
    'Sierra Leone': '🇸🇱', 'Somalia': '🇸🇴', 'Djibouti': '🇩🇯', 'Eritrea': '🇪🇷',
    'South Sudan': '🇸🇸', 'Central African Republic': '🇨🇫', 'Cape Verde': '🇨🇻',
    'Seychelles': '🇸🇨', 'Burundi': '🇧🇮', 'Guinea-Bissau': '🇬🇼', 'Comoros': '🇰🇲',
    'Gambia': '🇬🇲', 'São Tomé and Príncipe': '🇸🇹',
  };
  return flags[countryName] || '🌍';
}
