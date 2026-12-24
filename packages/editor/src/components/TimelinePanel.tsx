import { useEditorStore } from '../store/editor-store';

export function TimelinePanel() {
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const nodes = useEditorStore((s) => s.nodes);
  const node = nodes.find((n) => n.id === selectedNodeId);

  if (!node || node.data.performanceType !== 'Timeline') {
    return (
      <div className="panel">
        <h2>Timeline</h2>
        <div className="preview-placeholder">
          选中 <strong>Timeline</strong> 节点可查看轨道摘要。第二阶段将在此实现多轨道拖拽与播放头。
        </div>
      </div>
    );
  }

  const params = node.data.params;
  const tracks = Array.isArray(params.tracks) ? params.tracks : [];

  return (
    <div className="panel">
      <h2>Timeline · {node.id}</h2>
      <div className="form">
        <p style={{ fontSize: 12, margin: 0 }}>
          总时长 <strong>{String(params.duration ?? 0)}</strong>s · {tracks.length} 条轨道
        </p>
        <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ color: 'var(--muted)', textAlign: 'left' }}>
              <th>轨道</th>
              <th>片段</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((t: { id?: string; type?: string; clips?: unknown[] }, i: number) => (
              <tr key={t.id ?? i}>
                <td style={{ padding: '4px 0' }}>
                  {t.type} ({t.id})
                </td>
                <td>{Array.isArray(t.clips) ? t.clips.length : 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}