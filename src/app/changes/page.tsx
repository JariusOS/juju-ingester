'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { getAllChanges } from '@/lib/store';
import { getConfidenceColor } from '@/lib/types';
import type { Change, ModuleId } from '@/lib/types';

const MODULE_OPTIONS: { value: ModuleId | 'all'; label: string }[] = [
  { value: 'all', label: 'All Modules' },
  { value: 'node-master', label: 'Node Master' },
  { value: 'node-dna', label: 'Node DNA' },
  { value: 'origins', label: 'Origins' },
];

function relativeTime(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

function truncate(text: string, max: number): { display: string; needsExpand: boolean } {
  if (text.length <= max) return { display: text, needsExpand: false };
  return { display: text.slice(0, max) + '...', needsExpand: true };
}

function ConfidenceDelta({ before, after }: { before: number; after: number }) {
  const diff = after - before;
  const color =
    diff > 0 ? 'text-emerald-400' : diff < 0 ? 'text-red-400' : 'text-[#555570]';
  const arrow = diff > 0 ? '\u2191' : diff < 0 ? '\u2193' : '\u2192';

  return (
    <span className={`text-xs font-mono ${color} whitespace-nowrap`}>
      {before}% {arrow} {after}%
      {diff !== 0 && (
        <span className="ml-0.5">
          ({diff > 0 ? '+' : ''}{diff})
        </span>
      )}
    </span>
  );
}

export default function ChangesPage() {
  const [changes, setChanges] = useState<Change[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<ModuleId | 'all'>('all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  useEffect(() => {
    getAllChanges()
      .then(setChanges)
      .catch(console.error)
      .finally(() => setLoaded(true));
  }, []);

  const filtered = useMemo(() => {
    let result = changes;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.nodeId.toLowerCase().includes(q) ||
          c.sectionHeader.toLowerCase().includes(q) ||
          c.moduleName.toLowerCase().includes(q)
      );
    }

    if (moduleFilter !== 'all') {
      result = result.filter((c) => c.moduleName === moduleFilter);
    }

    return result;
  }, [changes, search, moduleFilter]);

  const toggleExpand = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!loaded) {
    return (
      <div className="p-8 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-14 bg-[#111118] border border-[#1e1e2a] rounded-lg animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#e4e4ef]">Changes Log</h1>
          <p className="text-xs text-[#555570] mt-0.5">
            {filtered.length} of {changes.length} changes
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search changes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#111118] border border-[#1e1e2a] rounded px-3 py-1.5 text-sm text-[#e4e4ef]
              placeholder-[#555570] focus:outline-none focus:border-[#f59e0b]/40 transition-colors w-48"
          />
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value as ModuleId | 'all')}
            className="bg-[#111118] border border-[#1e1e2a] rounded px-3 py-1.5 text-sm text-[#e4e4ef]
              focus:outline-none focus:border-[#f59e0b]/40 transition-colors"
          >
            {MODULE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-[#555570] text-sm">
            No changes recorded yet. Edit a node to start tracking changes.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Header row */}
          <div className="grid grid-cols-[140px_1fr_120px_1fr_140px] gap-3 px-4 text-[10px] font-semibold uppercase tracking-wider text-[#555570]">
            <span>Timestamp</span>
            <span>Node</span>
            <span>Module</span>
            <span>Change</span>
            <span className="text-right">Confidence</span>
          </div>

          {filtered.map((change) => {
            const oldTrunc = truncate(change.oldValue, 80);
            const newTrunc = truncate(change.newValue, 80);
            const isExpanded = expandedRows.has(change.id);

            return (
              <div
                key={change.id}
                className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-4
                  hover:border-[#f59e0b]/20 transition-colors"
              >
                <div className="grid grid-cols-[140px_1fr_120px_1fr_140px] gap-3 items-start">
                  {/* Timestamp */}
                  <span className="text-xs text-[#8888a0] font-mono pt-0.5 whitespace-nowrap">
                    {relativeTime(change.timestamp)}
                  </span>

                  {/* Node */}
                  <Link
                    href={`/nodes/${change.nodeId}`}
                    className="text-sm text-[#f59e0b] hover:underline truncate"
                  >
                    {change.nodeId}
                  </Link>

                  {/* Module */}
                  <span className="text-xs text-[#8888a0]">{change.moduleName}</span>

                  {/* Change */}
                  <div className="space-y-1">
                    <p className="text-[10px] text-[#555570] font-medium">{change.sectionHeader}</p>
                    <p className="text-xs text-[#e4e4ef]">
                      <span className="text-[#8888a0]">{oldTrunc.display}</span>
                      <span className="text-[#555570] mx-1.5">\u2192</span>
                      <span>{newTrunc.display}</span>
                    </p>
                    {(oldTrunc.needsExpand || newTrunc.needsExpand) && (
                      <button
                        onClick={() => toggleExpand(change.id)}
                        className="text-[10px] text-[#f59e0b] hover:underline"
                      >
                        {isExpanded ? 'Show less' : 'Show full'}
                      </button>
                    )}
                    {isExpanded && (
                      <div className="mt-1 space-y-1">
                        <p className="text-xs text-red-400/70 break-all">{change.oldValue}</p>
                        <p className="text-xs text-emerald-400/70 break-all">{change.newValue}</p>
                      </div>
                    )}
                  </div>

                  {/* Confidence */}
                  <div className="text-right">
                    <ConfidenceDelta before={change.confidenceBefore} after={change.confidenceAfter} />
                  </div>
                </div>

                {change.reason && (
                  <p className="text-[10px] text-[#555570] mt-2 pl-0">
                    {change.reason}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
