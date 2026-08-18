'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import type { Node, NodeCategory, ModuleId, Section, Change, EvidenceType, NodeTypeDefinition } from '@/lib/types';
import { getConfidenceLabel, getConfidenceColor } from '@/lib/types';
import {
  getAllNodes,
  getNode,
  saveNode,
  addChange,
  touchRecentlyCreated,
  savePreset,
  getPreset,
  getNodeTypes,
} from '@/lib/store';
import {
  processIngestion,
  extractEntities,
  calculateCompleteness,
  formatAsJujuMarkdown,
  type IngestionResult,
  type Conflict,
  type EntityRef,
  type TerminalStep,
  type MappedSection,
} from '@/engine/juju-engine';

type Phase = 'paste' | 'targeting' | 'processing' | 'terminal' | 'output' | 'done';

type OutputTab = 'rendered' | 'raw';

export default function IngestPage() {
  const [input, setInput] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [selectedModule, setSelectedModule] = useState<ModuleId | ''>('');
  const [phase, setPhase] = useState<Phase>('paste');

  const [allNodes, setAllNodes] = useState<Node[]>([]);
  const [nodeTypes, setNodeTypes] = useState<NodeTypeDefinition[]>([]);
  const [targetNode, setTargetNode] = useState<Node | null>(null);

  const [result, setResult] = useState<IngestionResult | null>(null);
  const [outputTab, setOutputTab] = useState<OutputTab>('rendered');

  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [entities, setEntities] = useState<EntityRef[]>([]);
  const [conflictResolutions, setConflictResolutions] = useState<Record<number, 'existing' | 'new' | 'both'>>({});
  const [entityActions, setEntityActions] = useState<Record<number, 'create' | 'ignore'>>({});

  const terminalRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filteredNodes = allNodes.filter((n) => {
    if (selectedType && n.category !== selectedType) return false;
    if (selectedClass && n.className !== selectedClass) return false;
    return true;
  });

  const classesForType = nodeTypes
    .filter((nt) => !selectedType || nt.id === selectedType)
    .flatMap((nt) => nt.classes);

  const uniqueClasses = Array.from(
    new Map(classesForType.map((c) => [c.id, c])).values()
  );

  const detectedElements = input
    ? input.split('\n').filter((l) => l.trim().length > 0).length
    : 0;

  const canProceed = input.trim().length > 0;

  useEffect(() => {
    getAllNodes()
      .then(setAllNodes)
      .catch(console.error);
    getNodeTypes()
      .then((types) => {
        setNodeTypes(types);
        if (types.length === 0) {
          import('@/lib/store').then((m) =>
            m.initializeDefaultNodeTypes().then(() => getNodeTypes().then(setNodeTypes))
          );
        }
      })
      .catch(console.error);
    getPreset().then((p) => {
      if (p) {
        if (p.nodeType) setSelectedType(p.nodeType);
        if (p.nodeClass) setSelectedClass(p.nodeClass);
        if (p.nodeId) setSelectedNodeId(p.nodeId);
        if (p.moduleName) setSelectedModule(p.moduleName as ModuleId);
      }
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedNodeId) {
      getNode(selectedNodeId).then((n) => setTargetNode(n || null)).catch(console.error);
    } else {
      setTargetNode(null);
    }
  }, [selectedNodeId, allNodes]);

  useEffect(() => {
    if (phase === 'terminal' && terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [terminalLines, phase]);

  const persistPreset = useCallback(() => {
    savePreset({
      nodeType: selectedType || undefined,
      nodeClass: selectedClass || undefined,
      nodeId: selectedNodeId || undefined,
      moduleName: selectedModule || undefined,
      lastUsedAt: new Date().toISOString(),
    }).catch(console.error);
  }, [selectedType, selectedClass, selectedNodeId, selectedModule]);

  useEffect(() => {
    persistPreset();
  }, [selectedType, selectedClass, selectedNodeId, selectedModule, persistPreset]);

  function getTerminalLinesForStep(step: TerminalStep): string {
    const icon = step.status === 'error' ? '⚠' : '✓';
    const color = step.status === 'error' ? 'text-red-400' : 'text-emerald-400';
    return `${icon} ${step.step}${step.detail ? ` — ${step.detail}` : ''}`;
  }

  async function handleJujuIt() {
    if (!selectedNodeId || !selectedModule || !input.trim()) return;

    setPhase('processing');
    setTerminalLines([]);
    setConflicts([]);
    setEntities([]);
    setConflictResolutions({});
    setEntityActions({});
    setResult(null);

    const nodes = await getAllNodes();
    const node = await getNode(selectedNodeId);

    setTerminalLines(['> Reading source...']);

    await delay(300);

    setTerminalLines((prev) => [...prev, '> Parsing structure...']);

    await delay(250);

    const ingestionResult = await processIngestion(input, node ?? null, selectedModule, nodes);

    for (const step of ingestionResult.terminalSteps) {
      setTerminalLines((prev) => [...prev, `> ${step.step}...`]);
      await delay(200 + Math.random() * 200);
      setTerminalLines((prev) => [...prev, getTerminalLinesForStep(step)]);
      await delay(150);
    }

    const parsedElements = (await import('@/engine/juju-engine')).parseInput(input);
    const entityRefs = extractEntities(input, nodes);

    setTerminalLines((prev) => [...prev, `> ${parsedElements.length} structural elements detected`]);
    await delay(200);
    setTerminalLines((prev) => [...prev, `> ${entityRefs.length} entities identified`]);
    await delay(200);

    const existingSections = node?.modules.find((m) => m.id === selectedModule)?.sections || [];

    const populatedCount = ingestionResult.sections.filter(
      (s) => s.content.trim().length > 0
    ).length;
    const conflictCount = ingestionResult.conflicts.length;
    const avgConfidence =
      ingestionResult.sections.length > 0
        ? Math.round(
            ingestionResult.sections.reduce((a, s) => a + s.confidence, 0) /
              ingestionResult.sections.length
          )
        : 0;

    setTerminalLines((prev) => [
      ...prev,
      `> ${populatedCount} sections populated`,
    ]);
    await delay(200);
    setTerminalLines((prev) => [
      ...prev,
      `> ${conflictCount} conflicts detected`,
    ]);
    await delay(200);
    setTerminalLines((prev) => [
      ...prev,
      `> ${ingestionResult.newSections.length} new sections detected`,
    ]);
    await delay(200);
    setTerminalLines((prev) => [
      ...prev,
      `> ${ingestionResult.entities.filter((e) => !e.exists).length} new entities detected`,
    ]);
    await delay(200);
    setTerminalLines((prev) => [
      ...prev,
      `> ${avgConfidence}% average confidence`,
    ]);
    await delay(200);
    setTerminalLines((prev) => [...prev, '> Rendering Markdown...']);
    await delay(300);
    setTerminalLines((prev) => [...prev, '> COMPLETE']);

    setResult(ingestionResult);
    setConflicts(ingestionResult.conflicts);
    setEntities(ingestionResult.entities);

    await delay(500);
    setPhase('output');
  }

  async function handleApplyToNode() {
    if (!targetNode || !selectedModule || !result) return;

    const updatedNode = { ...targetNode };
    let modIdx = updatedNode.modules.findIndex((m) => m.id === selectedModule);

    if (modIdx === -1) {
      const moduleName =
        selectedModule === 'node-master'
          ? 'Node Master'
          : selectedModule === 'node-dna'
            ? 'Node DNA'
            : 'Origins';
      updatedNode.modules.push({
        id: selectedModule as ModuleId,
        name: moduleName,
        markdown: '',
        confidence: { value: 0, label: 'Unknown', manualOverride: false, evidence: 'unverified' },
        completeness: 0,
        sections: [],
      });
      modIdx = updatedNode.modules.length - 1;
    }

    const mod = updatedNode.modules[modIdx];

    for (const section of result.sections) {
      const conflictIdx = result.conflicts.findIndex(
        (c) => c.sectionHeader === section.header
      );
      const resolution =
        conflictIdx >= 0 ? conflictResolutions[conflictIdx] : undefined;

      if (conflictIdx >= 0 && resolution === 'existing') continue;
      if (conflictIdx >= 0 && resolution === 'both') {
        const existingIdx = mod.sections.findIndex(
          (s) => s.header === section.header
        );
        if (existingIdx >= 0) {
          const existing = mod.sections[existingIdx];
          mod.sections[existingIdx] = {
            ...existing,
            content: existing.content + '\n\n' + section.content,
            confidence: {
              value: Math.max(existing.confidence.value, section.confidence),
              label: getConfidenceLabel(Math.max(existing.confidence.value, section.confidence)),
              manualOverride: false,
              evidence: 'conflict' as EvidenceType,
            },
            evidence: 'conflict',
          };
        } else {
          mod.sections.push({
            id: `section-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            header: section.header,
            content: section.content,
            confidence: {
              value: section.confidence,
              label: getConfidenceLabel(section.confidence),
              manualOverride: false,
              evidence: section.evidence,
            },
            evidence: section.evidence,
            isNew: section.isSuggested,
          });
        }
        continue;
      }

      const existingIdx = mod.sections.findIndex(
        (s) => s.header === section.header
      );

      if (existingIdx >= 0) {
        mod.sections[existingIdx] = {
          ...mod.sections[existingIdx],
          content: section.content,
          confidence: {
            value: section.confidence,
            label: getConfidenceLabel(section.confidence),
            manualOverride: false,
            evidence: section.evidence,
          },
          evidence: section.evidence,
        };
      } else {
        mod.sections.push({
          id: `section-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          header: section.header,
          content: section.content,
          confidence: {
            value: section.confidence,
            label: getConfidenceLabel(section.confidence),
            manualOverride: false,
            evidence: section.evidence,
          },
          evidence: section.evidence,
          isNew: section.isSuggested,
        });
      }
    }

    mod.markdown = formatAsJujuMarkdown(
      mod.sections.map((s, i) => ({
        sectionId: s.id,
        header: s.header,
        content: s.content,
        confidence: s.confidence.value,
        evidence: s.evidence,
        isSuggested: !!s.isNew,
        order: i,
      })),
      updatedNode.name
    );

    const completeness = calculateCompleteness(updatedNode);
    updatedNode.completeness = completeness.overall;
    updatedNode.unread = true;

    await saveNode(updatedNode);

    await addChange({
      id: `change-${Date.now()}`,
      nodeId: updatedNode.id,
      moduleName: selectedModule,
      sectionHeader: result.sections.map((s) => s.header).join(', '),
      oldValue: 'Previous state',
      newValue: `Applied ${result.sections.length} sections from ingestion`,
      reason: 'Bulk ingestion via Juju Engine',
      confidenceBefore: targetNode.confidence.value,
      confidenceAfter: updatedNode.confidence.value,
      evidence: 'manual',
      timestamp: new Date().toISOString(),
    });

    await touchRecentlyCreated(updatedNode.id, updatedNode.name, updatedNode.category);

    setAllNodes(await getAllNodes());
    setTargetNode(updatedNode);

    setPhase('done');
    setTerminalLines((prev) => [...prev, '> Applied to node successfully']);
  }

  function handleCopyMarkdown() {
    if (result?.markdown) {
      navigator.clipboard.writeText(result.markdown).catch(console.error);
    }
  }

  function handleClear() {
    setInput('');
    setSelectedType('');
    setSelectedClass('');
    setSelectedNodeId('');
    setSelectedModule('');
    setPhase('paste');
    setTerminalLines([]);
    setResult(null);
    setConflicts([]);
    setEntities([]);
    setConflictResolutions({});
    setEntityActions({});
    setTargetNode(null);
    setOutputTab('rendered');
  }

  function handleConflictResolution(idx: number, resolution: 'existing' | 'new' | 'both') {
    setConflictResolutions((prev) => ({ ...prev, [idx]: resolution }));
  }

  function handleEntityAction(idx: number, action: 'create' | 'ignore') {
    setEntityActions((prev) => ({ ...prev, [idx]: action }));
  }

  const moduleLabels: Record<ModuleId, string> = {
    'node-master': 'Node Master',
    'node-dna': 'Node DNA',
    origins: 'Origins',
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

        {/* SECTION 1: PASTE */}
        <section className="space-y-2">
          <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg overflow-hidden">
            <div className="px-3 py-1.5 border-b border-[#1e1e2a] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
              <span className="text-[10px] text-[#555570] ml-2 font-mono">
                juju-engine — source.md
              </span>
            </div>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={"Paste source material here...\n\nTables, reports, ChatGPT output, bullet lists, fragments, mixed Markdown..."}
              className="w-full bg-transparent p-4 text-sm font-mono text-emerald-400/90 placeholder-[#555570]
                focus:outline-none resize-none leading-relaxed"
              style={{ minHeight: '200px' }}
            />
            <div className="px-3 py-2 border-t border-[#1e1e2a] flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-[10px] text-[#555570] font-mono">
                  {input.length.toLocaleString()} chars
                </span>
                <span className="text-[10px] text-[#555570] font-mono">
                  {detectedElements} elements
                </span>
              </div>
              <button
                onClick={() => textareaRef.current?.focus()}
                className="text-[10px] text-[#555570] hover:text-[#8888a0] transition-colors font-mono"
              >
                FOCUS
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 2: TARGET SELECTION */}
        <section className="space-y-3">
          <div className="grid grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-[#555570] font-semibold">
                Node Type
              </label>
              <select
                value={selectedType}
                onChange={(e) => {
                  setSelectedType(e.target.value);
                  setSelectedClass('');
                  setSelectedNodeId('');
                }}
                className="w-full bg-[#111118] border border-[#1e1e2a] rounded px-3 py-2 text-sm text-[#e4e4ef]
                  focus:outline-none focus:border-[#f59e0b]/40 transition-colors font-mono appearance-none
                  cursor-pointer"
              >
                <option value="">All</option>
                <option value="comNODE">comNODE</option>
                <option value="geoNODE">geoNODE</option>
                <option value="orgNODE">orgNODE</option>
                <option value="infraNODE">infraNODE</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-[#555570] font-semibold">
                Node Class
              </label>
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setSelectedNodeId('');
                }}
                className="w-full bg-[#111118] border border-[#1e1e2a] rounded px-3 py-2 text-sm text-[#e4e4ef]
                  focus:outline-none focus:border-[#f59e0b]/40 transition-colors font-mono appearance-none
                  cursor-pointer"
              >
                <option value="">All</option>
                {uniqueClasses.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-[#555570] font-semibold">
                Node
              </label>
              <select
                value={selectedNodeId}
                onChange={(e) => setSelectedNodeId(e.target.value)}
                className="w-full bg-[#111118] border border-[#1e1e2a] rounded px-3 py-2 text-sm text-[#e4e4ef]
                  focus:outline-none focus:border-[#f59e0b]/40 transition-colors font-mono appearance-none
                  cursor-pointer"
              >
                <option value="">Select node</option>
                {filteredNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} ({n.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-[#555570] font-semibold">
                Module
              </label>
              <select
                value={selectedModule}
                onChange={(e) => setSelectedModule(e.target.value as ModuleId | '')}
                className="w-full bg-[#111118] border border-[#1e1e2a] rounded px-3 py-2 text-sm text-[#e4e4ef]
                  focus:outline-none focus:border-[#f59e0b]/40 transition-colors font-mono appearance-none
                  cursor-pointer"
              >
                <option value="node-dna">Node DNA</option>
                <option value="node-master">Node Master</option>
                <option value="origins">Origins</option>
              </select>
            </div>
          </div>

          {!selectedNodeId && input.trim().length === 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] text-[#555570] font-mono uppercase tracking-wider">
                Analyzing input...
              </span>
              {['commodity data', 'country report', 'production stats', 'trade figures'].map(
                (chip) => (
                  <span
                    key={chip}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-[#16161f] border border-[#1e1e2a] text-[#555570] font-mono"
                  >
                    {chip}
                  </span>
                )
              )}
            </div>
          )}

          {targetNode && (
            <div className="flex items-center gap-3 text-[10px] font-mono text-[#8888a0]">
              <span className="text-[#f59e0b]">●</span>
              <span>
                Target: <strong className="text-[#e4e4ef]">{targetNode.name}</strong>
              </span>
              <span className="text-[#555570]">|</span>
              <span>
                Module: <strong className="text-[#e4e4ef]">{moduleLabels[selectedModule as ModuleId]}</strong>
              </span>
              <span className="text-[#555570]">|</span>
              <span>
                Confidence: <strong className={getConfidenceColor(targetNode.confidence.value)}>
                  {targetNode.confidence.value}%
                </strong>
              </span>
            </div>
          )}
        </section>

        {/* SECTION 3: JUJU IT BUTTON */}
        <section>
          <button
            onClick={handleJujuIt}
            disabled={!selectedNodeId || !selectedModule || !input.trim() || phase === 'processing'}
            className="w-full py-4 rounded-lg font-bold text-lg uppercase tracking-widest transition-all
              disabled:opacity-30 disabled:cursor-not-allowed
              bg-[#f59e0b] text-[#0a0a0f] hover:bg-[#d97706] active:scale-[0.99]"
          >
            {phase === 'processing' ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-pulse">PROCESSING</span>
                <span className="inline-block w-2 h-2 rounded-full bg-[#0a0a0f] animate-bounce" />
              </span>
            ) : (
              'JUJU IT'
            )}
          </button>
        </section>

        {/* SECTION 4: TERMINAL */}
        {(phase === 'processing' || phase === 'terminal' || phase === 'output' || phase === 'done') &&
          terminalLines.length > 0 && (
            <section>
              <div
                ref={terminalRef}
                className="bg-[#0a0a0f] border border-[#1e1e2a] rounded-lg p-4 font-mono text-sm space-y-1 overflow-y-auto"
                style={{ maxHeight: '300px' }}
              >
                {terminalLines.map((line, i) => (
                  <div
                    key={i}
                    className={`animate-slide-in ${
                      line.startsWith('✓')
                        ? 'text-emerald-400'
                        : line.startsWith('⚠')
                          ? 'text-red-400'
                          : line === '> COMPLETE'
                            ? 'text-[#f59e0b] font-bold'
                            : line.startsWith('>')
                              ? 'text-[#8888a0]'
                              : 'text-[#b0b0c0]'
                    }`}
                  >
                    {line}
                  </div>
                ))}
                {phase === 'processing' && (
                  <div className="text-[#f59e0b] terminal-cursor" />
                )}
              </div>
            </section>
          )}

        {/* SECTION 5: OUTPUT */}
        {phase === 'output' && result && (
          <section className="space-y-4 animate-fade-in">
            {/* Stats bar */}
            <div className="grid grid-cols-4 gap-3">
              {[
                {
                  label: 'Sections Populated',
                  value: result.sections.filter((s) => s.content.trim().length > 0).length,
                  color: 'text-emerald-400',
                },
                {
                  label: 'Conflicts Found',
                  value: result.conflicts.length,
                  color: result.conflicts.length > 0 ? 'text-red-400' : 'text-emerald-400',
                },
                {
                  label: 'Entities Detected',
                  value: result.entities.length,
                  color: 'text-[#f59e0b]',
                },
                {
                  label: 'Confidence Avg',
                  value:
                    result.sections.length > 0
                      ? `${Math.round(
                          result.sections.reduce((a, s) => a + s.confidence, 0) /
                            result.sections.length
                        )}%`
                      : '0%',
                  color: 'text-[#3b82f6]',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-3 text-center"
                >
                  <div className={`text-xl font-bold font-mono ${stat.color}`}>
                    {stat.value}
                  </div>
                  <div className="text-[10px] uppercase tracking-widest text-[#555570] mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Output tabs */}
            <div className="flex gap-1 border-b border-[#1e1e2a]">
              {(['rendered', 'raw'] as OutputTab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setOutputTab(tab)}
                  className={`px-4 py-2 text-[10px] uppercase tracking-widest font-semibold transition-colors border-b-2 -mb-px ${
                    outputTab === tab
                      ? 'border-[#f59e0b] text-[#f59e0b]'
                      : 'border-transparent text-[#555570] hover:text-[#8888a0]'
                  }`}
                >
                  {tab === 'rendered' ? 'Rendered' : 'Raw Markdown'}
                </button>
              ))}
            </div>

            <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg overflow-hidden">
              {outputTab === 'rendered' ? (
                <div className="p-4 markdown-render">
                  {result.sections.map((section, i) => (
                    <div key={i} className="mb-4">
                      <h2 className="text-sm font-semibold text-[#e4e4ef] border-b border-[#1e1e2a] pb-1 mb-2">
                        {section.header}
                        {section.isSuggested && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#3b82f6]/10 text-[#3b82f6] font-mono">
                            AI Suggested
                          </span>
                        )}
                      </h2>
                      <pre className="text-xs text-[#b0b0c0] font-mono whitespace-pre-wrap leading-relaxed">
                        {section.content || '(empty)'}
                      </pre>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`text-[10px] font-mono ${getConfidenceColor(
                            section.confidence
                          )}`}
                        >
                          {section.confidence}% — {getConfidenceLabel(section.confidence)}
                        </span>
                        <span className="text-[10px] text-[#555570] font-mono">
                          {section.evidence}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="p-4 text-xs font-mono text-emerald-400/80 whitespace-pre-wrap leading-relaxed overflow-y-auto">
                  {result.markdown}
                </pre>
              )}
            </div>
          </section>
        )}

        {/* SECTION 6: ACTION BAR */}
        {phase === 'output' && result && (
          <section className="flex gap-3">
            <button
              onClick={handleCopyMarkdown}
              className="flex-1 py-3 rounded-lg font-bold text-sm uppercase tracking-widest transition-all
                bg-[#f59e0b] text-[#0a0a0f] hover:bg-[#d97706] active:scale-[0.99]"
            >
              COPY MARKDOWN
            </button>
            <button
              onClick={handleApplyToNode}
              disabled={!targetNode}
              className="flex-1 py-3 rounded-lg font-bold text-sm uppercase tracking-widest transition-all
                bg-emerald-600 text-white hover:bg-emerald-500 active:scale-[0.99]
                disabled:opacity-30 disabled:cursor-not-allowed"
            >
              APPLY TO NODE
            </button>
            <button
              onClick={handleClear}
              className="px-6 py-3 rounded-lg font-bold text-sm uppercase tracking-widest transition-all
                bg-[#1e1e2a] text-[#8888a0] hover:bg-[#2a2a3a] hover:text-[#e4e4ef] active:scale-[0.99]"
            >
              CLEAR
            </button>
          </section>
        )}

        {phase === 'done' && (
          <section className="text-center py-4 animate-fade-in">
            <p className="text-emerald-400 font-mono text-sm">
              ✓ Ingestion complete. Node updated successfully.
            </p>
            <button
              onClick={handleClear}
              className="mt-3 text-[10px] uppercase tracking-widest text-[#555570] hover:text-[#8888a0] transition-colors font-mono"
            >
              Start New Ingestion
            </button>
          </section>
        )}

        {/* SECTION 7: CONFLICTS */}
        {conflicts.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-red-400 font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              Conflicts Detected ({conflicts.length})
            </h3>
            {conflicts.map((conflict, idx) => (
              <div
                key={idx}
                className="bg-[#111118] border border-red-900/30 rounded-lg overflow-hidden"
              >
                <div className="px-4 py-3">
                  <div className="text-[10px] uppercase tracking-widest text-[#555570] mb-2">
                    {conflict.sectionHeader} — {conflict.field}
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="bg-[#0a0a0f] rounded p-2">
                      <div className="text-[10px] text-[#555570] mb-1">Existing</div>
                      <div className="text-xs font-mono text-[#b0b0c0]">
                        {conflict.oldValue}
                      </div>
                      <div className="text-[10px] font-mono text-orange-400 mt-1">
                        {conflict.confidenceBefore}% confidence
                      </div>
                    </div>
                    <div className="bg-[#0a0a0f] rounded p-2">
                      <div className="text-[10px] text-[#555570] mb-1">New</div>
                      <div className="text-xs font-mono text-[#b0b0c0]">
                        {conflict.newValue}
                      </div>
                      <div className="text-[10px] font-mono text-[#3b82f6] mt-1">
                        {conflict.confidenceAfter}% confidence
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleConflictResolution(idx, 'existing')}
                      className={`flex-1 py-1.5 rounded text-[10px] uppercase tracking-wider font-semibold transition-colors ${
                        conflictResolutions[idx] === 'existing'
                          ? 'bg-orange-900/40 text-orange-400 border border-orange-800/40'
                          : 'bg-[#16161f] text-[#8888a0] border border-[#1e1e2a] hover:border-orange-800/40 hover:text-orange-400'
                      }`}
                    >
                      Keep Existing
                    </button>
                    <button
                      onClick={() => handleConflictResolution(idx, 'new')}
                      className={`flex-1 py-1.5 rounded text-[10px] uppercase tracking-wider font-semibold transition-colors ${
                        conflictResolutions[idx] === 'new'
                          ? 'bg-[#3b82f6]/20 text-[#3b82f6] border border-[#3b82f6]/40'
                          : 'bg-[#16161f] text-[#8888a0] border border-[#1e1e2a] hover:border-[#3b82f6]/40 hover:text-[#3b82f6]'
                      }`}
                    >
                      Use New
                    </button>
                    <button
                      onClick={() => handleConflictResolution(idx, 'both')}
                      className={`flex-1 py-1.5 rounded text-[10px] uppercase tracking-wider font-semibold transition-colors ${
                        conflictResolutions[idx] === 'both'
                          ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800/40'
                          : 'bg-[#16161f] text-[#8888a0] border border-[#1e1e2a] hover:border-emerald-800/40 hover:text-emerald-400'
                      }`}
                    >
                      Keep Both
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* SECTION 8: NEW ENTITIES */}
        {entities.filter((e) => !e.exists).length > 0 && (
          <section className="space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-[#f59e0b] font-semibold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
              New Entities Detected ({entities.filter((e) => !e.exists).length})
            </h3>
            {entities
              .filter((e) => !e.exists)
              .map((entity, idx) => (
                <div
                  key={idx}
                  className="bg-[#111118] border border-[#f59e0b]/20 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[#f59e0b]">●</span>
                      <span className="text-sm font-semibold text-[#e4e4ef]">
                        NEW ENTITY: {entity.name}
                      </span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#16161f] text-[#555570] font-mono">
                      {entity.suggestedType} / {entity.suggestedClass}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEntityAction(idx, 'create')}
                      className={`px-3 py-1.5 rounded text-[10px] uppercase tracking-wider font-semibold transition-colors ${
                        entityActions[idx] === 'create'
                          ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800/40'
                          : 'bg-[#16161f] text-[#8888a0] border border-[#1e1e2a] hover:border-emerald-800/40 hover:text-emerald-400'
                      }`}
                    >
                      Create Node
                    </button>
                    <button
                      onClick={() => handleEntityAction(idx, 'ignore')}
                      className={`px-3 py-1.5 rounded text-[10px] uppercase tracking-wider font-semibold transition-colors ${
                        entityActions[idx] === 'ignore'
                          ? 'bg-[#1e1e2a] text-[#555570] border border-[#2a2a3a]'
                          : 'bg-[#16161f] text-[#8888a0] border border-[#1e1e2a] hover:border-[#2a2a3a] hover:text-[#555570]'
                      }`}
                    >
                      Ignore
                    </button>
                  </div>
                </div>
              ))}
          </section>
        )}
      </div>
    </div>
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
