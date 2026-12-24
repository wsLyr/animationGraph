import type { NodeRunStatus, PerformanceContext, PerformanceGraph, PlaybackState } from './types';

export const PREVIEW_WS_PATH = '/preview-ws';
export const PREVIEW_WS_PORT = 8787;

export type PreviewRole = 'editor' | 'cocos';

export type EditorToCocosMessage =
  | { type: 'hello'; role: 'editor' }
  | { type: 'play'; graph: PerformanceGraph; context: Partial<PerformanceContext> }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'skip' }
  | { type: 'stop' };

export type CocosToEditorMessage =
  | { type: 'hello'; role: 'cocos'; engine: string }
  | { type: 'ready'; engine: string }
  | { type: 'state'; state: PlaybackState }
  | { type: 'node'; nodeId: string; status: NodeRunStatus }
  | { type: 'timeline'; nodeId: string; time: number; duration: number }
  | { type: 'log'; message: string }
  | { type: 'ended'; state: PlaybackState; skipped: boolean; error?: string }
  | { type: 'error'; message: string };

export type PreviewMessage = EditorToCocosMessage | CocosToEditorMessage;
