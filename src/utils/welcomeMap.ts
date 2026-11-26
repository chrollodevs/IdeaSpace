import type { MindMapNodeData, CrossLink } from '../types';

export function createWelcomeMap(): {
  nodes: Record<string, MindMapNodeData>;
  crossLinks: Record<string, CrossLink>;
} {
  const now = Date.now();

  const nodes: Record<string, MindMapNodeData> = {
    welcome_root: {
      id: 'welcome_root',
      title: 'Welcome to IdeaSpace',
      content:
        'IdeaSpace is a spatial workspace for organizing ideas, study notes, and connected knowledge.\n\n' +
        'Click any topic to open or close its attached note. Everything here is a real node—feel free to edit, move, or delete it, or use Clear All in the toolbar to start with a blank canvas.\n\n' +
        'Created by Chrollo Devs (https://github.com/chrollodevs)',
      parentId: null,
      childrenIds: [
        'welcome_canvas_group',
        'welcome_notes_group',
        'welcome_scale_group',
        'welcome_workspace_group',
      ],
      position: { x: 0, y: 80 },
      isExpanded: true,
      createdAt: now,
    },

    // Branch 1: Canvas & Nodes
    welcome_canvas_group: {
      id: 'welcome_canvas_group',
      title: '1. Canvas & Topics',
      content:
        'The infinite canvas is your primary workspace. Pan by dragging empty space, zoom with the scroll wheel, or use the controls in the bottom-right.',
      parentId: 'welcome_root',
      childrenIds: ['welcome_canvas', 'welcome_topics', 'welcome_relationships'],
      position: { x: 300, y: -220 },
      isExpanded: true,
      createdAt: now + 1,
    },
    welcome_canvas: {
      id: 'welcome_canvas',
      title: 'The Canvas',
      content:
        '• Drag empty canvas to pan; scroll to zoom.\n' +
        '• Double-click empty canvas to create a new root topic.\n' +
        '• Hold Ctrl while dragging to box-select multiple nodes.',
      parentId: 'welcome_canvas_group',
      childrenIds: [],
      position: { x: 600, y: -320 },
      isExpanded: true,
      createdAt: now + 2,
    },
    welcome_topics: {
      id: 'welcome_topics',
      title: 'Topic Nodes',
      content:
        '• Click a topic to open or close its attached note.\n' +
        '• Drag a topic to reposition it.\n' +
        '• Right-click any topic for Rename, Open Note, Add child, Link to..., Focus here, and Delete.',
      parentId: 'welcome_canvas_group',
      childrenIds: [],
      position: { x: 600, y: -220 },
      isExpanded: true,
      createdAt: now + 3,
    },
    welcome_relationships: {
      id: 'welcome_relationships',
      title: 'Hierarchy (Tab & Enter)',
      content:
        '• Select a topic and press Tab to add a child node.\n' +
        '• Press Enter to add a sibling node (or a child when on a focused root).\n' +
        '• Click the chevron on a parent node to collapse or expand its branch. Moving a collapsed parent moves its hidden descendants together.',
      parentId: 'welcome_canvas_group',
      childrenIds: [],
      position: { x: 600, y: -120 },
      isExpanded: true,
      createdAt: now + 4,
    },

    // Branch 2: Notes & Cross-links
    welcome_notes_group: {
      id: 'welcome_notes_group',
      title: '2. Notes & Connections',
      content:
        'Capture deeper writing inside attached topic notes, quick thoughts on sticky notes, and conceptual links across branches.',
      parentId: 'welcome_root',
      childrenIds: ['welcome_attached_notes', 'welcome_sticky_notes', 'welcome_crosslinks'],
      position: { x: 300, y: 20 },
      isExpanded: true,
      createdAt: now + 5,
    },
    welcome_attached_notes: {
      id: 'welcome_attached_notes',
      title: 'Attached Notes',
      content:
        '• Single-click any topic node to toggle its floating note card.\n' +
        '• Switch between Read, Struct, Study, and Min layouts in the card header.\n' +
        '• Drag the card header to reposition it, or drag its bottom-right corner to resize.\n' +
        '• A hollow dot next to a title means a saved note is closed; a solid dot means it is open.',
      parentId: 'welcome_notes_group',
      childrenIds: [],
      position: { x: 600, y: -30 },
      isExpanded: true,
      createdAt: now + 6,
    },
    welcome_sticky_notes: {
      id: 'welcome_sticky_notes',
      title: 'Sticky Notes',
      content:
        '• Click Sticky Note in the toolbar to place an independent note anywhere on the canvas.\n' +
        '• Drag its top bar to move, type directly inside, and drag the bottom-right corner to resize (dimensions persist across reloads).',
      parentId: 'welcome_notes_group',
      childrenIds: [],
      position: { x: 600, y: 60 },
      isExpanded: true,
      createdAt: now + 7,
    },
    welcome_crosslinks: {
      id: 'welcome_crosslinks',
      title: 'Cross-links',
      content:
        'Connect related ideas across different branches without changing their hierarchy:\n' +
        '• Right-click a topic and choose "Link to...".\n' +
        '• Click another topic to create a dashed conceptual link (or press Esc / click empty canvas to cancel).\n' +
        '• Click a cross-link and press Delete to remove it.',
      parentId: 'welcome_notes_group',
      childrenIds: [],
      position: { x: 600, y: 150 },
      isExpanded: true,
      createdAt: now + 8,
    },

    // Branch 3: Scaling & Navigation
    welcome_scale_group: {
      id: 'welcome_scale_group',
      title: '3. Focus & Search',
      content:
        'Tools for navigating large maps without losing your place.',
      parentId: 'welcome_root',
      childrenIds: ['welcome_focus_mode', 'welcome_quick_jump'],
      position: { x: 300, y: 230 },
      isExpanded: true,
      createdAt: now + 9,
    },
    welcome_focus_mode: {
      id: 'welcome_focus_mode',
      title: 'Focus Mode',
      content:
        '• Right-click any topic with a branch and choose "Focus here" to isolate that subtree.\n' +
        '• Use the breadcrumb bar in the top-left to step back up or return to "All".\n' +
        '• Cross-links to nodes outside the focused branch stay hidden until you return.',
      parentId: 'welcome_scale_group',
      childrenIds: [],
      position: { x: 600, y: 230 },
      isExpanded: true,
      createdAt: now + 10,
    },
    welcome_quick_jump: {
      id: 'welcome_quick_jump',
      title: 'Quick Jump (Ctrl+K / Cmd+K)',
      content:
        '• Press Ctrl+K (or Cmd+K on macOS) to search across topic titles, attached notes, and sticky notes.\n' +
        '• Use Arrow keys + Enter (or click) to jump straight to a result—collapsed ancestors expand automatically.',
      parentId: 'welcome_scale_group',
      childrenIds: [],
      position: { x: 600, y: 320 },
      isExpanded: true,
      createdAt: now + 11,
    },

    // Branch 4: Workspace & Safety
    welcome_workspace_group: {
      id: 'welcome_workspace_group',
      title: '4. Workspace & Safety',
      content:
        'Customize your environment, back up maps, and recover from mistakes.',
      parentId: 'welcome_root',
      childrenIds: ['welcome_themes', 'welcome_import_export', 'welcome_delete_clear'],
      position: { x: 300, y: 420 },
      isExpanded: true,
      createdAt: now + 12,
    },
    welcome_themes: {
      id: 'welcome_themes',
      title: 'Themes & Fonts',
      content:
        '• Click the theme button in the toolbar to cycle between Dark, Light, and Drafting (muted green mat).\n' +
        '• Click Sans / Serif / Mono to switch typography.',
      parentId: 'welcome_workspace_group',
      childrenIds: [],
      position: { x: 600, y: 400 },
      isExpanded: true,
      createdAt: now + 13,
    },
    welcome_import_export: {
      id: 'welcome_import_export',
      title: 'Import & Export',
      content:
        '• Your map saves automatically in your browser.\n' +
        '• Use Export in the toolbar to download a JSON backup (including nodes, notes, and cross-links), and Import to load a saved map.',
      parentId: 'welcome_workspace_group',
      childrenIds: [],
      position: { x: 600, y: 485 },
      isExpanded: true,
      createdAt: now + 14,
    },
    welcome_delete_clear: {
      id: 'welcome_delete_clear',
      title: 'Delete vs. Clear All',
      content:
        '• Delete (key or context menu) removes the selected node, its descendants, and its cross-links. Press Ctrl+Z / Cmd+Z to Undo (Ctrl+Shift+Z / Cmd+Shift+Z to Redo).\n' +
        '• Clear All in the toolbar removes the entire map and gives you a blank canvas.',
      parentId: 'welcome_workspace_group',
      childrenIds: [],
      position: { x: 600, y: 570 },
      isExpanded: true,
      createdAt: now + 15,
    },

    // Independent Sticky Notes
    welcome_sticky_intro: {
      id: 'welcome_sticky_intro',
      title: 'Starter Map',
      content:
        'This is an interactive starter map.\n\nEdit, move, or delete any node here—or click Clear All in the toolbar to start fresh.\n\nCreated by Chrollo Devs\ngithub.com/chrollodevs',
      parentId: null,
      childrenIds: [],
      position: { x: -20, y: 210 },
      isExpanded: true,
      createdAt: now + 16,
      nodeType: 'sticky',
      size: { width: 220, height: 195 },
    },
    welcome_sticky_canvas: {
      id: 'welcome_sticky_canvas',
      title: 'Canvas Tip',
      content:
        'Drag empty space to pan and scroll to zoom.\n\nDrag this sticky note by its top bar, or resize it from the bottom-right corner.',
      parentId: null,
      childrenIds: [],
      position: { x: -20, y: -150 },
      isExpanded: true,
      createdAt: now + 17,
      nodeType: 'sticky',
      size: { width: 210, height: 155 },
    },
    welcome_sticky_shortcuts: {
      id: 'welcome_sticky_shortcuts',
      title: 'Shortcuts',
      content:
        'Tab — Add child\nEnter — Add sibling\nCtrl/Cmd + K — Quick Jump\nCtrl/Cmd + Z — Undo\nCtrl/Cmd + Shift + Z — Redo\nEsc — Cancel / Deselect',
      parentId: null,
      childrenIds: [],
      position: { x: 920, y: 80 },
      isExpanded: true,
      createdAt: now + 18,
      nodeType: 'sticky',
      size: { width: 220, height: 170 },
    },
  };

  const crossLinks: Record<string, CrossLink> = {
    welcome_link_focus_jump: {
      id: 'welcome_link_focus_jump',
      sourceId: 'welcome_focus_mode',
      targetId: 'welcome_quick_jump',
      createdAt: now + 19,
    },
    welcome_link_notes_crosslinks: {
      id: 'welcome_link_notes_crosslinks',
      sourceId: 'welcome_attached_notes',
      targetId: 'welcome_crosslinks',
      createdAt: now + 20,
    },
  };

  return { nodes, crossLinks };
}
