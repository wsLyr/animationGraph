import { NODE_TYPES } from '@animation-graph/schema';
import { useEditorStore } from '../store/editor-store';

export function PropertyPanel() {
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const nodes = useEditorStore((s) => s.nodes);
  const updateNodeParams = useEditorStore((s) => s.updateNodeParams);
  const meta = useEditorStore((s) => s.meta);
  const previewMultiplier = useEditorStore((s) => s.previewMultiplier);

  const node = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="panel props">
      <h2>属性</h2>
      <div className="form">
        <label>
          文档 entry
          <input value={meta.entry} readOnly />
        </label>
        <label>
          预览倍数 winMultiplier
          <input
            type="number"
            value={previewMultiplier}
            onChange={(e) =>
              useEditorStore.setState({ previewMultiplier: Number(e.target.value) || 0 })
            }
          />
        </label>
      </div>
      {!node ? (
        <p style={{ padding: '0 12px', fontSize: 12, color: 'var(--muted)' }}>选中一个节点以编辑参数</p>
      ) : (
        <NodeEditor
          nodeId={node.id}
          type={node.data.performanceType}
          params={node.data.params}
          onChange={(params) => updateNodeParams(node.id, params)}
        />
      )}
      <h2>节点类型参考</h2>
      <p style={{ padding: '0 12px', fontSize: 11, color: 'var(--muted)' }}>
        {NODE_TYPES.join(', ')}
      </p>
    </div>
  );
}

function NodeEditor({
  nodeId,
  type,
  params,
  onChange,
}: {
  nodeId: string;
  type: string;
  params: Record<string, unknown>;
  onChange: (p: Record<string, unknown>) => void;
}) {
  return (
    <div className="form">
      <label>
        节点 ID
        <input value={nodeId} readOnly />
      </label>
      <label>
        类型
        <input value={type} readOnly />
      </label>
      <label>
        参数 JSON
        <textarea
          rows={12}
          value={JSON.stringify(params, null, 2)}
          onChange={(e) => {
            try {
              const parsed = JSON.parse(e.target.value) as Record<string, unknown>;
              onChange(parsed);
            } catch {
              /* 编辑中允许临时非法 JSON */
            }
          }}
        />
      </label>
    </div>
  );
}