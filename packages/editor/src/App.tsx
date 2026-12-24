import { ReactFlowProvider } from '@xyflow/react';
import { FlowCanvas } from './components/FlowCanvas';
import { NodePalette } from './components/NodePalette';
import { PreviewPanel } from './components/PreviewPanel';
import { PropertyPanel } from './components/PropertyPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { useEditorStore } from './store/editor-store';

export function App() {
  const play = useEditorStore((s) => s.play);
  const stop = useEditorStore((s) => s.stop);
  const skip = useEditorStore((s) => s.skip);
  const exportJson = useEditorStore((s) => s.exportJson);
  const importDocument = useEditorStore((s) => s.importDocument);
  const loadSample = useEditorStore((s) => s.loadSample);
  const runState = useEditorStore((s) => s.runState);

  const handleExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'performance.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      const doc = JSON.parse(text) as Parameters<typeof importDocument>[0];
      importDocument(doc);
    };
    input.click();
  };

  return (
    <div className="app">
      <header className="toolbar">
        <h1>捕鱼表演编辑器</h1>
        <button type="button" onClick={loadSample}>
          加载示例
        </button>
        <button type="button" onClick={handleImport}>
          导入 JSON
        </button>
        <button type="button" onClick={handleExport}>
          导出 JSON
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => void play()}
          disabled={runState === 'running'}
        >
          播放
        </button>
        <button type="button" onClick={stop} disabled={runState !== 'running'}>
          停止
        </button>
        <button type="button" onClick={skip} disabled={runState !== 'running'}>
          跳过
        </button>
        <span className={`status ${runState === 'running' ? 'running' : ''}`}>{runState}</span>
      </header>
      <NodePalette />
      <div className="panel graph">
        <ReactFlowProvider>
          <FlowCanvas />
        </ReactFlowProvider>
      </div>
      <PropertyPanel />
      <div className="bottom">
        <TimelinePanel />
        <PreviewPanel />
      </div>
    </div>
  );
}