import { useMemo } from 'react';
import { useMindMapStore } from '../../store/mindMapStore';
import type { MindMapNodeData } from '../../types';
import './FocusBreadcrumb.css';

interface BreadcrumbItem {
  id: string;
  title: string;
}

export default function FocusBreadcrumb() {
  const focusedRootId = useMindMapStore((s) => s.focusedRootId);
  const nodes = useMindMapStore((s) => s.nodes);
  const setFocusedRoot = useMindMapStore((s) => s.setFocusedRoot);

  const path = useMemo(() => {
    if (!focusedRootId || !nodes[focusedRootId]) return [];

    const items: BreadcrumbItem[] = [];
    const visited = new Set<string>();
    let currentId: string | null = focusedRootId;

    while (currentId && !visited.has(currentId)) {
      visited.add(currentId);
      const node: MindMapNodeData | undefined = nodes[currentId];
      if (!node) break;
      items.unshift({ id: node.id, title: node.title || 'Untitled' });
      currentId = node.parentId;
    }

    return items;
  }, [focusedRootId, nodes]);

  if (!focusedRootId || path.length === 0) return null;

  return (
    <nav className="focus-breadcrumb" aria-label="Focus space navigation">
      <button
        type="button"
        className="focus-breadcrumb-btn"
        onClick={() => setFocusedRoot(null)}
        title="Return to full map"
      >
        All
      </button>
      {path.map((item, idx) => {
        const isCurrent = idx === path.length - 1;
        return (
          <span key={item.id} className="focus-breadcrumb-segment">
            <span className="focus-breadcrumb-sep" aria-hidden="true">›</span>
            {isCurrent ? (
              <span className="focus-breadcrumb-current">{item.title}</span>
            ) : (
              <button
                type="button"
                className="focus-breadcrumb-btn"
                onClick={() => setFocusedRoot(item.id)}
              >
                {item.title}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}
