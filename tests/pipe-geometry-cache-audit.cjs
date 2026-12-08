'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const game = require('./energy-wave-harness.cjs');
const {serve} = require('./ux-harness.cjs');

async function verify(page) {
  // Two consecutive game actions can arrive before the next animation frame.
  await page.evaluate(() => {
    const tiles = document.querySelectorAll('#board > .tile:not(.good)');
    tiles[1].click();
    tiles[Math.floor(tiles.length / 2)].click();
  });
  await page.clock.runFor(400);
  const snapshot = () => page.evaluate(() => {
    const {rect, edges, segments} = kdPipeFlow.state();
    if (!document.getElementById('kdPipeFlowCanvas') || !segments.length) {
      throw Error('No visible energy geometry');
    }
    kdPipeFlow.showLayer('settled');
    const pixels = document.getElementById('kdPipeFlowCanvas').toDataURL();
    kdPipeFlow.showLayer('all');
    return {rect, edges, segments, pixels};
  });
  const incremental = await snapshot();
  await page.evaluate(() => kdPipeFlow.afterRender(document.getElementById('board'),
    JSON.parse(localStorage.getItem('kd64_activeGame')).tiles));
  await page.clock.runFor(100);
  const full = await snapshot();
  assert(incremental.pixels === full.pixels, 'Settled light pixels changed after a full repaint');
  delete incremental.pixels;
  delete full.pixels;
  assert.deepEqual(full, incremental, 'Cached endpoints must match a fresh SVG measurement');
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox']});
  const {server, url} = await serve();
  try {
    const page = await browser.newPage();
    await game.initialize(page, {base: url+'/after/', query: '?energyPreview=1'});
    let comparisons = 0;
    for (const theme of ['gold', 'ice', 'fire', 'shadow', 'emerald', 'ruby']) {
      await game.theme(page, theme);
      for (const [width, height, level] of [[320,568,6], [412,915,152], [844,390,91]]) {
        await page.setViewportSize({width, height});
        await game.select(page, level);
        await verify(page);
        comparisons++;
      }
    }
    console.log('PASS: '+comparisons+' incremental vs full geometry comparisons after coalesced real moves, with six themes, portrait/landscape and 4×4/7×7/8×8 boards.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
