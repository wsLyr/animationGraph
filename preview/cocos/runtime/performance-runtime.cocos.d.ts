/** Cocos 工程侧类型（与 performance-runtime.js 插件导出一致） */

export const PREVIEW_WS_PATH: '/preview-ws';

export type PlaybackState =
  | 'idle'
  | 'running'
  | 'paused'
  | 'skipping'
  | 'completed'
  | 'cancelled'
  | 'failed';

export type NodeRunStatus = 'idle' | 'running' | 'completed' | 'cancelled' | 'failed';

export interface PerformanceContext {
  fishId: number;
  winMultiplier: number;
  isSkip: boolean;
  vars: Record<string, unknown>;
}

export interface PerformanceNode {
  id: string;
  type: string;
  label: string;
  params: Record<string, unknown>;
  next: string[];
  position: { x: number; y: number };
}

export interface PerformanceGraph {
  id: string;
  name: string;
  version: number;
  entry: string;
  nodes: PerformanceNode[];
  resources: unknown[];
}

export type EditorToCocosMessage =
  | { type: 'hello'; role: 'editor' }
  | { type: 'play'; graph: PerformanceGraph; context: Partial<PerformanceContext> }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'skip' }
  | { type: 'stop' };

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
  trackType: string;
  clip: { id: string; resourceId: string; animation?: string; duration: number; loop?: boolean };
}

export interface PlaybackClock {
  wait(ms: number, signal: AbortSignal): Promise<void>;
}

export interface PerformanceHost {
  playSpine(request: SpinePlayRequest, signal: AbortSignal): Promise<void>;
  playSound(request: SoundPlayRequest, signal: AbortSignal): Promise<void>;
  spawnEffect(request: EffectPlayRequest, signal: AbortSignal): Promise<void>;
  runTween(request: TweenPlayRequest, signal: AbortSignal): Promise<void>;
  playTimelineClip?(request: TimelineClipRequest, signal: AbortSignal): Promise<void>;
  bindClock?(clock: PlaybackClock): void;
  onNodeEnter?(node: PerformanceNode, context: PerformanceContext): void;
  onNodeExit?(node: PerformanceNode, context: PerformanceContext): void;
  onTimelineTick?(nodeId: string, time: number, duration: number): void;
  onLog?(message: string): void;
  dispose(): void;
}

export declare class PerformancePlayer {
  constructor(options: {
    host: PerformanceHost;
    listener?: {
      onStateChange?: (state: PlaybackState) => void;
      onNodeStatus?: (nodeId: string, status: NodeRunStatus) => void;
    };
  });
  load(graph: unknown): PerformanceGraph;
  play(context?: Partial<PerformanceContext>): Promise<{ state: PlaybackState; skipped: boolean; error?: string }>;
  pause(): void;
  resume(): void;
  skip(): void;
  stop(): void;
}

export declare class PlaybackClock {
  pause(): void;
  resume(): void;
  wait(ms: number, signal: AbortSignal): Promise<void>;
}