'use client';

import { use, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getNode, touchRecentlyCreated } from '@/lib/store';
import { calculateCompleteness, formatAsJujuMarkdown } from '@/engine/juju-engine';
import {
  getConfidenceColor,
  getConfidenceLabel,
  getCountryFlag,
  type Node as NodeType,
  type Module,
  type Section,
  type EvidenceType,
} from '@/lib/types';
import type { ModuleId } from '@/lib/types';

const EVIDENCE_ICONS: Record<EvidenceType, string> = {
  direct: '●',
  inherited: '↳',
  derived: '∑',
  inferred: '≈',
  manual: '✎',
  conflict: '⚠',
  locked: '🔒',
  unverified: '?',
  recalculated: '⟳',
};

const EVIDENCE_TOOLTIPS: Record<EvidenceType, string> = {
  direct: 'First-hand sourced value',
  inherited: 'From parent node',
  derived: 'Calculated from related values',
  inferred: 'Logical deduction',
  manual: 'Set by human',
  conflict: 'Disputed values',
  locked: 'Cannot be changed',
  unverified: 'Pending review',
  recalculated: 'Recently updated',
};

function getStatusColor(node: NodeType): string {
  if (node.confidence.value >= 85) return 'bg-emerald-400';
  if (node.confidence.value >= 60) return 'bg-yellow-400';
  if (node.confidence.value >= 40) return 'bg-amber-400';
  return 'bg-orange-400';
}

function getStatusLabel(node: NodeType): string {
  if (node.confidence.value >= 95) return 'Verified';
  if (node.confidence.value >= 85) return 'Very High';
  if (node.confidence.value >= 75) return 'High';
  if (node.confidence.value >= 60) return 'Moderate';
  if (node.confidence.value >= 40) return 'Unverified';
  return 'Low';
}

function getCompletenessBarColor(val: number): string {
  if (val >= 90) return 'bg-emerald-400';
  if (val >= 70) return 'bg-green-400';
  if (val >= 50) return 'bg-lime-400';
  if (val >= 30) return 'bg-yellow-400';
  return 'bg-amber-400';
}

function getConfidenceBarColor(val: number): string {
  if (val >= 95) return 'bg-emerald-400';
  if (val >= 85) return 'bg-green-400';
  if (val >= 75) return 'bg-lime-400';
  if (val >= 60) return 'bg-yellow-400';
  if (val >= 40) return 'bg-amber-400';
  if (val >= 20) return 'bg-orange-400';
  return 'bg-red-400';
}

const TABS = [
  { id: 'node-dna' as const, label: 'Node DNA' },
  { id: 'node-master' as const, label: 'Node Master' },
  { id: 'origins' as const, label: 'Origins' },
];

