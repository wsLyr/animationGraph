import { useEffect } from 'react';
import { FlowCanvas } from './components/FlowCanvas';
import { useEditorStore } from './store/editorStore';
import { Inspector } from './components/Inspector';
import { PreviewPanel } from './components/PreviewPanel';
import { ResourcePanel } from './components/ResourcePanel';
import { TimelinePanel } from './components/TimelinePanel';
import { Toolbar } from './components/Toolbar';
import { connectPreviewBridge } from './preview/playback';

export function App() {
  useEffect(() => {
    connectPreviewBridge();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) {
        return;
      }
      const state = useEditorStore.getState();
      if (event.ctrlKey && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        state.undo();
      } else if (event.ctrlKey && (event.key.toLowerCase() === 'y' || (event.shiftKey && event.key.toLowerCase() === 'z'))) {
        event.preventDefault();
        state.redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="app-shell">
      <Toolbar />
      <div className="workspace">
        <ResourcePanel />
        <main className="center-panel">
          <FlowCanvas />
        </main>
        <Inspector />
      </div>
      <div className="bottom-panel">
        <TimelinePanel />
        <PreviewPanel />
      </div>
    </div>
  );
}
