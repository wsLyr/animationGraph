import type { NodeType } from '@animation-graph/schema';
import {
  parallelParamsSchema,
  playSoundParamsSchema,
  playSpineParamsSchema,
  sequenceParamsSchema,
  spawnEffectParamsSchema,
  timelineParamsSchema,
  tweenParamsSchema,
  waitParamsSchema,
} from '@animation-graph/schema';
import type { ExecutorEnv, NodeExecutorMap } from './host.js';

async function playClipFallback(
  env: ExecutorEnv,
  nodeId: string,
  trackType: string,
  resourceId: string,
  animation: string,
  duration: number,
  loop: boolean,
): Promise<void> {
  if (trackType === 'spine') {
    await env.host.playSpine({ nodeId, resourceId, animation, loop, duration }, env.signal);
    return;
  }
  if (trackType === 'sound') {
    await env.host.playSound({ nodeId, resourceId, duration, volume: 1 }, env.signal);
    return;
  }
  await env.host.spawnEffect({ nodeId, resourceId, duration }, env.signal);
}

export const defaultExecutors: NodeExecutorMap = {
  async Start() {
    return;
  },
  async End() {
    return;
  },
  async PlaySpine(node, env) {
    const params = playSpineParamsSchema.parse(node.params);
    const task = env.host.playSpine(
      {
        nodeId: node.id,
        resourceId: params.resourceId,
        animation: params.animation,
        loop: params.loop,
        duration: params.duration,
      },
      env.signal,
    );
    if (params.waitComplete) await task;
    else void task.catch(() => undefined);
  },
  async PlaySound(node, env) {
    const params = playSoundParamsSchema.parse(node.params);
    const task = env.host.playSound(
      {
        nodeId: node.id,
        resourceId: params.resourceId,
        duration: params.duration,
        volume: params.volume,
      },
      env.signal,
    );
    if (params.waitComplete) await task;
    else void task.catch(() => undefined);
  },
  async SpawnEffect(node, env) {
    const params = spawnEffectParamsSchema.parse(node.params);
    const task = env.host.spawnEffect(
      { nodeId: node.id, resourceId: params.resourceId, duration: params.duration },
      env.signal,
    );
    if (params.waitComplete) await task;
    else void task.catch(() => undefined);
  },
  async Tween(node, env) {
    const params = tweenParamsSchema.parse(node.params);
    const task = env.host.runTween(
      {
        nodeId: node.id,
        targetId: params.targetId,
        duration: params.duration,
        easing: params.easing,
        position: params.position,
        scale: params.scale,
        eulerAngles: params.eulerAngles,
      },
      env.signal,
    );
    if (params.waitComplete) await task;
    else void task.catch(() => undefined);
  },
  async Wait(node, env) {
    const params = waitParamsSchema.parse(node.params);
    if (params.mode === 'event' && env.host.waitEvent) {
      await env.host.waitEvent(params.event, env.context, env.signal);
      return;
    }
    await env.clock.wait(params.duration * 1000, env.signal);
  },
  async Sequence(node, env) {
    sequenceParamsSchema.parse({ then: '', ...node.params });
    for (const childId of node.next) {
      await env.runNode(childId);
    }
  },
  async Parallel(node, env) {
    parallelParamsSchema.parse({ then: '', ...node.params });
    await Promise.all(node.next.map((childId) => env.runNode(childId)));
  },
  async Timeline(node, env) {
    const params = timelineParamsSchema.parse(node.params);
    const started = new Set<string>();
    const clipTasks: Promise<void>[] = [];
    const step = 0.032;
    let time = 0;

    const fireDueClips = () => {
      for (const track of params.tracks) {
        for (const clip of track.clips) {
          if (started.has(clip.id) || clip.start > time + 1e-6) continue;
          started.add(clip.id);
          const play = env.host.playTimelineClip
            ? env.host.playTimelineClip({ nodeId: node.id, trackType: track.type, clip }, env.signal)
            : playClipFallback(
                env,
                node.id,
                track.type,
                clip.resourceId,
                clip.animation ?? '',
                clip.duration,
                clip.loop ?? false,
              );
          clipTasks.push(play);
        }
      }
    };

    fireDueClips();
    env.host.onTimelineTick?.(node.id, 0, params.duration);
    while (time < params.duration) {
      await env.clock.wait(step * 1000, env.signal);
      time = Math.min(params.duration, time + step);
      fireDueClips();
      env.host.onTimelineTick?.(node.id, time, params.duration);
    }
    await Promise.all(clipTasks);
  },
} satisfies NodeExecutorMap;

export type { NodeType };