import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const bundled = 'file:///C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1111-570-0_26.1111.570.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const { chromium } = await import(process.env.SORTSHIFT_PLAYWRIGHT || 'playwright').catch(() => import(bundled));
const url = process.env.SORTSHIFT_URL || 'http://127.0.0.1:4178/';
const browser = await chromium.launch({channel:'chrome', headless:true});
const page = await browser.newPage({viewport:{width:1440,height:1000}});
const errors = [];
const checks = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });

try {
  await page.clock.install();
  await page.goto(url);
  await page.waitForSelector('.hit-tile');
  assert.equal(await page.locator('.hit-tile').count(), 64);
  const tile = (x,y) => page.locator(`.hit-tile[data-x="${x}"][data-y="${y}"]`);
  const select = name => page.locator(`[data-tool="${name}"]`).click();
  const label = () => page.locator('#mode-label').innerText();
  const text = id => page.locator('#' + id).innerText();

  await select('belt');
  await tile(1,1).click();
  assert.match(await text('toast'), /Fixed equipment/);
  await tile(0,0).click();
  assert.match(await tile(0,0).getAttribute('aria-label'), /belt/);
  await page.locator('#undo').click();
  assert.match(await tile(0,0).getAttribute('aria-label'), /empty/);
  await page.locator('#redo').click();
  assert.match(await tile(0,0).getAttribute('aria-label'), /belt/);
  await select('erase');
  await tile(0,0).click();
  assert.match(await tile(0,0).getAttribute('aria-label'), /empty/);
  checks.push('Placement, protected equipment, removal, undo, redo');

  await page.locator('#play').click();
  await page.clock.runFor(500);
  assert.match(await text('line-status'), /intake waiting/);
  await page.locator('#play').click();
  const pausedTime = await text('shift-time');
  await page.clock.fastForward(5000);
  assert.equal(await text('shift-time'), pausedTime);
  assert.equal(await label(), 'Shift paused');
  await page.locator('#play').click();
  await page.clock.fastForward(60000);
  assert.equal(await label(), 'Shift failed');
  await page.locator('#play').click();
  assert.equal(await text('shift-time'), '1:00');
  assert.equal(await label(), 'Pre-shift planning');
  checks.push('Blocked warning, pause, resume, timeout and retry');

  await select('sorter');
  await tile(2,1).click();
  await page.locator('#sorter-filter').selectOption('color');
  await page.locator('#sorter-filter').selectOption('both');
  await select('belt');
  for (const x of [3,4,5]) await tile(x,1).click();
  await page.keyboard.press('r');
  await tile(2,2).click();
  await tile(2,5).click();
  await select('sprayer');
  await tile(2,3).click();
  await select('stamper');
  await tile(2,4).click();
  await select('belt');
  for (let n=0;n<3;n++) await page.keyboard.press('r');
  for (const x of [2,3,4,5]) await tile(x,6).click();
  await select('inspect');
  await tile(2,1).click();
  await page.locator('#play').click();
  await page.clock.fastForward(20000);
  await page.clock.runFor(1100);
  assert.equal(await label(), 'Shift live');
  assert.notEqual(await text('count-0'), '0 / 10');
  assert.notEqual(await text('count-1'), '0 / 10');
  assert.ok(await page.locator('#motion use').count() > 0);
  await page.locator('#play').click();

  for (const [width,height] of [[1440,1000],[1366,768],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.clock.runFor(100);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await page.locator('#play').evaluate(button => button.getBoundingClientRect().bottom <= innerHeight), true);
    await page.screenshot({path:`screenshots/phase-c-${width}x${height}.png`, fullPage:true});
    checks.push(`Live cargo screenshot and viewport fit at ${width}×${height}`);
  }

  await page.locator('#play').click();
  await page.clock.fastForward(23000);
  assert.equal(await label(), 'Contract fulfilled');
  assert.equal(await text('count-0'), '10 / 10');
  assert.equal(await text('count-1'), '10 / 10');
  assert.equal(await text('rejected'), 'Rejected: 0');
  await page.screenshot({path:'screenshots/phase-c-victory.png',fullPage:true});
  await page.locator('#play').click();
  assert.match(await tile(2,3).getAttribute('aria-label'), /sprayer/);
  assert.equal(await text('count-0'), '0 / 10');
  await page.locator('#reset').click();
  assert.match(await tile(2,3).getAttribute('aria-label'), /empty/);
  await page.locator('#undo').click();
  assert.match(await tile(2,3).getAttribute('aria-label'), /sprayer/);
  checks.push('Built a working route with both processors, won 10 + 10, retried and reset');
  assert.deepEqual(errors, []);
} finally {
  await writeFile('screenshots/phase-c-browser-checks.json', JSON.stringify({url,errors,checks},null,2));
  await browser.close();
}
console.log(checks.join('\n'));

