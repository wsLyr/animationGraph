import { NODE_TYPES } from '@animation-graph/schema';
import { useEditorStore } from '../store/editor-store';

const paletteTypes = [
  'PlaySpine',
  'PlaySound',
  'SpawnEffect',
  'Wait',
  'Timeline',
  'Parallel',
  'Branch',
  'WaitServer',
  'ShowUI',
  'End',
] as const;

export function NodePalette() {
  const addNode = useEditorStore((s) => s.addNode);

  return (
    <div className="panel library">
      <h2>节点库</h2>
      <div className="node-palette">
        {paletteTypes.map((t) => (
          <button key={t} type="button" onClick={() => addNode(t)}>
            + {t}
          </button>
        ))}
      </div>
      <h2>资源库（占位）</h2>
      <p style={{ padding: '0 12px', fontSize: 12, color: 'var(--muted)' }}>
        第一阶段从 JSON / assetId 引用资源。后续在此挂载 Spine、音效、特效目录索引。
      </p>
      <p style={{ padding: '0 12px', fontSize: 11, color: 'var(--muted)' }}>
        全部类型: {NODE_TYPES.length}
      </p>
    </div>
  );
}