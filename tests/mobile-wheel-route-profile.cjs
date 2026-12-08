/* Real-clock navigation and wheel companion to the seeded 2,000-move board audit. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, serve, root } = require('./ux-harness.cjs');

(async () => {
  const {server, url} = await serve({beforeRoot: path.resolve(process.env.KD_RUNTIME_ROOT || root)});
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox']});
  try {
    const page = await browser.newPage({
      viewport: {width: 360, height: 800}, deviceScaleFactor: 2, isMobile: true,
      hasTouch: true, reducedMotion: 'no-preference', locale: 'tr-TR'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
    await page.addInitScript(() => {
      localStorage.setItem('kd6_lang', 'tr');
      localStorage.setItem('kd64_coins', '100');
      localStorage.setItem('kd64_level', '17');
      localStorage.setItem('kd64_completed', '{"1":3}');
      localStorage.setItem('kd64_dailyDate', JSON.stringify(new Date().toLocaleDateString('en-CA')));
    });
    await page.goto(url + '/before/index.html');
    await page.waitForFunction(() => typeof kdOpenWheel === 'function' && typeof kdNavigate === 'function');
    await page.waitForTimeout(2600);
    const metrics = await page.evaluate(async () => {
      document.querySelector('.kdDailyClose')?.click();
      const frames = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const routes = [];
      async function route(name, action, selector) {
        const start = performance.now();
        action();
        const handler = performance.now() - start;
        await frames();
        if (!document.querySelector(selector)?.getClientRects().length) throw Error(name + ' did not open');
        routes.push({name, handlerMs: Math.round(handler), twoFramesMs: Math.round(performance.now() - start)});
      }
      const tasks = [];
      const observer = new PerformanceObserver(list => {
        for (const task of list.getEntries()) tasks.push({start: task.startTime, duration: task.duration});
      });
      observer.observe({type: 'longtask'});
      await route('shop', () => kdNavigate('shop'), '[data-shop-section="themes"]');
      await route('themes', () => document.querySelector('[data-shop-section="themes"]').click(), '#kdShop-themes');
      await route('settings', () => kdNavigate('settings'), '#kdShell');
      await route('profile', () => kdNavigate('profile'), '.kdProfileScreen');
      await route('chest', () => kdOpenExtras('chest'), '.kdV9Overlay');
      await route('back', () => document.querySelector('#v9Close').click(), '.kdProfileScreen');
      await route('shop-return', () => kdNavigate('shop'), '[data-shop-section="themes"]');
      await route('wheel', () => kdOpenWheel(), '.kdWheelSpin');
      const disc = document.querySelector('.kdWheelDisc');
      const resting = disc.style.transform;
      const coins = Number(localStorage.getItem('kd64_coins'));
      const originalRandom = Math.random;
      Math.random = () => 0.8;
      const start = performance.now();
      try {document.querySelector('.kdWheelSpin').click();} finally {Math.random = originalRandom;}
      const immediatelyAfterTap = disc.style.transform;
      const pending = JSON.parse(localStorage.getItem('kd64_wheelState')).pending;
      const intervals = [];
      let last = start;
      await new Promise((resolve, reject) => {
        function sample() {
          const now = performance.now();
          intervals.push(now - last);
          last = now;
          if (document.querySelector('#kdWheelOverlay').dataset.spinning === 'false') return resolve();
          if (now - start > 6500) return reject(Error('wheel settlement timeout'));
          requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      const spinMs = Math.round(last - start);
      const sorted = intervals.slice().sort((a,b) => a-b);
      const state = JSON.parse(localStorage.getItem('kd64_wheelState'));
      const payout = Number(localStorage.getItem('kd64_coins')) - coins;
      await route('wheel-close', () => document.querySelector('.kdWheelClose').click(), '[data-shop-section="themes"]');
      await frames();
      observer.disconnect();
      return {routes, resting, immediatelyAfterTap, spinMs, frames: intervals.length,
        frameP95Ms: Math.round(sorted[Math.ceil(sorted.length * 0.95) - 1]),
        maxFrameMs: Math.round(sorted.at(-1)), spinLongTasks: tasks.filter(t => t.start >= start && t.start < last),
        prizeIndex: pending.prizeIndex, settled: !state.pending && state.lastResult.id === pending.id, payout};
    });
    assert.deepEqual(errors, []);
    assert.equal(metrics.prizeIndex, 6);
    assert.equal(metrics.settled, true);
    assert.equal(metrics.payout, 20);
    console.log(JSON.stringify(metrics, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
