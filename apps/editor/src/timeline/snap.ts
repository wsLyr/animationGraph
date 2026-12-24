export const TIMELINE_SNAP_SEC = 0.1;
export const TIMELINE_MIN_CLIP_SEC = 0.1;

export function snapTime(seconds: number, step = TIMELINE_SNAP_SEC): number {
  return Math.round(seconds / step) * step;
}

export function clampClip(
  start: number,
  clipDuration: number,
  timelineDuration: number,
): { start: number; duration: number } {
  let s = Math.max(0, snapTime(start));
  let d = Math.max(TIMELINE_MIN_CLIP_SEC, snapTime(clipDuration));
  if (s + d > timelineDuration) {
    if (d > timelineDuration) {
      d = timelineDuration;
      s = 0;
    } else {
      s = Math.max(0, timelineDuration - d);
    }
  }
  return { start: s, duration: d };
}