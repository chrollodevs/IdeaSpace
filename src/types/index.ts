export type NoteLayoutMode = 'reading' | 'structured' | 'study' | 'minimal';
export type ThemeMode = 'dark' | 'light' | 'drafting';
export type FontFamily = 'sans' | 'serif' | 'mono';

export interface NoteOverlayState {
  nodeId: string;
  isOpen: boolean;
  position: { x: number; y: number };
  size: { width: number; height: number };
  layoutMode: NoteLayoutMode;
}

export interface MindMapNodeData {
  id: string;
  title: string;
  content: string;
  parentId: string | null;
  childrenIds: string[];
  position: { x: number; y: number };
  isExpanded: boolean;
  createdAt: number;
  nodeType?: 'mindmap' | 'sticky';
  color?: string; // Optional color for the sticky note
  size?: { width: number; height: number };
}

export interface CrossLink {
  id: string;
  sourceId: string;
  targetId: string;
  createdAt: number;
}

export interface MapHistorySnapshot {
  nodes: Record<string, MindMapNodeData>;
  crossLinks: Record<string, CrossLink>;
}

export interface MindMapStore {
  nodes: Record<string, MindMapNodeData>;
  crossLinks: Record<string, CrossLink>;
  openNotes: Record<string, NoteOverlayState>;
  selectedNodeIds: string[];
  focusedRootId: string | null;
  linkingSourceId: string | null;
  past: MapHistorySnapshot[];
  future: MapHistorySnapshot[];
  pendingMoveSnapshot: MapHistorySnapshot | null;
  theme: ThemeMode;
  fontFamily: FontFamily;

  // Actions
  addNode: (parentId: string | null, title?: string, position?: { x: number; y: number }) => string;
  addStickyNote: (position: { x: number; y: number }) => string;
  updateNode: (id: string, updates: Partial<Pick<MindMapNodeData, 'title' | 'content' | 'position' | 'isExpanded' | 'color' | 'size'>>) => void;
  deleteNode: (id: string) => void;
  moveNode: (id: string, position: { x: number; y: number }) => void;
  beginMoveTransaction: () => void;
  commitMoveTransaction: () => void;
  undo: () => void;
  redo: () => void;
  toggleExpand: (id: string) => void;
  expandAncestors: (id: string) => void;
  setFocusedRoot: (id: string | null) => void;
  startLinking: (sourceId: string | null) => void;
  addCrossLink: (sourceId: string, targetId: string) => string | null;
  deleteCrossLink: (id: string) => void;
  
  // Note actions
  toggleNoteOverlay: (nodeId: string) => void;
  updateNoteOverlay: (nodeId: string, updates: Partial<Omit<NoteOverlayState, 'nodeId' | 'isOpen'>>) => void;

  // UI Prefs
  setTheme: (theme: ThemeMode) => void;
  setFontFamily: (font: FontFamily) => void;

  setSelectedNodes: (ids: string[]) => void;
  clearAll: () => void;
  importData: (
    nodes: Record<string, MindMapNodeData>,
    notes?: Record<string, NoteOverlayState>,
    crossLinks?: Record<string, CrossLink>
  ) => void;
  getChildren: (id: string) => MindMapNodeData[];
  getAllDescendantIds: (id: string) => string[];
}
