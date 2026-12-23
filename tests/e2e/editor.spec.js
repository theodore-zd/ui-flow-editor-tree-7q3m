import { expect, test } from '@playwright/test';

const node = (page, label) => page.locator('.svelte-flow__node').filter({ hasText: label }).first();
const card = (page, label) => page.locator('.card').filter({ hasText: label }).first();
let pageErrors = [];
const exportFlow = async (page) => { const download = page.waitForEvent('download'); await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Export JSON' }).click(); const artifact = await download; const stream = await artifact.createReadStream(); let text=''; for await (const chunk of stream) text += chunk; return JSON.parse(text); };

test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('UI Flow Editor');
  await expect(page.locator('.svelte-flow__node')).toHaveCount(15); // 15 view nodes; variables are detached records
});

test.afterEach(async ({ page }) => { expect(pageErrors).toEqual([]); });

test('renders the flow with a collapsed navigator and transitions', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Toggle state navigator' })).toBeVisible();
  await expect(page.locator('.navigator')).toHaveCount(0);
  await expect(card(page, 'Loading')).toBeVisible();
  await page.screenshot({ path: 'test-results/editor-initial.png', fullPage: true });
  await expect(page.locator('.svelte-flow__edge')).toHaveCount(28); // Navigation transitions only
});

test('navigator searches and opens editable view inspector', async ({ page }) => {
  await page.getByRole('button', { name: 'Toggle state navigator' }).click();
  await page.getByPlaceholder('Find a state…').fill('Main Menu');
  await expect(page.locator('.navigator .row')).toHaveCount(1);
  await page.locator('.navigator .row').click();
  await expect(page.locator('.inspector-head b')).toHaveText('View');
  await page.getByLabel('View name').fill('Main Menu QA');
  await page.getByLabel('Type').selectOption('overlay');
  await page.getByLabel('Status').selectOption('proposed');
  await page.getByLabel('Group').fill('menus');
  await page.getByLabel('Description').fill('Editable view description');
  await page.getByLabel('State notes').fill('Visited from the test suite');
  await page.getByLabel('Tags').fill('menu, shared');
  await page.getByRole('spinbutton', { name: 'X' }).fill('840');
  await page.getByRole('spinbutton', { name: 'Y' }).fill('310');
  await page.getByLabel('Entry state').check();
  await expect(page.locator('.validity')).toContainText('Unsaved changes');
  await expect(page.getByLabel('View name')).toHaveValue('Main Menu QA');
  await expect(page.getByLabel('Description')).toHaveValue('Editable view description');
  await expect(page.getByLabel('State notes')).toHaveValue('Visited from the test suite');
  await expect(page.getByLabel('Tags')).toHaveValue('menu, shared');
  await expect(page.getByLabel('Entry state')).toBeChecked();
});

test('right-click view offers editing and adding, and undo/redo work', async ({ page }) => {
  await node(page, 'Loading').click({ button: 'right' });
  await page.getByRole('menuitem', { name: '＋ Add view' }).click();
  await expect(page.getByLabel('View name')).toHaveValue('New state');
  await expect(page.locator('button[title="Undo"]')).toBeEnabled();
  await page.locator('button[title="Undo"]').click();
  await expect(page.locator('.validity')).toHaveText('Undone');
  expect((await exportFlow(page)).states.some((state) => state.label === 'New state')).toBe(false);
  await expect(card(page, 'New state')).toHaveCount(0);
  await expect(page.locator('button[title="Redo"]')).toBeEnabled();
  await page.locator('button[title="Redo"]').click();
  await expect(page.locator('.validity')).toHaveText('Redone');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Export JSON' }).click();
  const artifact = await download;
  const exported = JSON.parse(await artifact.createReadStream().then(async (stream) => {
    let content = '';
    for await (const chunk of stream) content += chunk;
    return content;
  }));
  expect(exported.states.some((state) => state.label === 'New state')).toBe(true);
  await expect(card(page, 'New state')).toBeVisible();
});

test('right-click canvas creates a view at the clicked canvas position', async ({ page }) => {
  const canvas = page.locator('.svelte-flow__pane');
  await canvas.click({ button: 'right', position: { x: 40, y: 40 } });
  await page.getByRole('menuitem', { name: '＋ Add view' }).click();
  await expect(page.getByLabel('View name')).toHaveValue('New state');
  await expect(page.locator('.validity')).toContainText('Unsaved changes');
});

