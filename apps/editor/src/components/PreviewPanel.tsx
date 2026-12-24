import { STATUS_LABEL, isPlaybackActive } from '../graph/playback-visual';
import { useEditorStore } from '../store/editorStore';

const PLAYBACK_LABEL: Record<string, string> = {
  idle: '空闲',
  running: '播放中',
  paused: '已暂停',
  skipping: '跳过中',
  completed: '播放完成',
  cancelled: '已取消',
  failed: '播放失败',
};

export function PreviewPanel() {
  const playbackState = useEditorStore((state) => state.playbackState);
  const previewEngine = useEditorStore((state) => state.previewEngine);
  const logs = useEditorStore((state) => state.logs);
  const nodeStatus = useEditorStore((state) => state.nodeStatus);
  const graph = useEditorStore((state) => state.graph);
  const running = graph.nodes.filter((node) => nodeStatus[node.id] === 'running');
  const playing = isPlaybackActive(playbackState);

  return (
    <section className="preview-panel">
      <div className="preview-header">
        <h2>实时预览</h2>
        <span className={`engine ${previewEngine === 'cocos' ? 'cocos' : ''}`}>
          {previewEngine === 'cocos' ? 'Cocos Creator' : '本地流程预览'}
        </span>
      </div>
      <div className={`preview-stage ${playing ? 'preview-stage-live' : ''}`}>
        <div className={`preview-state state-${playbackState}`}>{PLAYBACK_LABEL[playbackState] ?? playbackState}</div>
        <div className="preview-now">
          <span className="preview-now-label">当前步骤</span>
          <strong className={running.length ? 'step-active' : ''}>
            {running.length ? running.map((node) => node.label).join('  ·  ') : playing ? '—' : '等待播放'}
          </strong>
        </div>
        {running.length > 0 ? (
          <ul className="preview-step-list">
            {running.map((node) => (
              <li key={node.id}>
                <span className="step-dot" />
                {node.label}
                <small>{STATUS_LABEL.running}</small>
              </li>
            ))}
          </ul>
        ) : null}
        <p>
          {previewEngine === 'cocos'
            ? '当前由 Cocos 复用游戏资源播放 Spine / 特效 / 音效。'
            : '未连接 Cocos 时，先用同一套 Runtime 跑通流程。接入预览场景后会自动切到 Cocos。'}
        </p>
      </div>
      <div className="preview-logs">
        {logs.slice(-8).map((line, index) => (
          <div key={`${line}-${index}`}>{line}</div>
        ))}
      </div>
    </section>
  );
}
