import { memo } from 'react';
import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/react';
import './CrossLinkEdge.css';

function CrossLinkEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const isEndpointSelected = Boolean(data?.isEndpointSelected);

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      className={`crosslink-edge ${selected ? 'selected' : ''} ${isEndpointSelected ? 'endpoint-selected' : ''}`}
    />
  );
}

export default memo(CrossLinkEdgeComponent);
