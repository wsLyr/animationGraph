import type {
  NodeType,
  ParallelParams,
  PerformanceNode,
  PlaySoundParams,
  PlaySpineParams,
  SequenceParams,
  SpawnEffectParams,
  TimelineParams,
  TweenParams,
  Vec2,
  WaitParams,
} from './types';

export const NODE_LABELS: Record<NodeType, string> = {
  Start: '开始捕获',
  End: '表演结束',
  PlaySpine: '播放 Spine',
  PlaySound: '播放音效',
  SpawnEffect: '播放特效',
  Tween: '节点 Tween',
  Wait: '等待',
  Sequence: '顺序',
  Parallel: '并行',
  Timeline: '时间轴',
};

export function createDefaultParams(type: NodeType): Record<string, unknown> {
  switch (type) {
    case 'PlaySpine':
      return {
        resourceId: '',
        animation: '',
        loop: false,
        waitComplete: true,
        duration: 1,
      } satisfies PlaySpineParams;
    case 'PlaySound':
      return {
        resourceId: '',
        waitComplete: false,
        duration: 0.6,
        volume: 1,
      } satisfies PlaySoundParams;
    case 'SpawnEffect':
      return {
        resourceId: '',
        duration: 1,
        waitComplete: true,
      } satisfies SpawnEffectParams;
    case 'Tween':
      return {
        targetId: 'spine.boss.main',
        duration: 0.5,
        easing: 'sineOut',
        waitComplete: true,
        position: { y: 120 },
      } satisfies TweenParams;
    case 'Wait':
      return {
        mode: 'time',
        duration: 0.5,
        event: '',
      } satisfies WaitParams;
    case 'Sequence':
      return { then: '' } satisfies SequenceParams;
    case 'Parallel':
      return { then: '' } satisfies ParallelParams;
    case 'Timeline':
      return {
        duration: 3.5,
        tracks: [
          { id: 'track_spine', name: '动画', type: 'spine', clips: [] },
          { id: 'track_effect', name: '特效', type: 'effect', clips: [] },
          { id: 'track_sound', name: '音效', type: 'sound', clips: [] },
        ],
      } satisfies TimelineParams;
    default:
      return {};
  }
}

export function createNode(type: NodeType, id: string, position: Vec2, label?: string): PerformanceNode {
  return {
    id,
    type,
    label: label ?? NODE_LABELS[type],
    params: createDefaultParams(type),
    next: [],
    position,
  };
}
