import { expect, test } from '@playwright/test';

const node = (page, id) => page.locator(`.svelte-flow__node[data-id="${id}"]`);
const exportFlow = async (page) => { const download=page.waitForEvent('download'); await page.getByRole('button',{name:'File & review'}).click(); await page.getByRole('menuitem',{name:'Export JSON'}).click(); const artifact=await download; const stream=await artifact.createReadStream(); let text=''; for await(const chunk of stream) text+=chunk; return JSON.parse(text); };
const readExport = async (page) => {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Export JSON' }).click();
  const artifact = await download;
  const stream = await artifact.createReadStream();
  let text = '';
  for await (const chunk of stream) text += chunk;
  return JSON.parse(text);
};

let pageErrors = [];
test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
});
test.afterEach(async () => expect(pageErrors).toEqual([]));

test('dragging between view handles creates a real transition', async ({ page }) => {
  await page.goto('/');
  const source = node(page, 'loading').locator('.svelte-flow__handle[data-handleid^="out-"]').first();
  const target = node(page, 'character-create').locator('.svelte-flow__handle[data-handleid^="in-"]').first();
  await expect(source).toBeVisible();
  await expect(target).toBeVisible();
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  expect(sourceBox).not.toBeNull();
  expect(targetBox).not.toBeNull();
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 16 });
  await page.mouse.up();
  await expect(page.getByLabel('Trigger / label')).toHaveValue('Trigger');
  const flow = await readExport(page);
  expect(flow.transitions.some((transition) => transition.from === 'loading' && transition.to === 'character-create')).toBe(true);
});

test('clicking a view highlights its path', async ({ page }) => {
  await page.goto('/');
  await node(page, 'loading').click();
  await expect(node(page, 'loading').locator('.card')).toHaveClass(/focused/);
  await expect(node(page, 'renderer').locator('.card')).toHaveClass(/dimmed/);
});

test('Escape closes variable management and detached variable edits persist', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Variables/ }).click();
  await expect(page.locator('.inspector-head b')).toHaveText('Variables');
  await page.getByRole('button', { name: '×' }).last().click();
  await expect(page.locator('.inspector')).toHaveCount(0);
  await page.getByRole('button', { name: /Variables/ }).click();
  await page.getByRole('button', { name: /Session check pending/ }).click();
  await expect(page.locator('.inspector-head b')).toHaveText('Variable');
  await page.getByRole('textbox', { name: 'Variable' }).fill('Session check active');
  expect((await exportFlow(page)).variables.some(v => v.label === 'Session check active')).toBe(true);
});

test('Mermaid export downloads the rendered flow source', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Preview Mermaid' }).click();
  await expect(page.locator('pre')).toContainText('flowchart LR');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export Mermaid' }).click();
  const artifact = await download;
  expect(artifact.suggestedFilename()).toBe('flow.mmd');
  const stream = await artifact.createReadStream();
  let text = '';
  for await (const chunk of stream) text += chunk;
  expect(text).toContain('flowchart LR');
  expect(text).toContain('Loading');
});
