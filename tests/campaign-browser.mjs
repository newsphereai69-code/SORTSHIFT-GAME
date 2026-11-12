import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { solutions, parallelPaint } from './campaign-solutions.ts';

const bundled = 'file:///C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1111-570-0_26.1111.570.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const { chromium } = await import(process.env.SORTSHIFT_PLAYWRIGHT || 'playwright').catch(() => import(bundled));
const url = process.env.SORTSHIFT_URL || 'http://127.0.0.1:4178/';
const browser = await chromium.launch({ channel:'chrome', headless:true });
const page = await browser.newPage({ viewport:{width:1440,height:1000} });
const errors = [], clears = [], checks = [];
const prefix = process.env.SORTSHIFT_CAPTURE_PREFIX || 'phase-d';
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
const $ = selector => page.locator(selector);
const text = selector => $(selector).innerText();
const screenshotsName = () => 'screenshots/' + prefix + '-browser-checks.json';
const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('sortshift.campaign.v1')));
const screenshot = name => page.screenshot({path:`screenshots/${prefix}-${name}.png`,fullPage:true});
const directions = ['↑','→','↓','←'];

async function build(tiles) {
  let dir = directions.indexOf(await text('#direction'));
  let tool = '';
  for (const [x,y,piece] of tiles) {
    if (tool !== piece.type) {
      tool = piece.type;
      await $(`[data-tool="${tool}"]`).click();
    }
    while (dir !== piece.dir) {
      await page.keyboard.press('r');
      dir = (dir+1)%4;
      assert.equal(await text('#direction'), directions[dir]);
    }
    if (await $('#padded').isVisible() && await $('#padded').isChecked() !== Boolean(piece.padded)) {
      await $('#padded').setChecked(Boolean(piece.padded));
    }
    const tile = $(`.hit-tile[data-x="${x}"][data-y="${y}"]`);
    await tile.click();
    assert.match(await tile.getAttribute('aria-label'), new RegExp(piece.type));
  }
}

async function finish() {
  await page.clock.fastForward(70000);
  assert.equal(await text('#mode-label'), 'Contract fulfilled');
  assert.equal(await text('#rejected'), 'Rejected: 0');
}

try {
  await page.clock.install();
  await page.goto(url);
  await page.waitForSelector('.hit-tile');
  await $('#campaign-open').click();
  assert.equal(await $('.campaign-card:disabled').count(),9);
  await $('#workshop-tab').click();
  assert.equal(await $('[data-upgrade]:disabled').count(),3);
  await $('#campaign-close').click();
  checks.push('New save starts with one open shift and an empty wallet');

  for (let index = 0; index < solutions.length; index++) {
    await build(index === 5 ? parallelPaint : solutions[index]);
    await $('#play').click();
    if (index === 7) {
      await page.clock.fastForward(4700);
      await $('#play').click();
      await screenshot('fragile');
      await $('#play').click();
    }
    if (index === 8) {
      await page.clock.fastForward(10200);
      assert.match(await text('#contract-phase'), /Contract 2 of 2/);
      assert.match(await text('.contract-item h3').catch(() => $('.contract-item h3').first().innerText()), /Red crates/);
      await screenshot('contract-change');
    }
    if (index === 9) {
      await page.clock.fastForward(10300);
      await $('#play').click();
      await page.setViewportSize({width:1366,height:768});
      await screenshot('final-floor');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await $('#play').click();
    }
    await finish();
    const current = await save();
    const id = 'level_' + String(index+1).padStart(2,'0');
    assert.equal(current.unlocked, Math.min(index+2,10));
    assert.equal(current.records[id].stars,3);
    clears.push({level:index+1,...current.records[id]});
    if (index < 9) await $('#next-shift').click();
  }

  await screenshot('final-result');
  await $('#campaign-open').click();
  assert.equal(await $('.campaign-card:disabled').count(),0);
  await screenshot('campaign');
  const before = await save();
  await $('#workshop-tab').click();
  await $('[data-upgrade="motor"]').click();
  await $('[data-upgrade="processor"]').click();
  await $('[data-upgrade="capacity"]').click();
  const purchased = await save();
  assert.equal(purchased.bucks,before.bucks-370);
  assert.deepEqual(purchased.upgrades,{motor:true,processor:true,capacity:true});
  await screenshot('workshop');
  await $('#campaign-close').click();
  await $('#grid-toggle').click();
  await page.reload();
  await page.waitForSelector('.hit-tile');
  assert.equal(await text('#level-title'),'Master of Machinery');
  assert.equal(await text('#belt-budget'),'0 / 19 belts');
  assert.equal(await $('#grid-toggle').getAttribute('aria-pressed'),'false');
  assert.equal((await save()).unlocked,10);
  checks.push('All ten base-machinery clears awarded three stars; purchases and settings survived reload');

  await $('#campaign-open').click();
  await $('[data-level="2"]').click();
  assert.equal(await text('#level-title'),'Color Factory');
  await build(solutions[2]);
  await $('#play').click();
  await finish();
  const replay = await save();
  assert.ok(replay.records.level_03.time < purchased.records.level_03.time);
  assert.equal(replay.bucks,purchased.bucks);
  await $('#play').click();
  assert.equal(await text('#count-0'),'0 / 8');
  assert.match(await $('.hit-tile[data-x="3"][data-y="3"]').getAttribute('aria-label'),/sprayer/);
  checks.push('Replayed a completed level with upgrades, improved the best time, and retried with layout intact');

  await $('#campaign-open').click();
  await $('[data-level="7"]').click();
  await build(solutions[7].map(([x,y,piece]) => [x,y,{...piece,padded:false}]));
  await $('#play').click();
  await page.clock.fastForward(30000);
  assert.equal(await text('#mode-label'),'Shift failed');
  assert.equal(await text('#rejected'),'Rejected: 8');
  checks.push('Eight fragile packages were rejected on an unpadded route');

  await page.evaluate(() => localStorage.setItem('sortshift.campaign.v1','{bad'));
  await page.reload();
  await page.waitForSelector('.hit-tile');
  assert.equal(await text('#level-title'),'First Day on the Line');
  await $('#campaign-open').click();
  assert.equal(await $('.campaign-card:disabled').count(),9);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await screenshot('mobile-roster');
  checks.push('Corrupt save recovered on reload; mobile roster fits without horizontal overflow');
  assert.deepEqual(errors,[]);
} finally {
  await writeFile(screenshotsName(),JSON.stringify({url,clears,checks,errors},null,2));
  await browser.close();
}
console.log(JSON.stringify({clears,checks},null,2));
