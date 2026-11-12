import { chromium } from 'file:///C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1111-570-0_26.1111.570.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5178/');await page.waitForSelector('.hit-tile');await page.waitForTimeout(400);
await page.screenshot({path:'screenshots/desktop-1440.png',fullPage:true});
const checks=[];
for(const [width,height] of [[1440,1000],[1366,768],[1024,768],[768,1024],[390,844]]){
 await page.setViewportSize({width,height});
 await page.waitForTimeout(150);
 const metrics=await page.evaluate(()=>{const r=document.querySelector('#scene').getBoundingClientRect(), f=document.querySelector('.factory').getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,scene:{x:r.x,y:r.y,width:r.width,height:r.height},floorInsidePanel:r.left>=f.left&&r.right<=f.right,controlsInViewport:document.querySelector('.tool-dock').getBoundingClientRect().bottom<=innerHeight,verticalOverflow:document.documentElement.scrollHeight>innerHeight};});
 checks.push({width,height,...metrics});
 await page.screenshot({path:`screenshots/layout-${width}x${height}.png`,fullPage:true});
}
await page.setViewportSize({width:1440,height:1000});
await page.locator('#play').click();
const before=await page.locator('#motion').innerHTML();await page.waitForTimeout(150);if(before!==await page.locator('#motion').innerHTML())throw Error('Pause did not freeze packages');checks.push({pause:true});
await page.getByRole('button',{name:'Grid on',exact:false}).click();if(!await page.locator('#scene').evaluate(e=>e.classList.contains('grid-hidden')))throw Error('Grid toggle failed');
await page.getByRole('button',{name:'Grid off',exact:false}).click();
await page.locator('[data-tool="belt"]').click();await page.locator('.hit-tile[data-x="4"][data-y="5"]').click();
if(!/belt/.test(await page.locator('.hit-tile[data-x="4"][data-y="5"]').getAttribute('aria-label')))throw Error('Placement failed');
await page.keyboard.press('r');await page.locator('.hit-tile[data-x="5"][data-y="5"]').click();
if(await page.locator('#direction').innerText()!=='↓')throw Error('Rotation failed');
await page.locator('[data-tool="erase"]').click();await page.locator('.hit-tile[data-x="4"][data-y="5"]').click();
if(!/empty/.test(await page.locator('.hit-tile[data-x="4"][data-y="5"]').getAttribute('aria-label')))throw Error('Erase failed');
await page.locator('.hit-tile[data-x="6"][data-y="1"]').click();if(!/dock-a/.test(await page.locator('.hit-tile[data-x="6"][data-y="1"]').getAttribute('aria-label')))throw Error('Protected dock removed');
await page.locator('#play').click();if(await page.locator('#mode-label').innerText()!=='Layout editing')throw Error('Edited layout runs misleading preview');
await page.locator('#reset').click();await page.locator('#play').click();
await page.locator('[data-tool="inspect"]').click();await page.locator('.hit-tile[data-x="6"][data-y="6"]').click();if(await page.locator('#inspect-title').innerText()!=='Delivery Dock B')throw Error('Inspector failed');
await page.locator('#help').click();if(!await page.locator('#help-dialog').isVisible())throw Error('Help missing');await page.locator('#got-it').click();
await page.locator('#speed').click();if(await page.locator('#speed').innerText()!=='2×')throw Error('Speed failed');
checks.push({placement:true,rotation:true,removal:true,protectedEquipment:true,editedPreviewGuard:true,reset:true,inspector:true,help:true,speed:true});
await page.locator('#reset').click();await page.locator('[data-tool="inspect"]').click();await page.waitForTimeout(2800);await page.screenshot({path:'screenshots/desktop-1440.png',fullPage:true});
// Keyboard editing follows the same tile actions as pointer input.
await page.locator('#play').click();
await page.locator('[data-tool="belt"]').click();
await page.locator('.hit-tile[data-x="0"][data-y="0"]').focus();
await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
if(!/belt/.test(await page.locator('.hit-tile[data-x="1"][data-y="0"]').getAttribute('aria-label')))throw Error('Keyboard tile edit failed');
const reduced=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
const rp=await reduced.newPage();await rp.goto('http://127.0.0.1:5178/');await rp.waitForSelector('.hit-tile');
if(await rp.locator('#mode-label').innerText()!=='Preview paused')throw Error('Reduced-motion preference ignored');
const motionBefore=await rp.locator('#motion').innerHTML();await rp.waitForTimeout(150);
if(motionBefore!==await rp.locator('#motion').innerHTML())throw Error('Reduced motion package loop runs');
await reduced.close();
const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const tp=await touch.newPage();await tp.goto('http://127.0.0.1:5178/');await tp.waitForSelector('.hit-tile');
await tp.locator('[data-tool="belt"]').tap();await tp.locator('.hit-tile[data-x="0"][data-y="0"]').tap();
if(!/belt/.test(await tp.locator('.hit-tile[data-x="0"][data-y="0"]').getAttribute('aria-label')))throw Error('Touch placement failed');
await touch.close();checks.push({keyboardTileEditing:true,reducedMotion:true,touchPlacement:true});
await fs.writeFile('screenshots/browser-checks.json',JSON.stringify({errors,checks},null,2));console.log(JSON.stringify({errors,checks},null,2));
await browser.close();
if(errors.length||checks.some(x=>x.overflow||x.floorInsidePanel===false||(x.width>800&&(!x.controlsInViewport||x.verticalOverflow))))process.exitCode=1;



