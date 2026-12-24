import type { PerformanceGraph, TimelineParams } from '@animation-graph/schema';

export function collectResourceIds(graph: PerformanceGraph): Set<string> {
  return new Set(graph.resources.map((r) => r.id));
}

/** 返回引用该 resourceId 的位置描述 */
export function findResourceUsages(graph: PerformanceGraph, resourceId: string): string[] {
  const hits: string[] = [];
  for (const node of graph.nodes) {
    const rid = node.params.resourceId;
    if (typeof rid === 'string' && rid === resourceId) {
      hits.push(`节点 ${node.label} (${node.id})`);
    }
    if (node.type === 'Timeline') {
      const params = node.params as unknown as TimelineParams;
      for (const track of params.tracks ?? []) {
        for (const clip of track.clips ?? []) {
          if (clip.resourceId === resourceId) {
            hits.push(`Timeline ${node.label} / ${track.name} / clip ${clip.id}`);
          }
        }
      }
    }
  }
  return hits;
}