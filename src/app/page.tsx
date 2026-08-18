'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  getAllNodes,
  getAllChanges,
  getRecentlyCreated,
  isDatabaseSeeded,
  seedDatabase,
  initializeDefaultNodeTypes,
} from '@/lib/store';
import { commoditySeeds } from '@/lib/seed-commodities';
import { countrySeeds } from '@/lib/seed-countries';
import type { Node, RecentlyCreated } from '@/lib/types';

export default function HomePage() {
  const [totalNodes, setTotalNodes] = useState(0);
  const [totalModules, setTotalModules] = useState(0);
  const [totalChanges, setTotalChanges] = useState(0);
  const [avgConfidence, setAvgConfidence] = useState(0);
  const [recentlyCreated, setRecentlyCreated] = useState<RecentlyCreated[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [loaded, setLoaded] = useState(false);

  async function loadDashboard() {
    const [nodes, changes, recent] = await Promise.all([
      getAllNodes(),
      getAllChanges(),
      getRecentlyCreated(),
    ]);

    setTotalNodes(nodes.length);
    setTotalChanges(changes.length);
    setRecentlyCreated(recent.slice(0, 10));
    setIsEmpty(nodes.length === 0);

    let moduleCount = 0;
    let confSum = 0;
    for (const n of nodes) {
      moduleCount += n.modules.length;
      confSum += n.confidence.value;
    }
    setTotalModules(moduleCount);
    setAvgConfidence(nodes.length > 0 ? Math.round(confSum / nodes.length) : 0);
    setLoaded(true);
  }

  useEffect(() => {
    loadDashboard().catch(console.error);
  }, []);

  async function handleSeed() {
    setSeeding(true);
    await seedDatabase([...commoditySeeds, ...countrySeeds]);
    await initializeDefaultNodeTypes();
    await loadDashboard();
    setSeeding(false);
  }

  if (!loaded) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-[#555570] text-sm font-mono animate-pulse">Loading dashboard...</div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 px-8">
        <div className="text-6xl font-bold tracking-widest text-[#f59e0b] font-mono">JUJU</div>
        <p className="text-[#8888a0] text-sm">Node Ingester</p>
        <p className="text-[#555570] text-xs text-center max-w-md">
          The database is empty. Seed it with commodity and country data to get started.
        </p>
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="px-8 py-3 bg-[#f59e0b] text-[#0a0a0f] font-bold text-sm rounded
            hover:bg-[#d97706] transition-colors disabled:opacity-50 disabled:cursor-not-allowed
            uppercase tracking-widest"
        >
          {seeding ? 'Initializing...' : 'Initialize Database'}
        </button>
      </div>
    );
  }

  const stats = [
    { label: 'Total Nodes', value: totalNodes, color: 'text-[#f59e0b]' },
    { label: 'Total Modules', value: totalModules, color: 'text-emerald-400' },
    { label: 'Total Changes', value: totalChanges, color: 'text-blue-400' },
    { label: 'Avg Confidence', value: `${avgConfidence}%`, color: 'text-purple-400' },
  ];

  const quickActions = [
    { href: '/ingest', label: 'Ingest New', desc: 'Run the Juju Engine to extract and classify new intelligence.', icon: '>' },
    { href: '/nodes', label: 'View Registry', desc: 'Browse, filter, and inspect all registered nodes.', icon: '#' },
    { href: '/changes', label: 'View Changes', desc: 'Review the full audit trail of confidence and data changes.', icon: '~' },
  ];

  return (
    <div className="p-8 space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-widest text-[#f59e0b] font-mono">JUJU Node Ingester</h1>
        <p className="text-[#8888a0] text-sm mt-1">Markdown-native intelligence ingestion and publishing tool</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-4">
            <p className="text-[10px] uppercase tracking-widest text-[#555570]">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 font-mono ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-xs uppercase tracking-widest text-[#555570] font-semibold mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickActions.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="bg-[#16161f] border border-[#1e1e2a] rounded-lg p-5 hover:border-[#f59e0b]/30 transition-colors group"
            >
              <div className="w-8 h-8 rounded bg-[#f59e0b]/10 flex items-center justify-center text-[#f59e0b] font-mono text-sm font-bold mb-3">
                {a.icon}
              </div>
              <h3 className="text-sm font-semibold text-[#e4e4ef] group-hover:text-[#f59e0b] transition-colors">{a.label}</h3>
              <p className="text-xs text-[#555570] mt-1">{a.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="px-4 py-2 bg-[#1e1e2a] text-[#8888a0] text-xs font-mono rounded border border-[#2a2a3a]
            hover:bg-[#f59e0b]/10 hover:text-[#f59e0b] hover:border-[#f59e0b]/30 transition-colors disabled:opacity-50"
        >
          {seeding ? 'Re-seeding...' : '↻ Re-seed Database'}
        </button>
        <span className="text-[10px] text-[#555570]">Updates node data from source files</span>
      </div>

      <div>
        <h2 className="text-xs uppercase tracking-widest text-[#555570] font-semibold mb-3">Recently Created</h2>
        {recentlyCreated.length === 0 ? (
          <p className="text-[#555570] text-xs">No recently accessed nodes.</p>
        ) : (
          <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg divide-y divide-[#1e1e2a]">
            {recentlyCreated.map((r) => (
              <Link
                key={r.nodeId}
                href={`/nodes/${r.nodeId}`}
                className="flex items-center justify-between px-4 py-2.5 hover:bg-[#16161f] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm text-[#e4e4ef]">{r.nodeName}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                      r.nodeCategory === 'comNODE'
                        ? 'bg-amber-900/30 text-amber-400'
                        : 'bg-blue-900/30 text-blue-400'
                    }`}
                  >
                    {r.nodeCategory}
                  </span>
                </div>
                <span className="text-[10px] text-[#555570] font-mono">
                  {new Date(r.accessedAt).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
