import type { PerformanceContext, PerformanceNode } from '@animation-graph/schema';
import { PlaybackClock } from './clock.js';
import type {
  PerformanceHost,
  SpinePlayRequest,
  SoundPlayRequest,
  EffectPlayRequest,
  TimelineClipRequest,
  TweenPlayRequest,
} from './host.js';

export interface MockPerformanceHostOptions {
  clock?: PlaybackClock;
  speed?: number;
  onLog?: (message: string) => void;
  onNodeEnter?: (node: PerformanceNode, context: PerformanceContext) => void;
  onNodeExit?: (node: PerformanceNode, context: PerformanceContext) => void;
  onTimelineTick?: (nodeId: string, time: number, duration: number) => void;
}

export class MockPerformanceHost implements PerformanceHost {
  readonly logs: string[] = [];
  private clock: PlaybackClock;
  private speed: number;
  private options: MockPerformanceHostOptions;

  constructor(options: MockPerformanceHostOptions = {}) {
    this.options = options;
    this.clock = options.clock ?? new PlaybackClock();
    this.speed = options.speed ?? 1;
  }

  bindClock(clock: PlaybackClock): void {
    this.clock = clock;
  }

  async playSpine(request: SpinePlayRequest, signal: AbortSignal): Promise<void> {
    this.log(`Spine ${request.resourceId} / ${request.animation}`);
    await this.clock.wait(this.scale(request.duration) * 1000, signal);
  }

  async playSound(request: SoundPlayRequest, signal: AbortSignal): Promise<void> {
    this.log(`Sound ${request.resourceId}`);
    await this.clock.wait(this.scale(request.duration) * 1000, signal);
  }

  async spawnEffect(request: EffectPlayRequest, signal: AbortSignal): Promise<void> {
    this.log(`Effect ${request.resourceId}`);
    await this.clock.wait(this.scale(request.duration) * 1000, signal);
  }

  async runTween(request: TweenPlayRequest, signal: AbortSignal): Promise<void> {
    const parts = [
      request.position && `pos`,
      request.scale && `scale`,
      request.eulerAngles && `rot`,
    ].filter(Boolean);
    this.log(`Tween ${request.targetId} ${parts.join('+') || '∅'} / ${request.duration}s`);
    await this.clock.wait(this.scale(request.duration) * 1000, signal);
  }

  async playTimelineClip(request: TimelineClipRequest, signal: AbortSignal): Promise<void> {
    const { clip, trackType } = request;
    this.log(`Timeline ${trackType} ${clip.resourceId}${clip.animation ? ` / ${clip.animation}` : ''}`);
    await this.clock.wait(this.scale(clip.duration) * 1000, signal);
  }

  async waitEvent(eventName: string, _context: PerformanceContext, signal: AbortSignal): Promise<void> {
    this.log(`Wait event ${eventName || '(unnamed)'}`);
    await this.clock.wait(this.scale(0.3) * 1000, signal);
  }

  onNodeEnter(node: PerformanceNode, context: PerformanceContext): void {
    this.options.onNodeEnter?.(node, context);
  }

  onNodeExit(node: PerformanceNode, context: PerformanceContext): void {
    this.options.onNodeExit?.(node, context);
  }

  onTimelineTick(nodeId: string, time: number, duration: number): void {
    this.options.onTimelineTick?.(nodeId, time, duration);
  }

  onLog(message: string): void {
    this.log(message);
  }

  dispose(): void {
    this.log('Host disposed');
  }

  private scale(seconds: number): number {
    return seconds / this.speed;
  }

  private log(message: string): void {
    this.logs.push(message);
    this.options.onLog?.(message);
  }
}