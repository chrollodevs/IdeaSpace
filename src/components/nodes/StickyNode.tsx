import { memo, useCallback, useState, useEffect } from 'react';
import type { NodeProps } from '@xyflow/react';
import { useMindMapStore } from '../../store/mindMapStore';
import './StickyNode.css';

function StickyNodeComponent({ id, data, selected }: NodeProps) {
  const updateNode = useMindMapStore((s) => s.updateNode);
  const deleteNode = useMindMapStore((s) => s.deleteNode);

  const [localContent, setLocalContent] = useState((data.content as string) || '');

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

  return (
    <div 
      className={`sticky-node ${selected ? 'selected' : ''}`}
      style={{ backgroundColor: (data.color as string) || '#fef3c7' }}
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
    </div>
  );
}

export default memo(StickyNodeComponent);
