import type { TimelineClip } from '@animation-graph/schema';
import { useCallback, useRef } from 'react';
import { clampClip } from '../timeline/snap';

type DragMode = 'move' | 'resize-start' | 'resize-end';

interface DragState {
  mode: DragMode;
  laneWidth: number;
  originStart: number;
  originDuration: number;
  endTime: number;
  pointerId: number;
  accumSec: number;
}

interface TimelineClipViewProps {
  clip: TimelineClip;
  timelineDuration: number;
  trackType: string;
  onChange: (patch: Partial<TimelineClip>, options?: { recordHistory?: boolean }) => void;
  onDragStart: () => void;
}

export function TimelineClipView({
  clip,
  timelineDuration,
  trackType,
  onChange,
  onDragStart,
}: TimelineClipViewProps) {
  const dragRef = useRef<DragState | null>(null);

  const endListeners = useCallback((onMove: (e: PointerEvent) => void, onUp: (e: PointerEvent) => void) => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }, []);

  const startDrag = useCallback(
    (event: React.PointerEvent, mode: DragMode) => {
      event.preventDefault();
      event.stopPropagation();
      const lane = (event.currentTarget as HTMLElement).closest('.track-lane');
      if (!lane) return;
      const laneWidth = lane.getBoundingClientRect().width;
      if (laneWidth <= 0) return;

      onDragStart();

      const state: DragState = {
        mode,
        laneWidth,
        originStart: clip.start,
        originDuration: clip.duration,
        endTime: clip.start + clip.duration,
        pointerId: event.pointerId,
        accumSec: 0,
      };
      dragRef.current = state;

      const onPointerMove = (ev: PointerEvent) => {
        const drag = dragRef.current;
        if (!drag || ev.pointerId !== drag.pointerId) return;
        drag.accumSec += (ev.movementX / drag.laneWidth) * timelineDuration;

        if (drag.mode === 'move') {
          const next = clampClip(drag.originStart + drag.accumSec, drag.originDuration, timelineDuration);
          onChange({ start: next.start, duration: next.duration }, { recordHistory: false });
          return;
        }
        if (drag.mode === 'resize-end') {
          const next = clampClip(drag.originStart, drag.originDuration + drag.accumSec, timelineDuration);
          onChange({ start: next.start, duration: next.duration }, { recordHistory: false });
          return;
        }
        const newStart = drag.originStart + drag.accumSec;
        const next = clampClip(newStart, drag.endTime - newStart, timelineDuration);
        onChange({ start: next.start, duration: next.duration }, { recordHistory: false });
      };

      const onPointerUp = (ev: PointerEvent) => {
        if (dragRef.current?.pointerId !== ev.pointerId) return;
        dragRef.current = null;
        endListeners(onPointerMove, onPointerUp);
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    },
    [clip.duration, clip.start, endListeners, onChange, onDragStart, timelineDuration],
  );

  return (
    <div
      className={`clip clip-${trackType} clip-draggable`}
      style={{
        left: `${(clip.start / timelineDuration) * 100}%`,
        width: `${(clip.duration / timelineDuration) * 100}%`,
      }}
      title={`${clip.start.toFixed(1)}s +${clip.duration.toFixed(1)}s · ${clip.resourceId} ${clip.animation ?? ''}`}
    >
      <button
        type="button"
        className="clip-handle clip-handle-start"
        aria-label="调整入点"
        onPointerDown={(e) => startDrag(e, 'resize-start')}
      />
      <span className="clip-body" onPointerDown={(e) => startDrag(e, 'move')}>
        {clip.animation || clip.resourceId}
      </span>
      <button
        type="button"
        className="clip-handle clip-handle-end"
        aria-label="调整出点"
        onPointerDown={(e) => startDrag(e, 'resize-end')}
      />
    </div>
  );
}