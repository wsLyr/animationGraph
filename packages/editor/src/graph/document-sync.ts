import type { DocumentNode, PerformanceDocument } from '@animation-graph/schema';
import type { Edge, Node } from '@xyflow/react';

export type FlowNodeData = {
  performanceType: string;
  params: Record<string, unknown>;
};

export function documentToFlow(doc: PerformanceDocument): { nodes: Node<FlowNodeData>[]; edges: Edge[] } {
  const nodes: Node<FlowNodeData>[] = doc.nodes.map((n, index) => ({
    id: n.id,
    type: 'performance',
    position: { x: 80 + (index % 4) * 220, y: 60 + Math.floor(index / 4) * 120 },
    data: {
      performanceType: n.type,
      params: { ...(n.params ?? {}) },
    },
  }));

  const edges: Edge[] = [];
  const nodeById = new Map(doc.nodes.map((n) => [n.id, n]));

  for (const node of doc.nodes) {
    appendEdgesForNode(node, nodeById, edges);
  }

  return { nodes, edges };
}

function appendEdgesForNode(
  node: DocumentNode,
  nodeById: Map<string, DocumentNode>,
  edges: Edge[],
): void {
  const branchCases = node.type === 'Branch' && Array.isArray(node.params?.cases)
    ? (node.params.cases as { next?: string }[])
    : null;

  if (branchCases) {
    for (const c of branchCases) {
      if (c.next && nodeById.has(c.next)) {
        edges.push({
          id: `${node.id}->${c.next}`,
          source: node.id,
          target: c.next,
          label: 'case',
        });
      }
    }
    return;
  }

  const parallelChildren =
    node.type === 'Parallel' && Array.isArray(node.params?.children)
      ? (node.params.children as string[])
      : null;

  if (parallelChildren) {
    for (const childId of parallelChildren) {
      if (nodeById.has(childId)) {
        edges.push({
          id: `${node.id}-par->${childId}`,
          source: node.id,
          target: childId,
          label: 'parallel',
          style: { strokeDasharray: '4 2' },
        });
      }
    }
  }

  for (const target of node.next ?? []) {
    if (nodeById.has(target)) {
      edges.push({
        id: `${node.id}->${target}`,
        source: node.id,
        target,
      });
    }
  }
}

export function flowToDocument(
  meta: Pick<PerformanceDocument, 'id' | 'version' | 'name' | 'entry'>,
  nodes: Node<FlowNodeData>[],
  edges: Edge[],
): PerformanceDocument {
  const perfNodes: DocumentNode[] = nodes.map((n) => {
    const next = edges
      .filter((e) => e.source === n.id && e.label !== 'parallel' && e.label !== 'case')
      .map((e) => e.target);

    const base: DocumentNode = {
      id: n.id,
      type: n.data.performanceType,
      params: Object.keys(n.data.params).length ? n.data.params : undefined,
      next: next.length ? next : undefined,
    };

    if (n.data.performanceType === 'Branch') {
      const caseEdges = edges.filter((e) => e.source === n.id && e.label === 'case');
      const cases = caseEdges.map((e) => ({
        when: 'true',
        next: e.target,
      }));
      base.params = { ...(base.params ?? {}), cases };
      delete base.next;
    }

    if (n.data.performanceType === 'Parallel') {
      const children = edges
        .filter((e) => e.source === n.id && e.label === 'parallel')
        .map((e) => e.target);
      base.params = { ...(base.params ?? {}), children };
    }

    return base;
  });

  return {
    ...meta,
    nodes: perfNodes,
  };
}