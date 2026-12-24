import type {
  PerformanceContext,
  PerformanceNode,
  PlaybackState,
  NodeRunStatus,
  TrackKind,
  TimelineClip,
} from '@animation-graph/schema';
import type { PlaybackClock } from './clock.js';

export interface SpinePlayRequest {
  nodeId: string;
  resourceId: string;
  animation: string;
  loop: boolean;
  duration: number;
}

export interface SoundPlayRequest {
  nodeId: string;
  resourceId: string;
  duration: number;
  volume: number;
}

export interface EffectPlayRequest {
  nodeId: string;
  resourceId: string;
  duration: number;
}

export interface TweenVec3Partial {
  x?: number;
  y?: number;
  z?: number;
}

export interface TweenPlayRequest {
  nodeId: string;
  targetId: string;
  duration: number;
  easing: string;
  position?: TweenVec3Partial;
  scale?: TweenVec3Partial;
  eulerAngles?: TweenVec3Partial;
}

export interface TimelineClipRequest {
  nodeId: string;
  trackType: TrackKind;
  clip: TimelineClip;
}

export interface PerformanceHost {
  playSpine(request: SpinePlayRequest, signal: AbortSignal): Promise<void>;
  playSound(request: SoundPlayRequest, signal: AbortSignal): Promise<void>;
  spawnEffect(request: EffectPlayRequest, signal: AbortSignal): Promise<void>;
  runTween(request: TweenPlayRequest, signal: AbortSignal): Promise<void>;
  playTimelineClip?(request: TimelineClipRequest, signal: AbortSignal): Promise<void>;
  waitEvent?(eventName: string, context: PerformanceContext, signal: AbortSignal): Promise<void>;
  bindClock?(clock: PlaybackClock): void;
  onNodeEnter?(node: PerformanceNode, context: PerformanceContext): void;
  onNodeExit?(node: PerformanceNode, context: PerformanceContext): void;
  onTimelineTick?(nodeId: string, time: number, duration: number): void;
  onLog?(message: string): void;
  dispose(): void;
}

export interface ExecutorEnv {
  host: PerformanceHost;
  clock: PlaybackClock;
  context: PerformanceContext;
  signal: AbortSignal;
  runNode: (nodeId: string) => Promise<void>;
}

export type NodeExecutorFn = (node: PerformanceNode, env: ExecutorEnv) => Promise<void>;

export type NodeExecutorMap = Partial<Record<PerformanceNode['type'], NodeExecutorFn>>;

export interface PerformancePlayerListener {
  onStateChange?: (state: PlaybackState) => void;
  onNodeStatus?: (nodeId: string, status: NodeRunStatus) => void;
}