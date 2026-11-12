import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { solutions, alternateSolutions } from './campaign-solutions.ts';
import { decodeSave, recordWin, saveKey } from '../src/progression.ts';

const bundled = 'file:///C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1111-570-0_26.1111.570.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const { chromium } = await import(process.env.SORTSHIFT_PLAYWRIGHT || 'playwright').catch(() => import(bundled));
const browser = await chromium.launch({ channel:'chrome', headless:true });
const url = process.env.SORTSHIFT_URL || 'http://127.0.0.1:4178/';
const errors = [], checks = [];
const dirs = ['↑','→','↓','←'];
const report = {url, checks, errors};
function watch(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
}
async function build(page, plan, touch = false) {
  const action = locator => touch ? locator.tap() : locator.click();
  let dir = dirs.indexOf(await page.locator('#direction').innerText());
  let selected;
  for (const [x,y,piece] of plan) {
    if (selected !== piece.type) {
      selected = piece.type;
      await action(page.locator(`[data-tool="${selected}"]`));
    }
    while (dir !== piece.dir) {
      await action(page.locator('#rotate'));
      dir = (dir+1)%4;
    }
    if (await page.locator('#padded').isVisible() && await page.locator('#padded').isChecked() !== Boolean(piece.padded)) {
      await action(page.locator('#padded'));
    }
    const tile = page.locator(`.hit-tile[data-x="${x}"][data-y="${y}"]`);
    await action(tile);
    assert.match(await tile.getAttribute('aria-label'), new RegExp(selected));
  }
}

