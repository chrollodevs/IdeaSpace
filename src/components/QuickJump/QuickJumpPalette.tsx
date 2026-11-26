import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useMindMapStore } from '../../store/mindMapStore';
import { searchNodes, type SearchResult } from '../../utils/search';
import './QuickJumpPalette.css';

interface QuickJumpPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
}

export default function QuickJumpPalette({
  isOpen,
  onClose,
  onSelectNode,
}: QuickJumpPaletteProps) {
  const nodes = useMindMapStore((s) => s.nodes);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results: SearchResult[] = useMemo(
    () => (isOpen ? searchNodes(nodes, query) : []),
    [isOpen, nodes, query]
  );

  // Focus input on mount
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  // Keep activeIndex within bounds when results change
  const safeActiveIndex = results.length === 0 ? -1 : Math.min(activeIndex, results.length - 1);

  // Scroll active item into view on keyboard navigation
  useEffect(() => {
    if (!isOpen || safeActiveIndex < 0 || !listRef.current) return;
    const activeEl = listRef.current.children[safeActiveIndex] as HTMLElement | undefined;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, safeActiveIndex]);

  const handleSelect = useCallback(
    (nodeId: string) => {
      onSelectNode(nodeId);
      onClose();
    },
    [onSelectNode, onClose]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => (prev + 1) % results.length);
        }
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (safeActiveIndex >= 0 && results[safeActiveIndex]) {
          handleSelect(results[safeActiveIndex].id);
        }
      }
    },
    [onClose, results, safeActiveIndex, handleSelect]
  );

  if (!isOpen) return null;

  return (
    <div
      className="quick-jump-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump Search"
    >
      <div className="quick-jump-palette" onMouseDown={(e) => e.stopPropagation()}>
        <div className="quick-jump-input-row">
          <svg
            className="quick-jump-search-icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="quick-jump-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Jump to topic or note..."
            spellCheck={false}
            aria-label="Search topics and notes"
          />
          <span className="quick-jump-shortcut-hint">Esc</span>
        </div>

        <div className="quick-jump-results" ref={listRef} role="listbox">
          {results.length === 0 ? (
            <div className="quick-jump-empty">
              {query.trim() ? 'No matching topics or notes' : 'No nodes in workspace'}
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === safeActiveIndex}
                className={`quick-jump-item ${idx === safeActiveIndex ? 'active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(item.id)}
              >
                <div className="quick-jump-item-header">
                  <span className="quick-jump-item-title">{item.title}</span>
                  <span className="quick-jump-item-context">
                    {item.isCollapsedChild ? `${item.context} (collapsed)` : item.context}
                  </span>
                </div>
                {item.snippet && (
                  <div className="quick-jump-item-snippet">{item.snippet}</div>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
