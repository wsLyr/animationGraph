import { useEditorStore } from '../store/editor-store';

export function PreviewPanel() {
  const logs = useEditorStore((s) => s.logs);
  const runState = useEditorStore((s) => s.runState);

  return (
    <div className="panel">
      <h2>Cocos 预览 / 运行日志</h2>
      <div className="preview-placeholder">
        在 Cocos Creator 3.8 预览页中监听 <code>postMessage</code>（channel:{' '}
        <code>animation-graph-preview</code>），实现 <code>PreviewAdapter</code> 即可替换下方 Mock
        播放。协议见仓库 <code>docs/preview-protocol.md</code>。
      </div>
      <div className={`status ${runState === 'running' ? 'running' : ''}`} style={{ padding: '0 12px' }}>
        状态: {runState}
      </div>
      <h2>日志</h2>
      <div className="log">{logs.slice(-80).join('\n')}</div>
    </div>
  );
}