test('decision, start and end nodes render as flowchart shapes and remain unconnected until routed', async ({ page }) => {
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('menuitem', { name: '＋ Decision' }).click();
  await page.getByLabel('View name').fill('Authenticated?');
  await expect(card(page, 'Authenticated?')).toHaveClass(/decision-node/);
  await expect(page.getByLabel('Flowchart node')).toHaveValue('decision');
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('menuitem', { name: '＋ Start' }).click();
  await page.getByLabel('View name').fill('Session entry');
  await expect(card(page, 'Session entry')).toHaveClass(/start-node/);
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('menuitem', { name: '＋ End' }).click();
  await page.getByLabel('View name').fill('Complete');
  await expect(card(page, 'Complete')).toHaveClass(/end-node/);
  const flow = await exportFlow(page);
  expect(flow.states.find(state => state.label === 'Authenticated?').nodeType).toBe('decision');
  expect(flow.states.find(state => state.label === 'Session entry').nodeType).toBe('start');
  expect(flow.states.find(state => state.label === 'Session entry').entry).toBe(true);
  expect(flow.states.find(state => state.label === 'Complete').nodeType).toBe('end');
  expect(flow.transitions.length).toBe(28);
});

test('transition inspector edits all transition fields and deletes the transition', async ({ page }) => {
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('menuitem', { name: '＋ Transition' }).click();
  await expect(page.getByText('Transition', { exact: true })).toBeVisible();
  await page.getByLabel('Trigger / label').fill('Test route');
  await page.locator('.inspector select').nth(0).selectOption('loading');
  await page.locator('.inspector select').nth(1).selectOption('login');
  await page.getByLabel('Status').selectOption('proposed');
  await page.getByLabel('Route layer').selectOption('secondary');
  await page.getByLabel('Notes').fill('Return route note');
  await expect(page.getByLabel('Trigger / label')).toHaveValue('Test route');
  await expect(page.getByLabel('Notes')).toHaveValue('Return route note');
  await page.getByRole('button', { name: 'Delete transition' }).click();
  await expect(page.getByText('Transition', { exact: true })).toHaveCount(0);
});

