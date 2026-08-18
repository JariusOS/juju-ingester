'use client';

import { use, useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getNode, saveNode, addChange } from '@/lib/store';
import {
  getConfidenceColor,
  getConfidenceLabel,
  type Node as NodeType,
  type Section,
  type EvidenceType,
  type ModuleId,
} from '@/lib/types';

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

const EVIDENCE_OPTIONS: { value: EvidenceType; label: string }[] = [
  { value: 'direct', label: '● Direct' },
  { value: 'inherited', label: '↳ Inherited' },
  { value: 'derived', label: '∑ Derived' },
  { value: 'inferred', label: '≈ Inferred' },
  { value: 'manual', label: '✎ Manual Override' },
  { value: 'conflict', label: '⚠ Conflict' },
  { value: 'locked', label: '🔒 Locked' },
  { value: 'unverified', label: '? Unverified' },
  { value: 'recalculated', label: '⟳ Recalculated' },
];

const MODULE_TABS: { id: ModuleId; label: string }[] = [
  { id: 'node-dna', label: 'Node DNA' },
  { id: 'node-master', label: 'Node Master' },
  { id: 'origins', label: 'Origins' },
];

interface ConflictItem {
  sectionId: string;
  sectionHeader: string;
  field: string;
  existingValue: string;
  existingConfidence: number;
  newValue: string;
  newConfidence: number;
}

