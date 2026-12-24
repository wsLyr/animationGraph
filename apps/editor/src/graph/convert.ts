import type { Edge, Node } from '@xyflow/react';
import type { PerformanceGraph, PerformanceNode } from '@animation-graph/schema';

export type FlowNodeData = {
  node: PerformanceNode;
  status?: string;
};

export function graphToFlow(graph: PerformanceGraph): { nodes: Node<FlowNodeData>[]; edges: Edge[] } {
  const nodes: Node<FlowNodeData>[] = graph.nodes.map((node) => ({
    id: node.id,
    type: 'performance',
    position: node.position,
    data: { node },
  }));

  const edges: Edge[] = [];
  for (const node of graph.nodes) {
    node.next.forEach((target, index) => {
      const handle = node.type === 'Parallel' || node.type === 'Sequence' ? `branch-${index}` : 'out';
      edges.push({
        id: `${node.id}->${target}:${handle}`,
        source: node.id,
        target,
        sourceHandle: handle,
        targetHandle: 'in',
      });
    });
    const thenId = typeof node.params.then === 'string' ? node.params.then : '';
    if (thenId) {
      edges.push({
        id: `${node.id}->${thenId}:then`,
        source: node.id,
        target: thenId,
        sourceHandle: 'then',
        targetHandle: 'in',
      });
    }
  }

  return { nodes, edges };
}

export function applyFlowPositions(graph: PerformanceGraph, nodes: Node<FlowNodeData>[]): PerformanceGraph {
  const positions = new Map(nodes.map((node) => [node.id, node.position]));
  return {
    ...graph,
    nodes: graph.nodes.map((node) => ({
      ...node,
      position: positions.get(node.id) ?? node.position,
    })),
  };
}
