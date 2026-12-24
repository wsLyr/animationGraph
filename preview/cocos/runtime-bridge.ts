/**
 * Cocos 无法从 .ts 直接 import 打包后的 .js，使用插件脚本 + 全局变量桥接。
 * performance-runtime.js 须为插件脚本（isPlugin: true），global: __ANIMATION_GRAPH_RUNTIME__
 */

import type {
  EditorToCocosMessage,
  PerformanceGraph,
  PerformancePlayer,
  PlaybackState,
} from './runtime/performance-runtime.cocos';

export type { EditorToCocosMessage, PerformanceGraph, PlaybackState };

export interface PerformanceRuntimeGlobal {
  PREVIEW_WS_PATH: string;
  PerformancePlayer: typeof PerformancePlayer;
}

export function getPerformanceRuntime(): PerformanceRuntimeGlobal {
  const g = globalThis as unknown as { __ANIMATION_GRAPH_RUNTIME__?: PerformanceRuntimeGlobal };
  const rt = g.__ANIMATION_GRAPH_RUNTIME__;
  if (!rt?.PerformancePlayer) {
    throw new Error(
      '[animation-graph] 未找到 __ANIMATION_GRAPH_RUNTIME__。请将 assets/performance-preview/runtime/performance-runtime.js 设为「插件脚本」并重新运行场景。',
    );
  }
  return rt;
}