test('right-click transition supports edit and delete', async ({ page }) => {
  const edge = page.locator('.svelte-flow__edge[data-id="loading-main-menu"]');
  const point = await edge.locator('.svelte-flow__edge-path').evaluate((path) => {
    const local = path.getPointAtLength(path.getTotalLength() / 2);
    const screen = new DOMPoint(local.x, local.y).matrixTransform(path.getScreenCTM());
    return { x: screen.x, y: screen.y };
  });
  await page.mouse.click(point.x, point.y, { button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit transition' }).click();
  await expect(page.getByText('Transition', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete transition' }).click();
  await expect(page.locator('.svelte-flow__edge')).toHaveCount(27);
});

test('detached variables can be created and attached to a view', async ({ page }) => {
  await page.getByRole('button', { name: /Variables/ }).click();
  await page.getByRole('button', { name: '＋ Variable' }).click();
  await page.getByRole('textbox', { name: 'Variable' }).fill('Session ready');
  await page.getByRole('button', { name: '×' }).click();
  await node(page, 'Loading').click();
  await page.locator('.inspector label.check').filter({ hasText: 'Session ready' }).locator('input').check();
  await expect(card(page, 'Session ready')).toBeVisible();
  const edge = page.locator('.svelte-flow__edge[data-id="loading-login"]');
  const point = await edge.locator('.svelte-flow__edge-path').evaluate((path) => { const local = path.getPointAtLength(path.getTotalLength() / 2); const screen = new DOMPoint(local.x, local.y).matrixTransform(path.getScreenCTM()); return { x: screen.x, y: screen.y }; });
  await page.mouse.click(point.x, point.y);
  await expect(page.locator('.inspector-head b')).toHaveText('Transition');
  await page.locator('.inspector label.check').filter({ hasText: 'Session ready' }).locator('input').check();
  await expect(page.locator('.svelte-flow__edge-label')).toContainText('Session ready');
  const exported = await exportFlow(page);
  expect(exported.transitions.find(t => t.id === 'loading-login').variableIds).toContain(exported.variables.find(v => v.label === 'Session ready').id);
  expect(exported.variables.some(v => v.label === 'Session ready')).toBe(true);
});

test('screen mockup designer adds, edits, drags, resizes and persists wireframe components', async ({ page }) => {
  await node(page, 'Main Menu').click();
  await page.getByRole('button', { name: 'Design mockup' }).click();
  await expect(page.locator('.mockup-canvas')).toBeVisible();
  await expect(page.locator('.mockup-canvas')).toHaveAttribute('data-width', '1440');
  await page.getByRole('button', { name: 'Add text' }).click();
  const component = page.locator('.mockup-element').last();
  await component.click();
  await page.getByLabel('Component label').fill('Welcome');
  const originalX = Number(await page.getByLabel('Component X').inputValue());
  const box = await component.boundingBox();
  if (!box) throw new Error('Mockup component is not visible');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 30, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Number(await page.getByLabel('Component X').inputValue())).toBeGreaterThan(originalX);
  const originalWidth = Number(await page.getByLabel('Component width').inputValue());
  const resize = component.getByRole('button', { name: 'Resize component' });
  const resizeBox = await resize.boundingBox();
  if (!resizeBox) throw new Error('Mockup resize handle is not visible');
  await page.mouse.move(resizeBox.x + resizeBox.width / 2, resizeBox.y + resizeBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(resizeBox.x + resizeBox.width / 2 + 35, resizeBox.y + resizeBox.height / 2 + 20, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Number(await page.getByLabel('Component width').inputValue())).toBeGreaterThan(originalWidth);
  await page.getByRole('button', { name: 'Add button' }).click();
  await page.locator('.mockup-element').last().click();
  await page.getByLabel('Component label').fill('Continue');
  await expect(page.locator('.mockup-canvas .mockup-element')).toHaveCount(2);
  const componentBoxes = await page.locator('.mockup-canvas .mockup-element').evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    const canvas = element.parentElement.getBoundingClientRect();
    return { x: box.x - canvas.x, y: box.y - canvas.y, width: box.width, height: box.height };
  }));
  expect(componentBoxes[0].x + componentBoxes[0].width <= componentBoxes[1].x || componentBoxes[1].x + componentBoxes[1].width <= componentBoxes[0].x || componentBoxes[0].y + componentBoxes[0].height <= componentBoxes[1].y || componentBoxes[1].y + componentBoxes[1].height <= componentBoxes[0].y).toBe(true);
  await page.screenshot({ path: 'test-results/screen-mockup.png', fullPage: true });
  await page.getByRole('button', { name: 'Delete component' }).click();
  await expect(page.locator('.mockup-canvas .mockup-element')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close mockup designer' }).click();
  const flow = await exportFlow(page);
  const mockup = flow.states.find((state) => state.id === 'main-menu').mockup;
  expect(mockup.desktop.width).toBe(1440);
  expect(mockup.desktop.height).toBe(900);
  expect(mockup.desktop.elements.map((element) => element.label)).toEqual(['Welcome']);
  await node(page, 'Main Menu').click();
  await page.getByRole('button', { name: 'Design mockup' }).click();
  await expect(page.locator('.mockup-element')).toHaveCount(1);
});

test('flow settings, baseline diff, Mermaid preview, JSON export and import work', async ({ page }) => {
  await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Flow settings' }).click();
  await page.getByLabel('Title').fill('Test Flow');
  await page.getByLabel('Based on').fill('base-flow-v1');
  await expect(page.getByLabel('Title')).toHaveValue('Test Flow');
  await expect(page.getByLabel('Based on')).toHaveValue('base-flow-v1');
  await page.getByRole('button', { name: '×' }).last().click();

  await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Compare baseline' }).click();
  await expect(page.getByText('Changed flow title: Test Flow')).toBeVisible();
  await expect(page.getByText('Changed state: Loading')).toHaveCount(0);

  await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Preview Mermaid' }).click();
  await expect(page.locator('pre')).toContainText('flowchart LR');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'File & review' }).click();
  await page.getByRole('menuitem', { name: 'Export JSON' }).click();
  const artifact = await download;
  expect(artifact.suggestedFilename()).toBe('flow.json');
  const exported = JSON.parse(await artifact.createReadStream().then(async (stream) => {
    let content = '';
    for await (const chunk of stream) content += chunk;
    return content;
  }));
  expect(exported.title).toBe('Test Flow');

  await page.locator('input[type="file"]').setInputFiles({
    name: 'roundtrip.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported))
  });
  await expect(page.locator('header .title')).toContainText('Test Flow');
  await expect(page.locator('.validity')).toContainText('Imported as working copy');

  await page.locator('input[type="file"]').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{invalid') });
  await expect(page.locator('.validity')).toContainText('Import failed');
});

test('manual dragging saves node position and path hover highlights related routes', async ({ page }) => {
  const loading = node(page, 'Loading');
  const original = (await exportFlow(page)).states.find((state) => state.id === 'loading');
  await loading.hover();
  await expect(loading.locator('.card')).toHaveClass(/focused/);
  await expect(node(page, 'Renderer').locator('.card')).toHaveClass(/dimmed/);
  const box = await loading.boundingBox();
  if (!box) throw new Error('Loading node is not in the viewport');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2 + 60, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('.validity')).toContainText('Unsaved changes');
  const moved = (await exportFlow(page)).states.find((state) => state.id === 'loading');
  expect(moved.position).not.toEqual(original.position);
});

