import type { PerformanceDocument } from './performance.js';

/** packages/editor（React Flow MVP）使用的简化示例 */
export const sampleBossCapture: PerformanceDocument = {
  id: 'boss_capture_v1',
  version: 1,
  name: 'Boss 捕获表演',
  entry: 'start',
  nodes: [
    { id: 'start', type: 'Start', next: ['boss_timeline'] },
    {
      id: 'boss_timeline',
      type: 'Timeline',
      params: { duration: 1, tracks: [] },
      next: ['end'],
    },
    { id: 'end', type: 'End' },
  ],
};