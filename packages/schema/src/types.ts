export const GRAPH_VERSION = 1;

/** 与 Cocos 插件脚本同步标记；控制台可核对是否加载到新 bundle */
export const PERFORMANCE_RUNTIME_BUILD = '2025-12-23-tween';

export const NODE_TYPES = [
  'Start',
  'End',
  'PlaySpine',
  'PlaySound',
  'SpawnEffect',
  'Tween',
  'Wait',
  'Sequence',
  'Parallel',
  'Timeline',
] as const;

export type NodeType = (typeof NODE_TYPES)[number];

export type ResourceKind = 'spine' | 'sound' | 'effect' | 'ui';

export type TrackKind = 'spine' | 'sound' | 'effect';

export type WaitMode = 'time' | 'event';

export interface Vec2 {
  x: number;
  y: number;
}

export interface ResourceRef {
  id: string;
  kind: ResourceKind;
  name: string;
  path: string;
  animations?: string[];
  duration?: number;
}

export interface TimelineClip {
  id: string;
  start: number;
  duration: number;
  resourceId: string;
  animation?: string;
  loop?: boolean;
}

export interface TimelineTrack {
  id: string;
  name: string;
  type: TrackKind;
  clips: TimelineClip[];
}

export interface PlaySpineParams {
  resourceId: string;
  animation: string;
  loop: boolean;
  waitComplete: boolean;
  duration: number;
}

export interface PlaySoundParams {
  resourceId: string;
  waitComplete: boolean;
  duration: number;
  volume: number;
}

export interface SpawnEffectParams {
  resourceId: string;
  duration: number;
  waitComplete: boolean;
}

export interface WaitParams {
  mode: WaitMode;
  duration: number;
  event: string;
}

export interface SequenceParams {
  then: string;
}

export interface ParallelParams {
  then: string;
}

export interface TimelineParams {
  duration: number;
  tracks: TimelineTrack[];
}

export interface TweenVec3Partial {
  x?: number;
  y?: number;
  z?: number;
}

export interface TweenParams {
  /** StageRoot 下子节点名或路径，如 spine.boss.main */
  targetId: string;
  duration: number;
  /** Cocos tween easing 名，如 sineOut、quadOut */
  easing: string;
  waitComplete: boolean;
  position?: TweenVec3Partial;
  scale?: TweenVec3Partial;
  eulerAngles?: TweenVec3Partial;
}

export const TWEEN_EASING_OPTIONS = [
  'linear',
  'smooth',
  'fade',
  'quadOut',
  'quadIn',
  'quadInOut',
  'cubicOut',
  'cubicIn',
  'sineOut',
  'sineIn',
  'backOut',
  'elasticOut',
  'bounceOut',
] as const;

export type NodeParams =
  | Record<string, never>
  | PlaySpineParams
  | PlaySoundParams
  | SpawnEffectParams
  | WaitParams
  | SequenceParams
  | ParallelParams
  | TimelineParams
  | TweenParams
  | Record<string, unknown>;

export interface PerformanceNode {
  id: string;
  type: NodeType;
  label: string;
  params: Record<string, unknown>;
  next: string[];
  position: Vec2;
}

export interface PerformanceGraph {
  id: string;
  name: string;
  version: number;
  entry: string;
  nodes: PerformanceNode[];
  resources: ResourceRef[];
}

export interface PerformanceContext {
  fishId: number;
  winMultiplier: number;
  isSkip: boolean;
  vars: Record<string, unknown>;
}

export type NodeRunStatus = 'idle' | 'running' | 'completed' | 'cancelled' | 'failed';

export type PlaybackState = 'idle' | 'running' | 'paused' | 'skipping' | 'completed' | 'cancelled' | 'failed';
