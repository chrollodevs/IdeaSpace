import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { MindMapStore, MindMapNodeData, NoteOverlayState } from '../types';

function generateId(): string {
  return `node_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

const defaultRootId = 'root_default';
const defaultNodes: Record<string, MindMapNodeData> = {
  [defaultRootId]: {
    id: defaultRootId,
    title: 'My Study Map',
    content: 'Welcome to MindFlow spatial notes. Double click me to rename. Single click to toggle my note.',
    parentId: null,
    childrenIds: [],
    position: { x: 400, y: 300 },
    isExpanded: true,
    createdAt: Date.now(),
  },
};

export const useMindMapStore = create<MindMapStore>()(
  persist(
    (set, get) => ({
      nodes: defaultNodes,
      openNotes: {},
      selectedNodeIds: [],
      theme: 'dark',
      fontFamily: 'sans',

      addNode: (parentId: string | null, title?: string, position?: { x: number; y: number }) => {
        const id = generateId();
        const parent = parentId ? get().nodes[parentId] : null;

        let nodePosition = position || { x: 250, y: 250 };
        if (parent) {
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
          return { nodes: updatedNodes, selectedNodeIds: [id] };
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
          color: '#fef3c7', // Default warm yellow post-it color
        };

        set((state) => ({
          nodes: { ...state.nodes, [id]: newSticky },
          selectedNodeIds: [id],
        }));

        return id;
      },

      updateNode: (id, updates) => {
        set((state) => {
          if (!state.nodes[id]) return state;
          return {
            nodes: {
              ...state.nodes,
              [id]: { ...state.nodes[id], ...updates },
            },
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

          for (const delId of allIdsToDelete) {
            delete updatedNodes[delId];
            delete updatedNotes[delId]; // delete any associated notes
          }

          if (node.parentId && updatedNodes[node.parentId]) {
            updatedNodes[node.parentId] = {
              ...updatedNodes[node.parentId],
              childrenIds: updatedNodes[node.parentId].childrenIds.filter((cid) => cid !== id),
            };
          }

          return {
            nodes: updatedNodes,
            openNotes: updatedNotes,
            selectedNodeIds: state.selectedNodeIds.filter(id => !allIdsToDelete.includes(id)),
          };
        });
      },

      moveNode: (id, position) => {
        set((state) => {
          if (!state.nodes[id]) return state;
          return {
            nodes: {
              ...state.nodes,
              [id]: { ...state.nodes[id], position },
            },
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

      setTheme: (theme) => set({ theme }),
      setFontFamily: (fontFamily) => set({ fontFamily }),

      setSelectedNodes: (ids) => {
        set({ selectedNodeIds: ids });
      },

      clearAll: () => {
        set({ nodes: defaultNodes, openNotes: {}, selectedNodeIds: [] });
      },

      importData: (nodes, notes) => {
        set({ nodes, openNotes: notes || {}, selectedNodeIds: [] });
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
        const stack = [...(state.nodes[id]?.childrenIds || [])];

        while (stack.length > 0) {
          const currentId = stack.pop()!;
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
        openNotes: state.openNotes,
        theme: state.theme,
        fontFamily: state.fontFamily,
      }),
    }
  )
);
