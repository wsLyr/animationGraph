import {
  PREVIEW_WS_PATH,
  type CocosToEditorMessage,
  type EditorToCocosMessage,
  type PerformanceGraph,
  type PlaybackState,
} from '@animation-graph/schema';
import { MockPerformanceHost, PerformancePlayer } from '@animation-graph/runtime';
import { useEditorStore } from '../store/editorStore';

let player: PerformancePlayer | null = null;
let socket: WebSocket | null = null;

function previewUrl(): string {
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${protocol}://${location.host}${PREVIEW_WS_PATH}`;
}

export function connectPreviewBridge(): void {
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }
  socket = new WebSocket(previewUrl());
  socket.addEventListener('open', () => {
    sendToCocos({ type: 'hello', role: 'editor' });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data)) as CocosToEditorMessage | { type: 'ready'; engine: string };
    handlePreviewMessage(message);
  });
  socket.addEventListener('close', () => {
    useEditorStore.getState().setPreviewEngine('editor-mock');
    socket = null;
    window.setTimeout(connectPreviewBridge, 1500);
  });
}

function sendToCocos(message: EditorToCocosMessage): void {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

function handlePreviewMessage(message: CocosToEditorMessage | { type: 'ready'; engine: string }): void {
  const store = useEditorStore.getState();
  switch (message.type) {
    case 'ready':
      store.setPreviewEngine(message.engine);
      store.pushLog(message.engine === 'cocos' ? 'Cocos 预览已连接' : '使用编辑器本地预览');
      break;
    case 'state':
      store.setPlaybackState(message.state);
      break;
    case 'node':
      store.setNodeStatus(message.nodeId, message.status);
      break;
    case 'timeline':
      store.setTimelineTick(message.time, message.duration);
      break;
    case 'log':
      store.pushLog(message.message);
      break;
    case 'ended':
      store.setPlaybackState(message.state);
      store.pushLog(message.skipped ? '表演已跳过' : '表演播放结束');
      break;
    case 'error':
      store.pushLog(`预览错误: ${message.message}`);
      break;
    default:
      break;
  }
}

function cocosConnected(): boolean {
  return useEditorStore.getState().previewEngine === 'cocos' && socket?.readyState === WebSocket.OPEN;
}

export async function playPerformance(graph: PerformanceGraph): Promise<void> {
  const store = useEditorStore.getState();
  store.resetPlaybackVisuals();
  store.pushLog('开始播放捕获表演');

  if (cocosConnected()) {
    sendToCocos({
      type: 'play',
      graph,
      context: { fishId: 1001, winMultiplier: 88 },
    });
    return;
  }

  const host = new MockPerformanceHost({
    speed: 1,
    onLog: (message) => useEditorStore.getState().pushLog(message),
    onTimelineTick: (_nodeId, time, duration) => useEditorStore.getState().setTimelineTick(time, duration),
  });

  player = new PerformancePlayer({
    host,
    listener: {
      onStateChange: (state: PlaybackState) => useEditorStore.getState().setPlaybackState(state),
      onNodeStatus: (nodeId, status) => useEditorStore.getState().setNodeStatus(nodeId, status),
    },
  });
  player.load(graph);
  await player.play({ fishId: 1001, winMultiplier: 88 });
}

export function pausePerformance(): void {
  if (cocosConnected()) {
    sendToCocos({ type: 'pause' });
    useEditorStore.getState().setPlaybackState('paused');
    return;
  }
  player?.pause();
}

export function resumePerformance(): void {
  if (cocosConnected()) {
    sendToCocos({ type: 'resume' });
    useEditorStore.getState().setPlaybackState('running');
    return;
  }
  player?.resume();
}

export function skipPerformance(): void {
  if (cocosConnected()) {
    sendToCocos({ type: 'skip' });
    return;
  }
  player?.skip();
}

export function stopPerformance(): void {
  if (cocosConnected()) {
    sendToCocos({ type: 'stop' });
    useEditorStore.getState().setPlaybackState('idle');
    return;
  }
  player?.stop();
}
