import { z } from 'zod';

export const timelineClipSchema = z.object({
  id: z.string().optional(),
  start: z.number().min(0),
  duration: z.number().min(0),
  assetId: z.string(),
  params: z.record(z.unknown()).optional(),
});

export const timelineTrackSchema = z.object({
  id: z.string(),
  type: z.enum(['spine', 'effect', 'sound', 'ui']),
  clips: z.array(timelineClipSchema),
});

export const timelineParamsSchema = z.object({
  duration: z.number().min(0),
  tracks: z.array(timelineTrackSchema),
});

export type TimelineClip = z.infer<typeof timelineClipSchema>;
export type TimelineTrack = z.infer<typeof timelineTrackSchema>;
export type TimelineParams = z.infer<typeof timelineParamsSchema>;