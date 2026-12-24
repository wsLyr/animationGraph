import type { DocumentNode, PerformanceDocument } from '@animation-graph/schema';

export type NodeRunState = 'idle' | 'running' | 'completed' | 'cancelled' | 'failed';

export interface PerformanceContext {
  fishId?: number;
  winMultiplier: number;
  isSkip: boolean;
  /** 服务端 / 游戏注入的自定义变量 */
  vars: Record<string, unknown>;
}

export interface RunOptions {
  signal?: AbortSignal;
  /** 从指定节点开始（调试用） */
  startNodeId?: string;
}

export interface PerformanceRunResult {
  state: 'completed' | 'cancelled' | 'failed';
  lastNodeId?: string;
  error?: Error;
}

export interface NodeExecutor {
  readonly type: string;
  execute(
    node: DocumentNode,
    context: PerformanceContext,
    runtime: RuntimeServices,
  ): Promise<void>;
}

export interface RuntimeServices {
  readonly document: PerformanceDocument;
  readonly signal: AbortSignal;
  runNode(nodeId: string, context: PerformanceContext): Promise<void>;
  getNode(nodeId: string): DocumentNode | undefined;
  /** 表演层能力：由 Cocos / Mock 实现 */
  preview: PreviewAdapter;
  log(event: string, data?: Record<string, unknown>): void;
}

/** 游戏 / Cocos 预览必须实现的接口 */
export interface PreviewAdapter {
  playSpine(assetId: string, params: Record<string, unknown>, signal: AbortSignal): Promise<void>;
  playSound(assetId: string, params: Record<string, unknown>, signal: AbortSignal): Promise<void>;
  spawnEffect(assetId: string, params: Record<string, unknown>, signal: AbortSignal): Promise<void>;
  showUI(uiId: string, params: Record<string, unknown>, signal: AbortSignal): Promise<void>;
  hideUI(uiId: string, params: Record<string, unknown>, signal: AbortSignal): Promise<void>;
  waitServer(event: string, params: Record<string, unknown>, signal: AbortSignal): Promise<unknown>;
  runTimeline(params: Record<string, unknown>, signal: AbortSignal): Promise<void>;
}