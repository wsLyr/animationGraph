import type { Edge } from '@xyflow/react';
import type { NodeRunStatus } from '@animation-graph/schema';

export const STATUS_LABEL: Record<NodeRunStatus, string> = {
  idle: '',
  running: '执行中',
  completed: '已完成',
  cancelled: '已取消',
  failed: '失败',
};

export function isPlaybackActive(playbackState: string): boolean {
  return playbackState === 'running' || playbackState === 'paused' || playbackState === 'skipping';
}

export function stylePlaybackEdges(
  edges: Edge[],
  nodeStatus: Record<string, NodeRunStatus>,
): Edge[] {
  return edges.map((edge) => {
    const sourceStatus = nodeStatus[edge.source];
    const targetStatus = nodeStatus[edge.target];
    const hot = sourceStatus === 'running' || targetStatus === 'running';
    const donePath =
      sourceStatus === 'completed' &&
      (targetStatus === 'completed' || targetStatus === undefined);

    return {
      ...edge,
      animated: hot,
      className: hot ? 'playback-edge-hot' : donePath ? 'playback-edge-done' : undefined,
      style: {
        ...edge.style,
        stroke: hot ? '#5dffa8' : donePath ? '#4a8fd4' : '#3b4d66',
        strokeWidth: hot ? 3.5 : 2,
      },
    };
  });
}