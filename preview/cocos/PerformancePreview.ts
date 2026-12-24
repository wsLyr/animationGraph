import { _decorator, AudioSource, Component, Node } from 'cc';
import { CocosPerformanceHost } from './CocosPerformanceHost';
import { prepareStageResources } from './StageResourceSetup';
import {
  getPerformanceRuntime,
  type EditorToCocosMessage,
  type PerformanceGraph,
} from './runtime-bridge';
import type { PerformancePlayer } from './runtime/performance-runtime.cocos';

const { ccclass, property } = _decorator;

@ccclass('PerformancePreview')
export class PerformancePreview extends Component {
  @property
  editorHost = '127.0.0.1:5173';

  @property(Node)
  stageRoot: Node | null = null;

  @property(AudioSource)
  audioSource: AudioSource | null = null;

  private socket: WebSocket | null = null;
  private player: PerformancePlayer | null = null;

  onLoad(): void {
    this.logRuntimeBuild();
    const root = this.stageRoot ?? this.node;
    void prepareStageResources(root, (message) => this.logLocal(message));
    this.connect();
  }

  onDestroy(): void {
    this.player?.stop();
    this.socket?.close();
  }

  private connect(): void {
    const { PREVIEW_WS_PATH } = getPerformanceRuntime();
    const url = `ws://${this.editorHost}${PREVIEW_WS_PATH}`;
    this.socket = new WebSocket(url);
    this.socket.addEventListener('open', () => {
      this.send({ type: 'hello', role: 'cocos', engine: 'cocos-creator-3.8' });
      this.send({ type: 'ready', engine: 'cocos-creator-3.8' });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data)) as EditorToCocosMessage;
      void this.handleMessage(message);
    });
    this.socket.addEventListener('close', () => {
      this.scheduleOnce(() => this.connect(), 1.5);
    });
  }

  private async handleMessage(message: EditorToCocosMessage): Promise<void> {
    if (message.type === 'play') {
      await this.playGraph(message.graph, message.context);
      return;
    }
    if (message.type === 'pause') {
      this.player?.pause();
      return;
    }
    if (message.type === 'resume') {
      this.player?.resume();
      return;
    }
    if (message.type === 'skip') {
      this.player?.skip();
      return;
    }
    if (message.type === 'stop') {
      this.player?.stop();
    }
  }

  private async playGraph(
    graph: PerformanceGraph,
    context: { fishId?: number; winMultiplier?: number },
  ): Promise<void> {
    const { PerformancePlayer } = getPerformanceRuntime();
    const root = this.stageRoot ?? this.node;
    const audio = this.audioSource ?? this.getComponent(AudioSource) ?? this.addComponent(AudioSource);
    const host = new CocosPerformanceHost({
      root,
      audioSource: audio,
      onLog: (log) => this.send({ type: 'log', message: log }),
      onTimelineTick: (nodeId, time, duration) => this.send({ type: 'timeline', nodeId, time, duration }),
    });

    this.player = new PerformancePlayer({
      host,
      listener: {
        onStateChange: (state) => this.send({ type: 'state', state }),
        onNodeStatus: (nodeId, status) => this.send({ type: 'node', nodeId, status }),
      },
    });
    this.player.load(graph);
    const result = await this.player.play(context);
    this.send({ type: 'ended', state: result.state, skipped: result.skipped, error: result.error });
  }

  private send(message: Record<string, unknown>): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    }
  }

  private logLocal(message: string): void {
    console.log(`[PerformancePreview] ${message}`);
    this.send({ type: 'log', message });
  }

  private logRuntimeBuild(): void {
    const rt = globalThis as unknown as {
      __ANIMATION_GRAPH_RUNTIME__?: { PERFORMANCE_RUNTIME_BUILD?: string; NODE_TYPES?: string[] };
    };
    const bundle = rt.__ANIMATION_GRAPH_RUNTIME__;
    const build = bundle?.PERFORMANCE_RUNTIME_BUILD ?? 'unknown';
    const tweenOk = bundle?.NODE_TYPES?.includes('Tween') ?? false;
  const hint = tweenOk ? 'ok' : '缺少 Tween：执行 npm run sync:ani-graph-runtime 后停止预览并重新运行';
    this.logLocal(`runtime ${build} (${hint})`);
  }
}