import type { MindMapNodeData } from '../types';

export interface SearchResult {
  id: string;
  title: string;
  context: string;
  snippet: string;
  nodeType: 'mindmap' | 'sticky';
  isCollapsedChild: boolean;
  score: number;
}

const MAX_SNIPPET_LENGTH = 84;
const MAX_RESULTS = 20;
const DEFAULT_EMPTY_LIMIT = 12;

function normalizeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function getDisplayTitle(node: MindMapNodeData): string {
  if (node.nodeType === 'sticky') {
    const firstLine = node.content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean);
    if (firstLine) {
      return firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine;
    }
  }
  return node.title || 'Untitled';
}

function buildContext(
  node: MindMapNodeData,
  nodes: Record<string, MindMapNodeData>
): { context: string; isCollapsedChild: boolean } {
  if (node.nodeType === 'sticky') {
    return { context: 'Sticky note', isCollapsedChild: false };
  }

  if (!node.parentId) {
    return { context: 'Root topic', isCollapsedChild: false };
  }

  const ancestors: string[] = [];
  const visited = new Set<string>([node.id]);
  let currentId: string | null = node.parentId;
  let isCollapsedChild = false;

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const parent: MindMapNodeData | undefined = nodes[currentId];
    if (!parent) break;
    if (!parent.isExpanded) {
      isCollapsedChild = true;
    }
    ancestors.unshift(parent.title || 'Untitled');
    currentId = parent.parentId;
  }

  return {
    context: ancestors.length > 0 ? ancestors.join(' › ') : 'Root topic',
    isCollapsedChild,
  };
}

function buildSnippet(content: string, queryLower: string): string {
  const normalized = normalizeText(content);
  if (!normalized) return '';

  if (!queryLower) {
    return normalized.length > MAX_SNIPPET_LENGTH
      ? `${normalized.slice(0, MAX_SNIPPET_LENGTH - 3)}...`
      : normalized;
  }

  const matchIdx = normalized.toLowerCase().indexOf(queryLower);
  if (matchIdx === -1) {
    return normalized.length > MAX_SNIPPET_LENGTH
      ? `${normalized.slice(0, MAX_SNIPPET_LENGTH - 3)}...`
      : normalized;
  }

  const halfWindow = Math.floor((MAX_SNIPPET_LENGTH - queryLower.length) / 2);
  const start = Math.max(0, matchIdx - halfWindow);
  const end = Math.min(normalized.length, start + MAX_SNIPPET_LENGTH);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < normalized.length ? '...' : '';

  return `${prefix}${normalized.slice(start, end)}${suffix}`;
}

export function searchNodes(
  nodes: Record<string, MindMapNodeData>,
  rawQuery: string
): SearchResult[] {
  const query = rawQuery.trim();
  const queryLower = query.toLowerCase();
  const allNodes = Object.values(nodes);

  if (!queryLower) {
    return allNodes
      .slice()
      .sort((a, b) => {
        const aRoot = a.parentId === null ? 0 : 1;
        const bRoot = b.parentId === null ? 0 : 1;
        if (aRoot !== bRoot) return aRoot - bRoot;
        return b.createdAt - a.createdAt;
      })
      .slice(0, DEFAULT_EMPTY_LIMIT)
      .map((node) => {
        const { context, isCollapsedChild } = buildContext(node, nodes);
        return {
          id: node.id,
          title: getDisplayTitle(node),
          context,
          snippet: buildSnippet(node.content, ''),
          nodeType: node.nodeType === 'sticky' ? 'sticky' : 'mindmap',
          isCollapsedChild,
          score: 0,
        };
      });
  }

  const results: SearchResult[] = [];

  for (const node of allNodes) {
    const displayTitle = getDisplayTitle(node);
    const titleLower = displayTitle.toLowerCase();
    const rawTitleLower = (node.title || '').toLowerCase();
    const contentLower = (node.content || '').toLowerCase();

    let score = 0;
    if (titleLower === queryLower || rawTitleLower === queryLower) {
      score = 100;
    } else if (titleLower.startsWith(queryLower) || rawTitleLower.startsWith(queryLower)) {
      score = 80;
    } else if (titleLower.includes(queryLower) || rawTitleLower.includes(queryLower)) {
      score = 60;
    } else if (contentLower.includes(queryLower)) {
      score = 30;
    }

    if (score === 0) continue;

    const { context, isCollapsedChild } = buildContext(node, nodes);
    results.push({
      id: node.id,
      title: displayTitle,
      context,
      snippet: buildSnippet(node.content, queryLower),
      nodeType: node.nodeType === 'sticky' ? 'sticky' : 'mindmap',
      isCollapsedChild,
      score,
    });
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.title.localeCompare(b.title);
  });

  return results.slice(0, MAX_RESULTS);
}
