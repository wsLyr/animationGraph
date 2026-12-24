import { sampleBossCapture, type PerformanceDocument } from '@animation-graph/schema';
import {
  createDefaultContext,
  createMockPreview,
  PerformanceEngine,
  type PerformanceRunResult,
} from '@animation-graph/runtime';
import type { Edge, Node } from '@xyflow/react';
import { create } from 'zustand';
import { documentToFlow, flowToDocument, type FlowNodeData } from '../graph/document-sync';

export type EditorMeta = Pick<PerformanceDocument, 'id' | 'version' | 'name' | 'entry'>;

interface EditorState {
  meta: EditorMeta;
  nodes: Node<FlowNodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  logs: string[];
  runState: 'idle' | 'running' | 'completed' | 'cancelled' | 'failed';
  previewMultiplier: number;
  engine: PerformanceEngine | null;
  loadSample: () => void;
  setGraph: (nodes: Node<FlowNodeData>[], edges: Edge[]) => void;
  selectNode: (id: string | null) => void;
  updateNodeParams: (id: string, params: Record<string, unknown>) => void;
  addNode: (type: string) => void;
  toDocument: () => PerformanceDocument;
  importDocument: (doc: PerformanceDocument) => void;
  exportJson: () => string;
  play: () => Promise<void>;
  stop: () => void;
  skip: () => void;
}

let nodeCounter = 0;
let runContext = createDefaultContext();

export const useEditorStore = create<EditorState>((set, get) => ({
  meta: {
    id: sampleBossCapture.id,
    version: sampleBossCapture.version,
    name: sampleBossCapture.name,
    entry: sampleBossCapture.entry,
  },
  nodes: [],
  edges: [],
  selectedNodeId: null,
  logs: [],
  runState: 'idle',
  previewMultiplier: 100,
  engine: null,

  loadSample: () => {
    const flow = documentToFlow(sampleBossCapture);
    set({
      meta: {
        id: sampleBossCapture.id,
        version: sampleBossCapture.version,
        name: sampleBossCapture.name,
        entry: sampleBossCapture.entry,
      },
      nodes: flow.nodes,
      edges: flow.edges,
      selectedNodeId: null,
      logs: ['已加载示例 Boss 捕获流程'],
    });
  },

  setGraph: (nodes, edges) => set({ nodes, edges }),

  selectNode: (id) => set({ selectedNodeId: id }),

  updateNodeParams: (id, params) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, params: { ...params } } } : n,
      ),
    });
  },

  addNode: (type) => {
    nodeCounter += 1;
    const id = `${type.toLowerCase()}_${nodeCounter}`;
    const node: Node<FlowNodeData> = {
      id,
      type: 'performance',
      position: { x: 120 + nodeCounter * 24, y: 120 + nodeCounter * 16 },
      data: { performanceType: type, params: defaultParamsForType(type) },
    };
    set({ nodes: [...get().nodes, node] });
  },

  toDocument: () => flowToDocument(get().meta, get().nodes, get().edges),

  importDocument: (doc) => {
    const flow = documentToFlow(doc);
    set({
      meta: { id: doc.id, version: doc.version, name: doc.name, entry: doc.entry },
      nodes: flow.nodes,
      edges: flow.edges,
      logs: [`已导入 ${doc.id}`],
    });
  },

  exportJson: () => JSON.stringify(get().toDocument(), null, 2),

  play: async () => {
    const doc = get().toDocument();
    const logs: string[] = [...get().logs, '--- 开始播放 ---'];
    set({ logs, runState: 'running' });

    runContext = createDefaultContext({
      winMultiplier: get().previewMultiplier,
      fishId: 1,
      isSkip: false,
    });

    const preview = createMockPreview({
      defaultDelayMs: 80,
      onEvent: (type, payload) => {
        const line = `[preview] ${type} ${JSON.stringify(payload)}`;
        set((s) => ({ logs: [...s.logs, line] }));
        if (typeof window !== 'undefined' && window.parent !== window) {
          window.parent.postMessage(
            {
              channel: 'animation-graph-preview',
              type: 'preview_action',
              action: type,
              payload,
            },
            '*',
          );
        }
      },
    });

    const engine = new PerformanceEngine({
      document: doc,
      preview,
      onLog: (event, data) => {
        set((s) => ({ logs: [...s.logs, `[runtime] ${event} ${data ? JSON.stringify(data) : ''}`] }));
      },
    });

    set({ engine });
    const result: PerformanceRunResult = await engine.run(runContext);
    set({
      engine: null,
      runState: result.state === 'completed' ? 'completed' : result.state,
      logs: [
        ...get().logs,
        `--- 结束: ${result.state}${result.error ? ` (${result.error.message})` : ''} ---`,
      ],
    });
  },

  stop: () => {
    get().engine?.cancel();
    set({ runState: 'cancelled' });
  },

  skip: () => {
    runContext.isSkip = true;
    get().engine?.requestSkip(runContext);
    set((s) => ({ logs: [...s.logs, '[editor] 请求跳过'] }));
  },
}));

function defaultParamsForType(type: string): Record<string, unknown> {
  switch (type) {
    case 'PlaySpine':
      return { assetId: 'spine/new_anim', loop: false };
    case 'PlaySound':
      return { assetId: 'sfx/new_sound' };
    case 'SpawnEffect':
      return { assetId: 'fx/new_fx' };
    case 'Wait':
      return { ms: 500 };
    case 'Timeline':
      return { duration: 2, tracks: [] };
    case 'WaitServer':
      return { event: 'lottery_result', timeoutMs: 30000 };
    case 'ShowUI':
      return { uiId: 'panel', duration: 1 };
    case 'Branch':
      return {
        cases: [{ when: 'true', next: '' }],
      };
    case 'Parallel':
      return { children: [] };
    default:
      return {};
  }
}

// 初始加载示例
useEditorStore.getState().loadSample();