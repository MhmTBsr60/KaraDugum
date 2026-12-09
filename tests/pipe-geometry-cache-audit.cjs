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
  await page.evaluate(() => window.__rebuildUncachedGeometry());
  await page.clock.runFor(100);
  const full = await snapshot();
  assert(incremental.pixels === full.pixels, 'Settled light pixels changed after a full repaint');
  delete incremental.pixels;
  delete full.pixels;
  assert.deepEqual(full, incremental, 'Cached endpoints must match a fresh SVG measurement');
}

// Compare the live metal geometry, styles, cuff order and hub against the
// complete SVG emitted by the canonical renderer, including mechanic colour.
async function verifyRotations(page, theme) {
  const count = await page.evaluate(theme => {
    const tile = document.createElement('button');
    const reference = document.createElement('button');
    function normalizeStyles(svg) {
      for (const node of [svg, ...svg.querySelectorAll('[style]')]) {
        if (node.hasAttribute('style')) node.setAttribute('style', node.style.cssText);
      }
    }
    let checked = 0;
    for (let mask = 0; mask < 16; mask++) {
      for (const index of [undefined, 0]) {
        tile.innerHTML = kdThemeArt.pipe(mask, index, theme);
        const svg = tile.firstElementChild;
        const nodes = [...svg.querySelectorAll('*')];
        let next = mask;
        for (let turn = 0; turn < 4; turn++) {
          next = ((next << 1) & 15) | (next >> 3);
          if (!kdThemeArt.orientPipe(tile, next)) throw Error('Geometry fallback on rotation '+mask);
          reference.innerHTML = kdThemeArt.pipe(next, index, theme);
          normalizeStyles(reference.firstElementChild);
          normalizeStyles(svg);
          if (!svg.isEqualNode(reference.firstElementChild) || nodes.some(node => !svg.contains(node))) {
            throw Error('Rotated SVG or its node identities differ for '+theme+' '+mask+'→'+next);
          }
          checked++;
        }
      }
    }
    return checked;
  }, theme);
  assert.equal(count, 128);
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox']});
  const {server, url} = await serve();
  try {
    const page = await browser.newPage();
    // A general layout notification now retains geometrically identical segments.
    // Force a cold geometry pass in the comparison copy, including its raster caches.
    await page.route('**/pipe-flow.js',async route=>{
      const response=await route.fetch(),source=await response.text(),mount=' window.kdPipeFlow={';
      assert.equal(source.split(mount).length,2);
      const probe=` window.__rebuildUncachedGeometry=()=>{
        rect=null;
        channelTextures.clear();
        update(board,JSON.parse(localStorage.getItem('kd64_activeGame')).tiles);
      };
`;
      await route.fulfill({response,body:source.replace(mount,probe+mount)});
    });
    await game.initialize(page, {base: url+'/after/', query: '?energyPreview=1'});
    // A mobile HUD can move the board without changing the board's dimensions.
    // A subsequent rotation must position the fixed overlay over the real board.
    await page.evaluate(() => {
      const board = document.getElementById('board');
      board.style.translate = '0 23px';
      board.children[4].click();
    });
    await page.clock.runFor(100);
    const alignment = await page.evaluate(() => {
      const board = document.getElementById('board').getBoundingClientRect();
      const overlay = document.getElementById('kdPipeFlowCanvas').getBoundingClientRect();
      return {board: board.top, overlay: overlay.top};
    });
    assert(Math.abs(alignment.board - alignment.overlay) < 1, 'Energy canvas did not follow the board');
    await page.evaluate(() => document.getElementById('board').style.removeProperty('translate'));
    let comparisons = 0;
    for (const theme of ['gold', 'ice', 'fire', 'shadow', 'emerald', 'ruby']) {
      await game.theme(page, theme);
      await game.select(page, 16); // Dual-colour mechanic for the indexed material sample.
      await verifyRotations(page, theme);
      for (const [width, height, level] of [[320,568,6], [412,915,152], [844,390,91]]) {
        await page.setViewportSize({width, height});
        await game.select(page, level);
        await verify(page);
        comparisons++;
      }
    }
    console.log('PASS: '+comparisons+' incremental vs full geometry comparisons after coalesced real moves and 768 canonical SVG rotation checks, with six themes, portrait/landscape and 4×4/7×7/8×8 boards.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
