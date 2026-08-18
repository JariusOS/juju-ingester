import { openDB, type IDBPDatabase } from 'idb';
import type { Node, Change, RecentlyCreated, PresetState, NodeTypeDefinition, NodeClassDefinition } from './types';

const DB_NAME = 'juju-ingester';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase | null = null;

async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('nodes')) {
        const nodeStore = db.createObjectStore('nodes', { keyPath: 'id' });
        nodeStore.createIndex('category', 'category');
        nodeStore.createIndex('type', 'type');
        nodeStore.createIndex('className', 'className');
      }
      if (!db.objectStoreNames.contains('changes')) {
        const changeStore = db.createObjectStore('changes', { keyPath: 'id' });
        changeStore.createIndex('nodeId', 'nodeId');
        changeStore.createIndex('timestamp', 'timestamp');
      }
      if (!db.objectStoreNames.contains('recentlyCreated')) {
        db.createObjectStore('recentlyCreated', { keyPath: 'nodeId' });
      }
      if (!db.objectStoreNames.contains('presets')) {
        db.createObjectStore('presets', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('nodeTypes')) {
        db.createObjectStore('nodeTypes', { keyPath: 'id' });
      }
    },
  });
  return dbInstance;
}

export async function getAllNodes(): Promise<Node[]> {
  const db = await getDB();
  return db.getAll('nodes');
}

export async function getNode(id: string): Promise<Node | undefined> {
  const db = await getDB();
  return db.get('nodes', id);
}

export async function saveNode(node: Node): Promise<void> {
  const db = await getDB();
  node.updatedAt = new Date().toISOString();
  await db.put('nodes', node);
}

export async function deleteNode(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('nodes', id);
}

export async function getNodesByCategory(category: string): Promise<Node[]> {
  const db = await getDB();
  return db.getAllFromIndex('nodes', 'category', category);
}

export async function getAllChanges(): Promise<Change[]> {
  const db = await getDB();
  const changes = await db.getAll('changes');
  return changes.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function addChange(change: Change): Promise<void> {
  const db = await getDB();
  await db.put('changes', change);
}

export async function getChangesForNode(nodeId: string): Promise<Change[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('changes', 'nodeId', nodeId);
  return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function getRecentlyCreated(): Promise<RecentlyCreated[]> {
  const db = await getDB();
  const items = await db.getAll('recentlyCreated');
  return items.sort((a, b) => new Date(b.accessedAt).getTime() - new Date(a.accessedAt).getTime());
}

export async function addRecentlyCreated(item: RecentlyCreated): Promise<void> {
  const db = await getDB();
  await db.put('recentlyCreated', item);
}

export async function touchRecentlyCreated(nodeId: string, nodeName: string, nodeCategory: string): Promise<void> {
  const item: RecentlyCreated = {
    nodeId,
    nodeName,
    nodeCategory: nodeCategory as Node['category'],
    accessedAt: new Date().toISOString(),
  };
  await addRecentlyCreated(item);
}

export async function getPreset(): Promise<PresetState | undefined> {
  const db = await getDB();
  return db.get('presets', 'default');
}

export async function savePreset(preset: PresetState): Promise<void> {
  const db = await getDB();
  await db.put('presets', { id: 'default', ...preset });
}

export async function getNodeTypes(): Promise<NodeTypeDefinition[]> {
  const db = await getDB();
  return db.getAll('nodeTypes');
}

export async function saveNodeType(nt: NodeTypeDefinition): Promise<void> {
  const db = await getDB();
  await db.put('nodeTypes', nt);
}

export async function initializeDefaultNodeTypes(): Promise<void> {
  const db = await getDB();
  const existing = await db.getAll('nodeTypes');
  if (existing.length > 0) return;

  const defaults: NodeTypeDefinition[] = [
    {
      id: 'comNODE', name: 'comNODE',
      classes: [
        { id: 'energy', name: 'Energy', nodeTypeId: 'comNODE' },
        { id: 'minerals', name: 'Minerals', nodeTypeId: 'comNODE' },
        { id: 'metals', name: 'Metals', nodeTypeId: 'comNODE' },
        { id: 'agriculture', name: 'Agriculture', nodeTypeId: 'comNODE' },
        { id: 'chemicals', name: 'Chemicals', nodeTypeId: 'comNODE' },
        { id: 'marine', name: 'Marine', nodeTypeId: 'comNODE' },
        { id: 'forest', name: 'Forest Products', nodeTypeId: 'comNODE' },
        { id: 'industrial', name: 'Industrial Minerals', nodeTypeId: 'comNODE' },
        { id: 'precious', name: 'Precious Minerals', nodeTypeId: 'comNODE' },
        { id: 'special', name: 'Special Products', nodeTypeId: 'comNODE' },
      ],
    },
    {
      id: 'geoNODE', name: 'geoNODE',
      classes: [
        { id: 'elite-country', name: 'Elite Country', nodeTypeId: 'geoNODE' },
        { id: 'standard-country', name: 'Standard Country', nodeTypeId: 'geoNODE' },
        { id: 'emerging-country', name: 'Emerging Country', nodeTypeId: 'geoNODE' },
        { id: 'petroleum-basins', name: 'Petroleum Basins', nodeTypeId: 'geoNODE' },
      ],
    },
  ];

  for (const nt of defaults) {
    await db.put('nodeTypes', nt);
  }
}

export async function isDatabaseSeeded(): Promise<boolean> {
  const db = await getDB();
  const count = await db.count('nodes');
  return count > 0;
}

export async function seedDatabase(nodes: Node[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('nodes', 'readwrite');
  for (const node of nodes) {
    await tx.store.put(node);
  }
  await tx.done;
}