function mockExtract(text: string): Section[] {
  const sections: Section[] = [];
  const lines = text.split('\n');
  let current: Section | null = null;

  for (const line of lines) {
    if (line.startsWith('#')) {
      if (current) sections.push(current);
      current = {
        id: `section-${Date.now()}-${sections.length}`,
        header: line.replace(/^#+\s*/, ''),
        content: '',
        confidence: {
          value: 40,
          label: 'Unverified',
          manualOverride: false,
          evidence: 'inferred' as EvidenceType,
        },
        evidence: 'inferred' as EvidenceType,
      };
    } else if (current) {
      current.content += line + '\n';
    }
  }
  if (current) sections.push(current);

  return sections.map((s) => ({
    ...s,
    content: s.content.trim(),
    confidence: {
      ...s.confidence,
      value: Math.floor(Math.random() * 40) + 30,
      label: 'Unverified',
    },
  }));
}

function detectSimpleConflicts(newSections: Section[], existingSections: Section[]): ConflictItem[] {
  const conflicts: ConflictItem[] = [];
  for (const ns of newSections) {
    for (const es of existingSections) {
      if (ns.header.toLowerCase() === es.header.toLowerCase() && ns.content.trim() !== es.content.trim()) {
        conflicts.push({
          sectionId: es.id,
          sectionHeader: es.header,
          field: es.header,
          existingValue: es.content.slice(0, 120),
          existingConfidence: es.confidence.value,
          newValue: ns.content.slice(0, 120),
          newConfidence: ns.confidence.value,
        });
      }
    }
  }
  return conflicts;
}

interface ContextMenu {
  x: number;
  y: number;
  sectionId: string;
}

export default function EditNodePage({ params }: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = use(params);
  const [node, setNode] = useState<NodeType | null>(null);
  const [originalNode, setOriginalNode] = useState<NodeType | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleId>('node-dna');
  const [ingestInput, setIngestInput] = useState('');
  const [newSections, setNewSections] = useState<Section[]>([]);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [conflictSection, setConflictSection] = useState<Section | null>(null);
  const [editingConfidence, setEditingConfidence] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadNode = useCallback(async () => {
    try {
      const data = await getNode(nodeId);
      if (data) {
        setNode(data);
        setOriginalNode(structuredClone(data));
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

  useEffect(() => {
    if (node && originalNode) {
      setHasUnsaved(JSON.stringify(node) !== JSON.stringify(originalNode));
    }
  }, [node, originalNode]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Element)) {
        setContextMenu(null);
      }
    }
    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [contextMenu]);

  function handleIngest() {
    if (!ingestInput.trim() || !node) return;
    const extracted = mockExtract(ingestInput);

    const activeModuleData = node.modules.find((m) => m.id === activeModule);
    if (activeModuleData && activeModuleData.sections.length > 0) {
      const detected = detectSimpleConflicts(extracted, activeModuleData.sections);
      if (detected.length > 0) {
        setConflicts(detected);
        setConflictSection(extracted[0] || null);
        setIngestInput('');
        return;
      }
    }

    setNewSections((prev) => [...prev, ...extracted]);
    setIngestInput('');
  }

  function resolveConflict(resolution: 'existing' | 'new' | 'both') {
    if (conflicts.length === 0) return;

    if (resolution === 'new') {
      for (const conflict of conflicts) {
        setNode((prev) => {
          if (!prev) return prev;
          const modules = prev.modules.map((m) => {
            if (m.id === activeModule) {
              const sections = m.sections.map((s) =>
                s.id === conflict.sectionId
                  ? {
                      ...s,
                      content: conflict.newValue,
                      confidence: {
                        ...s.confidence,
                        value: conflict.newConfidence,
                        evidence: 'conflict' as EvidenceType,
                      },
                      evidence: 'conflict' as EvidenceType,
                    }
                  : s
              );
              return { ...m, sections };
            }
            return m;
          });
          return { ...prev, modules };
        });
      }
    } else if (resolution === 'both') {
      const pending = newSections.filter((ns) =>
        conflicts.some((c) => c.sectionHeader.toLowerCase() === ns.header.toLowerCase())
      );
      setNewSections((prev) => [...prev, ...pending]);
    }

    setConflicts([]);
    setConflictSection(null);
  }

  function rejectNewSection(sectionId: string) {
    setNewSections((prev) => prev.filter((s) => s.id !== sectionId));
  }

  function acceptNewSection(sectionId: string) {
    if (!node) return;
    const section = newSections.find((s) => s.id === sectionId);
    if (!section) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          return { ...m, sections: [...m.sections, { ...section, isNew: false }] };
        }
        return m;
      });
      return { ...prev, modules };
    });
    setNewSections((prev) => prev.filter((s) => s.id !== sectionId));
  }

  function toggleSection(sectionId: string) {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  }

  function startEdit(sectionId: string, content: string) {
    setEditingSection(sectionId);
    setEditContent(content);
  }

  function saveEdit(sectionId: string) {
    if (!node) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          const sections = m.sections.map((s) =>
            s.id === sectionId ? { ...s, content: editContent } : s
          );
          return { ...m, sections };
        }
        return m;
      });
      return { ...prev, modules };
    });
    setEditingSection(null);
    setEditContent('');
  }

  function cancelEdit() {
    setEditingSection(null);
    setEditContent('');
  }

  function moveSection(sectionId: string, direction: 'up' | 'down') {
    if (!node) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          const idx = m.sections.findIndex((s) => s.id === sectionId);
          if (idx === -1) return m;
          const arr = [...m.sections];
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= arr.length) return m;
          [arr[idx], arr[targetIdx]] = [arr[targetIdx], arr[idx]];
          return { ...m, sections: arr };
        }
        return m;
      });
      return { ...prev, modules };
    });
  }

  function duplicateSection(sectionId: string) {
    if (!node) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          const section = m.sections.find((s) => s.id === sectionId);
          if (!section) return m;
          const dupe: Section = {
            ...section,
            id: `section-${Date.now()}`,
            header: section.header + ' (copy)',
            isNew: true,
          };
          const idx = m.sections.findIndex((s) => s.id === sectionId);
          const arr = [...m.sections];
          arr.splice(idx + 1, 0, dupe);
          return { ...m, sections: arr };
        }
        return m;
      });
      return { ...prev, modules };
    });
  }

  function deleteSection(sectionId: string) {
    if (!node) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          return { ...m, sections: m.sections.filter((s) => s.id !== sectionId) };
        }
        return m;
      });
      return { ...prev, modules };
    });
  }

  function addSubsection(sectionId: string) {
    if (!node) return;
    const sub: Section = {
      id: `sub-${Date.now()}`,
      header: 'New Subsection',
      content: '',
      confidence: { value: 40, label: 'Unverified', manualOverride: false, evidence: 'inferred' },
      evidence: 'inferred',
      isNew: true,
    };
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          const sections = m.sections.map((s) => {
            if (s.id === sectionId) {
              return { ...s, subsections: [...(s.subsections || []), sub] };
            }
            return s;
          });
          return { ...m, sections };
        }
        return m;
      });
      return { ...prev, modules };
    });
  }

  function updateSectionConfidence(sectionId: string, value: number) {
    if (!node) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          const sections = m.sections.map((s) =>
            s.id === sectionId
              ? {
                  ...s,
                  confidence: {
                    ...s.confidence,
                    value,
                    manualOverride: true,
                    label: getConfidenceLabel(value),
                  },
                }
              : s
          );
          return { ...m, sections };
        }
        return m;
      });
      return { ...prev, modules };
    });
  }

  function updateSectionEvidence(sectionId: string, evidence: EvidenceType) {
    if (!node) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          const sections = m.sections.map((s) =>
            s.id === sectionId
              ? { ...s, evidence, confidence: { ...s.confidence, evidence } }
              : s
          );
          return { ...m, sections };
        }
        return m;
      });
      return { ...prev, modules };
    });
  }

  function updateSectionSourceYear(sectionId: string, field: 'source' | 'year', value: string) {
    if (!node) return;
    setNode((prev) => {
      if (!prev) return prev;
      const modules = prev.modules.map((m) => {
        if (m.id === activeModule) {
          const sections = m.sections.map((s) =>
            s.id === sectionId
              ? {
                  ...s,
                  [field]: value || undefined,
                  confidence: {
                    ...s.confidence,
                    [field]: value || undefined,
                  },
                }
              : s
          );
          return { ...m, sections };
        }
        return m;
      });
      return { ...prev, modules };
    });
  }

  async function handleSave() {
    if (!node) return;
    setSaving(true);
    try {
      await saveNode(node);
      if (originalNode) {
        await addChange({
          id: `change-${Date.now()}`,
          nodeId: node.id,
          moduleName: activeModule,
          sectionHeader: 'Manual Edit',
          oldValue: JSON.stringify(originalNode.modules.find((m) => m.id === activeModule)),
          newValue: JSON.stringify(node.modules.find((m) => m.id === activeModule)),
          reason: 'Manual edit via editor',
          confidenceBefore: originalNode.confidence.value,
          confidenceAfter: node.confidence.value,
          evidence: 'manual',
          timestamp: new Date().toISOString(),
        });
      }
      setOriginalNode(structuredClone(node));
      setHasUnsaved(false);
    } catch (err) {
      console.error('Failed to save:', err);
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    if (originalNode) {
      setNode(structuredClone(originalNode));
      setHasUnsaved(false);
      setNewSections([]);
      setConflicts([]);
      setConflictSection(null);
    }
  }

  function handleContextMenu(e: React.MouseEvent, sectionId: string) {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, sectionId });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#555570] text-sm font-mono animate-pulse">Loading editor...</div>
      </div>
    );
  }

  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-[#555570] text-sm">Node not found.</p>
        <Link href="/nodes" className="text-[#f59e0b] text-sm hover:underline">← Back to Registry</Link>
      </div>
    );
  }

  const activeModuleData = node.modules.find((m) => m.id === activeModule);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 py-3 border-b border-[#1e1e2a] flex items-center justify-between bg-[#111118]">
        <div className="flex items-center gap-3">
          <Link href={`/nodes/${nodeId}`} className="text-[#555570] hover:text-[#f59e0b] transition-colors text-sm">
            ← Back to Node
          </Link>
          <span className="text-[#555570]">|</span>
          <div>
            <h1 className="text-sm font-semibold text-[#e4e4ef]">
              EDIT: {node.name}
              <span className="text-[#555570]"> — </span>
              <span className="text-[#f59e0b]">{MODULE_TABS.find((t) => t.id === activeModule)?.label}</span>
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasUnsaved && <span className="w-2 h-2 rounded-full bg-[#f59e0b] animate-pulse" />}
          <button
            onClick={handleDiscard}
            disabled={!hasUnsaved}
            className="px-3 py-1.5 text-[10px] uppercase tracking-wider rounded
              bg-[#1e1e2a] text-[#8888a0] hover:bg-[#2a2a3a] transition-colors
              disabled:opacity-30 disabled:cursor-not-allowed font-semibold"
          >
            Discard
          </button>
          <button
            onClick={handleSave}
            disabled={!hasUnsaved || saving}
            className="px-4 py-1.5 text-[10px] uppercase tracking-wider rounded
              bg-[#f59e0b] text-[#0a0a0f] font-bold hover:bg-[#d97706] transition-colors
              disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {/* Module Selector */}
        <div className="flex border-b border-[#1e1e2a]">
          {MODULE_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveModule(tab.id);
                setEditingSection(null);
                setContextMenu(null);
                setEditingConfidence(null);
              }}
              className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors relative ${
                activeModule === tab.id
                  ? 'text-[#f59e0b]'
                  : 'text-[#555570] hover:text-[#8888a0]'
              }`}
            >
              {tab.label}
              {activeModule === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#f59e0b]" />
              )}
            </button>
          ))}
        </div>

        {/* Conflict Resolution Panel */}
        {conflicts.length > 0 && (
          <div className="bg-red-900/10 border border-red-500/30 rounded-lg overflow-hidden animate-slide-in">
            <div className="px-4 py-3 border-b border-red-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-red-400 text-sm">⚠</span>
                <span className="text-xs font-bold uppercase tracking-wider text-red-400">
                  {conflicts.length} Conflict{conflicts.length > 1 ? 's' : ''} Detected
                </span>
              </div>
              <button
                onClick={() => { setConflicts([]); setConflictSection(null); }}
                className="text-[10px] text-[#8888a0] hover:text-[#e4e4ef] transition-colors"
              >
                ✕ Dismiss
              </button>
            </div>
            <div className="p-4 space-y-3">
              {conflicts.map((c, i) => (
                <div key={i} className="bg-[#0a0a0f] rounded-lg border border-[#1e1e2a] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[#555570] font-semibold mb-2">
                    {c.sectionHeader}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#111118] rounded p-2 border border-[#1e1e2a]">
                      <p className="text-[9px] uppercase tracking-wider text-[#8888a0] mb-1">Existing</p>
                      <p className="text-xs text-[#b0b0c0] font-mono truncate">{c.existingValue}</p>
                      <p className="text-[10px] text-[#555570] mt-1">Confidence: {c.existingConfidence}%</p>
                    </div>
                    <div className="bg-[#111118] rounded p-2 border border-[#f59e0b]/20">
                      <p className="text-[9px] uppercase tracking-wider text-[#f59e0b] mb-1">New</p>
                      <p className="text-xs text-[#b0b0c0] font-mono truncate">{c.newValue}</p>
                      <p className="text-[10px] text-[#555570] mt-1">Confidence: {c.newConfidence}%</p>
                    </div>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-2 justify-end pt-1">
                <button
                  onClick={() => resolveConflict('existing')}
                  className="px-3 py-1.5 text-[10px] uppercase tracking-wider rounded
                    bg-[#1e1e2a] text-[#8888a0] hover:bg-[#2a2a3a] transition-colors font-semibold"
                >
                  Keep Existing
                </button>
                <button
                  onClick={() => resolveConflict('new')}
                  className="px-3 py-1.5 text-[10px] uppercase tracking-wider rounded
                    bg-[#f59e0b]/20 text-[#f59e0b] hover:bg-[#f59e0b]/30 transition-colors font-semibold"
                >
                  Use New
                </button>
                <button
                  onClick={() => resolveConflict('both')}
                  className="px-3 py-1.5 text-[10px] uppercase tracking-wider rounded
                    bg-emerald-900/30 text-emerald-400 hover:bg-emerald-900/50 transition-colors font-semibold"
                >
                  Keep Both
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mini Terminal Ingester */}
        <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg overflow-hidden">
          <div className="px-3 py-1.5 border-b border-[#1e1e2a] flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
            <span className="text-[10px] text-[#555570] ml-2 font-mono">juju-engine — quick ingest</span>
          </div>
          <textarea
            value={ingestInput}
            onChange={(e) => setIngestInput(e.target.value)}
            placeholder="Paste markdown or structured text here..."
            className="w-full h-32 bg-transparent p-4 text-sm font-mono text-emerald-400/90 placeholder-[#555570]
              focus:outline-none resize-none leading-relaxed"
          />
          <div className="px-3 py-2 border-t border-[#1e1e2a] flex items-center justify-between">
            <span className="text-[10px] text-[#555570] font-mono">{ingestInput.length} chars</span>
            <button
              onClick={handleIngest}
              disabled={!ingestInput.trim()}
              className="px-5 py-1.5 bg-[#f59e0b] text-[#0a0a0f] text-xs font-bold uppercase tracking-widest rounded
                hover:bg-[#d97706] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Ingest
            </button>
          </div>
        </div>

        {/* New extracted sections */}
        {newSections.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-[10px] uppercase tracking-widest text-[#555570] font-semibold">Extracted Sections</h3>
            {newSections.map((s) => (
              <div key={s.id} className="bg-[#16161f] border border-[#f59e0b]/20 rounded-lg overflow-hidden animate-slide-in">
                <div className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#f59e0b]/10 text-[#f59e0b] font-bold font-mono uppercase">
                      New
                    </span>
                    <span className="text-sm font-semibold text-[#e4e4ef]">#{s.header}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px]">{EVIDENCE_ICONS[s.evidence]}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold font-mono ${getConfidenceBadge(s.confidence.value)}`}>
                      {s.confidence.value}%
                    </span>
                  </div>
                </div>
                <div className="px-4 pb-3">
                  <p className="text-xs text-[#8888a0] font-mono whitespace-pre-wrap leading-relaxed bg-[#0a0a0f] rounded p-3 border border-[#1e1e2a]">
                    {s.content || '(empty)'}
                  </p>
                </div>
                <div className="px-4 py-2 border-t border-[#1e1e2a] flex items-center justify-end gap-2">
                  <button
                    onClick={() => rejectNewSection(s.id)}
                    className="px-3 py-1 text-[10px] uppercase tracking-wider rounded bg-red-900/30 text-red-400
                      hover:bg-red-900/50 transition-colors font-semibold"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => acceptNewSection(s.id)}
                    className="px-3 py-1 text-[10px] uppercase tracking-wider rounded bg-emerald-900/30 text-emerald-400
                      hover:bg-emerald-900/50 transition-colors font-semibold"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Current Module Sections */}
        <div>
          <h3 className="text-[10px] uppercase tracking-widest text-[#555570] font-semibold mb-3">
            Current Sections — {MODULE_TABS.find((t) => t.id === activeModule)?.label}
          </h3>
          {!activeModuleData || activeModuleData.sections.length === 0 ? (
            <p className="text-[#555570] text-xs text-center py-8">No sections yet. Use the ingester above to add content.</p>
          ) : (
            <div className="space-y-2">
              {activeModuleData.sections.map((section) => (
                <div
                  key={section.id}
                  onContextMenu={(e) => handleContextMenu(e, section.id)}
                  className="bg-[#16161f] border border-[#1e1e2a] rounded-lg overflow-hidden animate-slide-in"
                >
                  {/* Section header */}
                  <button
                    onClick={() => toggleSection(section.id)}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#1a1a25] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-[#555570]">
                        {collapsedSections.has(section.id) ? '▶' : '▼'}
                      </span>
                      <span className="text-sm font-semibold text-[#e4e4ef]">#{section.header}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {section.isNew && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#f59e0b]/10 text-[#f59e0b] font-bold font-mono">
                          NEW
                        </span>
                      )}
                      <span className="text-[11px]">{EVIDENCE_ICONS[section.evidence]}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold font-mono ${getConfidenceBadge(section.confidence.value)}`}>
                        {section.confidence.value}%
                      </span>
                      {section.confidence.manualOverride && (
                        <span className="text-[9px] text-[#f59e0b] font-mono">✎</span>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingConfidence(editingConfidence === section.id ? null : section.id);
                        }}
                        className="text-[10px] text-[#555570] hover:text-[#f59e0b] transition-colors px-1"
                        title="Manual confidence override"
                      >
                        ✎
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(section.id, section.content);
                        }}
                        className="text-[10px] text-[#555570] hover:text-[#f59e0b] transition-colors px-1"
                      >
                        ✐
                      </button>
                    </div>
                  </button>

                  {/* Source / Year inline inputs */}
                  {!collapsedSections.has(section.id) && (
                    <div className="px-4 pb-2 flex items-center gap-3">
                      <span className="text-[10px] text-[#555570]">Source:</span>
                      <input
                        type="text"
                        value={section.source || ''}
                        onChange={(e) => updateSectionSourceYear(section.id, 'source', e.target.value)}
                        placeholder="e.g. OPEC"
                        className="bg-[#0a0a0f] border border-[#1e1e2a] rounded px-2 py-0.5 text-[10px] text-[#b0b0c0]
                          placeholder-[#555570] focus:outline-none focus:border-[#f59e0b]/30 w-24"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <span className="text-[10px] text-[#555570]">Year:</span>
                      <input
                        type="text"
                        value={section.year || ''}
                        onChange={(e) => updateSectionSourceYear(section.id, 'year', e.target.value)}
                        placeholder="e.g. 2024"
                        className="bg-[#0a0a0f] border border-[#1e1e2a] rounded px-2 py-0.5 text-[10px] text-[#b0b0c0]
                          placeholder-[#555570] focus:outline-none focus:border-[#f59e0b]/30 w-16"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  )}

                  {/* Confidence Override Panel */}
                  {editingConfidence === section.id && !collapsedSections.has(section.id) && (
                    <div className="px-4 pb-2">
                      <div className="bg-[#0a0a0f] border border-[#1e1e2a] rounded-lg p-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-wider text-[#555570] font-semibold">
                            Confidence Override
                          </span>
                          {section.confidence.manualOverride && (
                            <span className="text-[9px] text-[#f59e0b] font-mono">✎ Manual Override Active</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={section.confidence.value}
                            onChange={(e) => updateSectionConfidence(section.id, parseInt(e.target.value))}
                            className="flex-1 h-1 accent-[#f59e0b] cursor-pointer"
                          />
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={section.confidence.value}
                            onChange={(e) => {
                              const v = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
                              updateSectionConfidence(section.id, v);
                            }}
                            className="w-14 bg-[#111118] border border-[#1e1e2a] rounded px-2 py-1 text-[10px] text-[#e4e4ef]
                              font-mono text-center focus:outline-none focus:border-[#f59e0b]/30"
                          />
                          <span className="text-[10px] text-[#555570]">%</span>
                        </div>
                        {/* Evidence Type Selector */}
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[#555570]">Evidence:</span>
                          <select
                            value={section.evidence}
                            onChange={(e) => updateSectionEvidence(section.id, e.target.value as EvidenceType)}
                            className="bg-[#111118] border border-[#1e1e2a] rounded px-2 py-1 text-[10px] text-[#b0b0c0]
                              focus:outline-none focus:border-[#f59e0b]/30 cursor-pointer"
                          >
                            {EVIDENCE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Section content */}
                  {!collapsedSections.has(section.id) && (
                    <div className="px-4 pb-3">
                      {editingSection === section.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-full h-40 bg-[#0a0a0f] border border-[#f59e0b]/30 rounded p-3
                              text-xs font-mono text-[#b0b0c0] focus:outline-none resize-none leading-relaxed"
                          />
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              onClick={cancelEdit}
                              className="px-3 py-1 text-[10px] uppercase tracking-wider rounded
                                bg-[#1e1e2a] text-[#8888a0] hover:bg-[#2a2a3a] transition-colors font-semibold"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => saveEdit(section.id)}
                              className="px-3 py-1 text-[10px] uppercase tracking-wider rounded
                                bg-[#f59e0b] text-[#0a0a0f] font-bold hover:bg-[#d97706] transition-colors"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="markdown-render text-sm">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {section.content || '_No content yet._'}
                          </ReactMarkdown>
                        </div>
                      )}

                      {/* Subsections */}
                      {section.subsections && section.subsections.length > 0 && (
                        <div className="mt-3 space-y-2 border-l-2 border-[#f59e0b]/20 pl-3">
                          {section.subsections.map((sub) => (
                            <SubSectionCard
                              key={sub.id}
                              section={sub}
                              isCollapsed={collapsedSections.has(sub.id)}
                              onToggle={() => toggleSection(sub.id)}
                              onEdit={() => startEdit(sub.id, sub.content)}
                              isEditing={editingSection === sub.id}
                              editContent={editContent}
                              onEditChange={setEditContent}
                              onSave={() => saveEdit(sub.id)}
                              onCancelEdit={cancelEdit}
                              onContextMenu={(e) => handleContextMenu(e, sub.id)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          ref={menuRef}
          className="fixed z-50 bg-[#16161f] border border-[#2a2a3a] rounded-lg shadow-xl py-1 min-w-[160px] animate-fade-in"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          {[
            { label: 'Edit Section', icon: '✎', action: () => {
              const s = findSection(node, contextMenu.sectionId);
              if (s) startEdit(s.id, s.content);
            }},
            { label: 'Move Up', icon: '↑', action: () => moveSection(contextMenu.sectionId, 'up') },
            { label: 'Move Down', icon: '↓', action: () => moveSection(contextMenu.sectionId, 'down') },
            { label: 'Add Subsection', icon: '+', action: () => addSubsection(contextMenu.sectionId) },
            { label: 'Duplicate', icon: '⧉', action: () => duplicateSection(contextMenu.sectionId) },
            { label: 'Delete', icon: '🗑', action: () => deleteSection(contextMenu.sectionId), danger: true },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => {
                item.action();
                setContextMenu(null);
              }}
              className={`w-full px-3 py-2 text-xs text-left flex items-center gap-2 hover:bg-[#1e1e2a] transition-colors ${
                item.danger ? 'text-red-400 hover:bg-red-900/20' : 'text-[#b0b0c0]'
              }`}
            >
              <span className="w-4 text-center text-[10px]">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function findSection(node: NodeType, sectionId: string): Section | null {
  for (const mod of node.modules) {
    const found = mod.sections.find((s) => s.id === sectionId);
    if (found) return found;
    for (const s of mod.sections) {
      if (s.subsections) {
        const sub = s.subsections.find((sub) => sub.id === sectionId);
        if (sub) return sub;
      }
    }
  }
  return null;
}

function SubSectionCard({
  section,
  isCollapsed,
  onToggle,
  onEdit,
  isEditing,
  editContent,
  onEditChange,
  onSave,
  onCancelEdit,
  onContextMenu,
}: {
  section: Section;
  isCollapsed: boolean;
  onToggle: () => void;
  onEdit: () => void;
  isEditing: boolean;
  editContent: string;
  onEditChange: (v: string) => void;
  onSave: () => void;
  onCancelEdit: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}) {
  return (
    <div
      onContextMenu={onContextMenu}
      className="bg-[#111118] border border-[#1e1e2a] rounded overflow-hidden"
    >
      <button
        onClick={onToggle}
        className="w-full px-3 py-2 flex items-center justify-between hover:bg-[#16161f] transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-[#555570]">{isCollapsed ? '▶' : '▼'}</span>
          <span className="text-xs font-semibold text-[#d4d4e0]">#{section.header}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px]">{EVIDENCE_ICONS[section.evidence]}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold font-mono ${getConfidenceBadge(section.confidence.value)}`}>
            {section.confidence.value}%
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="text-[10px] text-[#555570] hover:text-[#f59e0b] transition-colors px-1"
          >
            ✎
          </button>
        </div>
      </button>
      {!isCollapsed && (
        <div className="px-3 pb-2">
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editContent}
                onChange={(e) => onEditChange(e.target.value)}
                className="w-full h-28 bg-[#0a0a0f] border border-[#f59e0b]/30 rounded p-2
                  text-xs font-mono text-[#b0b0c0] focus:outline-none resize-none leading-relaxed"
              />
              <div className="flex items-center gap-2 justify-end">
                <button onClick={onCancelEdit} className="px-2 py-0.5 text-[10px] rounded bg-[#1e1e2a] text-[#8888a0] hover:bg-[#2a2a3a] transition-colors">
                  Cancel
                </button>
                <button onClick={onSave} className="px-2 py-0.5 text-[10px] rounded bg-[#f59e0b] text-[#0a0a0f] font-bold hover:bg-[#d97706] transition-colors">
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div className="markdown-render text-xs">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {section.content || '_No content._'}
              </ReactMarkdown>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getConfidenceBadge(val: number): string {
  if (val >= 95) return 'text-emerald-400';
  if (val >= 85) return 'text-green-400';
  if (val >= 75) return 'text-lime-400';
  if (val >= 60) return 'text-yellow-400';
  if (val >= 40) return 'text-amber-400';
  if (val >= 20) return 'text-orange-400';
  return 'text-red-400';
}
