import type { TimelineParams } from '@animation-graph/schema';
import { useCallback, useRef } from 'react';
import { snapTime } from '../timeline/snap';
import { useEditorStore } from '../store/editorStore';
import { TimelineClipView } from './TimelineClipView';

export function TimelinePanel() {
  const graph = useEditorStore((state) => state.graph);
  const selectedNodeId = useEditorStore((state) => state.selectedNodeId);
  const timelineTime = useEditorStore((state) => state.timelineTime);
  const updateTimelineClip = useEditorStore((state) => state.updateTimelineClip);
  const beginHistoryTransaction = useEditorStore((state) => state.beginHistoryTransaction);
  const setTimelinePreviewTime = useEditorStore((state) => state.setTimelinePreviewTime);
  const playbackState = useEditorStore((state) => state.playbackState);
  const rulerDrag = useRef<{ pointerId: number; width: number } | null>(null);

  const selected = graph.nodes.find((node) => node.id === selectedNodeId);
  const timelineNode = selected?.type === 'Timeline' ? selected : graph.nodes.find((node) => node.type === 'Timeline');

  const scrubRuler = useCallback(
    (clientX: number, rect: DOMRect, duration: number) => {
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      setTimelinePreviewTime(snapTime(ratio * duration));
    },
    [setTimelinePreviewTime],
  );

  if (!timelineNode) {
    return (
      <section className="timeline-panel">
        <h2>Timeline</h2>
        <p className="muted">添加一个 Timeline 节点后，可在这里编辑轨道片段。</p>
      </section>
    );
  }

  const params = timelineNode.params as unknown as TimelineParams;
  const duration = params.duration || 1;
  const playhead = Math.min(duration, timelineTime);
  const active = selected?.type === 'Timeline' || timelineTime > 0;
  const canScrub = playbackState === 'idle' || playbackState === 'completed' || playbackState === 'cancelled';

  const onRulerPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!canScrub) return;
    const rect = event.currentTarget.getBoundingClientRect();
    rulerDrag.current = { pointerId: event.pointerId, width: rect.width };
    scrubRuler(event.clientX, rect, duration);
    const onMove = (ev: PointerEvent) => {
      if (rulerDrag.current?.pointerId !== ev.pointerId) return;
      scrubRuler(ev.clientX, rect, duration);
    };
    const onUp = (ev: PointerEvent) => {
      if (rulerDrag.current?.pointerId !== ev.pointerId) return;
      rulerDrag.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <section className="timeline-panel">
      <div className="timeline-header">
        <h2>Timeline · {timelineNode.label}</h2>
        <span>
          {playhead.toFixed(2)}s / {duration.toFixed(2)}s
        </span>
      </div>
      <p className="muted timeline-hint">拖动片段移动时间；左右边缘调整时长（吸附 0.1s）。播放时播放头随预览移动。</p>
      <div className={`timeline-body ${active ? 'active' : ''}`}>
        <div
          className={`timeline-ruler ${canScrub ? 'scrubbable' : ''}`}
          onPointerDown={onRulerPointerDown}
          role="slider"
          aria-valuenow={playhead}
          aria-valuemin={0}
          aria-valuemax={duration}
        >
          {Array.from({ length: Math.ceil(duration) + 1 }).map((_, index) => (
            <span key={index} style={{ left: `${(index / duration) * 100}%` }}>
              {index}s
            </span>
          ))}
          <i className="playhead" style={{ left: `${(playhead / duration) * 100}%` }} />
        </div>
        {params.tracks.map((track) => (
          <div key={track.id} className="timeline-track">
            <div className="track-name">{track.name}</div>
            <div className="track-lane" data-track={track.id}>
              {track.clips.map((clip) => (
                <TimelineClipView
                  key={clip.id}
                  clip={clip}
                  trackType={track.type}
                  timelineDuration={duration}
                  onDragStart={beginHistoryTransaction}
                  onChange={(patch, options) =>
                    updateTimelineClip(timelineNode.id, track.id, clip.id, patch, options)
                  }
                />
              ))}
              <i className="playhead" style={{ left: `${(playhead / duration) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}