import { useCallback, useMemo, useEffect, useState, useRef } from 'react';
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
  type OnEdgesChange,
  useReactFlow,
  SelectionMode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import MindMapNodeComponent from '../nodes/MindMapNode';
import StickyNodeComponent from '../nodes/StickyNode';
import MindMapEdgeComponent from '../edges/MindMapEdge';
import CrossLinkEdgeComponent from '../edges/CrossLinkEdge';
import QuickJumpPalette from '../QuickJump/QuickJumpPalette';
import FocusBreadcrumb from '../FocusBreadcrumb/FocusBreadcrumb';
import { useMindMapStore } from '../../store/mindMapStore';
import './MindMapCanvas.css';

const nodeTypes = {
  mindmap: MindMapNodeComponent,
  sticky: StickyNodeComponent,
};

const edgeTypes = {
  mindmap: MindMapEdgeComponent,
  crosslink: CrossLinkEdgeComponent,
};

export default function MindMapCanvas() {
  const storeNodes = useMindMapStore((s) => s.nodes);
  const crossLinks = useMindMapStore((s) => s.crossLinks);
  const selectedNodeIds = useMindMapStore((s) => s.selectedNodeIds);
  const moveNode = useMindMapStore((s) => s.moveNode);
  const setSelectedNodes = useMindMapStore((s) => s.setSelectedNodes);
  const addNode = useMindMapStore((s) => s.addNode);
  const deleteNode = useMindMapStore((s) => s.deleteNode);
  const expandAncestors = useMindMapStore((s) => s.expandAncestors);
  const focusedRootId = useMindMapStore((s) => s.focusedRootId);
  const setFocusedRoot = useMindMapStore((s) => s.setFocusedRoot);
  const linkingSourceId = useMindMapStore((s) => s.linkingSourceId);
  const startLinking = useMindMapStore((s) => s.startLinking);
  const deleteCrossLink = useMindMapStore((s) => s.deleteCrossLink);
  const beginMoveTransaction = useMindMapStore((s) => s.beginMoveTransaction);
  const commitMoveTransaction = useMindMapStore((s) => s.commitMoveTransaction);
  const undo = useMindMapStore((s) => s.undo);
  const redo = useMindMapStore((s) => s.redo);
  const theme = useMindMapStore((s) => s.theme);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [isQuickJumpOpen, setIsQuickJumpOpen] = useState(false);
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<string[]>([]);
  const prevFocusedRootRef = useRef<string | null>(focusedRootId);

  // Get all visible node IDs (hidden if ancestor is collapsed, or scoped to focusedRootId)
  const visibleNodeIds = useMemo(() => {
    const visible = new Set<string>();
    const allNodes = storeNodes;
    const isFocused = Boolean(focusedRootId && allNodes[focusedRootId]);

    const rootIds = isFocused
      ? [focusedRootId!]
      : Object.keys(allNodes).filter((id) => allNodes[id].parentId === null);

    const stack = [...rootIds];
    while (stack.length > 0) {
      const currentId = stack.pop()!;
      if (visible.has(currentId)) continue;
      const current = allNodes[currentId];
      if (!current) continue;

      visible.add(currentId);

      if (current.isExpanded) {
        stack.push(...current.childrenIds);
      }
    }

    if (isFocused) {
      for (const id of Object.keys(allNodes)) {
        if (allNodes[id].nodeType === 'sticky') {
          visible.add(id);
        }
      }
    }

    return visible;
  }, [storeNodes, focusedRootId]);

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
            isRoot: node.parentId === null || node.id === focusedRootId,
            content: node.content,
            color: node.color,
            size: node.size,
          },
        };
      })
      .filter(Boolean) as Node[];
  }, [storeNodes, visibleNodeIds, selectedNodeIds, focusedRootId]);

  // Convert store to React Flow edges (hierarchical + visible cross-links)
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

    // Independent conceptual cross-links (only when both endpoints are visible)
    for (const link of Object.values(crossLinks)) {
      if (!visibleNodeIds.has(link.sourceId) || !visibleNodeIds.has(link.targetId)) {
        continue;
      }

      const edgeId = `link:${link.id}`;
      edges.push({
        id: edgeId,
        source: link.sourceId,
        target: link.targetId,
        type: 'crosslink',
        animated: false,
        selected: selectedEdgeIds.includes(edgeId),
        data: {
          isEndpointSelected:
            selectedNodeIds.includes(link.sourceId) || selectedNodeIds.includes(link.targetId),
        },
      });
    }

    return edges;
  }, [storeNodes, crossLinks, visibleNodeIds, selectedEdgeIds, selectedNodeIds]);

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

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    setSelectedEdgeIds((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const change of changes) {
        if (change.type === 'select') {
          changed = true;
          if (change.selected) {
            next.add(change.id);
          } else {
            next.delete(change.id);
          }
        }
      }
      return changed ? Array.from(next) : prev;
    });
  }, []);

  // Click pane to deselect all (and cancel linking if active)
  const onPaneClick = useCallback(() => {
    setSelectedNodes([]);
    setSelectedEdgeIds([]);
    if (linkingSourceId) {
      startLinking(null);
    }
  }, [setSelectedNodes, linkingSourceId, startLinking]);

  // Double-click canvas to create new root node (or child of focused root)
  const onCanvasDoubleClick = useCallback(
    (event: React.MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.classList.contains('react-flow__pane')) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const parentId = focusedRootId && storeNodes[focusedRootId] ? focusedRootId : null;
      addNode(parentId, 'New Topic', position);
    },
    [addNode, screenToFlowPosition, focusedRootId, storeNodes]
  );

  // Smoothly frame the focused subtree (or full map) when Focus Mode changes
  useEffect(() => {
    if (prevFocusedRootRef.current === focusedRootId) return;
    prevFocusedRootRef.current = focusedRootId;

    let frame2 = 0;
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        fitView({ duration: 280, padding: 0.35, maxZoom: 1.15 });
      });
    });

    return () => {
      cancelAnimationFrame(frame1);
      if (frame2) cancelAnimationFrame(frame2);
    };
  }, [focusedRootId, fitView]);

  const handleJumpToNode = useCallback(
    (nodeId: string) => {
      if (focusedRootId && storeNodes[focusedRootId]) {
        let inFocusedSubtree = nodeId === focusedRootId || storeNodes[nodeId]?.nodeType === 'sticky';
        let cursor = storeNodes[nodeId]?.parentId ?? null;
        const visited = new Set<string>([nodeId]);
        while (!inFocusedSubtree && cursor && !visited.has(cursor)) {
          visited.add(cursor);
          if (cursor === focusedRootId) {
            inFocusedSubtree = true;
            break;
          }
          cursor = storeNodes[cursor]?.parentId ?? null;
        }
        if (!inFocusedSubtree) {
          setFocusedRoot(null);
        }
      }

      expandAncestors(nodeId);
      setSelectedNodes([nodeId]);

      // Wait for React Flow to mount/measure any newly expanded nodes before fitting view
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fitView({
            nodes: [{ id: nodeId }],
            duration: 300,
            maxZoom: 1.15,
            padding: 0.45,
          });
        });
      });
    },
    [focusedRootId, storeNodes, setFocusedRoot, expandAncestors, setSelectedNodes, fitView]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickJumpOpen((prev) => !prev);
        return;
      }

      if (isQuickJumpOpen) return;

      const targetEl = e.target as HTMLElement;
      const tag = targetEl.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || targetEl.isContentEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if (e.key === 'Tab' && selectedNodeIds.length === 1) {
        e.preventDefault();
        const node = storeNodes[selectedNodeIds[0]];
        if (node && node.nodeType !== 'sticky') {
          addNode(selectedNodeIds[0]);
        }
      }

      if (e.key === 'Delete') {
        const selectedLinkIds = selectedEdgeIds
          .filter((edgeId) => edgeId.startsWith('link:'))
          .map((edgeId) => edgeId.slice(5));

        if (selectedNodeIds.length > 0 || selectedLinkIds.length > 0) {
          e.preventDefault();
          for (const id of [...selectedNodeIds]) {
            deleteNode(id);
          }
          for (const linkId of selectedLinkIds) {
            deleteCrossLink(linkId);
          }
          setSelectedEdgeIds([]);
        }
      }

      if (e.key === 'Escape') {
        if (linkingSourceId) {
          startLinking(null);
          return;
        }
        setSelectedNodes([]);
        setSelectedEdgeIds([]);
      }

      if (e.key === 'Enter' && selectedNodeIds.length === 1) {
        e.preventDefault();
        const node = storeNodes[selectedNodeIds[0]];
        if (node && node.nodeType !== 'sticky') {
          if (focusedRootId && node.id === focusedRootId) {
            addNode(focusedRootId);
          } else if (node.parentId) {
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
  }, [
    selectedNodeIds,
    selectedEdgeIds,
    addNode,
    deleteNode,
    deleteCrossLink,
    setSelectedNodes,
    storeNodes,
    isQuickJumpOpen,
    focusedRootId,
    linkingSourceId,
    startLinking,
    undo,
    redo,
  ]);

  const linkingSourceTitle = linkingSourceId ? storeNodes[linkingSourceId]?.title || 'Topic' : null;

  return (
    <div className="mindmap-canvas" onDoubleClick={onCanvasDoubleClick}>
      <FocusBreadcrumb />
      {linkingSourceId && (
        <div className="linking-banner" role="status">
          <span>
            Select a topic to link from <strong>{linkingSourceTitle}</strong>
          </span>
          <button
            type="button"
            className="linking-banner-cancel"
            onClick={() => startLinking(null)}
          >
            Cancel (Esc)
          </button>
        </div>
      )}
      {isQuickJumpOpen && (
        <QuickJumpPalette
          isOpen={isQuickJumpOpen}
          onClose={() => setIsQuickJumpOpen(false)}
          onSelectNode={handleJumpToNode}
        />
      )}
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStart={beginMoveTransaction}
        onNodeDragStop={commitMoveTransaction}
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
          variant={theme === 'drafting' ? BackgroundVariant.Lines : BackgroundVariant.Dots}
          gap={theme === 'drafting' ? 32 : 24}
          size={1}
          lineWidth={theme === 'drafting' ? 1 : undefined}
          color={theme === 'drafting' ? 'var(--grid-color)' : 'var(--text-tertiary)'}
        />
      </ReactFlow>
    </div>
  );
}
