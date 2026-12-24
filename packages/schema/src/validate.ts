import { z } from 'zod';
import { GRAPH_VERSION, NODE_TYPES } from './types';
import type { PerformanceGraph } from './types';

const vec2Schema = z.object({
  x: z.number(),
  y: z.number(),
});

const resourceSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['spine', 'sound', 'effect', 'ui']),
  name: z.string().min(1),
  path: z.string(),
  animations: z.array(z.string()).optional(),
  duration: z.number().nonnegative().optional(),
});

const clipSchema = z.object({
  id: z.string().min(1),
  start: z.number().nonnegative(),
  duration: z.number().positive(),
  resourceId: z.string(),
  animation: z.string().optional(),
  loop: z.boolean().optional(),
});

const trackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(['spine', 'sound', 'effect']),
  clips: z.array(clipSchema),
});

export const timelineParamsSchema = z.object({
  duration: z.number().positive(),
  tracks: z.array(trackSchema),
});

export const playSpineParamsSchema = z.object({
  resourceId: z.string(),
  animation: z.string(),
  loop: z.boolean(),
  waitComplete: z.boolean(),
  duration: z.number().nonnegative(),
});

export const playSoundParamsSchema = z.object({
  resourceId: z.string(),
  waitComplete: z.boolean(),
  duration: z.number().nonnegative(),
  volume: z.number().min(0).max(1),
});

export const spawnEffectParamsSchema = z.object({
  resourceId: z.string(),
  duration: z.number().nonnegative(),
  waitComplete: z.boolean(),
});

export const waitParamsSchema = z.object({
  mode: z.enum(['time', 'event']),
  duration: z.number().nonnegative(),
  event: z.string(),
});

export const sequenceParamsSchema = z.object({
  then: z.string(),
});

export const parallelParamsSchema = z.object({
  then: z.string(),
});

const tweenVec3Schema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  z: z.number().optional(),
});

export const tweenParamsSchema = z.object({
  targetId: z.string().min(1),
  duration: z.number().nonnegative(),
  easing: z.string().default('sineOut'),
  waitComplete: z.boolean(),
  position: tweenVec3Schema.optional(),
  scale: tweenVec3Schema.optional(),
  eulerAngles: tweenVec3Schema.optional(),
});

export const nodeSchema = z.object({
  id: z.string().min(1),
  type: z.enum(NODE_TYPES),
  label: z.string(),
  params: z.record(z.unknown()),
  next: z.array(z.string()),
  position: vec2Schema,
});

export const graphSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  version: z.number().int().positive(),
  entry: z.string().min(1),
  nodes: z.array(nodeSchema).min(1),
  resources: z.array(resourceSchema),
});

export interface GraphIssue {
  path: string;
  message: string;
}

export function parseGraph(input: unknown): PerformanceGraph {
  return graphSchema.parse(input) as PerformanceGraph;
}

export function validateGraph(input: unknown): { graph?: PerformanceGraph; issues: GraphIssue[] } {
  const parsed = graphSchema.safeParse(input);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.') || 'graph',
        message: issue.message,
      })),
    };
  }

  const graph = parsed.data as PerformanceGraph;
  const issues: GraphIssue[] = [];
  const ids = new Set(graph.nodes.map((node) => node.id));

  if (graph.version !== GRAPH_VERSION) {
    issues.push({
      path: 'version',
      message: `当前仅支持 version ${GRAPH_VERSION}，收到 ${graph.version}`,
    });
  }

  if (!ids.has(graph.entry)) {
    issues.push({ path: 'entry', message: `入口节点不存在: ${graph.entry}` });
  }

  const startNodes = graph.nodes.filter((node) => node.type === 'Start');
  if (startNodes.length !== 1) {
    issues.push({ path: 'nodes', message: '流程图必须恰好有一个 Start 节点' });
  }

  const resourceIds = new Set(graph.resources.map((r) => r.id));

  for (const node of graph.nodes) {
    for (const nextId of node.next) {
      if (!ids.has(nextId)) {
        issues.push({ path: `nodes.${node.id}.next`, message: `后继节点不存在: ${nextId}` });
      }
    }

    const nodeResourceId = node.params.resourceId;
    if (typeof nodeResourceId === 'string' && nodeResourceId && !resourceIds.has(nodeResourceId)) {
      issues.push({
        path: `nodes.${node.id}.params.resourceId`,
        message: `资源不存在: ${nodeResourceId}`,
      });
    }

    if (node.type === 'Sequence' || node.type === 'Parallel') {
      const thenId = typeof node.params.then === 'string' ? node.params.then : '';
      if (thenId && !ids.has(thenId)) {
        issues.push({ path: `nodes.${node.id}.params.then`, message: `汇合节点不存在: ${thenId}` });
      }
    }

    if (node.type === 'Timeline') {
      const timeline = timelineParamsSchema.safeParse(node.params);
      if (!timeline.success) {
        issues.push({ path: `nodes.${node.id}.params`, message: 'Timeline 参数不合法' });
      } else {
        for (const track of timeline.data.tracks) {
          for (const clip of track.clips) {
            if (!resourceIds.has(clip.resourceId)) {
              issues.push({
                path: `nodes.${node.id}.params`,
                message: `Timeline 片段引用不存在的资源: ${clip.resourceId}`,
              });
            }
          }
        }
      }
    }
  }

  return issues.length ? { issues } : { graph, issues };
}

export function migrateGraph(input: unknown): PerformanceGraph {
  const raw = input as { version?: number };
  if (!raw || typeof raw !== 'object') {
    throw new Error('无效的表演配置');
  }
  if ((raw.version ?? GRAPH_VERSION) !== GRAPH_VERSION) {
    throw new Error(`无法迁移 version ${String(raw.version)} 到 ${GRAPH_VERSION}`);
  }
  const result = validateGraph(input);
  if (!result.graph) {
    throw new Error(result.issues.map((issue) => issue.message).join('; '));
  }
  return result.graph;
}
