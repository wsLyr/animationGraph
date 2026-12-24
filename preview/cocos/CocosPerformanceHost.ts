import { AudioClip, AudioSource, Node, Prefab, Tween, Vec3, instantiate, resources, sp, tween } from 'cc';
import {
  SPINE_ANIMATION_CANDIDATES,
  SPINE_EFFECT_DEFAULT_ANIM,
  SPINE_KNOWN_ANIMATIONS,
  catalogEntry,
  loadPathFor,
} from './resource-catalog';
import type {
  EffectPlayRequest,
  PerformanceContext,
  PerformanceHost,
  PerformanceNode,
  PlaybackClock,
  SoundPlayRequest,
  SpinePlayRequest,
  TimelineClipRequest,
  TweenPlayRequest,
  TweenVec3Partial,
} from './runtime/performance-runtime.cocos';

export interface CocosHostOptions {
  root: Node;
  audioSource: AudioSource;
  onLog?: (message: string) => void;
  onNodeEnter?: (node: PerformanceNode, context: PerformanceContext) => void;
  onNodeExit?: (node: PerformanceNode, context: PerformanceContext) => void;
  onTimelineTick?: (nodeId: string, time: number, duration: number) => void;
}

export class CocosPerformanceHost implements PerformanceHost {
  private clock: PlaybackClock | null = null;
  private readonly spawned: Node[] = [];
  private readonly skeletonCache = new Map<string, sp.Skeleton>();

  constructor(private readonly options: CocosHostOptions) {}

  bindClock(clock: PlaybackClock): void {
    this.clock = clock;
  }

  async playSpine(request: SpinePlayRequest, signal: AbortSignal): Promise<void> {
    const skeleton = await this.ensureSkeleton(request.resourceId);
    if (skeleton) {
      const loadPath = loadPathFor(request.resourceId);
      const anim = this.pickAnimation(skeleton, request.animation, loadPath);
      if (anim) {
        skeleton.setAnimation(0, anim, request.loop);
        this.log(`Spine ${request.resourceId} / ${anim}`);
      } else {
        this.log(`Spine ${request.resourceId} 无匹配动画 (logical=${request.animation || '∅'})，跳过播放`);
      }
    } else {
      this.log(`未找到 Spine 资源 ${request.resourceId}，按配置时长占位`);
    }
    await this.waitSeconds(request.duration, signal);
  }

  async playSound(request: SoundPlayRequest, signal: AbortSignal): Promise<void> {
    const clip = await this.loadAudio(request.resourceId);
    if (clip) {
      this.options.audioSource.playOneShot(clip, request.volume);
      this.log(`Sound ${request.resourceId}`);
    } else {
      this.log(`未找到音效 ${request.resourceId}，按配置时长占位`);
    }
    await this.waitSeconds(request.duration, signal);
  }

  async spawnEffect(request: EffectPlayRequest, signal: AbortSignal): Promise<void> {
    const entry = catalogEntry(request.resourceId);
    if (entry?.kind === 'effect-spine') {
      const spawned = await this.spawnSpineEffect(request.resourceId, entry.loadPath);
      if (spawned) {
        this.log(`Effect(spine) ${request.resourceId}`);
      } else {
        this.log(`特效 Spine 加载失败 ${request.resourceId}，按配置时长占位`);
      }
    } else {
      const prefab = await this.loadPrefab(request.resourceId);
      if (prefab) {
        const node = instantiate(prefab);
        node.parent = this.options.root;
        this.spawned.push(node);
        this.log(`Effect ${request.resourceId}`);
      } else {
        this.log(`未找到特效 ${request.resourceId}，按配置时长占位`);
      }
    }
    await this.waitSeconds(request.duration, signal);
  }

  async runTween(request: TweenPlayRequest, signal: AbortSignal): Promise<void> {
    const node = this.resolveStageNode(request.targetId);
    if (!node) {
      this.log(`Tween 目标未找到: ${request.targetId}`);
      await this.waitSeconds(request.duration, signal);
      return;
    }
    const props = this.buildTweenProps(node, request);
    if (!props) {
      this.log(`Tween ${request.targetId} 未配置 position/scale/eulerAngles`);
      await this.waitSeconds(request.duration, signal);
      return;
    }
    await this.playTweenOnNode(node, request.duration, request.easing, props, signal);
    this.log(`Tween ${request.targetId} ${request.duration}s (${request.easing})`);
  }

