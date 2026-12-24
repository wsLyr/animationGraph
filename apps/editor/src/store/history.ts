import type { PerformanceGraph } from '@animation-graph/schema';

export const MAX_GRAPH_HISTORY = 50;

export function cloneGraph(graph: PerformanceGraph): PerformanceGraph {
  return structuredClone(graph);
}

export function pushPast(past: PerformanceGraph[], snapshot: PerformanceGraph): PerformanceGraph[] {
  return [...past, cloneGraph(snapshot)].slice(-MAX_GRAPH_HISTORY);
}