try {
  const desktop = await browser.newPage({viewport:{width:1024,height:768}, reducedMotion:'reduce'});
  watch(desktop);
  await desktop.clock.install();
  await desktop.goto(url);
  await desktop.waitForSelector('.guide-target');
  for (const [width,height] of [[1024,768],[1280,720],[1440,900],[1920,1080]]) {
    await desktop.setViewportSize({width,height});
    assert.equal(await desktop.evaluate(() => document.documentElement.scrollWidth > innerWidth),false);
    assert.ok(await desktop.locator('#play').evaluate(button => button.getBoundingClientRect().bottom <= innerHeight));
  }
  await desktop.setViewportSize({width:1440,height:900});
  await desktop.screenshot({path:'screenshots/phase-e-first-shift.png'});
  await desktop.locator('#guide-action').focus();
  await desktop.keyboard.press('Enter');
  assert.equal(await desktop.locator(':focus').getAttribute('data-x'),'2');
  await desktop.keyboard.press('Enter');
  assert.match(await desktop.locator('#first-shift-guide p').innerText(), /east-facing conveyor/);
  await desktop.keyboard.press('Control+z');
  assert.match(await desktop.locator('#first-shift-guide p').innerText(), /east-facing sorter/);
  await desktop.keyboard.press('Control+y');
  await desktop.locator('#guide-dismiss').focus();
  await desktop.keyboard.press('Enter');
  assert.equal(await desktop.locator('#first-shift-guide').isVisible(),false);
  await desktop.keyboard.press('Enter');
  assert.equal(await desktop.locator('#mode-label').innerText(),'Shift live');
  assert.equal(await desktop.locator('#scene').evaluate(scene => scene.classList.contains('is-paused')),true);
  await desktop.keyboard.press('Enter');
  assert.equal(await desktop.locator('#mode-label').innerText(),'Shift paused');
  const paused = await desktop.locator('#shift-time').innerText();
  await desktop.clock.fastForward(5000);
  assert.equal(await desktop.locator('#shift-time').innerText(),paused);
  await desktop.locator('#sound').click();
  assert.equal(await desktop.locator('#sound').getAttribute('aria-pressed'),'true');
  await desktop.locator('#sound').click();
  assert.equal(await desktop.locator('#sound').getAttribute('aria-pressed'),'false');
  checks.push('Four desktop viewports fit. Keyboard guide, undo/redo, pause, reduced motion and audio toggle passed.');
  await desktop.close();

  const mobile = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  watch(mobile);
  await mobile.clock.install();
  await mobile.goto(url);
  await mobile.waitForSelector('.guide-target');
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth),false);
  const tileBox = await mobile.locator('.guide-target').boundingBox();
  assert.ok(tileBox.width > 37 && tileBox.height > 32);
  await mobile.screenshot({path:'screenshots/phase-e-touch-guide.png'});
  await mobile.locator('#guide-action').tap();
  await mobile.locator('.guide-target').tap();
  await mobile.locator('#guide-action').tap();
  await mobile.locator('.guide-target').tap();
  await mobile.locator('#rotate').tap();
  await mobile.locator('.guide-target').tap();
  assert.match(await mobile.locator('#first-shift-guide p').innerText(),/Clock in/);
  await build(mobile,solutions[0].filter(([x,y]) => !['2,1','3,1','2,2'].includes(x+','+y)),true);
  await mobile.locator('#play').tap();
  await mobile.clock.fastForward(6500);
  await mobile.locator('#play').tap();
  assert.equal(await mobile.locator('#mode-label').innerText(),'Shift paused');
  assert.ok(await mobile.locator('#motion use').count() > 0);
  await mobile.locator('#play').tap();
  await mobile.clock.fastForward(45000);
  assert.equal(await mobile.locator('#mode-label').innerText(),'Contract fulfilled');
  assert.equal(await mobile.locator('#count-0').innerText(),'10 / 10');
  assert.equal(await mobile.locator('#count-1').innerText(),'10 / 10');
  assert.equal(await mobile.locator('#goal-results [data-passed=true]').count(),2);
  await mobile.screenshot({path:'screenshots/phase-e-touch-clear.png',fullPage:true});
  checks.push('Emulated phone touch input completed Level 1 from guide through rotation, placement, pause, resume, and both contracts.');
  await mobile.close();

  const campaignRun = JSON.parse(await readFile('screenshots/phase-e-browser-checks.json','utf8'));
  assert.equal(campaignRun.clears.length,10);
  const save = decodeSave(null);
  for (const [index,clear] of campaignRun.clears.entries()) {
    recordWin(save,index,{time:clear.time,pieces:solutions[index].length,rejected:0,padded:index === 7 ? 2 : 0});
  }

  const perf = await browser.newPage({viewport:{width:1366,height:768}});
  watch(perf);
  await perf.addInitScript(({key,value}) => localStorage.setItem(key,value),{key:saveKey,value:JSON.stringify(save)});
  await perf.goto(url);
  await perf.waitForSelector('.hit-tile');
  assert.equal(await perf.locator('#level-title').innerText(),'Master of Machinery');
  await build(perf,solutions[9]);
  await perf.locator('#play').click();
  await perf.waitForTimeout(4700);
  const intervals = await perf.evaluate(() => new Promise(resolve => {
    const samples = [];
    const start = performance.now();
    let previous;
    const tick = now => {
      if (previous !== undefined) samples.push(now - previous);
      previous = now;
      if (now - start >= 3000) resolve(samples);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
  await perf.locator('#play').click();
  const sorted = intervals.toSorted((a,b) => a-b);
  const ms = value => Number(value.toFixed(2));
  report.performance = {browser:browser.version(), viewport:'1366×768', sampleMs:ms(intervals.reduce((a,b)=>a+b,0)),
    intervals:intervals.length, medianMs:ms(sorted[Math.floor(sorted.length*.5)]),
    p95Ms:ms(sorted[Math.floor(sorted.length*.95)]), maxMs:ms(sorted.at(-1)), over33Ms:intervals.filter(value=>value>33.4).length};
  await perf.screenshot({path:'screenshots/phase-e-active-factory.png'});
  checks.push('Sampled real animation-frame intervals during active Level 10 cargo movement.');
  await perf.clock.install();
  await perf.locator('#campaign-open').click();
  await perf.locator('[data-level="4"]').click();
  await build(perf,alternateSolutions[4]);
  await perf.locator('#play').click();
  await perf.clock.fastForward(30000);
  assert.equal(await perf.locator('#mode-label').innerText(),'Contract fulfilled');
  assert.match(await perf.locator('#goal-results').innerText(),/Missed: Pieces · 14 \/ 13/);
  assert.match(await perf.locator('#goal-results').innerText(),/Met: Time/);
  await perf.screenshot({path:'screenshots/phase-e-goal-feedback.png'});
  checks.push('Rush Hour alternate cleared in time and explicitly missed only the footprint goal.');
  assert.deepEqual(errors,[]);
} finally {
  await writeFile('screenshots/phase-e-qa.json',JSON.stringify(report,null,2));
  await browser.close();
}
console.log(JSON.stringify(report,null,2));
