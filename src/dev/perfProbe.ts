export interface PerfSnapshot {
  readonly renders: Readonly<Record<string, number>>;
  readonly storageWrites: number;
  readonly appFrameRequests: number;
  readonly longTasks: number;
  /** Start (ms since reset) and duration of each long task, to tell press, moves and release apart. */
  readonly longTaskDetails: readonly string[];
  readonly slowPointerMoves: number;
  readonly frames: number;
  readonly frameP95Ms: number;
  readonly frameMaxMs: number;
}

declare global {
  interface Window {
    __perf?: { reset: () => void; snapshot: () => PerfSnapshot };
  }
}

const SLOW_EVENT_MS = 16;

let renders = new Map<string, number>();
let storageWrites = 0;
let appFrameRequests = 0;
let longTasks = 0;
let longTaskDetails: string[] = [];
let resetAt = 0;
let slowPointerMoves = 0;
let frameIntervals: number[] = [];

export function countRender(id: string): void {
  renders.set(id, (renders.get(id) ?? 0) + 1);
}

export function countStorageWrite(): void {
  storageWrites += 1;
}

function percentile95(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
}

/** Dev-only measurement hooks for the performance suite; production builds drop them. */
export function installPerfProbe(): void {
  const nativeRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    appFrameRequests += 1;
    return nativeRaf(callback);
  };

  let last = performance.now();
  const tick = (now: number) => {
    frameIntervals.push(now - last);
    last = now;
    nativeRaf(tick);
  };
  nativeRaf(tick);

  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      longTasks += 1;
      longTaskDetails.push(
        `${String(Math.round(entry.startTime - resetAt))}ms +${String(Math.round(entry.duration))}ms`,
      );
    }
  }).observe({ type: 'longtask' });
  // `durationThreshold` is missing from the DOM typings for Event Timing.
  const eventTiming: PerformanceObserverInit & { durationThreshold: number } = {
    type: 'event',
    durationThreshold: SLOW_EVENT_MS,
  };
  new PerformanceObserver((list) => {
    slowPointerMoves += list.getEntries().filter((entry) => entry.name === 'pointermove').length;
  }).observe(eventTiming);

  window.__perf = {
    reset: () => {
      renders = new Map();
      storageWrites = 0;
      appFrameRequests = 0;
      longTasks = 0;
      longTaskDetails = [];
      resetAt = performance.now();
      slowPointerMoves = 0;
      frameIntervals = [];
    },
    snapshot: () => ({
      renders: Object.fromEntries(renders),
      storageWrites,
      appFrameRequests,
      longTasks,
      longTaskDetails: [...longTaskDetails],
      slowPointerMoves,
      frames: frameIntervals.length,
      frameP95Ms: percentile95(frameIntervals),
      frameMaxMs: Math.max(0, ...frameIntervals),
    }),
  };
}
