import {test,expect} from '@playwright/test';
async function open(page){await page.goto('/');await page.locator('.svelte-flow__node').filter({hasText:'Main Menu'}).first().click();await page.getByRole('button',{name:'Design mockup'}).click();await expect(page.locator('.mockup-canvas')).toBeVisible()}
async function add(page,type,label){await page.getByRole('button',{name:`Add ${type}`,exact:true}).click();await page.getByLabel('Component label').fill(label);await page.getByLabel('Component label').press('Tab')}
async function focusCanvas(page){await page.getByRole('application',{name:'Mockup canvas'}).focus()}
test('mockup shortcuts are isolated, duplicate and undo gestures atomically',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await open(page);await add(page,'text','Title');
 const initial=Number(await page.getByLabel('Component X',{exact:true}).inputValue());
 await focusCanvas(page);await page.keyboard.press('ArrowRight');await expect(page.getByLabel('Component X',{exact:true})).toHaveValue(String(initial+1));
 await page.keyboard.press('Control+d');await expect(page.locator('.mockup-element')).toHaveCount(2);
 await page.keyboard.press('Control+z');await expect(page.locator('.mockup-element')).toHaveCount(1);
 await page.keyboard.press('Control+Shift+z');await expect(page.locator('.mockup-element')).toHaveCount(2);
 await page.getByRole('button',{name:'Undo mockup',exact:true}).click();
 const box=await page.locator('.mockup-element').boundingBox();await page.mouse.move(box.x+20,box.y+15);await page.mouse.down();await page.mouse.move(box.x+100,box.y+65,{steps:8});await page.mouse.up();
 expect(Number(await page.getByLabel('Component X',{exact:true}).inputValue())).toBeGreaterThan(initial+1);
 await page.getByRole('button',{name:'Undo mockup',exact:true}).click();await expect(page.getByLabel('Component X',{exact:true})).toHaveValue(String(initial+1));
 await page.getByLabel('Component label').fill('Typing');await page.getByLabel('Component label').press('Backspace');await expect(page.locator('.mockup-element')).toHaveCount(1);
 await focusCanvas(page);await page.keyboard.press('Delete');await expect(page.locator('.mockup-element')).toHaveCount(0);
 await page.getByRole('button',{name:'Undo mockup',exact:true}).click();await expect(page.locator('.mockup-element')).toHaveCount(1);
 await page.getByRole('button',{name:'Close mockup designer'}).click();await expect(page.locator('.svelte-flow__node')).toHaveCount(15);expect(errors).toEqual([]);
});
test('multiselection aligns and distributes; layers rename lock hide and reorder',async({page})=>{
 await open(page);await add(page,'button','One');await add(page,'button','Two');await add(page,'button','Three');
 await page.getByLabel('Component X',{exact:true}).fill('700');await page.getByLabel('Component Y',{exact:true}).fill('200');await page.getByLabel('Component Y',{exact:true}).press('Tab');
 await page.getByRole('button',{name:'Select layer One',exact:true}).click();await page.getByRole('button',{name:'Select layer Two',exact:true}).click({modifiers:['Shift']});await page.getByRole('button',{name:'Select layer Three',exact:true}).click({modifiers:['Shift']});
 await page.getByLabel('Align components').selectOption('top');await page.getByLabel('Distribute components').selectOption('horizontal');
 const coords=await page.locator('.mockup-element').evaluateAll(items=>items.map(e=>({x:parseFloat(e.style.left),y:parseFloat(e.style.top),w:parseFloat(e.style.width)})).sort((a,b)=>a.x-b.x));expect(new Set(coords.map(e=>e.y)).size).toBe(1);expect(coords[1].x-coords[0].x-coords[0].w).toBe(coords[2].x-coords[1].x-coords[1].w);
 await page.getByRole('button',{name:'Select layer One',exact:true}).click();await page.getByRole('button',{name:'Rename layer',exact:true}).click();await page.getByLabel('Layer name',{exact:true}).fill('Primary action');await page.getByLabel('Layer name',{exact:true}).press('Enter');
 await page.getByRole('button',{name:'Lock layer Primary action',exact:true}).click();await expect(page.getByLabel('Component X',{exact:true})).toBeDisabled();const x=await page.getByLabel('Component X',{exact:true}).inputValue();await focusCanvas(page);await page.keyboard.press('Shift+ArrowRight');await expect(page.getByLabel('Component X',{exact:true})).toHaveValue(x);await page.keyboard.press('Delete');await expect(page.locator('.mockup-element')).toHaveCount(3);
 await page.getByRole('button',{name:'Hide layer Primary action',exact:true}).click();await expect(page.locator('.mockup-element')).toHaveCount(2);await page.getByRole('button',{name:'Show layer Primary action',exact:true}).click();await page.getByRole('button',{name:'Unlock layer Primary action',exact:true}).click();
 await page.getByRole('button',{name:'Move layer up',exact:true}).click();await expect(page.locator('.layer-name')).toHaveText(['▧Three','▧Primary action','▧Two']);
 await page.getByRole('group',{name:'Two layer',exact:true}).dragTo(page.getByRole('group',{name:'Three layer',exact:true}));await expect(page.locator('.layer-name')).toHaveText(['▧Two','▧Three','▧Primary action']);
});
test('compact workspaces fit narrower desktop and preserve device switching with panels collapsed',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await page.goto('/');await expect(page.getByRole('button',{name:'Add',exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/compact-flow-1280.png'});
 await page.locator('.svelte-flow__node').filter({hasText:'Main Menu'}).first().click();await page.getByRole('button',{name:'Design mockup'}).click();await add(page,'banner','Welcome');await add(page,'text','Your workspace');await expect.poll(()=>page.locator('.stage').evaluate(stage=>{const canvas=stage.querySelector('.mockup-canvas').getBoundingClientRect(),bounds=stage.getBoundingClientRect();return canvas.left>=bounds.left&&canvas.right<=bounds.right&&canvas.top>=bounds.top&&canvas.bottom<=bounds.bottom})).toBe(true);await page.screenshot({path:'test-results/compact-mockup-1280.png'});
 await page.getByRole('button',{name:'Toggle mockup layers panel'}).click();await page.getByRole('button',{name:'Toggle mockup properties panel'}).click();await page.getByRole('tab',{name:'Phone',exact:true}).click();await expect(page.locator('.mockup-element')).toHaveCount(0);await page.getByRole('tab',{name:'Desktop',exact:true}).click();await expect(page.locator('.mockup-element')).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/compact-mockup-focus.png'});
 await page.setViewportSize({width:1920,height:1080});await page.getByRole('button',{name:'Toggle mockup layers panel'}).click();await page.getByRole('button',{name:'Toggle mockup properties panel'}).click();await page.screenshot({path:'test-results/compact-mockup-1920.png'});
});
test('flow menus support keyboard dismissal, preserve selection and expose import; flow shortcuts work',async({page})=>{
 await page.goto('/');await page.locator('.svelte-flow__node').filter({hasText:'Main Menu'}).first().click();await page.getByRole('button',{name:'Add',exact:true}).click();await expect(page.getByLabel('View name')).toHaveValue('Main Menu');await page.keyboard.press('ArrowDown');await expect(page.getByRole('menuitem',{name:'＋ Decision',exact:true})).toBeFocused();await page.keyboard.press('Escape');await expect(page.getByRole('menu',{name:'Add items'})).toHaveCount(0);await expect(page.getByRole('button',{name:'Add',exact:true})).toBeFocused();
 await page.getByRole('button',{name:'File & review'}).click();const chooser=page.waitForEvent('filechooser');await page.getByRole('menuitem',{name:'Import JSON…'}).click();expect(await chooser).toBeTruthy();
 await page.getByRole('button',{name:'Add',exact:true}).click();await page.locator('.validity').click();await expect(page.getByRole('menu',{name:'Add items'})).toHaveCount(0);
 await page.keyboard.press('Control+d');await expect(page.getByLabel('View name')).toHaveValue('Main Menu copy');await expect(page.locator('.svelte-flow__node')).toHaveCount(16);
 await page.keyboard.press('Control+z');await expect(page.locator('.svelte-flow__node')).toHaveCount(15);await page.keyboard.press('Control+Shift+z');await expect(page.locator('.svelte-flow__node')).toHaveCount(16);
 await page.getByLabel('View name').fill('Text input');await page.getByLabel('View name').press('Delete');await expect(page.locator('.svelte-flow__node')).toHaveCount(16);
});
test('mockup session is one flow undo step and device undo retains independent layouts',async({page})=>{
 await open(page);await add(page,'text','Desktop item');await page.getByRole('tab',{name:'Phone',exact:true}).click();await add(page,'button','Phone item');await page.getByRole('button',{name:'Undo mockup',exact:true}).click();await expect(page.locator('.mockup-element')).toHaveCount(1); // undo label, keep insertion
 await page.getByRole('button',{name:'Undo mockup',exact:true}).click();await expect(page.locator('.mockup-element')).toHaveCount(0);
 await page.getByRole('tab',{name:'Desktop',exact:true}).click();await expect(page.locator('.mockup-element')).toHaveCount(1);await page.getByRole('button',{name:'Close mockup designer'}).click();
 await page.getByRole('button',{name:'Undo',exact:true}).click();await page.locator('.svelte-flow__node').filter({hasText:'Main Menu'}).first().click();await page.getByRole('button',{name:'Design mockup'}).click();await expect(page.locator('.mockup-element')).toHaveCount(0);
 await page.getByRole('button',{name:'Close mockup designer'}).click();await page.getByRole('button',{name:'Redo',exact:true}).click();await page.locator('.svelte-flow__node').filter({hasText:'Main Menu'}).first().click();await page.getByRole('button',{name:'Design mockup'}).click();await expect(page.locator('.mockup-element')).toHaveCount(1);
});
