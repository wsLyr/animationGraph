import { useRef } from 'react';
import { migrateGraph } from '@animation-graph/schema';
import { isPlaybackActive } from '../graph/playback-visual';
import { downloadGraph, useEditorStore } from '../store/editorStore';
import { ValidationBanner } from './ValidationBanner';
import {
  pausePerformance,
  playPerformance,
  resumePerformance,
  skipPerformance,
  stopPerformance,
} from '../preview/playback';

export function Toolbar() {
  const graph = useEditorStore((state) => state.graph);
  const playbackState = useEditorStore((state) => state.playbackState);
  const resetSample = useEditorStore((state) => state.resetSample);
  const setGraph = useEditorStore((state) => state.setGraph);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const canUndo = useEditorStore((state) => state.historyPast.length > 0);
  const canRedo = useEditorStore((state) => state.historyFuture.length > 0);
  const pushLog = useEditorStore((state) => state.pushLog);
  const nodeStatus = useEditorStore((state) => state.nodeStatus);
  const fileRef = useRef<HTMLInputElement>(null);
  const playing = isPlaybackActive(playbackState);
  const currentSteps = graph.nodes.filter((n) => nodeStatus[n.id] === 'running');

  return (
    <header className="toolbar">
      <div className="brand">
        <strong>捕获表演编辑器</strong>
        <span>{graph.name}</span>
        {playing && currentSteps.length > 0 ? (
          <span className="toolbar-now-playing" title="正在执行的节点">
            ▶ {currentSteps.map((n) => n.label).join(' + ')}
          </span>
        ) : null}
      </div>
      <ValidationBanner />
      <div className="toolbar-actions">
        <button type="button" onClick={undo} disabled={!canUndo} title="Ctrl+Z">
          撤销
        </button>
        <button type="button" onClick={redo} disabled={!canRedo} title="Ctrl+Y">
          重做
        </button>
        <button onClick={() => playPerformance(graph)} disabled={playing}>
          播放
        </button>
        {playbackState === 'paused' ? (
          <button onClick={resumePerformance}>继续</button>
        ) : (
          <button onClick={pausePerformance} disabled={playbackState !== 'running'}>
            暂停
          </button>
        )}
        <button onClick={skipPerformance} disabled={!playing}>
          跳过
        </button>
        <button onClick={stopPerformance} disabled={!playing}>
          停止
        </button>
        <button
          type="button"
          onClick={() => {
            const { ok, issues } = downloadGraph(graph);
            if (!ok) {
              pushLog(`已导出 JSON，但仍有 ${issues.length} 个校验问题，请查看顶部提示。`);
            } else {
              pushLog('已导出 JSON。');
            }
          }}
        >
          保存 JSON
        </button>
        <button onClick={() => fileRef.current?.click()}>加载 JSON</button>
        <button onClick={resetSample}>恢复示例</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) {
              return;
            }
            const text = await file.text();
            setGraph(migrateGraph(JSON.parse(text)));
            event.target.value = '';
          }}
        />
      </div>
    </header>
  );
}