export default function NodeProfilePage({ params }: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = use(params);
  const [node, setNode] = useState<NodeType | null>(null);
  const [activeTab, setActiveTab] = useState<ModuleId>('node-dna');
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [completenessData, setCompletenessData] = useState<{ overall: number; modules: Record<string, number> } | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

  const loadNode = useCallback(async () => {
    try {
      const data = await getNode(nodeId);
      if (data) {
        setNode(data);
        setCompletenessData(calculateCompleteness(data));
        await touchRecentlyCreated(nodeId, data.name, data.category);
      }
    } catch (err) {
      console.error('Failed to load node:', err);
    } finally {
      setLoading(false);
    }
  }, [nodeId]);

  useEffect(() => {
    loadNode();
  }, [loadNode]);

  function toggleSection(sectionId: string) {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }

  async function copyModuleMarkdown() {
    if (!node) return;
    const mod = node.modules.find((m) => m.id === activeTab);
    if (!mod || mod.sections.length === 0) return;

    const mappedSections = mod.sections.map((s, i) => ({
      sectionId: s.id,
      header: s.header,
      content: s.content,
      confidence: s.confidence.value,
      evidence: s.evidence,
      isSuggested: false,
      order: i,
    }));

    const markdown = formatAsJujuMarkdown(mappedSections, node.name);
    await navigator.clipboard.writeText(markdown);
    setCopyStatus('copied');
    setTimeout(() => setCopyStatus('idle'), 2000);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#555570] text-sm font-mono animate-pulse">Loading node profile...</div>
      </div>
    );
  }

  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-[#555570] text-sm">Node not found.</p>
        <Link href="/nodes" className="text-[#f59e0b] text-sm hover:underline">
          ← Back to Registry
        </Link>
      </div>
    );
  }

  const activeModule = node.modules.find((m) => m.id === activeTab);
  const growthVal = node.yoyGrowth ? parseFloat(node.yoyGrowth) : null;
  const overallCompleteness = completenessData?.overall ?? node.completeness;

  return (
    <div className="h-full overflow-y-auto">
      {/* Cover Banner */}
      <div
        className={`relative h-[180px] bg-gradient-to-r ${node.coverGradient}`}
      >
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(245,158,11,0.3) 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#0a0a0f] to-transparent" />
      </div>

      {/* Profile Section */}
      <div className="relative px-6 -mt-12 pb-4">
        <div className="flex items-end gap-4">
          {/* Avatar */}
          <div className="relative z-10">
            {node.category === 'geoNODE' ? (
              <div className="w-24 h-24 rounded-full bg-[#111118] border-4 border-[#0a0a0f] flex items-center justify-center text-4xl shadow-lg">
                {getCountryFlag(node.name)}
              </div>
            ) : (
              <div className="w-24 h-24 rounded-full bg-[#1e1e2a] border-4 border-[#0a0a0f] flex items-center justify-center shadow-lg">
                <span className="text-2xl font-bold text-[#f59e0b] font-mono">{node.displayInitial}</span>
              </div>
            )}

            {/* Unread Indicator */}
            {node.unread && (
              <div
                className={`absolute -top-1 -right-1 rounded-full bg-[#f59e0b] ${
                  overallCompleteness === 100
                    ? 'w-5 h-5 animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.8)]'
                    : 'w-3.5 h-3.5'
                }`}
              />
            )}
          </div>

          {/* Name and meta */}
          <div className="flex-1 pb-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-[#e4e4ef] tracking-tight">{node.name}</h1>
              {node.unread && overallCompleteness === 100 && (
                <span className="text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-[#f59e0b]/20 text-[#f59e0b] animate-pulse">
                  Unread
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-[#8888a0]">{node.category}</span>
              <span className="text-[#555570]">•</span>
              <span className="text-xs text-[#8888a0]">{node.className}</span>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`w-2 h-2 rounded-full ${getStatusColor(node)}`} />
              <span className="text-[11px] text-[#8888a0]">{getStatusLabel(node)}</span>
            </div>
          </div>

          {/* Edit button */}
          <Link
            href={`/nodes/${nodeId}/edit`}
            className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wider rounded
              bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20
              hover:bg-[#f59e0b]/20 transition-colors mb-1"
          >
            Edit
          </Link>
        </div>
      </div>

      {/* Quick Stats Bar */}
      <div className="px-6 py-3">
        <div className="grid grid-cols-4 gap-3">
          {/* Confidence */}
          <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg px-3 py-2.5">
            <p className="text-[9px] uppercase tracking-widest text-[#555570] mb-1">Confidence</p>
            <p className={`text-sm font-bold font-mono ${getConfidenceColor(node.confidence.value)}`}>
              {node.confidence.value}%
            </p>
            <div className="mt-1.5 h-1 bg-[#1e1e2a] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getConfidenceBarColor(node.confidence.value)}`}
                style={{ width: `${node.confidence.value}%` }}
              />
            </div>
          </div>

          {/* Completeness */}
          <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg px-3 py-2.5">
            <p className="text-[9px] uppercase tracking-widest text-[#555570] mb-1">Completeness</p>
            <p className={`text-sm font-bold font-mono ${getConfidenceColor(overallCompleteness)}`}>
              {overallCompleteness}%
            </p>
            <div className="mt-1.5 h-1 bg-[#1e1e2a] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getCompletenessBarColor(overallCompleteness)}`}
                style={{ width: `${overallCompleteness}%` }}
              />
            </div>
          </div>

          {/* Weight */}
          <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg px-3 py-2.5 text-center">
            <p className="text-[9px] uppercase tracking-widest text-[#555570] mb-1">Weight</p>
            <p className="text-sm font-bold font-mono text-[#e4e4ef]">{node.weight}/10</p>
          </div>

          {/* Growth */}
          <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg px-3 py-2.5 text-center">
            <p className="text-[9px] uppercase tracking-widest text-[#555570] mb-1">Growth</p>
            <p className={`text-sm font-bold font-mono ${growthVal !== null && growthVal > 0 ? 'text-emerald-400' : growthVal !== null && growthVal < 0 ? 'text-red-400' : 'text-[#e4e4ef]'}`}>
              {growthVal !== null ? `${growthVal > 0 ? '+' : ''}${growthVal}%` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Module Tabs + Copy Markdown */}
      <div className="px-6 mt-2">
        <div className="flex items-center justify-between border-b border-[#1e1e2a]">
          <div className="flex">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-[#f59e0b]'
                    : 'text-[#555570] hover:text-[#8888a0]'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#f59e0b]" />
                )}
              </button>
            ))}
          </div>
          <button
            onClick={copyModuleMarkdown}
            className="px-3 py-1.5 text-[10px] uppercase tracking-wider font-semibold rounded
              bg-[#1e1e2a] text-[#8888a0] hover:bg-[#2a2a3a] hover:text-[#e4e4ef] transition-colors mb-1"
          >
            {copyStatus === 'copied' ? '✓ Copied' : 'Copy Markdown'}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="px-6 py-4">
        {activeTab === 'node-master' ? (
          <NodeMasterDisplay node={node} />
        ) : !activeModule || activeModule.sections.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[#555570] text-sm">No module data yet — Edit this node to add content.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeModule.sections.map((section) => (
              <SectionCard
                key={section.id}
                section={section}
                isCollapsed={collapsedSections.has(section.id)}
                onToggle={() => toggleSection(section.id)}
                depth={0}
              />
            ))}
          </div>
        )}
      </div>

      {/* Edge List */}
      {node.edgeList.length > 0 && (
        <div className="px-6 pb-6">
          <h3 className="text-xs uppercase tracking-widest text-[#555570] font-semibold mb-3">Related Nodes</h3>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
            {node.edgeList.map((entity) => (
              <Link
                key={entity.reference}
                href={entity.nodeId ? `/nodes/${entity.nodeId}` : '#'}
                className="bg-[#111118] border border-[#1e1e2a] rounded-lg px-3 py-2 hover:border-[#f59e0b]/20 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#b0b0c0] group-hover:text-[#e4e4ef] truncate">{entity.displayName}</span>
                  <span className="text-[10px] text-[#555570] font-mono flex-shrink-0 ml-2">
                    {entity.relationshipCount}
                  </span>
                </div>
                {entity.exists && (
                  <span className="text-[9px] text-emerald-400/60">● exists</span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NodeMasterDisplay({ node }: { node: NodeType }) {
  const statusLabel = getStatusLabel(node);

  const rows = [
    { label: 'Status', value: statusLabel },
    { label: 'Node ID', value: node.id },
    { label: 'Node Name', value: node.name },
    { label: 'Node Type', value: `${node.type || node.category}: ${node.className}` },
    { label: 'Node Weight', value: `${node.weight}/10` },
    { label: 'Node Confidence', value: `${node.confidence.value}%` },
    { label: 'Node Fingerprint', value: node.fingerprint || node.description || '—' },
    { label: 'Commodity Tags', value: node.tags.length > 0 ? node.tags.join(', ') : '—' },
  ];

  return (
    <div className="bg-[#16161f] border border-[#1e1e2a] rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1e1e2a]">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#f59e0b]">
          NODE MASTER — {node.name.toUpperCase()}
        </h3>
      </div>
      <div className="divide-y divide-[#1e1e2a]">
        {rows.map((row) => (
          <div key={row.label} className="px-4 py-2.5 flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#555570] font-semibold">{row.label}</span>
            <span className="text-sm text-[#b0b0c0] font-mono">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionCard({
  section,
  isCollapsed,
  onToggle,
  depth,
}: {
  section: Section;
  isCollapsed: boolean;
  onToggle: () => void;
  depth: number;
}) {
  const [showSubs, setShowSubs] = useState<Set<string>>(new Set());

  function toggleSub(id: string) {
    setShowSubs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div
      className="bg-[#16161f] border border-[#1e1e2a] rounded-lg overflow-hidden animate-slide-in"
      style={{ marginLeft: depth > 0 ? `${depth * 16}px` : undefined }}
    >
      <button
        onClick={onToggle}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#1a1a25] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-[#555570]">{isCollapsed ? '▶' : '▼'}</span>
          <span className="text-sm font-semibold text-[#e4e4ef]">#{section.header}</span>
          {section.confidence.manualOverride && (
            <span className="text-[9px] text-[#f59e0b] font-mono">✎ Manual Override</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-[11px] cursor-default"
            title={EVIDENCE_TOOLTIPS[section.evidence]}
          >
            {EVIDENCE_ICONS[section.evidence]}
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded font-bold font-mono ${getConfidenceBadgeColor(section.confidence.value)}`}>
            {section.confidence.value}%
          </span>
        </div>
      </button>

      {/* Source / Year */}
      {!isCollapsed && (section.source || section.year) && (
        <div className="px-4 pb-1 flex items-center gap-3 text-[10px] text-[#555570]">
          {section.source && <span>Source: {section.source}</span>}
          {section.source && section.year && <span>|</span>}
          {section.year && <span>Year: {section.year}</span>}
        </div>
      )}

      {!isCollapsed && (
        <div className="px-4 pb-3">
          <div className="markdown-render text-sm">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {section.content || '_No content yet._'}
            </ReactMarkdown>
          </div>

          {section.subsections && section.subsections.length > 0 && (
            <div className="mt-3 space-y-2 border-l-2 border-[#f59e0b]/20 pl-3">
              {section.subsections.map((sub) => (
                <SectionCard
                  key={sub.id}
                  section={sub}
                  isCollapsed={showSubs.has(sub.id)}
                  onToggle={() => toggleSub(sub.id)}
                  depth={depth + 1}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getConfidenceBadgeColor(val: number): string {
  if (val >= 95) return 'text-emerald-400';
  if (val >= 85) return 'text-green-400';
  if (val >= 75) return 'text-lime-400';
  if (val >= 60) return 'text-yellow-400';
  if (val >= 40) return 'text-amber-400';
  if (val >= 20) return 'text-orange-400';
  return 'text-red-400';
}
