import type { PerformanceDocument } from '@animation-graph/schema';
import type {
  NodeExecutor,
  PerformanceContext,
  PerformanceRunResult,
  PreviewAdapter,
  RunOptions,
  RuntimeServices,
} from './types.js';
import { builtinExecutors } from './executors.js';

export interface PerformanceEngineOptions {
  document: PerformanceDocument;
  preview: PreviewAdapter;
  executors?: NodeExecutor[];
  onLog?: (event: string, data?: Record<string, unknown>) => void;
}

export class PerformanceEngine {
  private readonly document: PerformanceDocument;
  private readonly preview: PreviewAdapter;
  private readonly executorMap: Map<string, NodeExecutor>;
  private readonly onLog?: PerformanceEngineOptions['onLog'];
  private abortController: AbortController | null = null;

  constructor(options: PerformanceEngineOptions) {
    this.document = options.document;
    this.preview = options.preview;
    this.onLog = options.onLog;
    this.executorMap = new Map();
    for (const ex of [...builtinExecutors, ...(options.executors ?? [])]) {
      this.executorMap.set(ex.type, ex);
    }
  }

  getDocument(): PerformanceDocument {
    return this.document;
  }

  /** 请求跳过：仅设置 context.isSkip，具体跳转由 SkipGate 节点处理 */
  requestSkip(context: PerformanceContext): void {
    context.isSkip = true;
  }

  cancel(reason?: unknown): void {
    this.abortController?.abort(reason);
  }

  async run(context: PerformanceContext, options: RunOptions = {}): Promise<PerformanceRunResult> {
    this.abortController = new AbortController();
    const parent = options.signal;
    if (parent) {
      if (parent.aborted) this.abortController.abort(parent.reason);
      else parent.addEventListener('abort', () => this.abortController?.abort(parent.reason), { once: true });
    }
    const signal = this.abortController.signal;

    const services: RuntimeServices = {
      document: this.document,
      signal,
      preview: this.preview,
      log: (event, data) => this.onLog?.(event, data),
      getNode: (id) => this.document.nodes.find((n) => n.id === id),
      runNode: (nodeId, ctx) => this.executeNode(nodeId, ctx, services),
    };

    const entry = options.startNodeId ?? this.document.entry;
    try {
      await this.executeNode(entry, context, services);
      return { state: signal.aborted ? 'cancelled' : 'completed', lastNodeId: entry };
    } catch (err) {
      if (signal.aborted) {
        return {
          state: 'cancelled',
          error: err instanceof Error ? err : new Error(String(err)),
        };
      }
      return {
        state: 'failed',
        error: err instanceof Error ? err : new Error(String(err)),
      };
    } finally {
      this.abortController = null;
    }
  }

  private async executeNode(
    nodeId: string,
    context: PerformanceContext,
    services: RuntimeServices,
  ): Promise<void> {
    const node = services.getNode(nodeId);
    if (!node) {
      throw new Error(`Node not found: ${nodeId}`);
    }
    const executor = this.executorMap.get(node.type);
    if (!executor) {
      throw new Error(`No executor for node type: ${node.type}`);
    }
    services.log('node_enter', { nodeId, type: node.type });
    await executor.execute(node, context, services);
    services.log('node_exit', { nodeId, type: node.type });
  }
}

export function createDefaultContext(partial?: Partial<PerformanceContext>): PerformanceContext {
  return {
    winMultiplier: 1,
    isSkip: false,
    vars: {},
    ...partial,
  };
}