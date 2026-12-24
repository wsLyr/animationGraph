import { describe, expect, it } from 'vitest';
import { createDefaultContext, createMockPreview, PerformanceEngine } from './index.js';
import type { PerformanceDocument } from '@animation-graph/schema';

const miniDoc: PerformanceDocument = {
  id: 'mini',
  version: 1,
  entry: 'start',
  nodes: [
    { id: 'start', type: 'Start', next: ['end'] },
    { id: 'end', type: 'End' },
  ],
};

describe('PerformanceEngine', () => {
  it('runs minimal document with mock preview', async () => {
    const events: string[] = [];
    const preview = {
      ...createMockPreview({ defaultDelayMs: 1, onEvent: (type) => events.push(type) }),
      runTimeline: async (_params: Record<string, unknown>, signal: AbortSignal) => {
        events.push('runTimeline');
        await new Promise<void>((r) => setTimeout(r, 1));
        if (signal.aborted) throw signal.reason;
      },
      waitServer: async (_e: string, _p: Record<string, unknown>, signal: AbortSignal) => {
        await new Promise<void>((r) => setTimeout(r, 1));
        if (signal.aborted) throw signal.reason;
        return {};
      },
    };
    const engine = new PerformanceEngine({
      document: miniDoc,
      preview,
    });
    const result = await engine.run(createDefaultContext({ winMultiplier: 1, fishId: 42 }));
    expect(result.state).toBe('completed');
  });

  it('cancels on abort', async () => {
    const hangDoc: PerformanceDocument = {
      id: 'hang',
      version: 1,
      entry: 'wait',
      nodes: [
        { id: 'wait', type: 'Wait', params: { ms: 60_000 }, next: ['end'] },
        { id: 'end', type: 'End' },
      ],
    };
    const preview = createMockPreview({ defaultDelayMs: 60_000 });
    const engine = new PerformanceEngine({ document: hangDoc, preview });
    const ac = new AbortController();
    const run = engine.run(createDefaultContext(), { signal: ac.signal });
    setTimeout(() => ac.abort(), 10);
    const result = await run;
    expect(result.state).toBe('cancelled');
  });
});