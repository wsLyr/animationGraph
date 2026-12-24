import { z } from 'zod';
import { timelineParamsSchema } from './timeline.js';

const baseNodeSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  params: z.record(z.unknown()).optional(),
  next: z.array(z.string()).optional(),
});

export const performanceDocumentSchema = z.object({
  id: z.string().min(1),
  version: z.number().int().positive(),
  name: z.string().optional(),
  entry: z.string().min(1),
  nodes: z.array(baseNodeSchema).min(1),
});

/** 旧版 packages/editor 使用的精简节点（与 GraphPerformanceNode 不同） */
export type DocumentNode = z.infer<typeof baseNodeSchema>;
export type PerformanceDocument = z.infer<typeof performanceDocumentSchema>;

export const nodeTypeIds = [
  'Start',
  'End',
  'PlaySpine',
  'PlaySound',
  'SpawnEffect',
  'Wait',
  'Sequence',
  'Parallel',
  'Timeline',
  'Branch',
  'WaitServer',
  'ShowUI',
  'HideUI',
  'SkipGate',
] as const;

export type NodeTypeId = (typeof nodeTypeIds)[number];

export function parsePerformanceDocument(data: unknown): PerformanceDocument {
  return performanceDocumentSchema.parse(data);
}

export function isTimelineParams(params: unknown): params is z.infer<typeof timelineParamsSchema> {
  const result = timelineParamsSchema.safeParse(params);
  return result.success;
}