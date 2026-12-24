import { migrateGraph, type PerformanceContext, type PerformanceGraph, type PlaybackState, type NodeRunStatus } from '@animation-graph/schema';
import { PlaybackClock } from './clock.js';
import { isAbortError } from './errors.js';
import { defaultExecutors } from './graph-executors.js';
import type { NodeExecutorMap, PerformanceHost, PerformancePlayerListener } from './host.js';

export interface PerformancePlayerOptions {
  host: PerformanceHost;
  executors?: NodeExecutorMap;
  listener?: PerformancePlayerListener;
}

export interface PlayResult {
  state: PlaybackState;
  skipped: boolean;
  error?: string;
}

export class PerformancePlayer {
  private readonly host: PerformanceHost;
  private readonly executors: NodeExecutorMap;
  private readonly listener?: PerformancePlayerListener;
  private readonly clock = new PlaybackClock();
  private graph: PerformanceGraph | null = null;
  private nodeMap = new Map<string, PerformanceGraph['nodes'][number]>();
  private abort: AbortController | null = null;
  private state: PlaybackState = 'idle';
  private skipRequested = false;

  constructor(options: PerformancePlayerOptions) {
    this.host = options.host;
    this.executors = { ...defaultExecutors, ...options.executors };
    this.listener = options.listener;
    this.host.bindClock?.(this.clock);
  }

  get playbackState(): PlaybackState {
    return this.state;
  }

  load(graphInput: unknown): PerformanceGraph {
    const graph = migrateGraph(graphInput);
    this.graph = graph;
    this.nodeMap = new Map(graph.nodes.map((node) => [node.id, node]));
    return graph;
  }

  async play(contextInput: Partial<PerformanceContext> = {}): Promise<PlayResult> {
    if (!this.graph) {
      throw new Error('尚未加载表演配置');
    }
    if (this.state === 'running' || this.state === 'paused') {
      throw new Error('表演正在播放');
    }

    const context: PerformanceContext = {
      fishId: contextInput.fishId ?? 0,
      winMultiplier: contextInput.winMultiplier ?? 1,
      isSkip: false,
      vars: contextInput.vars ?? {},
    };

    this.skipRequested = false;
    this.abort = new AbortController();
    this.clock.resume();
    this.resetNodeStatus();
    this.setState('running');

    try {
      await this.runFrom(this.graph.entry, context, new Set());
      this.setState('completed');
      return { state: 'completed', skipped: false };
    } catch (error) {
      if (this.skipRequested || isAbortError(error)) {
        context.isSkip = true;
        await this.finishSkip(context);
        this.setState('cancelled');
        return { state: 'cancelled', skipped: true };
      }
      const message = error instanceof Error ? error.message : String(error);
      this.host.onLog?.(`表演失败: ${message}`);
      this.setState('failed');
      return { state: 'failed', skipped: false, error: message };
    } finally {
      this.host.dispose();
      this.abort = null;
    }
  }

  pause(): void {
    if (this.state !== 'running') return;
    this.clock.pause();
    this.setState('paused');
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.clock.resume();
    this.setState('running');
  }

  skip(): void {
    if (this.state !== 'running' && this.state !== 'paused') return;
    this.skipRequested = true;
    this.clock.resume();
    this.setState('skipping');
    this.abort?.abort();
  }

  stop(): void {
    if (this.state !== 'running' && this.state !== 'paused' && this.state !== 'skipping') return;
    this.skipRequested = false;
    this.clock.resume();
    this.abort?.abort();
  }

  private async runFrom(nodeId: string, context: PerformanceContext, stack: Set<string>): Promise<void> {
    if (!nodeId) return;
    if (stack.has(nodeId)) {
      throw new Error(`检测到循环引用: ${nodeId}`);
    }
    const node = this.nodeMap.get(nodeId);
    if (!node) {
      throw new Error(`节点不存在: ${nodeId}`);
    }
    const executor = this.executors[node.type];
    if (!executor) {
      throw new Error(`未注册节点类型: ${node.type}`);
    }

    stack.add(nodeId);
    this.setNodeStatus(node.id, 'running');
    this.host.onNodeEnter?.(node, context);
    try {
      await executor(node, {
        host: this.host,
        clock: this.clock,
        context,
        signal: this.abort!.signal,
        runNode: (childId) => this.runFrom(childId, context, new Set(stack)),
      });
      this.setNodeStatus(node.id, 'completed');
    } catch (error) {
      this.setNodeStatus(node.id, isAbortError(error) || this.skipRequested ? 'cancelled' : 'failed');
      throw error;
    } finally {
      this.host.onNodeExit?.(node, context);
      stack.delete(nodeId);
    }

    if (node.type === 'End' || node.type === 'Sequence' || node.type === 'Parallel') {
      const thenId = typeof node.params.then === 'string' ? node.params.then : '';
      if (thenId) {
        await this.runFrom(thenId, context, stack);
      }
      return;
    }

    if (node.next.length === 1) {
      await this.runFrom(node.next[0]!, context, stack);
      return;
    }
    if (node.next.length > 1) {
      await Promise.all(node.next.map((nextId) => this.runFrom(nextId, context, new Set(stack))));
    }
  }

  private async finishSkip(context: PerformanceContext): Promise<void> {
    const end = this.graph?.nodes.find((node) => node.type === 'End');
    if (!end) return;
    this.setNodeStatus(end.id, 'running');
    this.host.onNodeEnter?.(end, context);
    this.host.onNodeExit?.(end, context);
    this.setNodeStatus(end.id, 'completed');
  }

  private resetNodeStatus(): void {
    for (const id of this.nodeMap.keys()) {
      this.setNodeStatus(id, 'idle');
    }
  }

  private setNodeStatus(nodeId: string, status: NodeRunStatus): void {
    this.listener?.onNodeStatus?.(nodeId, status);
  }

  private setState(state: PlaybackState): void {
    this.state = state;
    this.listener?.onStateChange?.(state);
  }
}