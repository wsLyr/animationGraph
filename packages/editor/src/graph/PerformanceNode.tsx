import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from './document-sync';

export function PerformanceFlowNode({ data, selected }: NodeProps<Node<FlowNodeData>>) {
  const d = data;
  return (
    <div
      className="performance-node"
      style={{ outline: selected ? '2px solid #5b8cff' : undefined }}
    >
      <Handle type="target" position={Position.Left} />
      <div className="type">{d.performanceType}</div>
      <LinkSummary params={d.params} type={d.performanceType} />
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

function LinkSummary({ type, params }: { type: string; params: Record<string, unknown> }) {
  let line = '';
  if (type === 'PlaySpine' || type === 'PlaySound' || type === 'SpawnEffect') {
    line = String(params.assetId ?? '');
  } else if (type === 'Timeline') {
    line = `duration ${params.duration ?? '?'}s`;
  } else if (type === 'Branch') {
    line = '条件分支';
  } else if (type === 'WaitServer') {
    line = String(params.event ?? '');
  }
  return <div className="id">{line || '—'}</div>;
}