test('clicking a transition selects it and highlights its route', async ({ page }) => {
  const edge = page.locator('.svelte-flow__edge[data-id="loading-main-menu"]');
  const point = await edge.locator('.svelte-flow__edge-path').evaluate((path) => {
    const local = path.getPointAtLength(path.getTotalLength() / 2);
    const screen = new DOMPoint(local.x, local.y).matrixTransform(path.getScreenCTM());
    return { x: screen.x, y: screen.y };
  });
  await page.mouse.click(point.x, point.y);
  await expect(page.getByText('Transition', { exact: true })).toBeVisible();
  await expect(edge).toHaveClass(/selected/);
  await expect(page.locator('.svelte-flow__edge[data-id="loading-login"] .svelte-flow__edge-path')).toHaveAttribute('style', /opacity:\s*0\.13/);
});

test('deleting a view confirms and removes connected transitions', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  const view = node(page, 'Session Recovery');
  await view.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Delete view' }).click();
  await expect(card(page, 'Session Recovery')).toHaveCount(0);
  await expect(page.locator('.svelte-flow__node')).toHaveCount(14);
  await expect(page.locator('.svelte-flow__edge')).toHaveCount(25);
});

test('return route toggle and auto-layout preserve visible graph nodes', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'Return routes on' });
  const edgeCount = await page.locator('.svelte-flow__edge').count();
  await toggle.click();
  await expect(page.getByRole('button', { name: 'Return routes off' })).toBeVisible();
  await expect.poll(() => page.locator('.svelte-flow__edge').count()).toBeLessThan(edgeCount);
  await page.getByRole('button', { name: 'Auto layout' }).click();
  await expect(page.locator('.validity')).toContainText('Auto-layout complete');
  await expect(page.locator('.svelte-flow__node')).toHaveCount(15);
});


 test('mockup workspace has independent device designs and editable layers', async ({page}) => {
  await node(page, 'Main Menu').click();
  await page.getByRole('button', {name:'Design mockup'}).click();
  await expect(page.getByRole('heading', {name:'Mockup designer'})).toBeVisible();
  await page.getByRole('button', {name:'Add banner', exact:true}).click();
  await page.getByLabel('Component label').fill('Desktop banner');
  await page.getByRole('button', {name:'Add text', exact:true}).click();
  await page.getByRole('button', {name:'Move layer down'}).click();
  await page.getByRole('button', {name:'Select layer Desktop banner'}).click();
  await page.getByRole('button', {name:'Hide layer Desktop banner'}).click();
  await expect(page.locator('.mockup-element')).toHaveCount(1);
  await page.getByRole('button', {name:'Show layer Desktop banner'}).click();
  await expect(page.locator('.mockup-element')).toHaveCount(2);
  await page.getByRole('tab', {name:'Phone'}).click();
  await expect(page.locator('.mockup-canvas')).toHaveAttribute('data-width','390');
  await expect(page.locator('.mockup-element')).toHaveCount(0);
  await page.getByRole('button', {name:'Add button',exact:true}).click();
  await page.getByLabel('Component label').fill('Phone action');
  await page.getByRole('tab', {name:'Desktop'}).click();
  await expect(page.locator('.mockup-element')).toHaveCount(2);
  await page.screenshot({path:'test-results/mockup-desktop.png',fullPage:true});
  await page.getByRole('button', {name:'Close mockup designer'}).click();
  const flow = await exportFlow(page);
  const mockup = flow.states.find(s=>s.id==='main-menu').mockup;
  expect(mockup.desktop.elements.map(e=>e.label)).toEqual(['Text','Desktop banner']);
  expect(mockup.phone.elements[0].label).toBe('Phone action');
 });
