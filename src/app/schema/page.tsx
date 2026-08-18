'use client';

import { useState, useEffect } from 'react';
import { getNodeTypes } from '@/lib/store';
import { CONFIDENCE_LEVELS } from '@/lib/types';
import type { NodeTypeDefinition, ModuleId } from '@/lib/types';

const MODULE_SCHEMAS: {
  id: ModuleId;
  name: string;
  description: string;
  expectedSections: string[];
}[] = [
  {
    id: 'node-master',
    name: 'Node Master',
    description: 'Primary identity and classification data for a node.',
    expectedSections: [
      'Overview',
      'Classification',
      'Economic Indicators',
      'Trade Data',
      'Key Statistics',
    ],
  },
  {
    id: 'node-dna',
    name: 'Node DNA',
    description: 'Core characteristics and intrinsic properties.',
    expectedSections: [
      'Composition Profile',
      'Quality Metrics',
      'Production Capacity',
      'Growth Trajectory',
      'Risk Factors',
    ],
  },
  {
    id: 'origins',
    name: 'Origins',
    description: 'Source provenance and data lineage information.',
    expectedSections: [
      'Source Chain',
      'Data Provenance',
      'Verification History',
      'Cross References',
      'Methodology Notes',
    ],
  },
];

const EVIDENCE_TYPES: {
  icon: string;
  type: string;
  label: string;
  description: string;
}[] = [
  { icon: '\u25CF', type: 'direct', label: 'Direct', description: 'First-hand source' },
  { icon: '\u21B3', type: 'inherited', label: 'Inherited', description: 'From parent node' },
  { icon: '\u2211', type: 'derived', label: 'Derived', description: 'Calculated from data' },
  { icon: '\u2248', type: 'inferred', label: 'Inferred', description: 'Logical deduction' },
  { icon: '\u270E', type: 'manual', label: 'Manual Override', description: 'Human-set' },
  { icon: '\u26A0', type: 'conflict', label: 'Conflict', description: 'Disputed values' },
  { icon: '\uD83D\uDD12', type: 'locked', label: 'Locked', description: 'Cannot be changed' },
  { icon: '?', type: 'unverified', label: 'Unverified', description: 'Pending review' },
  { icon: '\u27F3', type: 'recalculated', label: 'Recalculated', description: 'Recently updated' },
];

const CONFIDENCE_COLORS: Record<string, string> = {
  Unknown: 'bg-red-500/20 text-red-400 border-red-500/30',
  'Very Low': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  Unverified: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  Moderate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  High: 'bg-lime-500/20 text-lime-400 border-lime-500/30',
  'Very High': 'bg-green-500/20 text-green-400 border-green-500/30',
  Verified: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
};

const CONFIDENCE_BAR_COLORS: Record<string, string> = {
  Unknown: 'bg-red-400',
  'Very Low': 'bg-orange-400',
  Unverified: 'bg-amber-400',
  Moderate: 'bg-yellow-400',
  High: 'bg-lime-400',
  'Very High': 'bg-green-400',
  Verified: 'bg-emerald-400',
};

export default function SchemaPage() {
  const [nodeTypes, setNodeTypes] = useState<NodeTypeDefinition[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getNodeTypes()
      .then(setNodeTypes)
      .catch(console.error)
      .finally(() => setLoaded(true));
  }, []);

  if (!loaded) {
    return (
      <div className="p-8 space-y-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-40 bg-[#111118] border border-[#1e1e2a] rounded-lg animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="p-8 space-y-10">
      <div>
        <h1 className="text-xl font-bold text-[#e4e4ef]">Schema Viewer</h1>
        <p className="text-xs text-[#555570] mt-0.5">Data model and node type definitions</p>
      </div>

      {/* Node Types */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#e4e4ef] uppercase tracking-wider">
          Node Types
        </h2>
        {nodeTypes.length === 0 ? (
          <p className="text-xs text-[#555570]">No node types defined yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {nodeTypes.map((nt) => (
              <div
                key={nt.id}
                className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#f59e0b] font-mono">{nt.id}</span>
                  <span className="text-xs text-[#8888a0]">({nt.classes.length} classes)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {nt.classes.map((cls) => (
                    <span
                      key={cls.id}
                      className="text-[11px] px-2.5 py-1 rounded bg-[#1e1e2a] text-[#e4e4ef] border border-[#2a2a3a]"
                    >
                      {cls.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Module Schemas */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#e4e4ef] uppercase tracking-wider">
          Module Schemas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MODULE_SCHEMAS.map((mod) => (
            <div
              key={mod.id}
              className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-5 space-y-3"
            >
              <div>
                <span className="text-sm font-bold text-[#f59e0b] font-mono">{mod.name}</span>
                <p className="text-[11px] text-[#555570] mt-1">{mod.description}</p>
              </div>
              <div className="space-y-1.5">
                {mod.expectedSections.map((section, i) => (
                  <div key={section} className="flex items-center gap-2 text-xs text-[#8888a0]">
                    <span className="text-[10px] text-[#555570] font-mono w-4">{i + 1}.</span>
                    {section}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Confidence Levels */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#e4e4ef] uppercase tracking-wider">
          Confidence Levels
        </h2>
        <div className="bg-[#111118] border border-[#1e1e2a] rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1e1e2a]">
                <th className="text-left px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#555570]">
                  Level
                </th>
                <th className="text-left px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#555570]">
                  Range
                </th>
                <th className="text-left px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#555570]">
                  Visual
                </th>
              </tr>
            </thead>
            <tbody>
              {CONFIDENCE_LEVELS.map((level) => (
                <tr
                  key={level.label}
                  className="border-b border-[#1e1e2a] last:border-b-0"
                >
                  <td className="px-5 py-3">
                    <span
                      className={`text-xs font-medium px-2.5 py-1 rounded border ${CONFIDENCE_COLORS[level.label]}`}
                    >
                      {level.label}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs text-[#8888a0] font-mono">
                      {level.min}% \u2013 {level.max}%
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-48 h-2 bg-[#1e1e2a] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${CONFIDENCE_BAR_COLORS[level.label]}`}
                          style={{ width: `${((level.min + level.max) / 2)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Evidence Types */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#e4e4ef] uppercase tracking-wider">
          Evidence Types
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {EVIDENCE_TYPES.map((ev) => (
            <div
              key={ev.type}
              className="bg-[#111118] border border-[#1e1e2a] rounded-lg p-4 flex items-start gap-3"
            >
              <span className="text-lg text-[#f59e0b] leading-none mt-0.5 flex-shrink-0 w-6 text-center">
                {ev.icon}
              </span>
              <div>
                <p className="text-xs font-semibold text-[#e4e4ef]">{ev.label}</p>
                <p className="text-[11px] text-[#555570]">{ev.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
