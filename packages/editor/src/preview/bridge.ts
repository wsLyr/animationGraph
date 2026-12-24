/** 编辑器 ↔ Cocos 预览窗口通信协议（WebSocket / postMessage 共用消息体） */

export const PREVIEW_CHANNEL = 'animation-graph-preview' as const;

export type PreviewHostMessage =
  | { type: 'load'; document: unknown }
  | { type: 'play'; context?: { winMultiplier?: number; fishId?: number; isSkip?: boolean } }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'skip' }
  | { type: 'stop' }
  | { type: 'seek'; nodeId: string };

export type PreviewClientMessage =
  | { type: 'ready'; engine?: string }
  | { type: 'log'; event: string; data?: Record<string, unknown> }
  | { type: 'state'; state: 'idle' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed' }
  | { type: 'preview_action'; action: string; payload: Record<string, unknown> };

export function postToPreview(target: Window, message: PreviewHostMessage): void {
  target.postMessage({ channel: PREVIEW_CHANNEL, ...message }, '*');
}

export function isPreviewMessage(data: unknown): data is PreviewClientMessage & { channel: string } {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return d.channel === PREVIEW_CHANNEL && typeof d.type === 'string';
}