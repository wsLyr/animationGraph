import { abortError, throwIfAborted } from './errors.js';

export class PlaybackClock {
  private paused = false;
  private pauseWaiters: Array<() => void> = [];

  get isPaused(): boolean {
    return this.paused;
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    const waiters = this.pauseWaiters.splice(0);
    for (const waiter of waiters) {
      waiter();
    }
  }

  async waitIfPaused(signal: AbortSignal): Promise<void> {
    throwIfAborted(signal);
    if (!this.paused) return;
    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        cleanup();
        reject(abortError());
      };
      const onResume = () => {
        cleanup();
        resolve();
      };
      const cleanup = () => {
        signal.removeEventListener('abort', onAbort);
        this.pauseWaiters = this.pauseWaiters.filter((w) => w !== onResume);
      };
      signal.addEventListener('abort', onAbort, { once: true });
      this.pauseWaiters.push(onResume);
    });
    throwIfAborted(signal);
  }

  async wait(ms: number, signal: AbortSignal): Promise<void> {
    let remaining = Math.max(0, ms);
    while (remaining > 0) {
      throwIfAborted(signal);
      await this.waitIfPaused(signal);
      const slice = Math.min(remaining, 32);
      await delay(slice, signal);
      if (!this.paused) {
        remaining -= slice;
      }
    }
    await this.waitIfPaused(signal);
  }
}

export function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    throwIfAborted(signal);
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}