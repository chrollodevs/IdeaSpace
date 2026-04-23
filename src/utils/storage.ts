import type { MindMapNodeData } from '../types';

export function exportToJSON(nodes: Record<string, MindMapNodeData>): void {
  const data = JSON.stringify({ version: 1, nodes }, null, 2);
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

export function importFromJSON(file: File): Promise<Record<string, MindMapNodeData>> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        
        if (!parsed.nodes || typeof parsed.nodes !== 'object') {
          throw new Error('Invalid file format: missing nodes');
        }

        // Validate node structure
        for (const [id, node] of Object.entries(parsed.nodes)) {
          const n = node as MindMapNodeData;
          if (!n.id || !n.title || n.position === undefined) {
            throw new Error(`Invalid node: ${id}`);
          }
        }

        resolve(parsed.nodes as Record<string, MindMapNodeData>);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}