  async playTimelineClip(request: TimelineClipRequest, signal: AbortSignal): Promise<void> {
    const { clip, trackType } = request;
    if (trackType === 'spine') {
      await this.playSpine(
        {
          nodeId: request.nodeId,
          resourceId: clip.resourceId,
          animation: clip.animation ?? '',
          loop: clip.loop ?? false,
          duration: clip.duration,
        },
        signal,
      );
      return;
    }
    if (trackType === 'sound') {
      await this.playSound(
        {
          nodeId: request.nodeId,
          resourceId: clip.resourceId,
          duration: clip.duration,
          volume: 1,
        },
        signal,
      );
      return;
    }
    await this.spawnEffect(
      {
        nodeId: request.nodeId,
        resourceId: clip.resourceId,
        duration: clip.duration,
      },
      signal,
    );
  }

  onNodeEnter(node: PerformanceNode, context: PerformanceContext): void {
    this.options.onNodeEnter?.(node, context);
  }

  onNodeExit(node: PerformanceNode, context: PerformanceContext): void {
    this.options.onNodeExit?.(node, context);
  }

  onTimelineTick(nodeId: string, time: number, duration: number): void {
    this.options.onTimelineTick?.(nodeId, time, duration);
  }

  onLog(message: string): void {
    this.log(message);
  }

  dispose(): void {
    for (const node of this.spawned) {
      node.destroy();
    }
    this.spawned.length = 0;
    this.skeletonCache.clear();
    this.options.audioSource.stop();
    this.log('Cocos host disposed');
  }

  private async ensureSkeleton(resourceId: string): Promise<sp.Skeleton | null> {
    const cached = this.skeletonCache.get(resourceId);
    if (cached?.isValid) {
      return cached;
    }

    const node =
      this.options.root.getChildByName(resourceId) ?? this.options.root.getChildByPath(resourceId);
    let skeleton = node?.getComponent(sp.Skeleton) ?? null;

    if (!skeleton) {
      const entry = catalogEntry(resourceId);
      if (entry?.kind === 'spine') {
        skeleton = await this.attachSkeletonToNode(resourceId, entry.loadPath);
      }
    }

    if (skeleton) {
      this.skeletonCache.set(resourceId, skeleton);
    }
    return skeleton;
  }

  private attachSkeletonToNode(nodeName: string, loadPath: string): Promise<sp.Skeleton | null> {
    return new Promise((resolve) => {
      let node = this.options.root.getChildByName(nodeName);
      if (!node) {
        node = new Node(nodeName);
        node.parent = this.options.root;
      }
      let skeleton = node.getComponent(sp.Skeleton);
      if (!skeleton) {
        skeleton = node.addComponent(sp.Skeleton);
      }
      if (skeleton.skeletonData) {
        resolve(skeleton);
        return;
      }
      resources.load(loadPath, sp.SkeletonData, (error, data) => {
        if (error || !data) {
          resolve(null);
          return;
        }
        skeleton!.skeletonData = data;
        skeleton!.premultipliedAlpha = true;
        resolve(skeleton);
      });
    });
  }

  private spawnSpineEffect(resourceId: string, loadPath: string): Promise<boolean> {
    return new Promise((resolve) => {
      resources.load(loadPath, sp.SkeletonData, (error, data) => {
        if (error || !data) {
          resolve(false);
          return;
        }
        const node = new Node(`fx_${resourceId}`);
        node.parent = this.options.root;
        const skeleton = node.addComponent(sp.Skeleton);
        skeleton.skeletonData = data;
        skeleton.premultipliedAlpha = true;
        const anim = this.pickAnimation(skeleton, 'animation', loadPath);
        if (anim) {
          skeleton.setAnimation(0, anim, false);
        }
        this.spawned.push(node);
        resolve(true);
      });
    });
  }

