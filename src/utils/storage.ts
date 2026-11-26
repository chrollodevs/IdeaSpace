import type { MindMapNodeData, CrossLink } from '../types';

export interface ImportedMapData {
  nodes: Record<string, MindMapNodeData>;
  crossLinks: Record<string, CrossLink>;
}

export function exportToJSON(
  nodes: Record<string, MindMapNodeData>,
  crossLinks: Record<string, CrossLink> = {}
): void {
  const data = JSON.stringify({ version: 1, nodes, crossLinks }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mindflow-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedJSON(text: string): ImportedMapData {
  const parsed = JSON.parse(text);

  if (!parsed.nodes || typeof parsed.nodes !== 'object') {
    throw new Error('Invalid file format: missing nodes');
  }

  const nodes = parsed.nodes as Record<string, MindMapNodeData>;
  for (const [id, node] of Object.entries(nodes)) {
    const n = node as MindMapNodeData;
    if (!n.id || !n.title || n.position === undefined) {
      throw new Error(`Invalid node: ${id}`);
    }
  }

  const crossLinks: Record<string, CrossLink> = {};
  if (parsed.crossLinks && typeof parsed.crossLinks === 'object') {
    for (const [id, rawLink] of Object.entries(parsed.crossLinks)) {
      const link = rawLink as Partial<CrossLink> | null;
      if (
        link &&
        typeof link.id === 'string' &&
        typeof link.sourceId === 'string' &&
        typeof link.targetId === 'string' &&
        link.sourceId !== link.targetId &&
        nodes[link.sourceId] &&
        nodes[link.targetId]
      ) {
        crossLinks[id] = {
          id: link.id,
          sourceId: link.sourceId,
          targetId: link.targetId,
          createdAt: typeof link.createdAt === 'number' ? link.createdAt : Date.now(),
        };
      }
    }
  }

  return { nodes, crossLinks };
}

export function importFromJSON(file: File): Promise<ImportedMapData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        resolve(parseImportedJSON(text));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}
