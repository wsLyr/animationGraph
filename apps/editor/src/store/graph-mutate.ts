import { validateGraph, type GraphIssue, type PerformanceGraph } from '@animation-graph/schema';
import { cloneGraph, pushPast } from './history';

export function issuesForGraph(graph: PerformanceGraph): GraphIssue[] {
  return validateGraph(graph).issues;
}

export type GraphUpdater = (graph: PerformanceGraph) => void;

export interface ApplyGraphChangeOptions {
  /** 默认 true：写入撤销栈 */
  recordHistory?: boolean;
  /** 默认 true：写入 localStorage */
  persist?: boolean;
}

export function applyGraphChange(
  current: PerformanceGraph,
  historyPast: PerformanceGraph[],
  recipe: GraphUpdater,
  options: ApplyGraphChangeOptions = {},
): {
  graph: PerformanceGraph;
  historyPast: PerformanceGraph[];
  clearFuture: boolean;
  graphIssues: GraphIssue[];
} {
  const recordHistory = options.recordHistory !== false;
  const shouldPersist = options.persist !== false;

  const nextPast = recordHistory ? pushPast(historyPast, current) : historyPast;
  const graph = cloneGraph(current);
  recipe(graph);
  const graphIssues = issuesForGraph(graph);

  if (shouldPersist) {
    localStorage.setItem(
      'animation-graph:boss-capture',
      JSON.stringify(graph),
    );
  }

  return {
    graph,
    historyPast: nextPast,
    clearFuture: recordHistory,
    graphIssues,
  };
}

/** undo/redo：不记录历史，清空 future 仅在 mutate 时 */
export function replaceGraph(
  graph: PerformanceGraph,
  options: { persist?: boolean } = {},
): { graph: PerformanceGraph; graphIssues: GraphIssue[] } {
  const graphIssues = issuesForGraph(graph);
  if (options.persist !== false) {
    localStorage.setItem('animation-graph:boss-capture', JSON.stringify(graph));
  }
  return { graph, graphIssues };
}