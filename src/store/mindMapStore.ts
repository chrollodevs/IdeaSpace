import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { MindMapStore, MindMapNodeData, NoteOverlayState, CrossLink, MapHistorySnapshot } from '../types';
import { createWelcomeMap } from '../utils/welcomeMap';

const MAX_HISTORY = 50;

function pushHistory(
  past: MapHistorySnapshot[],
  snapshot: MapHistorySnapshot
): MapHistorySnapshot[] {
  const next = [...past, snapshot];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function havePositionsChanged(
  a: Record<string, MindMapNodeData>,
  b: Record<string, MindMapNodeData>
): boolean {
  for (const id of Object.keys(a)) {
    const nodeA = a[id];
    const nodeB = b[id];
    if (!nodeB) return true;
    if (nodeA.position.x !== nodeB.position.x || nodeA.position.y !== nodeB.position.y) {
      return true;
    }
  }
  return false;
}

function generateId(): string {
  return `node_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

const initialWelcomeMap = createWelcomeMap();

export const useMindMapStore = create<MindMapStore>()(
  persist(
    (set, get) => ({
      nodes: initialWelcomeMap.nodes,
      crossLinks: initialWelcomeMap.crossLinks,
      openNotes: {},
      selectedNodeIds: [],
      focusedRootId: null,
      linkingSourceId: null,
      past: [],
      future: [],
      pendingMoveSnapshot: null,
      theme: 'dark',
      fontFamily: 'sans',

      addNode: (parentId: string | null, title?: string, position?: { x: number; y: number }) => {
        const id = generateId();
        const parent = parentId ? get().nodes[parentId] : null;

        let nodePosition = position || { x: 250, y: 250 };
        if (parent && !position) {
          const siblings = parent.childrenIds.length;
          nodePosition = {
            x: parent.position.x + 300,
            y: parent.position.y + (siblings * 100) - ((parent.childrenIds.length) * 50),
          };
        }

        const newNode: MindMapNodeData = {
          id,
          title: title || 'New Topic',
          content: '',
          parentId,
          childrenIds: [],
          position: nodePosition,
          isExpanded: true,
          createdAt: Date.now(),
        };

        set((state) => {
          const updatedNodes = { ...state.nodes, [id]: newNode };
          if (parentId && updatedNodes[parentId]) {
            updatedNodes[parentId] = {
              ...updatedNodes[parentId],
              childrenIds: [...updatedNodes[parentId].childrenIds, id],
              isExpanded: true,
            };
          }
          return {
            nodes: updatedNodes,
            selectedNodeIds: [id],
            past: pushHistory(state.past, { nodes: state.nodes, crossLinks: state.crossLinks }),
            future: [],
          };
        });

        return id;
      },

      addStickyNote: (position) => {
        const id = `sticky_${generateId()}`;
        const newSticky: MindMapNodeData = {
          id,
          title: 'Sticky Note',
          content: '',
          parentId: null,
          childrenIds: [],
          position,
          isExpanded: true,
          createdAt: Date.now(),
          nodeType: 'sticky',
          size: { width: 180, height: 180 },
        };

        set((state) => ({
          nodes: { ...state.nodes, [id]: newSticky },
          selectedNodeIds: [id],
          past: pushHistory(state.past, { nodes: state.nodes, crossLinks: state.crossLinks }),
          future: [],
        }));

        return id;
      },

      updateNode: (id, updates) => {
        set((state) => {
          const existing = state.nodes[id];
          if (!existing) return state;

          const hasMeaningfulChange = Object.entries(updates).some(([key, val]) => {
            if (key === 'size' && val && typeof val === 'object') {
              const s = val as { width: number; height: number };
              return existing.size?.width !== s.width || existing.size?.height !== s.height;
            }
            if (key === 'position' && val && typeof val === 'object') {
              const p = val as { x: number; y: number };
              return existing.position.x !== p.x || existing.position.y !== p.y;
            }
            return existing[key as keyof MindMapNodeData] !== val;
          });

          if (!hasMeaningfulChange) return state;

          return {
            nodes: {
              ...state.nodes,
              [id]: { ...existing, ...updates },
            },
            past: pushHistory(state.past, { nodes: state.nodes, crossLinks: state.crossLinks }),
            future: [],
          };
        });
      },

      deleteNode: (id) => {
        const state = get();
        const node = state.nodes[id];
        if (!node) return;

        const descendantIds = get().getAllDescendantIds(id);
        const allIdsToDelete = [id, ...descendantIds];

        set((state) => {
          const updatedNodes = { ...state.nodes };
          const updatedNotes = { ...state.openNotes };
          const updatedLinks = { ...state.crossLinks };

          for (const delId of allIdsToDelete) {
            delete updatedNodes[delId];
            delete updatedNotes[delId]; // delete any associated notes
          }

          for (const [linkId, link] of Object.entries(updatedLinks)) {
            if (allIdsToDelete.includes(link.sourceId) || allIdsToDelete.includes(link.targetId)) {
              delete updatedLinks[linkId];
            }
          }

          if (node.parentId && updatedNodes[node.parentId]) {
            updatedNodes[node.parentId] = {
              ...updatedNodes[node.parentId],
              childrenIds: updatedNodes[node.parentId].childrenIds.filter((cid) => cid !== id),
            };
          }

          return {
            nodes: updatedNodes,
            crossLinks: updatedLinks,
            openNotes: updatedNotes,
            selectedNodeIds: state.selectedNodeIds.filter(id => !allIdsToDelete.includes(id)),
            focusedRootId:
              state.focusedRootId && allIdsToDelete.includes(state.focusedRootId)
                ? node.parentId
                : state.focusedRootId,
            linkingSourceId:
              state.linkingSourceId && allIdsToDelete.includes(state.linkingSourceId)
                ? null
                : state.linkingSourceId,
            past: pushHistory(state.past, { nodes: state.nodes, crossLinks: state.crossLinks }),
            future: [],
          };
        });
      },

      moveNode: (id, position) => {
        set((state) => {
          const node = state.nodes[id];
          if (!node) return state;

          const dx = position.x - node.position.x;
          const dy = position.y - node.position.y;
          if (dx === 0 && dy === 0) return state;

          const updatedNodes: Record<string, MindMapNodeData> = {
            ...state.nodes,
            [id]: { ...node, position },
          };

          // When a collapsed parent is moved, translate its hidden descendants by the same delta
          if (!node.isExpanded && node.childrenIds.length > 0) {
            const descendantIds = get().getAllDescendantIds(id);
            for (const descId of descendantIds) {
              const desc = state.nodes[descId];
              if (!desc) continue;
              updatedNodes[descId] = {
                ...desc,
                position: {
                  x: desc.position.x + dx,
                  y: desc.position.y + dy,
                },
              };
            }
          }

          return {
            nodes: updatedNodes,
            ...(state.pendingMoveSnapshot
              ? {}
              : {
                  past: pushHistory(state.past, {
                    nodes: state.nodes,
                    crossLinks: state.crossLinks,
                  }),
                  future: [],
                }),
          };
        });
      },

      beginMoveTransaction: () => {
        set((state) => {
          if (state.pendingMoveSnapshot) return state;
          return {
            pendingMoveSnapshot: {
              nodes: state.nodes,
              crossLinks: state.crossLinks,
            },
          };
        });
      },

      commitMoveTransaction: () => {
        set((state) => {
          const snapshot = state.pendingMoveSnapshot;
          if (!snapshot) return state;

          if (!havePositionsChanged(snapshot.nodes, state.nodes)) {
            return { pendingMoveSnapshot: null };
          }

          return {
            pendingMoveSnapshot: null,
            past: pushHistory(state.past, snapshot),
            future: [],
          };
        });
      },

      undo: () => {
        set((state) => {
          if (state.past.length === 0) return state;

          const previous = state.past[state.past.length - 1];
          const nextPast = state.past.slice(0, -1);
          const currentSnapshot: MapHistorySnapshot = {
            nodes: state.nodes,
            crossLinks: state.crossLinks,
          };

          const validNotes: Record<string, NoteOverlayState> = {};
          for (const [nodeId, note] of Object.entries(state.openNotes)) {
            if (previous.nodes[nodeId]) {
              validNotes[nodeId] = note;
            }
          }

          return {
            nodes: previous.nodes,
            crossLinks: previous.crossLinks,
            past: nextPast,
            future: pushHistory(state.future, currentSnapshot),
            pendingMoveSnapshot: null,
            linkingSourceId: null,
            selectedNodeIds: state.selectedNodeIds.filter((id) => Boolean(previous.nodes[id])),
            focusedRootId:
              state.focusedRootId && previous.nodes[state.focusedRootId]
                ? state.focusedRootId
                : null,
            openNotes: validNotes,
          };
        });
      },

      redo: () => {
        set((state) => {
          if (state.future.length === 0) return state;

          const next = state.future[state.future.length - 1];
          const nextFuture = state.future.slice(0, -1);
          const currentSnapshot: MapHistorySnapshot = {
            nodes: state.nodes,
            crossLinks: state.crossLinks,
          };

          const validNotes: Record<string, NoteOverlayState> = {};
          for (const [nodeId, note] of Object.entries(state.openNotes)) {
            if (next.nodes[nodeId]) {
              validNotes[nodeId] = note;
            }
          }

          return {
            nodes: next.nodes,
            crossLinks: next.crossLinks,
            past: pushHistory(state.past, currentSnapshot),
            future: nextFuture,
            pendingMoveSnapshot: null,
            linkingSourceId: null,
            selectedNodeIds: state.selectedNodeIds.filter((id) => Boolean(next.nodes[id])),
            focusedRootId:
              state.focusedRootId && next.nodes[state.focusedRootId]
                ? state.focusedRootId
                : null,
            openNotes: validNotes,
          };
        });
      },

      toggleExpand: (id) => {
        set((state) => {
          if (!state.nodes[id]) return state;
          return {
            nodes: {
              ...state.nodes,
              [id]: {
                ...state.nodes[id],
                isExpanded: !state.nodes[id].isExpanded,
              },
            },
          };
        });
      },

      expandAncestors: (id) => {
        set((state) => {
          const target = state.nodes[id];
          if (!target) return state;

          const updatedNodes = { ...state.nodes };
          let changed = false;
          const visited = new Set<string>([id]);
          let currentParentId = target.parentId;

          while (currentParentId && !visited.has(currentParentId)) {
            visited.add(currentParentId);
            const parent = updatedNodes[currentParentId];
            if (!parent) break;
            if (!parent.isExpanded) {
              updatedNodes[currentParentId] = { ...parent, isExpanded: true };
              changed = true;
            }
            currentParentId = parent.parentId;
          }

          return changed ? { nodes: updatedNodes } : state;
        });
      },

      toggleNoteOverlay: (nodeId) => {
        set((state) => {
          const node = state.nodes[nodeId];
          if (!node) return state;

          const currentNote = state.openNotes[nodeId];
          if (currentNote) {
            const newNotes = { ...state.openNotes };
            delete newNotes[nodeId];
            return { openNotes: newNotes };
          } else {
            // Open new note placed near the node
            const newNote: NoteOverlayState = {
              nodeId,
              isOpen: true,
              position: { x: 0, y: -200 },
              size: { width: 280, height: 200 },
              layoutMode: 'reading',
            };
            return { openNotes: { ...state.openNotes, [nodeId]: newNote } };
          }
        });
      },

      updateNoteOverlay: (nodeId, updates) => {
        set((state) => {
          if (!state.openNotes[nodeId]) return state;
          return {
            openNotes: {
              ...state.openNotes,
              [nodeId]: { ...state.openNotes[nodeId], ...updates },
            },
          };
        });
      },

      setFocusedRoot: (id) => {
        set((state) => {
          if (id === null) {
            return { focusedRootId: null, linkingSourceId: null };
          }
          const target = state.nodes[id];
          if (!target || target.nodeType === 'sticky') return state;
          return {
            focusedRootId: id,
            selectedNodeIds: [id],
            linkingSourceId: null,
          };
        });
      },

      startLinking: (sourceId) => {
        set((state) => {
          if (sourceId === null) {
            return { linkingSourceId: null };
          }
          const source = state.nodes[sourceId];
          if (!source || source.nodeType === 'sticky') return state;
          return { linkingSourceId: sourceId };
        });
      },

      addCrossLink: (sourceId, targetId) => {
        const state = get();
        const source = state.nodes[sourceId];
        const target = state.nodes[targetId];
        if (!source || !target) return null;
        if (source.nodeType === 'sticky' || target.nodeType === 'sticky') return null;
        if (sourceId === targetId) return null;

        const duplicate = Object.values(state.crossLinks).some(
          (link) =>
            (link.sourceId === sourceId && link.targetId === targetId) ||
            (link.sourceId === targetId && link.targetId === sourceId)
        );
        if (duplicate) {
          set({ linkingSourceId: null });
          return null;
        }

        const id = `link_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const newLink: CrossLink = {
          id,
          sourceId,
          targetId,
          createdAt: Date.now(),
        };

        set((prev) => ({
          crossLinks: { ...prev.crossLinks, [id]: newLink },
          linkingSourceId: null,
          past: pushHistory(prev.past, { nodes: prev.nodes, crossLinks: prev.crossLinks }),
          future: [],
        }));

        return id;
      },

      deleteCrossLink: (id) => {
        set((state) => {
          if (!state.crossLinks[id]) return state;
          const updatedLinks = { ...state.crossLinks };
          delete updatedLinks[id];
          return {
            crossLinks: updatedLinks,
            past: pushHistory(state.past, { nodes: state.nodes, crossLinks: state.crossLinks }),
            future: [],
          };
        });
      },
      setTheme: (theme) => set({ theme }),
      setFontFamily: (fontFamily) => set({ fontFamily }),

      setSelectedNodes: (ids) => {
        set({ selectedNodeIds: ids });
      },

      clearAll: () => {
        set({
          nodes: {},
          crossLinks: {},
          openNotes: {},
          selectedNodeIds: [],
          focusedRootId: null,
          linkingSourceId: null,
          past: [],
          future: [],
          pendingMoveSnapshot: null,
        });
      },

      importData: (nodes, notes, crossLinks) => {
        set({
          nodes,
          crossLinks: crossLinks || {},
          openNotes: notes || {},
          selectedNodeIds: [],
          focusedRootId: null,
          linkingSourceId: null,
          past: [],
          future: [],
          pendingMoveSnapshot: null,
        });
      },

      getChildren: (id) => {
        const state = get();
        const node = state.nodes[id];
        if (!node) return [];
        return node.childrenIds.map((cid) => state.nodes[cid]).filter(Boolean);
      },

      getAllDescendantIds: (id) => {
        const state = get();
        const result: string[] = [];
        const visited = new Set<string>([id]);
        const stack = [...(state.nodes[id]?.childrenIds || [])];

        while (stack.length > 0) {
          const currentId = stack.pop()!;
          if (visited.has(currentId)) continue;
          visited.add(currentId);
          result.push(currentId);
          const current = state.nodes[currentId];
          if (current?.childrenIds) {
            stack.push(...current.childrenIds);
          }
        }

        return result;
      },
    }),
    {
      name: 'mindflow-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        nodes: state.nodes,
        crossLinks: state.crossLinks,
        openNotes: state.openNotes,
        theme: state.theme,
        fontFamily: state.fontFamily,
      }),
    }
  )
);
