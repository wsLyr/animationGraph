import { delay } from './abort.js';
import type { PreviewAdapter } from './types.js';

export interface MockPreviewOptions {
  defaultDelayMs?: number;
  onEvent?: (type: string, payload: Record<string, unknown>) => void;
}

export function createMockPreview(options: MockPreviewOptions = {}): PreviewAdapter {
  const defaultDelayMs = options.defaultDelayMs ?? 16;
  const emit = (type: string, payload: Record<string, unknown>) => {
    options.onEvent?.(type, payload);
  };

  const mockAction =
    (type: string) =>
    async (assetOrId: string, params: Record<string, unknown>, signal: AbortSignal) => {
      emit(type, { id: assetOrId, params });
      const ms = typeof params.durationMs === 'number' ? params.durationMs : defaultDelayMs;
      await delay(ms, signal);
    };

  return {
    playSpine: mockAction('playSpine'),
    playSound: mockAction('playSound'),
    spawnEffect: mockAction('spawnEffect'),
    showUI: mockAction('showUI'),
    hideUI: mockAction('hideUI'),
    runTimeline: async (params, signal) => {
      emit('runTimeline', params);
      const durationSec =
        typeof params.duration === 'number' ? params.duration : 1;
      await delay(Math.max(16, durationSec * 1000), signal);
    },
    waitServer: async (event, params, signal) => {
      emit('waitServer', { event, params });
      const timeout =
        typeof params.timeoutMs === 'number' ? params.timeoutMs : 100;
      await delay(timeout, signal);
      return { ok: true, mock: true };
    },
  };
}