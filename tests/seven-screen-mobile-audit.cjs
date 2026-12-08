// Exercise the seven approved screens through the same buttons as touch players.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp', '.png':'image/png'};
const server = http.createServer((request, response) => {
  const file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
  if (!file.startsWith(root + path.sep) || !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});

async function exercise(page, code, width, height) {
  await page.setViewportSize({width, height});
  await page.evaluate(() => kdNavigate('settings'));
  await page.locator('#kdLangSelect').selectOption(code);
  await page.waitForFunction(code => document.documentElement.lang === code, code);
  async function fits(selector) {
    const layout = await page.locator(selector).first().evaluate(el => {
      const b = el.getBoundingClientRect();
      return {left:b.left, right:b.right, visible:b.height>0, width:innerWidth,
        overflow:el.scrollWidth-el.clientWidth};
    });
    assert(layout.visible && layout.left >= -2 && layout.right <= layout.width+2 &&
      layout.overflow <= 2, JSON.stringify({code,width,selector,layout}));
  }
  const go = route => page.evaluate(route => kdNavigate(route), route);
  await go('levels');
  await page.locator('.kdRegionOverviewHero').waitFor({state:'visible'});
  assert.equal(await page.locator('.kdRegionCard:visible').count(),6,code+' '+width);
  await fits('.kdLevelCollection');
  await page.locator('[data-chapter="1"]').tap();
  await page.locator('[data-level-filter="done"]').tap();
  assert.equal(await page.locator('.kdLevel:visible').count(),3);
  await page.locator('[data-level-filter="all"]').tap();
  await fits('.kdJourneyGrid');
  await go('home');
  await page.evaluate(() => kdOpenExtras('quests'));
  await fits('.kdQuestsFull .kdV9Card');
  await page.locator('[data-quest-period="weekly"]').tap();
  await fits('.kdQuestsFull .kdV9Card');
  await page.locator('#v9Close').tap();
  await go('shop');
  await fits('.kdShopCollection');
  await page.locator('[data-shop-section="themes"]').tap();
  await page.locator('[data-shop-theme="ruby"]').tap();
  await fits('.kdThemePurchase');
  assert(await page.locator('[data-theme-confirm]').isDisabled());
  await page.locator('[data-theme-cancel]').tap();
  await page.locator('[data-shop-section="packs"]').tap();
  await page.locator('[data-shop-spin]').tap();
  await fits('.kdWheelCard');
  await page.locator('.kdWheelClose').tap();
  await go('profile');
  await fits('.kdAvatarGrid');
  await fits('.kdXpCosmeticGrid');
  await page.locator('[data-avatar="1"]').tap();
  assert.equal(await page.evaluate(() => localStorage.getItem('kd61_avatar')), '1');
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
  try {
    const page = await browser.newPage({isMobile:true, hasTouch:true, reducedMotion:'reduce', locale:'tr-TR'});
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', r => {if(r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.status()+' '+r.url());});
    await page.addInitScript(() => {
      localStorage.setItem('kd6_lang','tr');
      localStorage.setItem('kd64_level','4');
      localStorage.setItem('kd64_completed',JSON.stringify({1:3,2:2,3:1}));
      localStorage.setItem('kd64_coins','97');
    });
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
    await page.locator('.kdDailyClose').tap();
    await page.locator('#kdSplash').waitFor({state:'detached'});
    const codes = await page.evaluate(() => Object.keys(kdLocalization.languages));
    assert.equal(codes.length,25);
    const wallet = await page.evaluate(() => localStorage.getItem('kd64_coins'));
    for (const code of codes) {
      try {
        await exercise(page,code,320,568);
      } catch (cause) {
        throw new Error('Small-screen check failed for '+code+' (browser errors: '+errors.join(', ')+')', {cause});
      }
    }
    for (const code of ['tr','ar','ja']) await exercise(page,code,430,932);
    assert.equal(await page.evaluate(() => localStorage.getItem('kd64_coins')), wallet);
    assert.deepEqual(errors,[]);
    console.log('PASS: seven real screens, 25 languages at 320×568 and TR/AR/JA at 430×932; touch, filters, tabs, rewards, funds and asset loading');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => { console.error(err); server.close(); process.exitCode=1; });
