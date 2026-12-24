import type { ResourceKind, ResourceRef } from '@animation-graph/schema';
import { NODE_LABELS, type NodeType } from '@animation-graph/schema';
import { PALETTE_NODES, RESOURCE_KIND_LABEL } from '../graph/catalog';
import { useEditorStore } from '../store/editorStore';

const ADD_KINDS: ResourceKind[] = ['spine', 'sound', 'effect', 'ui'];

export function ResourcePanel() {
  const resources = useEditorStore((state) => state.graph.resources);
  const selectedResourceId = useEditorStore((state) => state.selectedResourceId);
  const addNode = useEditorStore((state) => state.addNode);
  const applyResource = useEditorStore((state) => state.applyResource);
  const addResource = useEditorStore((state) => state.addResource);
  const updateResource = useEditorStore((state) => state.updateResource);
  const removeResource = useEditorStore((state) => state.removeResource);
  const selectResource = useEditorStore((state) => state.selectResource);
  const selectedNode = useEditorStore((state) =>
    state.graph.nodes.find((n) => n.id === state.selectedNodeId),
  );
  const editing = resources.find((r) => r.id === selectedResourceId) ?? null;
  const canBindResource =
    selectedNode?.type === 'PlaySpine' ||
    selectedNode?.type === 'PlaySound' ||
    selectedNode?.type === 'SpawnEffect';

  return (
    <aside className="panel left-panel">
      <h2>节点</h2>
      <div className="palette">
        {PALETTE_NODES.map((type) => (
          <button key={type} type="button" className="palette-item" onClick={() => addNode(type as NodeType)}>
            <strong>{NODE_LABELS[type]}</strong>
            <span>{type}</span>
          </button>
        ))}
      </div>

      <div className="resource-header">
        <h2>资源库</h2>
        <div className="resource-add-row">
          {ADD_KINDS.map((kind) => (
            <button key={kind} type="button" className="resource-add-btn" onClick={() => addResource(kind)}>
              +{RESOURCE_KIND_LABEL[kind]}
            </button>
          ))}
        </div>
      </div>
      <p className="muted resource-hint">
        点击条目编辑；选中 Spine/音效/特效节点后点「绑定」写入节点。删除前须无节点与 Timeline 引用。
      </p>
      <div className="resource-list">
        {resources.map((resource) => (
          <div
            key={resource.id}
            className={`resource-item-row ${selectedResourceId === resource.id ? 'selected' : ''}`}
          >
            <button
              type="button"
              className="resource-item"
              onClick={() => selectResource(resource.id)}
            >
              <span className={`kind kind-${resource.kind}`}>{RESOURCE_KIND_LABEL[resource.kind]}</span>
              <div>
                <strong>{resource.name}</strong>
                <small>{resource.id}</small>
              </div>
            </button>
            <div className="resource-item-actions">
              <button
                type="button"
                className="resource-mini"
                disabled={!canBindResource}
                title="绑定到当前节点"
                onClick={() => applyResource(resource)}
              >
                绑定
              </button>
              <button
                type="button"
                className="resource-mini danger"
                title="删除资源"
                onClick={() => removeResource(resource.id)}
              >
                删
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing ? (
        <ResourceEditor
          resource={editing}
          onChange={(patch) => updateResource(editing.id, patch)}
          onClose={() => selectResource(null)}
        />
      ) : null}
    </aside>
  );
}

function ResourceEditor({
  resource,
  onChange,
  onClose,
}: {
  resource: ResourceRef;
  onChange: (patch: Partial<ResourceRef>) => void;
  onClose: () => void;
}) {
  const animationsText = (resource.animations ?? []).join(', ');

  return (
    <div className="resource-editor">
      <div className="resource-editor-head">
        <strong>编辑资源</strong>
        <button type="button" className="resource-mini" onClick={onClose}>
          关闭
        </button>
      </div>
      <label>
        名称
        <input
          value={resource.name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
      </label>
      <label>
        资源 ID（唯一）
        <input
          value={resource.id}
          onChange={(e) => onChange({ id: e.target.value })}
        />
      </label>
      <label>
        工程路径
        <input
          value={resource.path}
          placeholder="spines/boss/boss_main"
          onChange={(e) => onChange({ path: e.target.value })}
        />
      </label>
      <label>
        默认时长（秒）
        <input
          type="number"
          step="0.1"
          min="0"
          value={resource.duration ?? 1}
          onChange={(e) => onChange({ duration: Number(e.target.value) || 0 })}
        />
      </label>
      {resource.kind === 'spine' ? (
        <label>
          动画名（逗号分隔）
          <input
            value={animationsText}
            placeholder="enter, idle, attack"
            onChange={(e) =>
              onChange({
                animations: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
        </label>
      ) : null}
      <p className="muted" style={{ fontSize: 11, margin: '8px 0 0' }}>
        修改 ID 后请同步更新节点与 Timeline 中的引用，否则校验会报错。
      </p>
    </div>
  );
}