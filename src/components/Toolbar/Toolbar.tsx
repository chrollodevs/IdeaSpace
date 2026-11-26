import { useCallback, useRef } from 'react';
import { useMindMapStore } from '../../store/mindMapStore';
import { exportToJSON, importFromJSON } from '../../utils/storage';
import { useReactFlow } from '@xyflow/react';
import './Toolbar.css';

export default function Toolbar() {
  const nodes = useMindMapStore((s) => s.nodes);
  const crossLinks = useMindMapStore((s) => s.crossLinks);
  const addNode = useMindMapStore((s) => s.addNode);
  const addStickyNote = useMindMapStore((s) => s.addStickyNote);
  const clearAll = useMindMapStore((s) => s.clearAll);
  const importData = useMindMapStore((s) => s.importData);
  
  const theme = useMindMapStore((s) => s.theme);
  const setTheme = useMindMapStore((s) => s.setTheme);
  const fontFamily = useMindMapStore((s) => s.fontFamily);
  const setFontFamily = useMindMapStore((s) => s.setFontFamily);

  const { screenToFlowPosition } = useReactFlow();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const nodeCount = Object.keys(nodes).length;

  const handleNewRoot = useCallback(() => {
    const position = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });
    addNode(null, 'New Topic', position);
  }, [addNode, screenToFlowPosition]);

  const handleAddStickyNote = useCallback(() => {
    const position = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });
    addStickyNote(position);
  }, [addStickyNote, screenToFlowPosition]);

  const handleExport = useCallback(() => {
    exportToJSON(nodes, crossLinks);
  }, [nodes, crossLinks]);

  const handleImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const imported = await importFromJSON(file);
        importData(imported.nodes, undefined, imported.crossLinks);
      } catch (err) {
        alert('Failed to import: ' + (err as Error).message);
      }

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [importData]
  );

  const handleClear = useCallback(() => {
    if (window.confirm('Clear all nodes? This cannot be undone.')) {
      clearAll();
    }
  }, [clearAll]);

  const toggleTheme = useCallback(() => {
    const themes: ('dark' | 'light' | 'drafting')[] = ['dark', 'light', 'drafting'];
    const nextIdx = (themes.indexOf(theme) + 1) % themes.length;
    setTheme(themes[nextIdx]);
  }, [theme, setTheme]);

  const themeLabel = theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'Drafting';

  const cycleFont = useCallback(() => {
    // Array order of toggling
    const fonts: ('sans' | 'serif' | 'mono')[] = ['sans', 'serif', 'mono'];
    const nextIdx = (fonts.indexOf(fontFamily) + 1) % fonts.length;
    setFontFamily(fonts[nextIdx]);
  }, [fontFamily, setFontFamily]);

  const fontLabel = fontFamily === 'sans' ? 'Sans' : fontFamily === 'serif' ? 'Serif' : 'Mono';

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <div className="toolbar-brand">
          <div className="brand-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="10.51" x2="15.42" y2="6.49" />
              <line x1="15.41" y1="17.51" x2="8.59" y2="13.51" />
            </svg>
          </div>
          <div className="brand-name">IdeaSpace</div>
        </div>
        <div className="toolbar-divider" />
        <span className="toolbar-stat">
          {nodeCount} {nodeCount === 1 ? 'node' : 'nodes'}
        </span>
      </div>

      <div className="toolbar-right">
        <button 
          className="toolbar-btn" 
          onClick={handleAddStickyNote} 
          title="Add Sticky Note"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
            <path d="M14 3v5h5M16 13H8M16 17H8M10 9H8" />
          </svg>
          Sticky Note
        </button>

        <button className="toolbar-btn" onClick={cycleFont} title="Change Typography">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 4 }}>
            <polyline points="4 7 4 4 20 4 20 7" />
            <line x1="9" y1="20" x2="15" y2="20" />
            <line x1="12" y1="4" x2="12" y2="20" />
          </svg>
          {fontLabel}
        </button>

        <button className="toolbar-btn" onClick={toggleTheme} title={`Theme: ${themeLabel} (click to switch)`}>
          {theme === 'dark' ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : theme === 'light' ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="1" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          )}
          {themeLabel}
        </button>

        <div className="toolbar-divider" />

        <button className="toolbar-btn primary" onClick={handleNewRoot} title="Add new root topic">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Topic
        </button>

        <div className="toolbar-divider" />

        <button className="toolbar-btn" onClick={handleExport} title="Export mind map as JSON">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Export
        </button>

        <button className="toolbar-btn" onClick={handleImport} title="Import mind map from JSON">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          Import
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <div className="toolbar-divider" />

        <button className="toolbar-btn danger" onClick={handleClear} title="Clear all nodes">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>

      {/* Double-click hint */}
      <div className="toolbar-hint">
        Double-click canvas to add a root topic
      </div>
    </div>
  );
}
