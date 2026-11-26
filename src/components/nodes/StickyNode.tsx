import { memo, useCallback, useState, useEffect, useRef } from 'react';
import { useReactFlow, type NodeProps } from '@xyflow/react';
import { useMindMapStore } from '../../store/mindMapStore';
import './StickyNode.css';

interface StickySize {
  width: number;
  height: number;
}

const DEFAULT_STICKY_SIZE: StickySize = { width: 180, height: 180 };
const MIN_STICKY_WIDTH = 140;
const MIN_STICKY_HEIGHT = 120;

function StickyNodeComponent({ id, data, selected }: NodeProps) {
  const updateNode = useMindMapStore((s) => s.updateNode);
  const deleteNode = useMindMapStore((s) => s.deleteNode);
  const { getZoom } = useReactFlow();

  const persistedSize = (data.size as StickySize | undefined) || DEFAULT_STICKY_SIZE;
  const [localContent, setLocalContent] = useState((data.content as string) || '');
  const [localSize, setLocalSize] = useState<StickySize>(persistedSize);
  const [isResizing, setIsResizing] = useState(false);

  const resizeStartRef = useRef<{
    x: number;
    y: number;
    startWidth: number;
    startHeight: number;
    zoom: number;
  } | null>(null);
  const latestSizeRef = useRef<StickySize>(persistedSize);

  // Sync from props if changed externally
  useEffect(() => {
    setLocalContent((data.content as string) || '');
  }, [data.content]);

  // Debounce save to store (500ms)
  useEffect(() => {
    if (localContent === data.content) return;
    
    const timeoutId = setTimeout(() => {
      updateNode(id, { content: localContent });
    }, 500);
    
    return () => clearTimeout(timeoutId);
  }, [localContent, data.content, id, updateNode]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalContent(e.target.value);
  }, []);

  const handleDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    deleteNode(id);
  }, [id, deleteNode]);

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      resizeStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        startWidth: persistedSize.width,
        startHeight: persistedSize.height,
        zoom: getZoom() || 1,
      };
      latestSizeRef.current = persistedSize;
      setLocalSize(persistedSize);
      setIsResizing(true);
    },
    [getZoom, persistedSize]
  );

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeStartRef.current) return;
      const { x, y, startWidth, startHeight, zoom } = resizeStartRef.current;
      const dx = (e.clientX - x) / zoom;
      const dy = (e.clientY - y) / zoom;

      const nextSize: StickySize = {
        width: Math.max(MIN_STICKY_WIDTH, Math.round(startWidth + dx)),
        height: Math.max(MIN_STICKY_HEIGHT, Math.round(startHeight + dy)),
      };
      latestSizeRef.current = nextSize;
      setLocalSize(nextSize);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      resizeStartRef.current = null;
      updateNode(id, { size: latestSizeRef.current });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, id, updateNode]);

  const displaySize = isResizing ? localSize : persistedSize;
  const rawColor = data.color as string | undefined;
  const hasCustomColor = Boolean(rawColor && rawColor !== '#fef3c7');

  return (
    <div 
      className={`sticky-node ${selected ? 'selected' : ''} ${isResizing ? 'resizing' : ''}`}
      style={{
        backgroundColor: hasCustomColor ? rawColor : 'var(--sticky-bg)',
        color: hasCustomColor ? '#2b231b' : 'var(--sticky-text)',
        width: displaySize.width,
        height: displaySize.height,
      }}
    >
      <div className="sticky-header">
        <div className="drag-handle">
          {/* Just a tiny visual hint for dragging */}
        </div>
        <button className="sticky-delete" onClick={handleDelete} title="Delete note">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <textarea
        className="sticky-textarea nodrag nowheel"
        value={localContent}
        onChange={handleChange}
        placeholder="Add a sticky note..."
      />
      <div
        className="sticky-resize-handle nodrag nowheel"
        onMouseDown={handleResizeStart}
        onClick={(e) => e.stopPropagation()}
        title="Drag to resize"
        aria-label="Resize sticky note"
      />
    </div>
  );
}

export default memo(StickyNodeComponent);
