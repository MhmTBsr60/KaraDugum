/* Test actual game routes in a bounded browser viewport, including a visual
 * viewport shorter than CSS layout height. No Android device is emulated. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp'};
const server = http.createServer((req,res)=>{
  const file = path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if (!file.startsWith(root+'/') || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end();return;
  }
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const sizes = [[320,568],[390,780],[430,932],[844,390]];
const settle = p => p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function check(p, name, controls, expectedHeight) {
  const result = await p.evaluate(({controls,expectedHeight})=>{
    const width=innerWidth, height=expectedHeight;
    const root=document.scrollingElement;
    window.scrollTo(0,999);
    const bad=[];
    const rootMetrics={scroll:root.scrollTop,vertical:root.scrollHeight-root.clientHeight,horizontal:root.scrollWidth-root.clientWidth};
    for(const selector of controls){
      const node=document.querySelector(selector);
      if(!node||!node.getClientRects().length){bad.push({selector,missing:true});continue}
      node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
      const r=node.getBoundingClientRect();
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      if(r.left < -1||r.right > width+1||r.top < -1||r.bottom > height+1||r.width < 1||r.height < 1||
         (!node.disabled && !(hit===node||node.contains(hit))))bad.push({selector,rect:r.toJSON(),hit:hit?.className});
    }
    return {rootMetrics,bad,rootAfter:root.scrollTop,viewportHeight:Math.round(document.body.getBoundingClientRect().height)};
  },{controls,expectedHeight});
  assert.equal(result.viewportHeight,expectedHeight,name+' available height');
  assert(result.rootMetrics.vertical<=1&&result.rootMetrics.horizontal<=1&&result.rootMetrics.scroll===0&&result.rootAfter===0,JSON.stringify({name,result}));
  assert.deepEqual(result.bad,[],JSON.stringify({name,result}));
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const records=[];
 try {
  const p=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'tr-TR'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.addInitScript(()=>{
    localStorage.setItem('kd6_lang','tr');
    localStorage.setItem('kd64_level','152');
    localStorage.setItem('kd64_coins','97');
    localStorage.setItem('kd64_completed',JSON.stringify({1:3,2:3,3:3}));
  });
  await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');
  await p.locator('.kdDailyClose').click();
  await p.locator('#kdSplash').waitFor({state:'detached'});
  const languages=await p.evaluate(()=>Object.keys(kdLocalization.languages));
  const before=await p.evaluate(()=>({coins:localStorage.getItem('kd64_coins'),completed:localStorage.getItem('kd64_completed'),level:localStorage.getItem('kd64_level'),hints:localStorage.getItem('kd64_hintCoupons')}));
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await settle(p);
   for(const language of languages){
    await p.evaluate(language=>localStorage.setItem('kd6_lang',language),language);
    const label=language+' '+width+'×'+height;
    const go=route=>p.evaluate(route=>kdNavigate(route),route);
    await go('home');
    await check(p,label+' home',['.kdHotSettings','.kdHotStats','.kdHotPlay','.kdDailyEntry','.kdHotLevels','.kdHotTasks','.kdHotChest','.kdHotShop'],height);
    assert.equal(await p.locator('.kdExactImage').evaluate(e=>getComputedStyle(e).objectFit),'contain');
    const labels=await p.locator('.kdMenuLabel').evaluateAll(es=>es.filter(e=>{const a=e.getBoundingClientRect(),b=e.closest('button').getBoundingClientRect();return a.top<b.top-1||a.bottom>b.bottom+1||a.left<b.left-1||a.right>b.right+1||e.scrollWidth>e.clientWidth+1}).map(e=>e.textContent));
    assert.deepEqual(labels,[],label+' home labels');
    await go('settings');
    await check(p,label+' settings',['#kdLangSelect','.kdApprovedTutorial','.kdApprovedSettingsHeader .kdBack'],height);
    await p.locator('[data-settings-tab="support"]').click();
    await check(p,label+' support',['[data-privacy-policy]','.kdApprovedSettingsHeader .kdBack'],height);
    await go('shop');
    await check(p,label+' shop',['[data-shop-buy="5"]','[data-shop-buy="30"]','[data-shop-ad]','[data-shop-spin]'],height);
    await p.locator('[data-shop-section="themes"]').click();
    await p.locator('[data-shop-theme="ruby"]').click();
    await check(p,label+' theme',['[data-theme-cancel]','.kdThemePurchaseClose'],height);
    await p.locator('[data-theme-cancel]').click();
    await go('levels');
    await check(p,label+' regions',['[data-chapter="1"]','[data-chapter="6"]'],height);
    await p.locator('[data-chapter="6"]').click();
    await check(p,label+' levels',['[data-chapter="0"]','[data-level-filter="all"]','[data-level="300"]'],height);
    await go('profile');
    await check(p,label+' profile',['[data-avatar="7"]','.kdDetailNav button:last-child'],height);
    await go('home');
    await p.evaluate(()=>kdOpenExtras('quests'));
    await check(p,label+' quests',['[data-quest-period="daily"]','#v9Close'],height);
    await p.locator('[data-quest-period="weekly"]').click();
    await check(p,label+' weekly',['[data-quest-period="weekly"]','#v9Close'],height);
    await p.locator('#v9Close').click();
    await p.evaluate(()=>kdOpenExtras('chest'));
    await check(p,label+' chest',['#v9Close'],height);
    await p.locator('#v9Close').click();
    await p.evaluate(()=>kdOpenWheel());
    await check(p,label+' wheel',['.kdWheelSpin','.kdWheelClose'],height);
    await p.locator('.kdWheelClose').click();
    await p.evaluate(()=>kdNavigate('game'));await p.evaluate(()=>kdLearning.leave());await settle(p);
    await check(p,label+' game',['#board','#hint','#undo','#restart','#new'],height);
    records.push({language,width,height});
   }
   console.log('PASS',width,height,languages.length,'languages');
  }
  // Simulated transient bars: layout reports 844, visual viewport reports 780.
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{Object.defineProperty(window.visualViewport,'height',{configurable:true,get:()=>780});window.visualViewport.dispatchEvent(new Event('resize'));kdNavigate('home')});
  await settle(p);await check(p,'transient bars',['.kdHotShop','.kdHotPlay','.kdDailyEntry'],780);
  await p.evaluate(()=>kdOpenWheel());await check(p,'wheel with transient bars',['.kdWheelSpin','.kdWheelClose'],780);
  await p.locator('.kdWheelClose').click();
  await p.evaluate(()=>{delete window.visualViewport.height;window.visualViewport.dispatchEvent(new Event('resize'));});
  await settle(p);await check(p,'bars hidden again',['.kdHotShop'],844);
  const after=await p.evaluate(()=>({coins:localStorage.getItem('kd64_coins'),completed:localStorage.getItem('kd64_completed'),level:localStorage.getItem('kd64_level'),hints:localStorage.getItem('kd64_hintCoupons')}));
  assert.deepEqual(after,before);assert.deepEqual(errors,[]);
  console.log('PASS',records.length,'locale/viewport combinations, long inner scrolling, real controls, simulated transient bars, saved wallet/progress');
 }finally{
  if(process.env.KD_VIEWPORT_REPORT)fs.writeFileSync(process.env.KD_VIEWPORT_REPORT,JSON.stringify(records,null,2));
  await browser.close();server.close();
 }
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
