import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function dragTo(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
}

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('element not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
}

async function drawNote(page: Page) {
  await dragTo(page, { x: 200, y: 150 }, { x: 360, y: 250 });
  // A new note opens its editor; Esc closes it (empty, so nothing is lost) and the note can be dragged.
  await expect(page.getByRole('textbox', { name: 'Note text' })).toBeFocused();
  await page.keyboard.press('Escape');
  return page.getByRole('group').first();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
});

test('creates a note by dragging on the empty board', async ({ page }) => {
  const note = await drawNote(page);
  const { box } = await center(note);
  expect(box.width).toBe(160);
  expect(box.height).toBe(100);
});

test('moves a note by dragging it', async ({ page }) => {
  const note = await drawNote(page);
  const before = await center(note);
  await dragTo(page, before, { x: before.x + 100, y: before.y + 60 });
  const after = await center(note);
  expect(after.box.x - before.box.x).toBeCloseTo(100, 0);
  expect(after.box.y - before.box.y).toBeCloseTo(60, 0);
});

test('resizes a note from its south-east handle', async ({ page }) => {
  const note = await drawNote(page);
  const before = await center(note);
  const handle = await center(note.locator('[data-handle="se"]'));
  await dragTo(page, handle, { x: handle.x + 40, y: handle.y + 30 });
  const after = await center(note);
  expect(after.box.width - before.box.width).toBeCloseTo(40, 0);
  expect(after.box.height - before.box.height).toBeCloseTo(30, 0);
});

test('deletes by dragging to the trash and undoes', async ({ page }) => {
  const note = await drawNote(page);
  const from = await center(note);
  const trash = await center(page.getByText('Trash', { exact: true }));
  await dragTo(page, from, trash);
  await expect(page.getByRole('group')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('group')).toHaveCount(1);
});

test('Escape cancels a drag', async ({ page }) => {
  const note = await drawNote(page);
  const before = await center(note);
  await page.mouse.move(before.x, before.y);
  await page.mouse.down();
  await page.mouse.move(before.x + 120, before.y + 80, { steps: 5 });
  await expect(note).toHaveAttribute('data-lifted', 'true');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  const after = await center(note);
  expect(after.box.x).toBeCloseTo(before.box.x, 0);
  expect(after.box.y).toBeCloseTo(before.box.y, 0);
  await expect(page.getByRole('group')).toHaveCount(1);
});

test('edits text and keeps notes after a reload', async ({ page }) => {
  const note = await drawNote(page);
  await note.dblclick();
  await expect(note.getByRole('textbox', { name: 'Note text' })).toBeFocused();
  await page.keyboard.type('Hello Tempo');
  await page.keyboard.press('Control+Enter');
  await expect(note).toContainText('Hello Tempo');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('sticky-notes')))
    .toContain('Hello Tempo');
  await page.reload();
  await expect(page.getByRole('group').first()).toContainText('Hello Tempo');
});

test('deletes a focused note with the keyboard and undoes', async ({ page }) => {
  const note = await drawNote(page);
  await expect(note).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(page.getByRole('group')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('group')).toHaveCount(1);
});

test('Escape discards the edit', async ({ page }) => {
  const note = await drawNote(page);
  await note.dblclick();
  await page.keyboard.type('Discard me');
  await page.keyboard.press('Escape');
  await expect(note).not.toContainText('Discard me');
});

test('new notes are yellow and can be recolored, also after a reload', async ({ page }) => {
  const note = await drawNote(page);
  await expect(note).toHaveCSS('background-color', 'rgb(255, 243, 168)');
  await page.getByRole('radio', { name: 'pink' }).click();
  await expect(note).toHaveCSS('background-color', 'rgb(255, 214, 224)');
  await page.reload();
  await expect(page.getByRole('group').first()).toHaveCSS('background-color', 'rgb(255, 214, 224)');
});

test('shows the note count, the size while drawing and no handles while editing', async ({
  page,
}) => {
  await expect(page.getByText('Drag anywhere on the board')).toBeVisible();
  await page.mouse.move(200, 150);
  await page.mouse.down();
  await page.mouse.move(360, 250, { steps: 4 });
  await expect(page.getByText('160 x 100')).toBeVisible();
  await page.mouse.up();
  await expect(page.getByText('1 note', { exact: true })).toBeVisible();
  await expect(page.locator('[data-handle]')).toHaveCount(0); // the new note is being edited
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-handle]')).toHaveCount(8);
});

test('Escape cancels a resize', async ({ page }) => {
  const note = await drawNote(page);
  const before = await center(note);
  const handle = await center(note.locator('[data-handle="se"]'));
  await page.mouse.move(handle.x, handle.y);
  await page.mouse.down();
  await page.mouse.move(handle.x + 60, handle.y + 40, { steps: 5 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  const after = await center(note);
  expect(after.box.width).toBeCloseTo(before.box.width, 0);
  expect(after.box.height).toBeCloseTo(before.box.height, 0);
});

test('a note dragged past every edge stays inside the board', async ({ page }) => {
  const note = await drawNote(page);
  const board = page.getByRole('banner').locator('xpath=following-sibling::div[1]');
  const bounds = await center(board);
  const start = await center(note);
  for (const target of [
    { x: -400, y: start.y },
    { x: 3000, y: start.y },
    { x: start.x, y: -400 },
    { x: start.x, y: 3000 },
  ]) {
    const from = await center(note);
    await dragTo(page, from, target);
    const { box } = await center(note);
    expect(box.x).toBeGreaterThanOrEqual(bounds.box.x - 1);
    expect(box.y).toBeGreaterThanOrEqual(bounds.box.y - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.box.x + bounds.box.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(bounds.box.y + bounds.box.height + 1);
  }
});
