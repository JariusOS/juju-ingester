'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { getAllNodes } from '@/lib/store';
import type { Node } from '@/lib/types';

type ViewMode = 'grouped' | 'grid';

function ConfidenceBar({ value }: { value: number }) {
  const color =
    value >= 95 ? 'bg-emerald-400' :
    value >= 85 ? 'bg-green-400' :
    value >= 75 ? 'bg-lime-400' :
    value >= 60 ? 'bg-yellow-400' :
    value >= 40 ? 'bg-amber-400' :
    value >= 20 ? 'bg-orange-400' :
    'bg-red-400';
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-1.5 bg-[#1e1e2a] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-[10px] font-mono text-[#8888a0] w-8 text-right">{value}%</span>
    </div>
  );
}

function CompletenessBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-1.5 bg-[#1e1e2a] rounded-full overflow-hidden">
        <div className="h-full bg-[#6366f1] rounded-full" style={{ width: `${value}%` }} />
      </div>
      <span className="text-[10px] font-mono text-[#8888a0] w-8 text-right">{value}%</span>
    </div>
  );
}

export default function NodesPage() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grouped');
  const [collapsedTypes, setCollapsedTypes] = useState<Set<string>>(new Set());
  const [collapsedClasses, setCollapsedClasses] = useState<Set<string>>(new Set());

  useEffect(() => {
    getAllNodes()
      .then(setNodes)
      .catch(console.error)
      .finally(() => setLoaded(true));
  }, []);

  const classNames = useMemo(() => {
    const set = new Set(nodes.map((n) => n.className));
    return Array.from(set).sort();
  }, [nodes]);

  const types = useMemo(() => {
    const set = new Set(nodes.map((n) => n.category));
    return Array.from(set).sort();
  }, [nodes]);

  const filtered = useMemo(() => {
    let result = nodes;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((n) => n.name.toLowerCase().includes(q));
    }
    if (typeFilter !== 'all') {
      result = result.filter((n) => n.category === typeFilter);
    }
    if (classFilter !== 'all') {
      result = result.filter((n) => n.className === classFilter);
    }
    return result;
  }, [nodes, search, typeFilter, classFilter]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const comCount = filtered.filter((n) => n.category === 'comNODE').length;
    const geoCount = filtered.filter((n) => n.category === 'geoNODE').length;
    const avgCompleteness = total > 0
      ? Math.round(filtered.reduce((s, n) => s + n.completeness, 0) / total)
      : 0;
    return { total, comCount, geoCount, avgCompleteness };
  }, [filtered]);

  const grouped = useMemo(() => {
    const typeMap = new Map<string, Map<string, Node[]>>();
    for (const node of filtered) {
      if (!typeMap.has(node.category)) typeMap.set(node.category, new Map());
      const classMap = typeMap.get(node.category)!;
      if (!classMap.has(node.className)) classMap.set(node.className, []);
      classMap.get(node.className)!.push(node);
    }
    return typeMap;
  }, [filtered]);

  const toggleType = (t: string) => {
    setCollapsedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t); else next.add(t);
      return next;
    });
  };

  const toggleClass = (key: string) => {
    setCollapsedClasses((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  if (!loaded) {
    return (
      <div className="p-8 space-y-4">
        <div className="h-8 w-48 bg-[#1e1e2a] rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-[#111118] border border-[#1e1e2a] rounded-lg overflow-hidden animate-pulse">
              <div className="h-16 bg-[#16161f]" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-[#1e1e2a] rounded w-1/2" />
                <div className="h-3 bg-[#1e1e2a] rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#e4e4ef]">Node Registry</h1>
          <p className="text-xs text-[#555570] mt-0.5">{filtered.length} of {nodes.length} nodes</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search nodes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#111118] border border-[#1e1e2a] rounded px-3 py-1.5 text-sm text-[#e4e4ef]
              placeholder-[#555570] focus:outline-none focus:border-[#f59e0b]/40 transition-colors w-48"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-[#111118] border border-[#1e1e2a] rounded px-3 py-1.5 text-sm text-[#e4e4ef]
              focus:outline-none focus:border-[#f59e0b]/40 transition-colors"
          >
            <option value="all">All Types</option>
            {types.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="bg-[#111118] border border-[#1e1e2a] rounded px-3 py-1.5 text-sm text-[#e4e4ef]
              focus:outline-none focus:border-[#f59e0b]/40 transition-colors"
          >
            <option value="all">All Classes</option>
            {classNames.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="flex bg-[#111118] border border-[#1e1e2a] rounded overflow-hidden">
            <button
              onClick={() => setViewMode('grouped')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'grouped' ? 'bg-[#f59e0b]/20 text-[#f59e0b]' : 'text-[#555570] hover:text-[#8888a0]'
              }`}
            >
              Grouped
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'grid' ? 'bg-[#f59e0b]/20 text-[#f59e0b]' : 'text-[#555570] hover:text-[#8888a0]'
              }`}
            >
              Grid
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-3">
          <p className="text-[10px] text-[#555570] uppercase tracking-wider">Total Nodes</p>
          <p className="text-lg font-bold text-[#e4e4ef] mt-0.5">{stats.total}</p>
        </div>
        <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-3">
          <p className="text-[10px] text-[#555570] uppercase tracking-wider">comNODEs</p>
          <p className="text-lg font-bold text-amber-400 mt-0.5">{stats.comCount}</p>
        </div>
        <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-3">
          <p className="text-[10px] text-[#555570] uppercase tracking-wider">geoNODEs</p>
          <p className="text-lg font-bold text-blue-400 mt-0.5">{stats.geoCount}</p>
        </div>
        <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-3">
          <p className="text-[10px] text-[#555570] uppercase tracking-wider">Avg Completeness</p>
          <p className="text-lg font-bold text-[#e4e4ef] mt-0.5">{stats.avgCompleteness}%</p>
        </div>
      </div>

      {viewMode === 'grouped' && (
        <div className="space-y-4">
          {Array.from(grouped.entries()).map(([typeName, classMap]) => {
            const typeCollapsed = collapsedTypes.has(typeName);
            const typeNodeCount = Array.from(classMap.values()).reduce((s, arr) => s + arr.length, 0);
            return (
              <div key={typeName} className="bg-[#111118] border border-[#1e1e2a] rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleType(typeName)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#16161f] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-[9px] px-2 py-0.5 rounded font-semibold uppercase tracking-wider ${
                      typeName === 'comNODE' ? 'bg-amber-900/30 text-amber-400' : 'bg-blue-900/30 text-blue-400'
                    }`}>
                      {typeName}
                    </span>
                    <span className="text-xs text-[#555570]">{typeNodeCount} nodes</span>
                  </div>
                  <svg className={`w-4 h-4 text-[#555570] transition-transform ${typeCollapsed ? '' : 'rotate-90'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {!typeCollapsed && Array.from(classMap.entries()).map(([className, classNodes]) => {
                  const classKey = `${typeName}::${className}`;
                  const classCollapsed = collapsedClasses.has(classKey);
                  return (
                    <div key={classKey} className="border-t border-[#1e1e2a]">
                      <button
                        onClick={() => toggleClass(classKey)}
                        className="w-full flex items-center justify-between px-6 py-2 hover:bg-[#16161f] transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <svg className={`w-3 h-3 text-[#555570] transition-transform ${classCollapsed ? '' : 'rotate-90'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                          <span className="text-xs font-medium text-[#8888a0]">{className}</span>
                          <span className="text-[10px] text-[#555570]">{classNodes.length}</span>
                        </div>
                      </button>

                      {!classCollapsed && (
                        <div className="px-6 pb-2">
                          <div className="grid grid-cols-[1fr_140px_140px_12px_60px_60px] gap-x-3 items-center text-[10px] text-[#555570] uppercase tracking-wider px-3 py-1 border-b border-[#1e1e2a]">
                            <span>Name</span>
                            <span>Confidence</span>
                            <span>Completeness</span>
                            <span></span>
                            <span className="text-center">Modules</span>
                            <span className="text-center">Entities</span>
                          </div>
                          {classNodes.map((node) => (
                            <Link
                              key={node.id}
                              href={`/nodes/${node.id}`}
                              className="grid grid-cols-[1fr_140px_140px_12px_60px_60px] gap-x-3 items-center px-3 py-2 rounded hover:bg-[#16161f] transition-colors group"
                            >
                              <span className="text-sm text-[#e4e4ef] truncate group-hover:text-[#f59e0b] transition-colors">
                                {node.name}
                              </span>
                              <ConfidenceBar value={node.confidence.value} />
                              <CompletenessBar value={node.completeness} />
                              {node.unread ? (
                                <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                              ) : (
                                <span />
                              )}
                              <span className="text-[10px] font-mono text-[#8888a0] text-center">{node.modules.length}</span>
                              <span className="text-[10px] font-mono text-[#8888a0] text-center">{node.edgeList.length}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-12">
              <p className="text-[#555570] text-sm">No nodes match your filters.</p>
            </div>
          )}
        </div>
      )}

      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((node) => (
            <Link
              key={node.id}
              href={`/nodes/${node.id}`}
              className="bg-[#111118] border border-[#1e1e2a] rounded-lg overflow-hidden hover:border-[#f59e0b]/30 transition-colors group"
            >
              <div className={`h-16 bg-gradient-to-r ${node.coverGradient}`} />
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1e1e2a] border border-[#2a2a3a] flex items-center justify-center text-xs font-bold text-[#f59e0b] font-mono flex-shrink-0">
                    {node.displayInitial}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#e4e4ef] truncate group-hover:text-[#f59e0b] transition-colors">
                        {node.name}
                      </h3>
                      {node.unread && <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />}
                    </div>
                    <p className="text-[10px] text-[#555570]">{node.className}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[9px] px-2 py-0.5 rounded font-semibold uppercase tracking-wider ${
                    node.category === 'comNODE' ? 'bg-amber-900/30 text-amber-400' : 'bg-blue-900/30 text-blue-400'
                  }`}>
                    {node.category}
                  </span>
                  {node.rank && (
                    <span className="text-[10px] text-[#555570] font-mono">#{node.rank}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-[#1e1e2a] rounded-full overflow-hidden">
                    <div className="h-full bg-[#f59e0b] rounded-full" style={{ width: `${node.confidence.value}%` }} />
                  </div>
                  <span className="text-[10px] font-mono text-[#8888a0]">{node.confidence.value}%</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-[#555570]">
                  <span className="font-mono">{node.modules.length} modules</span>
                  <span className="font-mono">{node.edgeList.length} entities</span>
                </div>
              </div>
            </Link>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-12">
              <p className="text-[#555570] text-sm">No nodes match your filters.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
