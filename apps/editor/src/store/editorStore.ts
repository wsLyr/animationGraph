import { create } from 'zustand';
import {
  SAMPLE_BOSS_CAPTURE,
  createNode,
  migrateGraph,
  type GraphIssue,
  type NodeRunStatus,
  type NodeType,
  type PerformanceGraph,
  type PerformanceNode,
  type PlaybackState,
  type ResourceRef,
  type TimelineClip,
  type TimelineParams,
} from '@animation-graph/schema';
import { findResourceUsages } from '../graph/resource-usage';
import { applyGraphChange, issuesForGraph, replaceGraph } from './graph-mutate';
import { cloneGraph, pushPast } from './history';

const STORAGE_KEY = 'animation-graph:boss-capture';

function loadInitialGraph(): PerformanceGraph {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return migrateGraph(JSON.parse(raw));
    }
  } catch {
    // Fall back to the sample graph when local cache is invalid.
  }
  return cloneGraph(SAMPLE_BOSS_CAPTURE);
}

function uniqueId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

const initialGraph = loadInitialGraph();

interface EditorState {
  graph: PerformanceGraph;
  graphIssues: GraphIssue[];
  historyPast: PerformanceGraph[];
  historyFuture: PerformanceGraph[];
  selectedNodeId: string | null;
  playbackState: PlaybackState;
  nodeStatus: Record<string, NodeRunStatus>;
  timelineTime: number;
  timelineDuration: number;
  previewEngine: string;
  logs: string[];
  selectNode: (id: string | null) => void;
  setGraph: (graph: PerformanceGraph) => void;
  resetSample: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  addNode: (type: NodeType) => void;
  updateNode: (id: string, patch: Partial<PerformanceNode>) => void;
  updateNodeParams: (id: string, params: Record<string, unknown>) => void;
  moveNode: (id: string, position: { x: number; y: number }) => void;
  connectNodes: (source: string, target: string, sourceHandle?: string | null) => void;
  removeEdge: (source: string, target: string, sourceHandle?: string | null) => void;
  removeNode: (id: string) => void;
  updateTimelineClip: (
    nodeId: string,
    trackId: string,
    clipId: string,
    patch: Partial<TimelineClip>,
    options?: { recordHistory?: boolean },
  ) => void;
  beginHistoryTransaction: () => void;
  setTimelinePreviewTime: (time: number) => void;
  applyResource: (resource: ResourceRef) => void;
  selectedResourceId: string | null;
  selectResource: (id: string | null) => void;
  addResource: (kind: ResourceRef['kind']) => void;
  updateResource: (id: string, patch: Partial<ResourceRef>) => void;
  removeResource: (id: string) => void;
  revalidate: () => void;
  setPlaybackState: (state: PlaybackState) => void;
  setNodeStatus: (nodeId: string, status: NodeRunStatus) => void;
  resetPlaybackVisuals: () => void;
  setTimelineTick: (time: number, duration: number) => void;
  setPreviewEngine: (engine: string) => void;
  pushLog: (message: string) => void;
}

