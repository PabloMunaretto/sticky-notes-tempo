import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { PerfSnapshot } from '../src/dev/perfProbe';

// Frame p95 has slack over 16.7 ms for timing noise. Mounting 1,000 notes took 267 ms on the author's machine.
const BUDGET = {
  frameP95Ms: 20,
  longTasks: 0,
  slowPointerMoves: 0,
  layoutsPerDrag: 5,
  mountMs: 400,
};
const NOTES = 1000;
const MOVES = 300;
const SOURCE = { x: 525, y: 371 };
const TARGET = { x: 825, y: 221 };

async function snapshot(page: Page): Promise<PerfSnapshot> {
  return page.evaluate(() => {
    if (!window.__perf) throw new Error('perf probe missing: use the perf build');
    return window.__perf.snapshot();
  });
}

async function resetProbe(page: Page) {
  await page.evaluate(() => {
    window.__perf?.reset();
  });
}

async function drawNote(page: Page) {
  await page.mouse.move(200, 150);
  await page.mouse.down();
  await page.mouse.move(360, 250, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.press('Escape');
}

test.describe('with 1,000 notes', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/?seed=${String(NOTES)}`);
    await page.waitForFunction(
      (count) => document.querySelectorAll('[role=group]').length === count,
      NOTES,
    );
  });

  // Not traced: tracing adds long tasks of its own and would skew these counts.
  test('a drag re-renders only the dragged note and stays smooth', async ({ page }) => {
    const label = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest('[role=group]')?.ariaLabel ?? null,
      SOURCE,
    );
    const draggedId = `seed-${(label ?? '').replace('Note: Note ', '')}`;
    expect(draggedId).not.toBe('seed-');

    await page.mouse.move(SOURCE.x, SOURCE.y);
    await resetProbe(page);
    await page.mouse.down();
    await page.mouse.move(TARGET.x, TARGET.y, { steps: MOVES });
    await page.mouse.up();
    const result = await snapshot(page);

    const siblingRenders = Object.entries(result.renders)
      .filter(([id]) => id !== draggedId)
      .reduce((total, [, count]) => total + count, 0);

    expect(siblingRenders).toBe(0); // C1, C15
    expect(result.renders[draggedId] ?? 0).toBeLessThanOrEqual(result.frames + 2); // C7
    expect(result.longTasks, result.longTaskDetails.join(', ')).toBe(BUDGET.longTasks); // C3
    expect(result.slowPointerMoves).toBe(BUDGET.slowPointerMoves); // C4
    expect(result.frameP95Ms).toBeLessThanOrEqual(BUDGET.frameP95Ms); // C2
  });

  test('a drag forces few layouts', async ({ page, browser }) => {
    await page.mouse.move(SOURCE.x, SOURCE.y);
    await browser.startTracing(page, { categories: ['devtools.timeline'] });
    await page.mouse.down();
    await page.mouse.move(TARGET.x, TARGET.y, { steps: MOVES });
    await page.mouse.up();
    const trace = JSON.parse((await browser.stopTracing()).toString()) as {
      traceEvents: { name: string }[];
    };
    const layouts = trace.traceEvents.filter((event) => event.name === 'Layout').length;
    expect(layouts).toBeLessThanOrEqual(BUDGET.layoutsPerDrag); // C8
  });

  test('mounting is quick and idle is silent', async ({ page }) => {
    const mountMs = await page.evaluate(() => {
      const [navigation] = performance.getEntriesByType(
        'navigation',
      ) as PerformanceNavigationTiming[];
      return navigation ? navigation.domContentLoadedEventEnd : 0;
    });
    expect(mountMs).toBeLessThan(BUDGET.mountMs); // C13

    await resetProbe(page);
    await page.waitForTimeout(2000);
    const idle = await snapshot(page);
    expect(idle.appFrameRequests).toBe(0); // C16
    expect(idle.longTasks).toBe(0);
  });

  test('gestures leave no listeners behind', async ({ page }) => {
    for (let index = 0; index < 30; index += 1) {
      await page.mouse.move(SOURCE.x, SOURCE.y);
      await page.mouse.down();
      await page.mouse.move(TARGET.x, TARGET.y, { steps: 3 });
      await page.mouse.up();
      await page.mouse.move(TARGET.x, TARGET.y);
      await page.mouse.down();
      await page.mouse.move(SOURCE.x, SOURCE.y, { steps: 3 });
      await page.mouse.up();
    }
    const client = await page.context().newCDPSession(page);
    const { result } = await client.send('Runtime.evaluate', { expression: 'window' });
    const { listeners } = await client.send('DOMDebugger.getEventListeners', {
      objectId: result.objectId ?? '',
    });
    expect(listeners.filter((listener) => listener.type === 'keydown')).toHaveLength(0); // C17
  });
});

test.describe('storage writes', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
  });

  test('a create, a drag, an edit and a load write once each', async ({ page }) => {
    await resetProbe(page);
    await drawNote(page);
    expect((await snapshot(page)).storageWrites).toBe(1); // create, one write

    const note = page.getByRole('group').first();
    const box = await note.boundingBox();
    if (!box) throw new Error('note not visible');
    await resetProbe(page);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + 100, { steps: 60 });
    await page.mouse.up();
    expect((await snapshot(page)).storageWrites).toBe(1); // C5, one write per drag

    await resetProbe(page);
    await note.dblclick();
    await page.keyboard.type('x'.repeat(50));
    expect((await snapshot(page)).storageWrites).toBe(0); // C9, typing writes nothing
    await page.keyboard.press('Control+Enter');
    expect((await snapshot(page)).storageWrites).toBe(1);

    await page.reload();
    await resetProbe(page);
    await page.waitForTimeout(300);
    expect((await snapshot(page)).storageWrites).toBe(0); // C10, loading writes nothing
  });
});
