import type { DocumentNode } from '@animation-graph/schema';
import { evaluateBranchWhen } from './branch.js';
import { delay, throwIfAborted } from './abort.js';
import type { NodeExecutor } from './types.js';

function paramsOf(node: DocumentNode): Record<string, unknown> {
  return node.params ?? {};
}

function nextOf(node: DocumentNode): string[] {
  return node.next ?? [];
}

export const startExecutor: NodeExecutor = {
  type: 'Start',
  async execute(node, _context, runtime) {
    runtime.log('Start', { nodeId: node.id });
    throwIfAborted(runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, _context);
    }
  },
};

export const endExecutor: NodeExecutor = {
  type: 'End',
  async execute(node, _context, runtime) {
    runtime.log('End', { nodeId: node.id, params: paramsOf(node) });
    throwIfAborted(runtime.signal);
  },
};

export const playSpineExecutor: NodeExecutor = {
  type: 'PlaySpine',
  async execute(node, _context, runtime) {
    const p = paramsOf(node);
    const assetId = String(p.assetId ?? '');
    await runtime.preview.playSpine(assetId, p, runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, _context);
    }
  },
};

export const playSoundExecutor: NodeExecutor = {
  type: 'PlaySound',
  async execute(node, _context, runtime) {
    const p = paramsOf(node);
    await runtime.preview.playSound(String(p.assetId ?? ''), p, runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, _context);
    }
  },
};

export const spawnEffectExecutor: NodeExecutor = {
  type: 'SpawnEffect',
  async execute(node, _context, runtime) {
    const p = paramsOf(node);
    await runtime.preview.spawnEffect(String(p.assetId ?? ''), p, runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, _context);
    }
  },
};

export const waitExecutor: NodeExecutor = {
  type: 'Wait',
  async execute(node, _context, runtime) {
    const p = paramsOf(node);
    const ms = typeof p.ms === 'number' ? p.ms : 0;
    if (ms > 0) await delay(ms, runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, _context);
    }
  },
};

export const sequenceExecutor: NodeExecutor = {
  type: 'Sequence',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    const children = Array.isArray(p.children) ? (p.children as string[]) : nextOf(node);
    for (const childId of children) {
      throwIfAborted(runtime.signal);
      await runtime.runNode(childId, context);
    }
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const parallelExecutor: NodeExecutor = {
  type: 'Parallel',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    const children = Array.isArray(p.children) ? (p.children as string[]) : [];
    if (children.length > 0) {
      await Promise.all(children.map((childId) => runtime.runNode(childId, context)));
    }
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const timelineExecutor: NodeExecutor = {
  type: 'Timeline',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    await runtime.preview.runTimeline(p, runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const branchExecutor: NodeExecutor = {
  type: 'Branch',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    const cases = Array.isArray(p.cases)
      ? (p.cases as { when?: string; next?: string }[])
      : [];
    for (const c of cases) {
      const when = c.when ?? 'false';
      if (evaluateBranchWhen(when, context) && c.next) {
        await runtime.runNode(c.next, context);
        return;
      }
    }
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const waitServerExecutor: NodeExecutor = {
  type: 'WaitServer',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    const event = String(p.event ?? 'unknown');
    const result = await runtime.preview.waitServer(event, p, runtime.signal);
    context.vars[`server:${event}`] = result;
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const showUIExecutor: NodeExecutor = {
  type: 'ShowUI',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    const uiId = String(p.uiId ?? p.assetId ?? '');
    await runtime.preview.showUI(uiId, p, runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const hideUIExecutor: NodeExecutor = {
  type: 'HideUI',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    const uiId = String(p.uiId ?? p.assetId ?? '');
    await runtime.preview.hideUI(uiId, p, runtime.signal);
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const skipGateExecutor: NodeExecutor = {
  type: 'SkipGate',
  async execute(node, context, runtime) {
    const p = paramsOf(node);
    if (context.isSkip) {
      const skipTo = typeof p.skipTo === 'string' ? p.skipTo : undefined;
      if (skipTo) {
        await runtime.runNode(skipTo, context);
        return;
      }
    } else {
      const normalTo = typeof p.normalTo === 'string' ? p.normalTo : undefined;
      if (normalTo) {
        await runtime.runNode(normalTo, context);
        return;
      }
    }
    for (const id of nextOf(node)) {
      await runtime.runNode(id, context);
    }
  },
};

export const builtinExecutors: NodeExecutor[] = [
  startExecutor,
  endExecutor,
  playSpineExecutor,
  playSoundExecutor,
  spawnEffectExecutor,
  waitExecutor,
  sequenceExecutor,
  parallelExecutor,
  timelineExecutor,
  branchExecutor,
  waitServerExecutor,
  showUIExecutor,
  hideUIExecutor,
  skipGateExecutor,
];