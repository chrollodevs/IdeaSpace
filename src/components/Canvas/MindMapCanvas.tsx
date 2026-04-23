import { useCallback, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  applyNodeChanges,
  type Node,
  type Edge,
  type OnNodesChange,
  useReactFlow,
  SelectionMode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import MindMapNodeComponent from '../nodes/MindMapNode';
import StickyNodeComponent from '../nodes/StickyNode';
import MindMapEdgeComponent from '../edges/MindMapEdge';
import { useMindMapStore } from '../../store/mindMapStore';
import './MindMapCanvas.css';

const nodeTypes = {
  mindmap: MindMapNodeComponent,
  sticky: StickyNodeComponent,
};

const edgeTypes = {
  mindmap: MindMapEdgeComponent,
};

export default function MindMapCanvas() {
  const storeNodes = useMindMapStore((s) => s.nodes);
  const selectedNodeIds = useMindMapStore((s) => s.selectedNodeIds);
  const moveNode = useMindMapStore((s) => s.moveNode);
  const setSelectedNodes = useMindMapStore((s) => s.setSelectedNodes);
  const addNode = useMindMapStore((s) => s.addNode);
  const deleteNode = useMindMapStore((s) => s.deleteNode);
  const { screenToFlowPosition } = useReactFlow();

  // Get all visible node IDs (hidden if ancestor is collapsed)
  const visibleNodeIds = useMemo(() => {
    const visible = new Set<string>();
    const allNodes = storeNodes;

    const rootIds = Object.keys(allNodes).filter(
      (id) => allNodes[id].parentId === null
    );

    const stack = [...rootIds];
    while (stack.length > 0) {
      const currentId = stack.pop()!;
      const current = allNodes[currentId];
      if (!current) continue;

      visible.add(currentId);

      if (current.isExpanded) {
        stack.push(...current.childrenIds);
      }
    }

    return visible;
  }, [storeNodes]);

  // Convert store nodes to React Flow nodes
  const rfNodes: Node[] = useMemo(() => {
    return Array.from(visibleNodeIds)
      .map((id) => {
        const node = storeNodes[id];
        if (!node) return null;
        return {
          id: node.id,
          type: node.nodeType || 'mindmap',
          position: node.position,
          selected: selectedNodeIds.includes(node.id),
          data: {
            label: node.title,
            childCount: node.childrenIds.length,
            isExpanded: node.isExpanded,
            hasChildren: node.childrenIds.length > 0,
            isRoot: node.parentId === null,
            content: node.content,
            color: node.color,
          },
        };
      })
      .filter(Boolean) as Node[];
  }, [storeNodes, visibleNodeIds, selectedNodeIds]);

  // Convert store to React Flow edges (topics only)
  const rfEdges: Edge[] = useMemo(() => {
    const edges: Edge[] = [];
    
    // Topic to Topic edges
    for (const id of visibleNodeIds) {
      const node = storeNodes[id];
      if (!node || !node.parentId) continue;
      if (!visibleNodeIds.has(node.parentId)) continue;

      edges.push({
        id: `e-${node.parentId}-${id}`,
        source: node.parentId,
        target: id,
        type: 'mindmap',
        animated: false,
      });
    }

    return edges;
  }, [storeNodes, visibleNodeIds]);

  // Handle node position changes (drag) and selections
  const onNodesChange: OnNodesChange = useCallback(
    (changes) => {
      // We apply standard XYFlow updates, but also push position changes to our Zustand store
      applyNodeChanges(changes, rfNodes);

      let selectionChanged = false;
      const nextSelection = new Set(selectedNodeIds);

      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          moveNode(change.id, change.position);
        }
        if (change.type === 'select') {
          selectionChanged = true;
          if (change.selected) {
            nextSelection.add(change.id);
          } else {
            nextSelection.delete(change.id);
          }
        }
      }

      if (selectionChanged) {
        setSelectedNodes(Array.from(nextSelection));
      }
    },
    [rfNodes, moveNode, setSelectedNodes, selectedNodeIds]
  );

  // Click pane to deselect all
  const onPaneClick = useCallback(() => {
    setSelectedNodes([]);
  }, [setSelectedNodes]);

  // Double-click canvas to create new root node
  const onCanvasDoubleClick = useCallback(
    (event: React.MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.classList.contains('react-flow__pane')) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      addNode(null, 'New Topic', position);
    },
    [addNode, screenToFlowPosition]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Tab' && selectedNodeIds.length === 1) {
        e.preventDefault();
        const node = storeNodes[selectedNodeIds[0]];
        if (node && node.nodeType !== 'sticky') {
          addNode(selectedNodeIds[0]);
        }
      }

      if (e.key === 'Delete' && selectedNodeIds.length > 0) {
        e.preventDefault();
        const idsToDelete = [...selectedNodeIds];
        for (const id of idsToDelete) {
          deleteNode(id);
        }
      }

      if (e.key === 'Escape') {
        setSelectedNodes([]);
      }

      if (e.key === 'Enter' && selectedNodeIds.length === 1) {
        e.preventDefault();
        const node = storeNodes[selectedNodeIds[0]];
        if (node && node.nodeType !== 'sticky') {
          if (node.parentId) {
            addNode(node.parentId);
          } else {
            const pos = {
              x: node.position.x,
              y: node.position.y + 150,
            };
            addNode(null, 'New Topic', pos);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeIds, addNode, deleteNode, setSelectedNodes, storeNodes]);

  return (
    <div className="mindmap-canvas" onDoubleClick={onCanvasDoubleClick}>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.1}
        maxZoom={2}
        zoomOnDoubleClick={false}
        deleteKeyCode={null}
        selectionKeyCode="Control"
        multiSelectionKeyCode="Control"
        selectionMode={SelectionMode.Partial}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{
          type: 'mindmap',
        }}
      >
        <Controls
          position="bottom-right"
          showInteractive={false}
          className="canvas-controls"
        />
        <MiniMap
          position="bottom-right"
          nodeColor={() => 'var(--text-tertiary)'}
          maskColor="var(--canvas-bg)"
          className="canvas-minimap"
          pannable
          zoomable
        />
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="var(--text-tertiary)"
        />
      </ReactFlow>
    </div>
  );
}