  private pickAnimation(skeleton: sp.Skeleton, logicalName: string, loadPath: string): string | null {
    const names = this.animationNameList(skeleton, loadPath);
    if (!names.length) {
      return null;
    }

    const trimmed = logicalName?.trim() ?? '';
    if (SPINE_EFFECT_DEFAULT_ANIM[loadPath] && (!trimmed || trimmed === 'animation')) {
      const preset = SPINE_EFFECT_DEFAULT_ANIM[loadPath];
      if (names.includes(preset)) {
        return preset;
      }
    }

    const candidates = trimmed
      ? [trimmed, ...(SPINE_ANIMATION_CANDIDATES[trimmed] ?? [])]
      : [...(SPINE_ANIMATION_CANDIDATES.animation ?? []), names[0]!];

    for (const name of candidates) {
      if (name && names.includes(name)) {
        return name;
      }
    }
    const lower = new Map(names.map((n) => [n.toLowerCase(), n]));
    for (const name of candidates) {
      const hit = name ? lower.get(name.toLowerCase()) : undefined;
      if (hit) {
        return hit;
      }
    }
    return names[0] ?? null;
  }

  private animationNameList(skeleton: sp.Skeleton, loadPath: string): string[] {
    const fromRuntime = this.listAnimationNames(skeleton);
    if (fromRuntime.length) {
      return fromRuntime;
    }
    return SPINE_KNOWN_ANIMATIONS[loadPath] ?? [];
  }

  private listAnimationNames(skeleton: sp.Skeleton): string[] {
    skeleton.setToSetupPose();
    const data = skeleton.skeletonData;
    if (!data) {
      return [];
    }
    const typed = data as sp.SkeletonData & {
      getAnimsEnum?: () => Record<string, number>;
      _animsEnum?: Record<string, number>;
      skeletonJson?: { animations?: Record<string, unknown> };
    };
    const fromEnum = typed.getAnimsEnum?.() ?? typed._animsEnum;
    if (fromEnum && Object.keys(fromEnum).length) {
      return Object.keys(fromEnum);
    }
    if (typed.skeletonJson?.animations) {
      return Object.keys(typed.skeletonJson.animations);
    }
    const internal = skeleton as sp.Skeleton & {
      _skeleton?: { data?: { animations?: { name: string }[] } };
    };
    const anims = internal._skeleton?.data?.animations;
    if (anims?.length) {
      return anims.map((a) => a.name).filter(Boolean);
    }
    return [];
  }

  private resolveStageNode(targetId: string): Node | null {
    return this.options.root.getChildByName(targetId) ?? this.options.root.getChildByPath(targetId) ?? null;
  }

  private buildTweenProps(node: Node, request: TweenPlayRequest): Record<string, Vec3> | null {
    const props: Record<string, Vec3> = {};
    if (request.position) {
      const cur = node.position;
      props.position = this.mergeVec3(cur, request.position);
    }
    if (request.scale) {
      const cur = node.scale;
      props.scale = this.mergeVec3(cur, request.scale);
    }
    if (request.eulerAngles) {
      const cur = node.eulerAngles;
      props.eulerAngles = this.mergeVec3(cur, request.eulerAngles);
    }
    return Object.keys(props).length ? props : null;
  }

  private mergeVec3(current: Vec3, partial: TweenVec3Partial): Vec3 {
    return new Vec3(
      partial.x ?? current.x,
      partial.y ?? current.y,
      partial.z ?? current.z,
    );
  }

  private playTweenOnNode(
    node: Node,
    duration: number,
    easing: string,
    props: Record<string, Vec3>,
    signal: AbortSignal,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        Tween.stopAllByTarget(node);
        reject(new Error('aborted'));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      tween(node)
        .to(duration, props, { easing: easing || 'sineOut' })
        .call(() => {
          signal.removeEventListener('abort', onAbort);
          resolve();
        })
        .start();
    });
  }

  private loadAudio(resourceId: string): Promise<AudioClip | null> {
    const path = loadPathFor(resourceId);
    return new Promise((resolve) => {
      resources.load(path, AudioClip, (error, clip) => {
        resolve(error ? null : clip);
      });
    });
  }

  private loadPrefab(resourceId: string): Promise<Prefab | null> {
    const path = loadPathFor(resourceId);
    return new Promise((resolve) => {
      resources.load(path, Prefab, (error, prefab) => {
        resolve(error ? null : prefab);
      });
    });
  }

  private async waitSeconds(seconds: number, signal: AbortSignal): Promise<void> {
    if (this.clock) {
      await this.clock.wait(seconds * 1000, signal);
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, seconds * 1000);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new Error('aborted'));
        },
        { once: true },
      );
    });
  }

  private log(message: string): void {
    this.options.onLog?.(message);
  }
}