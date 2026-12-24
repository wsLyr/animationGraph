import type { NodeType, ResourceKind } from '@animation-graph/schema';

export const NODE_COLORS: Record<NodeType, string> = {
  Start: '#3dd68c',
  End: '#f07178',
  PlaySpine: '#7aa2ff',
  PlaySound: '#e0af68',
  SpawnEffect: '#bb9af7',
  Tween: '#73daca',
  Wait: '#7dcfff',
  Sequence: '#9ece6a',
  Parallel: '#ff9e64',
  Timeline: '#2ac3de',
};

export const RESOURCE_KIND_LABEL: Record<ResourceKind, string> = {
  spine: 'Spine',
  sound: '音效',
  effect: '特效',
  ui: 'UI',
};

export const PALETTE_NODES: NodeType[] = [
  'PlaySpine',
  'PlaySound',
  'SpawnEffect',
  'Tween',
  'Wait',
  'Sequence',
  'Parallel',
  'Timeline',
  'End',
];
