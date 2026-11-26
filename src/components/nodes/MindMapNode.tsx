import { memo, useCallback, useState, useRef, useEffect } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useMindMapStore } from '../../store/mindMapStore';
import type { NoteLayoutMode } from '../../types';
import './MindMapNode.css';

interface MindMapNodeComponentData {
  label: string;
  childCount: number;
  isExpanded: boolean;
  hasChildren: boolean;
  isRoot: boolean;
  [key: string]: unknown;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
}

function MindMapNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as MindMapNodeComponentData;
  const toggleExpand = useMindMapStore((s) => s.toggleExpand);
  const toggleNoteOverlay = useMindMapStore((s) => s.toggleNoteOverlay);
  const addNode = useMindMapStore((s) => s.addNode);
  const deleteNode = useMindMapStore((s) => s.deleteNode);
  const updateNode = useMindMapStore((s) => s.updateNode);
  const updateNoteOverlay = useMindMapStore((s) => s.updateNoteOverlay);
  const focusedRootId = useMindMapStore((s) => s.focusedRootId);
  const setFocusedRoot = useMindMapStore((s) => s.setFocusedRoot);
  const linkingSourceId = useMindMapStore((s) => s.linkingSourceId);
  const startLinking = useMindMapStore((s) => s.startLinking);
  const addCrossLink = useMindMapStore((s) => s.addCrossLink);

  const openNotes = useMindMapStore((s) => s.openNotes);
  const nodeContent = useMindMapStore((s) => s.nodes[id]?.content || '');
  const noteState = openNotes[id];
  const isNoteOpen = !!noteState;
  const hasSavedContent = nodeContent.trim().length > 0;

  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(nodeData.label);
  const [localNoteContent, setLocalNoteContent] = useState(nodeContent);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 });

  const renameInputRef = useRef<HTMLInputElement>(null);

  // Sync rename value from props
  useEffect(() => {
    setRenameValue(nodeData.label);
  }, [nodeData.label]);

  // Sync note content from props if changed externally
  useEffect(() => {
    setLocalNoteContent(nodeContent);
  }, [nodeContent]);

  // Debounce save to store for note content
  useEffect(() => {
    if (localNoteContent === nodeContent) return;
    
    const timeoutId = setTimeout(() => {
      updateNode(id, { content: localNoteContent });
    }, 500);
    
    return () => clearTimeout(timeoutId);
  }, [localNoteContent, nodeContent, id, updateNode]);

  // Focus rename input when activated
  useEffect(() => {
    if (isRenaming && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [isRenaming]);

  // Single click: complete cross-link if linking, otherwise toggle note overlay
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (isRenaming) return;
      if (linkingSourceId) {
        e.stopPropagation();
        if (linkingSourceId === id) {
          startLinking(null);
        } else {
          addCrossLink(linkingSourceId, id);
        }
        return;
      }
      toggleNoteOverlay(id);
    },
    [id, toggleNoteOverlay, isRenaming, linkingSourceId, startLinking, addCrossLink]
  );



  // Right click: context menu
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ visible: true, x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY });
  }, []);

  // Close context menu
  const closeContextMenu = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0 });
  }, []);

  // Rename handlers
  const commitRename = useCallback(() => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== nodeData.label) {
      updateNode(id, { title: trimmed });
    } else {
      setRenameValue(nodeData.label);
    }
    setIsRenaming(false);
  }, [id, renameValue, nodeData.label, updateNode]);

  const handleRenameKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRename();
    }
    if (e.key === 'Escape') {
      setRenameValue(nodeData.label);
      setIsRenaming(false);
    }
  }, [commitRename, nodeData.label]);

  // Expand/collapse
  const handleToggleExpand = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    toggleExpand(id);
  }, [id, toggleExpand]);

  // Context menu actions
  const handleCtxAddChild = useCallback(() => {
    closeContextMenu();
    addNode(id);
  }, [id, addNode, closeContextMenu]);

  const handleCtxToggleNote = useCallback(() => {
    closeContextMenu();
    toggleNoteOverlay(id);
  }, [id, toggleNoteOverlay, closeContextMenu]);

  const handleCtxRename = useCallback(() => {
    closeContextMenu();
    setIsRenaming(true);
  }, [closeContextMenu]);

  const handleCtxDelete = useCallback(() => {
    closeContextMenu();
    deleteNode(id);
  }, [id, deleteNode, closeContextMenu]);

  const isFocusedRoot = focusedRootId === id;
  const handleCtxFocus = useCallback(() => {
    closeContextMenu();
    setFocusedRoot(isFocusedRoot ? null : id);
  }, [id, isFocusedRoot, setFocusedRoot, closeContextMenu]);

  const isLinkingSource = linkingSourceId === id;
  const handleCtxLink = useCallback(() => {
    closeContextMenu();
    startLinking(isLinkingSource ? null : id);
  }, [id, isLinkingSource, startLinking, closeContextMenu]);

  // Close context menu on outside click
  useEffect(() => {
    if (!contextMenu.visible) return;
    const handler = () => closeContextMenu();
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [contextMenu.visible, closeContextMenu]);

  // --- Note Card Interactions (Drag, Resize, Update) ---

  const handleContentChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalNoteContent(e.target.value);
  }, []);

  const handleLayoutMode = useCallback((mode: NoteLayoutMode) => (e: React.MouseEvent) => {
    e.stopPropagation();
    updateNoteOverlay(id, { layoutMode: mode });
  }, [id, updateNoteOverlay]);

  // Note Dragging
  const [isDraggingNote, setIsDraggingNote] = useState(false);
  const dragStart = useRef<{ x: number; y: number; startOffsetX: number; startOffsetY: number } | null>(null);

  const handleNoteDragStart = useCallback((e: React.MouseEvent) => {
    if (!noteState) return;
    // Don't drag if clicking buttons inside header
    if ((e.target as HTMLElement).closest('button')) return;
    
    e.stopPropagation();
    e.preventDefault();
    setIsDraggingNote(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      startOffsetX: noteState.position.x,
      startOffsetY: noteState.position.y,
    };
  }, [noteState]);

  useEffect(() => {
    if (!isDraggingNote || !noteState) return;
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStart.current) return;
      // Note: React Flow passes screen pixels, but scale matters if zooming.
      // For a robust attached card without native RF drag, we might need to adjust for zoom.
      // But for simple relative dragging, raw delta works reasonably well.
      // We divide by viewport scale ideally, but since we don't have it easily here without `useStore`, 
      // simple pixel delta works fine for relative overlays.
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      
      updateNoteOverlay(id, {
        position: {
          x: dragStart.current.startOffsetX + dx,
          y: dragStart.current.startOffsetY + dy,
        },
      });
    };

    const handleMouseUp = () => {
      setIsDraggingNote(false);
      dragStart.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingNote, id, updateNoteOverlay, noteState]);

  // Note Resizing
  const [isResizingNote, setIsResizingNote] = useState(false);
  const resizeStart = useRef<{ x: number; y: number; startWidth: number; startHeight: number } | null>(null);

  const handleNoteResizeStart = useCallback((e: React.MouseEvent) => {
    if (!noteState) return;
    e.stopPropagation();
    e.preventDefault();
    setIsResizingNote(true);
    resizeStart.current = {
      x: e.clientX,
      y: e.clientY,
      startWidth: noteState.size.width,
      startHeight: noteState.size.height,
    };
  }, [noteState]);

  useEffect(() => {
    if (!isResizingNote || !noteState) return;
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeStart.current) return;
      const dx = e.clientX - resizeStart.current.x;
      const dy = e.clientY - resizeStart.current.y;
      
      updateNoteOverlay(id, {
        size: {
          width: Math.max(150, resizeStart.current.startWidth + dx),
          height: Math.max(100, resizeStart.current.startHeight + dy),
        },
      });
    };

    const handleMouseUp = () => {
      setIsResizingNote(false);
      resizeStart.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingNote, id, updateNoteOverlay, noteState]);


  return (
    <div className="mindmap-node-wrapper">
      {/* The actual node */}
      <div
        className={`mindmap-node ${selected ? 'selected' : ''} ${nodeData.isRoot ? 'root-node' : ''} ${nodeData.hasChildren ? 'has-children' : 'leaf-node'} ${isLinkingSource ? 'linking-source' : ''}`}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        <Handle type="target" position={Position.Left} className="node-handle target-handle" />

        <div className="node-content-wrapper">
          {isRenaming ? (
            <input
              ref={renameInputRef}
              className="node-rename-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={commitRename}
              onKeyDown={handleRenameKeyDown}
              onClick={(e) => e.stopPropagation()}
              spellCheck={false}
            />
          ) : (
            <span className="node-title">
              {nodeData.label}
              {(isNoteOpen || hasSavedContent) && (
                <span
                  className={`note-indicator ${isNoteOpen ? 'open' : 'has-content'}`}
                  title={isNoteOpen ? 'Note is open' : 'Has saved note'}
                />
              )}
            </span>
          )}

          <div className="node-actions">
            {nodeData.hasChildren && (
              <button className="expand-toggle" onClick={handleToggleExpand} title={nodeData.isExpanded ? 'Collapse' : 'Expand'}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`chevron-icon ${nodeData.isExpanded ? 'expanded' : ''}`}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
                {!nodeData.isExpanded && <span className="child-count">{nodeData.childCount}</span>}
              </button>
            )}
          </div>
        </div>

        {/* Normal right handle for children */}
        <Handle type="source" position={Position.Right} className="node-handle source-handle" />
      </div>

      {/* Context Menu */}
      {contextMenu.visible && (
        <div className="node-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }}>
          <button className="ctx-item" onClick={handleCtxRename}>Rename</button>
          <button className="ctx-item" onClick={handleCtxToggleNote}>
            {isNoteOpen ? 'Close Note' : 'Open Note'}
          </button>
          <button className="ctx-item" onClick={handleCtxAddChild}>Add child</button>
          <button className="ctx-item" onClick={handleCtxLink}>
            {isLinkingSource ? 'Cancel link' : 'Link to...'}
          </button>
          <button className="ctx-item" onClick={handleCtxFocus}>
            {isFocusedRoot ? 'Exit focus' : 'Focus here'}
          </button>
          <div className="ctx-divider" />
          <button className="ctx-item ctx-danger" onClick={handleCtxDelete}>Delete</button>
        </div>
      )}

      {/* Attached Floating Note Card */}
      {isNoteOpen && noteState && (
        <>
          {/* Connector Line anchors the floating card to the parent node */}
          {(() => {
            const cx = noteState.position.x + noteState.size.width / 2;
            const cy = noteState.position.y + noteState.size.height / 2;
            return (
              <svg className="note-connector" 
                   style={{ 
                     position: 'absolute', 
                     left: cx < 0 ? `calc(50% + ${cx}px)` : '50%', 
                     top: cy < 0 ? `calc(50% + ${cy}px)` : '50%',
                     width: Math.max(2, Math.abs(cx)) + 'px',
                     height: Math.max(2, Math.abs(cy)) + 'px',
                     pointerEvents: 'none',
                     zIndex: -1
                   }}>
                <line 
                  x1={cx < 0 ? Math.abs(cx) : 0} 
                  y1={cy < 0 ? Math.abs(cy) : 0} 
                  x2={cx < 0 ? 0 : Math.abs(cx)} 
                  y2={cy < 0 ? 0 : Math.abs(cy)} 
                  stroke="var(--border-color)" strokeWidth="1" strokeDasharray="4 4" 
                />
              </svg>
            );
          })()}

          <div
            className={`attached-note-card layout-${noteState.layoutMode} nowheel nodrag ${isDraggingNote ? 'dragging' : ''} ${isResizingNote ? 'resizing' : ''}`}
            style={{
              left: noteState.position.x,
              top: noteState.position.y,
              width: noteState.size.width,
              height: noteState.size.height,
            }}
            onMouseDown={(e) => e.stopPropagation()} // Prevent node drag when interacting with note
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
          >
            {/* Header / Drag Handle */}
            <div className="note-header" onMouseDown={handleNoteDragStart}>
              <div className="note-tabs">
                <button className={`note-tab ${noteState.layoutMode === 'reading' ? 'active' : ''}`} onClick={handleLayoutMode('reading')}>Read</button>
                <button className={`note-tab ${noteState.layoutMode === 'structured' ? 'active' : ''}`} onClick={handleLayoutMode('structured')}>Struct</button>
                <button className={`note-tab ${noteState.layoutMode === 'study' ? 'active' : ''}`} onClick={handleLayoutMode('study')}>Study</button>
                <button className={`note-tab ${noteState.layoutMode === 'minimal' ? 'active' : ''}`} onClick={handleLayoutMode('minimal')}>Min</button>
              </div>
              <button className="note-close" onClick={(e) => { e.stopPropagation(); toggleNoteOverlay(id); }} title="Close Note">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="note-body">
              <textarea
                className="note-textarea"
                value={localNoteContent}
                onChange={handleContentChange}
                placeholder="Start typing..."
                spellCheck={false}
              />
            </div>

            {/* Custom Resize Handle */}
            <div className="note-resize-handle" onMouseDown={handleNoteResizeStart} />
          </div>
        </>
      )}
    </div>
  );
}

export default memo(MindMapNodeComponent);
