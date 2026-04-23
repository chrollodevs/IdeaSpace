export type NoteLayoutMode = 'reading' | 'structured' | 'study' | 'minimal';
export type ThemeMode = 'dark' | 'light';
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
}

export interface MindMapStore {
  nodes: Record<string, MindMapNodeData>;
  openNotes: Record<string, NoteOverlayState>;
  selectedNodeIds: string[];
  theme: ThemeMode;
  fontFamily: FontFamily;

  // Actions
  addNode: (parentId: string | null, title?: string, position?: { x: number; y: number }) => string;
  addStickyNote: (position: { x: number; y: number }) => string;
  updateNode: (id: string, updates: Partial<Pick<MindMapNodeData, 'title' | 'content' | 'position' | 'isExpanded' | 'color'>>) => void;
  deleteNode: (id: string) => void;
  moveNode: (id: string, position: { x: number; y: number }) => void;
  toggleExpand: (id: string) => void;
  
  // Note actions
  toggleNoteOverlay: (nodeId: string) => void;
  updateNoteOverlay: (nodeId: string, updates: Partial<Omit<NoteOverlayState, 'nodeId' | 'isOpen'>>) => void;

  // UI Prefs
  setTheme: (theme: ThemeMode) => void;
  setFontFamily: (font: FontFamily) => void;

  setSelectedNodes: (ids: string[]) => void;
  clearAll: () => void;
  importData: (nodes: Record<string, MindMapNodeData>, notes?: Record<string, NoteOverlayState>) => void;
  getChildren: (id: string) => MindMapNodeData[];
  getAllDescendantIds: (id: string) => string[];
}
