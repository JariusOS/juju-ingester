'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Geist, Geist_Mono } from 'next/font/google';
import { getAllNodes } from '@/lib/store';
import type { Node } from '@/lib/types';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const navLinks = [
  { href: '/ingest', label: 'Juju Engine' },
  { href: '/nodes', label: 'Node Registry' },
  { href: '/changes', label: 'Changes' },
  { href: '/schema', label: 'Schema' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [search, setSearch] = useState('');
  const pathname = usePathname();

  useEffect(() => {
    getAllNodes().then(setNodes).catch(console.error);
  }, []);

  const filteredNodes = search
    ? nodes.filter((n) => n.name.toLowerCase().includes(search.toLowerCase()))
    : nodes;

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <title>JUJU Ingester</title>
      </head>
      <body className="h-full bg-[#0a0a0f] text-[#e4e4ef]" style={{ fontFamily: 'var(--font-geist-sans), sans-serif' }}>
        <div className="flex h-full">
          <aside className="w-[260px] flex-shrink-0 h-full bg-[#111118] border-r border-[#1e1e2a] flex flex-col">
            <div className="p-4 border-b border-[#1e1e2a]">
              <Link href="/" className="block">
                <h1 className="text-lg font-bold tracking-widest text-[#f59e0b]">JUJU</h1>
                <p className="text-[10px] uppercase tracking-wider text-[#555570]">Node Ingester</p>
              </Link>
            </div>

            <div className="p-3">
              <input
                type="text"
                placeholder="Quick search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#0a0a0f] border border-[#1e1e2a] rounded px-3 py-1.5 text-sm text-[#e4e4ef] placeholder-[#555570] focus:outline-none focus:border-[#f59e0b]/40 transition-colors"
              />
            </div>

            <nav className="px-3 space-y-0.5">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`block px-3 py-2 rounded text-sm transition-colors ${
                    pathname === link.href
                      ? 'bg-[#f59e0b]/10 text-[#f59e0b]'
                      : 'text-[#8888a0] hover:bg-[#1e1e2a] hover:text-[#e4e4ef]'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mx-3 my-3 border-t border-[#1e1e2a]" />

            <div className="px-3 pb-2">
              <h2 className="text-[10px] font-semibold uppercase tracking-widest text-[#555570]">
                All Nodes
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-3">
              <div className="space-y-px">
                {filteredNodes.map((node) => (
                  <Link
                    key={node.id}
                    href={`/nodes/${node.id}`}
                    className="flex items-center gap-2 px-2 py-1.5 rounded text-sm hover:bg-[#1e1e2a] transition-colors group"
                  >
                    <span className="flex-1 truncate text-[#b0b0c0] group-hover:text-[#e4e4ef]">
                      {node.name}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                        node.className === 'Elite Country'
                          ? 'bg-amber-900/30 text-amber-400'
                          : node.className === 'Standard Country'
                            ? 'bg-blue-900/30 text-blue-400'
                            : 'bg-emerald-900/30 text-emerald-400'
                      }`}
                    >
                      {node.category}
                    </span>
                    <span className="text-[10px] tabular-nums text-[#555570] w-7 text-right">
                      {node.confidence.value}%
                    </span>
                  </Link>
                ))}
                {filteredNodes.length === 0 && search && (
                  <p className="px-2 py-4 text-xs text-[#555570] text-center">No nodes found</p>
                )}
              </div>
            </div>
          </aside>

          <main className="flex-1 overflow-auto">{children}</main>
        </div>
      </body>
    </html>
  );
}
