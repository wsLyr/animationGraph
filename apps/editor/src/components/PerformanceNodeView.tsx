import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { FlowNodeData } from '../graph/convert';
import { NODE_COLORS } from '../graph/catalog';
import { isPlaybackActive, STATUS_LABEL } from '../graph/playback-visual';
import { useEditorStore } from '../store/editorStore';

export function PerformanceNodeView({ id, data, selected }: NodeProps<Node<FlowNodeData>>) {
  const status = useEditorStore((state) => state.nodeStatus[id]);
  const playbackState = useEditorStore((state) => state.playbackState);
  const node = data.node;
  const color = NODE_COLORS[node.type];
  const branching = node.type === 'Parallel' || node.type === 'Sequence';
  /** 已连分支数 + 1 个空位，便于从 Parallel/Sequence 再拖出新线 */
  const branchCount = Math.max(node.next.length + 1, 2);
  const playing = isPlaybackActive(playbackState);
  const dimmed = playing && status !== 'running' && status !== 'completed';
  const badge = status && status !== 'idle' ? STATUS_LABEL[status] : '';

  return (
    <div
      className={[
        'perf-node',
        selected ? 'selected' : '',
        status ?? '',
        dimmed ? 'dimmed' : '',
        status === 'running' ? 'is-current' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ borderColor: status === 'running' ? '#5dffa8' : color }}
    >
      {badge ? (
        <span className={`perf-node-badge badge-${status}`} aria-live="polite">
          {badge}
        </span>
      ) : null}
      {node.type !== 'Start' ? <Handle type="target" id="in" position={Position.Left} /> : null}
      <div className="perf-node-type" style={{ color: status === 'running' ? '#5dffa8' : color }}>
        {node.type}
      </div>
      <div className="perf-node-label">{node.label}</div>
      {branching ? (
        <div className="perf-node-branches">
          {Array.from({ length: branchCount }).map((_, index) => (
            <Handle
              key={`branch-${index}`}
              type="source"
              id={`branch-${index}`}
              position={Position.Right}
              style={{ top: 28 + index * 16 }}
            />
          ))}
          <Handle type="source" id="then" position={Position.Bottom} />
        </div>
      ) : node.type !== 'End' ? (
        <Handle type="source" id="out" position={Position.Right} />
      ) : null}
    </div>
  );
}