export const useEditorStore = create<EditorState>((set, get) => {
  const mutate = (
    recipe: (graph: PerformanceGraph) => void,
    options?: { recordHistory?: boolean; persist?: boolean },
    extra?: Partial<EditorState>,
  ) => {
    const state = get();
    const result = applyGraphChange(state.graph, state.historyPast, recipe, options);
    set({
      graph: result.graph,
      graphIssues: result.graphIssues,
      historyPast: result.historyPast,
      ...(result.clearFuture ? { historyFuture: [] } : {}),
      ...extra,
    });
  };

  return {
    graph: initialGraph,
    graphIssues: issuesForGraph(initialGraph),
    historyPast: [],
    historyFuture: [],
    selectedNodeId: 'boss_timeline',
    selectedResourceId: null,
    playbackState: 'idle',
    nodeStatus: {},
    timelineTime: 0,
    timelineDuration: 3.5,
    previewEngine: 'editor-mock',
    logs: [],

    selectNode: (id) => set({ selectedNodeId: id }),

    setGraph: (graphInput) => {
      const graph = migrateGraph(graphInput);
      const { graphIssues } = replaceGraph(graph);
      set({
        graph,
        graphIssues,
        selectedNodeId: graph.entry,
        historyPast: [],
        historyFuture: [],
      });
    },

    resetSample: () => {
      const graph = cloneGraph(SAMPLE_BOSS_CAPTURE);
      const { graphIssues } = replaceGraph(graph);
      set({
        graph,
        graphIssues,
        selectedNodeId: 'boss_timeline',
        logs: [],
        historyPast: [],
        historyFuture: [],
      });
    },

    canUndo: () => get().historyPast.length > 0,
    canRedo: () => get().historyFuture.length > 0,

    undo: () => {
      const { historyPast, historyFuture, graph } = get();
      if (historyPast.length === 0) return;
      const previous = historyPast[historyPast.length - 1]!;
      const newPast = historyPast.slice(0, -1);
      const { graphIssues } = replaceGraph(previous);
      set({
        graph: previous,
        graphIssues,
        historyPast: newPast,
        historyFuture: [...historyFuture, cloneGraph(graph)],
      });
    },

    redo: () => {
      const { historyPast, historyFuture, graph } = get();
      if (historyFuture.length === 0) return;
      const next = historyFuture[historyFuture.length - 1]!;
      const newFuture = historyFuture.slice(0, -1);
      const { graphIssues } = replaceGraph(next);
      set({
        graph: next,
        graphIssues,
        historyPast: [...historyPast, cloneGraph(graph)],
        historyFuture: newFuture,
      });
    },

    addNode: (type) => {
      const id = uniqueId(type.toLowerCase());
      mutate(
        (graph) => {
          const node = createNode(type, id, {
            x: 240 + graph.nodes.length * 24,
            y: 160 + graph.nodes.length * 12,
          });
          graph.nodes.push(node);
        },
        {},
        { selectedNodeId: id },
      );
    },

    updateNode: (id, patch) => {
      mutate((graph) => {
        graph.nodes = graph.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node));
      });
    },

    updateNodeParams: (id, params) => {
      mutate((graph) => {
        graph.nodes = graph.nodes.map((node) =>
          node.id === id ? { ...node, params: { ...node.params, ...params } } : node,
        );
      });
    },

    moveNode: (id, position) => {
      mutate((graph) => {
        graph.nodes = graph.nodes.map((node) => (node.id === id ? { ...node, position } : node));
      });
    },

    connectNodes: (source, target, sourceHandle) => {
      if (source === target) return;
      mutate((graph) => {
        const node = graph.nodes.find((item) => item.id === source);
        if (!node) return;
        if (sourceHandle === 'then') {
          node.params = { ...node.params, then: target };
        } else if (!node.next.includes(target)) {
          node.next = [...node.next, target];
        }
        if (node.type === 'Start') {
          graph.entry = node.id;
        }
      });
    },

    removeEdge: (source, target, sourceHandle) => {
      mutate((graph) => {
        const node = graph.nodes.find((item) => item.id === source);
        if (!node) return;
        if (sourceHandle === 'then') {
          node.params = { ...node.params, then: '' };
        } else {
          node.next = node.next.filter((id) => id !== target);
        }
      });
    },

    removeNode: (id) => {
      const current = get().graph.nodes.find((node) => node.id === id);
      if (!current || current.type === 'Start') return;
      const reselect = get().selectedNodeId === id;
      mutate((graph) => {
        graph.nodes = graph.nodes
          .filter((node) => node.id !== id)
          .map((node) => ({
            ...node,
            next: node.next.filter((nextId) => nextId !== id),
            params: node.params.then === id ? { ...node.params, then: '' } : node.params,
          }));
      });
      if (reselect) set({ selectedNodeId: get().graph.entry });
    },

    beginHistoryTransaction: () => {
      set({
        historyPast: pushPast(get().historyPast, get().graph),
        historyFuture: [],
      });
    },

    setTimelinePreviewTime: (time) => {
      set({ timelineTime: Math.max(0, time) });
    },

    updateTimelineClip: (nodeId, trackId, clipId, patch, options) => {
      mutate((graph) => {
        graph.nodes = graph.nodes.map((node) => {
          if (node.id !== nodeId || node.type !== 'Timeline') return node;
          const params = node.params as unknown as TimelineParams;
          return {
            ...node,
            params: {
              ...params,
              tracks: params.tracks.map((track) =>
                track.id === trackId
                  ? {
                      ...track,
                      clips: track.clips.map((clip) =>
                        clip.id === clipId ? { ...clip, ...patch } : clip,
                      ),
                    }
                  : track,
              ),
            },
          };
        });
      }, options);
    },

    selectResource: (id) => set({ selectedResourceId: id }),

    addResource: (kind) => {
      const id = uniqueId(kind === 'spine' ? 'spine' : kind === 'sound' ? 'sfx' : kind === 'effect' ? 'vfx' : 'ui');
      const name =
        kind === 'spine'
          ? '新 Spine'
          : kind === 'sound'
            ? '新音效'
            : kind === 'effect'
              ? '新特效'
              : '新 UI';
      mutate((graph) => {
        if (graph.resources.some((r) => r.id === id)) return;
        graph.resources.push({
          id,
          kind,
          name,
          path: '',
          ...(kind === 'spine' ? { animations: ['idle'], duration: 1 } : { duration: 1 }),
        });
      });
      set({ selectedResourceId: id });
      get().pushLog(`已添加资源：${name} (${id})`);
    },

    updateResource: (id, patch) => {
      mutate((graph) => {
        const newId = typeof patch.id === 'string' && patch.id !== id ? patch.id : null;
        if (newId && graph.resources.some((r) => r.id === newId)) {
          get().pushLog(`资源 ID 已存在：${newId}`);
          return;
        }
        graph.resources = graph.resources.map((r) => (r.id === id ? { ...r, ...patch } : r));
        if (newId) {
          for (const node of graph.nodes) {
            if (node.params.resourceId === id) {
              node.params = { ...node.params, resourceId: newId };
            }
            if (node.type === 'Timeline') {
              const params = node.params as unknown as TimelineParams;
              node.params = {
                ...params,
                tracks: params.tracks.map((track) => ({
                  ...track,
                  clips: track.clips.map((clip) =>
                    clip.resourceId === id ? { ...clip, resourceId: newId } : clip,
                  ),
                })),
              };
            }
          }
          if (get().selectedResourceId === id) {
            set({ selectedResourceId: newId });
          }
        }
      });
    },

    removeResource: (id) => {
      const usages = findResourceUsages(get().graph, id);
      if (usages.length > 0) {
        get().pushLog(`无法删除：${usages.length} 处仍引用该资源。请先改节点或 Timeline。`);
        return;
      }
      const resource = get().graph.resources.find((r) => r.id === id);
      mutate((graph) => {
        graph.resources = graph.resources.filter((r) => r.id !== id);
      });
      if (get().selectedResourceId === id) {
        set({ selectedResourceId: null });
      }
      get().pushLog(`已删除资源：${resource?.name ?? id}`);
    },

    applyResource: (resource) => {
      const selectedNodeId = get().selectedNodeId;
      if (!selectedNodeId) {
        get().pushLog('请先在流程图中选中一个节点，再点击资源。');
        return;
      }
      const node = get().graph.nodes.find((n) => n.id === selectedNodeId);
      if (!node) return;

      const kindFor = (type: NodeType): ResourceRef['kind'] | null => {
        if (type === 'PlaySpine') return 'spine';
        if (type === 'PlaySound') return 'sound';
        if (type === 'SpawnEffect') return 'effect';
        return null;
      };
      const expected = kindFor(node.type);
      if (!expected) {
        get().pushLog(`节点「${node.label}」不能绑定 ${resource.name}。`);
        return;
      }
      if (resource.kind !== expected) {
        get().pushLog(`资源类型不匹配：需要 ${expected}，当前为 ${resource.kind}。`);
        return;
      }

      mutate((graph) => {
        const target = graph.nodes.find((n) => n.id === selectedNodeId);
        if (!target) return;
        if (target.type === 'PlaySpine') {
          const animation = resource.animations?.[0] ?? String(target.params.animation ?? '');
          const duration = resource.duration ?? Number(target.params.duration ?? 1);
          target.params = {
            ...target.params,
            resourceId: resource.id,
            animation,
            duration,
          };
        } else if (target.type === 'PlaySound') {
          target.params = {
            ...target.params,
            resourceId: resource.id,
            duration: resource.duration ?? Number(target.params.duration ?? 0.6),
          };
        } else if (target.type === 'SpawnEffect') {
          target.params = {
            ...target.params,
            resourceId: resource.id,
            duration: resource.duration ?? Number(target.params.duration ?? 1),
          };
        }
      });
      get().pushLog(`已绑定资源：${resource.name} → ${node.label}`);
    },

    revalidate: () => {
      set({ graphIssues: issuesForGraph(get().graph) });
    },

    setPlaybackState: (playbackState) => set({ playbackState }),
    setNodeStatus: (nodeId, status) => set({ nodeStatus: { ...get().nodeStatus, [nodeId]: status } }),
    resetPlaybackVisuals: () => set({ nodeStatus: {}, timelineTime: 0 }),
    setTimelineTick: (timelineTime, timelineDuration) => set({ timelineTime, timelineDuration }),
    setPreviewEngine: (previewEngine) => set({ previewEngine }),
    pushLog: (message) => set({ logs: [...get().logs.slice(-80), message] }),
  };
});

export function downloadGraph(graph: PerformanceGraph): { ok: boolean; issues: GraphIssue[] } {
  const issues = issuesForGraph(graph);
  const blob = new Blob([JSON.stringify(graph, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${graph.id || 'performance'}.json`;
  link.click();
  URL.revokeObjectURL(url);
  return { ok: issues.length === 0, issues };
}