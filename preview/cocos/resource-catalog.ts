/**
 * 编辑器 resourceId ↔ Cocos `assets/resources` 加载路径（无扩展名）。
 * 默认示例 Boss 图仍用 `spine.boss.main` / `sfx.boss.*`，此处映射到你放进工程的 MonkeyKing 资源。
 */
export type CatalogKind = 'spine' | 'sound' | 'effect-spine' | 'effect-prefab';

export interface CatalogEntry {
  loadPath: string;
  kind: CatalogKind;
}

/** 场景 StageRoot 下需要预先挂好 Skeleton 的节点（节点名 = 左侧 resourceId） */
export const STAGE_SPINE_SLOTS: { resourceId: string; loadPath: string }[] = [
  { resourceId: 'spine.boss.main', loadPath: 'MonkeyKing' },
];

export const COCOS_RESOURCE_CATALOG: Record<string, CatalogEntry> = {
  'spine.boss.main': { loadPath: 'MonkeyKing', kind: 'spine' },
  'spine.monkeyking': { loadPath: 'MonkeyKing', kind: 'spine' },
  'spine.numfx': { loadPath: 'NumFX', kind: 'spine' },
  'spine.dise': { loadPath: 'Dise', kind: 'spine' },

  'sfx.boss.enter': { loadPath: 'MonkeyKingIntro', kind: 'sound' },
  'sfx.boss.attack': { loadPath: 'MonkeyKingDiceUp', kind: 'sound' },
  'sfx.boss.win': { loadPath: 'MonkeyKingShow1', kind: 'sound' },
  'sfx.monkeyking.intro': { loadPath: 'MonkeyKingIntro', kind: 'sound' },
  'sfx.monkeyking.show1': { loadPath: 'MonkeyKingShow1', kind: 'sound' },
  'sfx.monkeyking.dice': { loadPath: 'MonkeyKingDiceUp', kind: 'sound' },

  'vfx.boss.light': { loadPath: 'Dise', kind: 'effect-spine' },
  'vfx.boss.explode': { loadPath: 'NumFX', kind: 'effect-spine' },
  'vfx.reward.coin': { loadPath: 'NumFX', kind: 'effect-spine' },
  'vfx.numfx': { loadPath: 'NumFX', kind: 'effect-spine' },
};

/**
 * 从 .skel 解析出的动画名（Creator 二进制 SkeletonData 在运行时往往列不出名称，作兜底）。
 * MonkeyKing: Land / Locking / MoveA / MoveB / HitA / HitB
 */
export const SPINE_KNOWN_ANIMATIONS: Record<string, string[]> = {
  MonkeyKing: ['Land', 'Locking', 'MoveA', 'MoveB', 'HitA', 'HitB'],
  NumFX: ['In2', 'FX2', 'FX3', 'BLight', 'Number_FX'],
  Dise: ['Dise_Open', 'Loop58', 'Dise_W_UPG', 'Dise_SG_UPG'],
};

/** 特效 Spine 无逻辑动画名时的默认轨 */
export const SPINE_EFFECT_DEFAULT_ANIM: Record<string, string> = {
  NumFX: 'In2',
  Dise: 'Dise_Open',
};

/** 编辑器逻辑动画名 → 本工程 Spine 真名（按优先级） */
export const SPINE_ANIMATION_CANDIDATES: Record<string, string[]> = {
  enter: ['Land', 'MoveA', 'Intro', 'intro', 'enter'],
  idle: ['Locking', 'Idle', 'idle'],
  attack: ['HitA', 'HitB', 'DiceUp', 'attack'],
  win: ['MoveB', 'MoveA', 'Show1', 'win'],
  animation: ['In2', 'Dise_Open', 'FX2', 'Loop58'],
};

export function catalogEntry(resourceId: string): CatalogEntry | null {
  return COCOS_RESOURCE_CATALOG[resourceId] ?? null;
}

export function loadPathFor(resourceId: string): string {
  return catalogEntry(resourceId)?.loadPath ?? resourceId;
}