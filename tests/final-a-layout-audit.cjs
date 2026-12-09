'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+'/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});let count=0;try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('kd6_lang','tr');localStorage.setItem('kd64_level','152');localStorage.setItem('kd64_completed',JSON.stringify({1:3,2:3,3:3}));localStorage.setItem('kd64_v9_achievements','{"first":true}');});
await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');await p.locator('.kdDailyClose').click();await p.locator('#kdSplash').waitFor({state:'detached'});
const langs=await p.evaluate(()=>Object.keys(kdLocalization.languages));
const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const hit=async selector=>{const r=await p.locator(selector).evaluate(e=>{const r=e.getBoundingClientRect(),b=document.body.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,inside:r.top>=b.top-1&&r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1,hit:e.contains(h),overflow:e.scrollWidth-e.clientWidth}});assert(r.inside&&r.hit&&r.w>=40&&r.h>=30&&r.overflow<=2,JSON.stringify({selector,r,size:p.viewportSize()}));};
for(const size of [[320,568],[390,844],[430,932],[844,390]]){
 await p.setViewportSize({width:size[0],height:size[1]});
 for(const lang of langs){
  await p.evaluate(code=>{localStorage.setItem('kd6_lang',code);kdNavigate('home')},lang);await settle();
  const home=await p.locator('.kdFinalHome').evaluate(el=>{const r=el.getBoundingClientRect(),img=el.querySelector('img');return {ratio:r.width/r.height,loaded:img.complete&&img.naturalWidth>0,overflow:el.scrollHeight-el.clientHeight,labels:[...el.querySelectorAll('.kdMenuLabel')].map(n=>n.textContent)}});
  assert(Math.abs(home.ratio-479/938)<.002&&home.loaded&&home.overflow<=1,JSON.stringify({size,lang,home}));
  for(const s of ['.kdHotSettings','.kdHotStats','.kdHotPlay','.kdDailyEntry','.kdHotLevels','.kdHotTasks','.kdHotChest','.kdHotShop'])await hit(s);
  assert.deepEqual(home.labels,await p.evaluate(()=>['BÖLÜMLER','GÖREVLER','SANDIK','MAĞAZA'].map(k=>kdTranslate(k))));
  await p.evaluate(()=>kdExitDialog.open());await settle();
  for(const s of ['.kdExitClose','[data-exit-cancel]','[data-exit-confirm]'])await hit(s);
  assert.equal(await p.locator('#kdExitTitle').textContent(),await p.evaluate(()=>kdTranslate('OYUNDAN ÇIK')));
  await p.locator('[data-exit-cancel]').tap();assert.equal(await p.locator('.kdExitDialog').count(),0);
  await p.evaluate(()=>kdNavigate('shop'));await settle();
  const wallet=await p.locator('.kdSevenWallet bdi').evaluate(e=>({background:getComputedStyle(e).backgroundColor,blur:getComputedStyle(e.parentElement).backdropFilter,fits:e.scrollWidth<=e.clientWidth+1}));assert(wallet.background==='rgba(0, 0, 0, 0)'&&wallet.blur==='none'&&wallet.fits,JSON.stringify({lang,size,wallet}));
  const boxes=[];
  for(const state of ['free','spinning','ad','exhausted']){
   await p.evaluate(state=>{kdCloseWheel();const date=new Date().toLocaleDateString('en-CA'),s={date,freeUsed:state!=='free',adCount:state==='exhausted'?2:0,bonusUsed:state==='exhausted',pending:null};localStorage.removeItem('kd64_shopWheelDate');if(state==='spinning')s.pending={id:'layout',date,prizeIndex:0,multiplier:1,readyAt:Date.now()+60000};if(state==='ad'||state==='exhausted')s.lastResult={prizeIndex:0,multiplier:1};localStorage.setItem('kd64_wheelState',JSON.stringify(s));kdOpenWheel()},state);await settle();
   const footer=await p.locator('.kdTempleWheelCard .kdWheelContent>small').evaluate(e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('span')].every(s=>{const t=s.getBoundingClientRect();return t.top>=r.top+7&&t.bottom<=r.bottom-17})});assert(footer,JSON.stringify({lang,size,state,footer}));
   const r=await p.locator('.kdTempleWheelCard').boundingBox(),stage=await p.locator('.kdWheelStage').boundingBox();boxes.push([r.x,r.y,r.width,r.height,stage.x,stage.y,stage.width,stage.height]);
   if(state==='ad'){assert(await p.locator('.kdWheelAd').isVisible());assert.equal(await p.locator('.kdWheelSpin').textContent(),await p.evaluate(()=>kdTranslate('REKLAMLA EK ÇEVİRME')));}
   if(state==='exhausted')assert(await p.locator('.kdWheelAd').isHidden());
  }
  assert(boxes.every(r=>r.every((v,i)=>Math.abs(v-boxes[0][i])<=1)),JSON.stringify({lang,size,boxes}));
  await p.evaluate(()=>{kdCloseWheel();localStorage.removeItem('kd64_wheelState');kdNavigate('profile')});await p.locator('[data-profile-tab=achievements]').tap();await settle();
  const ach=await p.evaluate(()=>{let g=document.querySelector('.kdModernAchievementGrid'),shell=document.querySelector('#kdShell'),nav=document.querySelector('.kdDetailNav'),tabs=document.querySelector('.kdProfileTabs');const before=[nav.getBoundingClientRect().y,tabs.getBoundingClientRect().y];g.scrollTop=g.scrollHeight;return {count:g.children.length,list:g.clientHeight,scroll:g.scrollTop,body:shell.scrollHeight-shell.clientHeight,fixed:before[0]===nav.getBoundingClientRect().y&&before[1]===tabs.getBoundingClientRect().y,nav:nav.getBoundingClientRect().bottom,available:document.body.getBoundingClientRect().bottom}});
  assert(ach.count===12&&ach.list>20&&ach.scroll>0&&ach.body<=1&&ach.fixed&&ach.nav<=ach.available+1,JSON.stringify({size,lang,ach}));
  count++;
 }console.log('PASS',size.join('×'),langs.length,'languages');
}
// The wallet is tested with realistic and extreme saved balances, in all
// languages. These values exist only in the isolated browser fixture.
for(const lang of langs)for(const balance of [0,80,1480,12345678,999999999999]){
 await p.setViewportSize({width:320,height:568});await p.evaluate(({lang,balance})=>{localStorage.setItem('kd6_lang',lang);localStorage.setItem('kd64_coins',String(balance));kdNavigate('shop')},{lang,balance});await settle();
 const box=await p.locator('.kdSevenWallet bdi').evaluate(e=>({fits:e.scrollWidth<=e.clientWidth+1,bg:getComputedStyle(e).backgroundColor,txt:e.textContent}));
 assert(box.fits&&box.bg==='rgba(0, 0, 0, 0)'&&box.txt.length>0,JSON.stringify({lang,balance,box}));
}
console.log('PASS 125 localized wallet balance cases');
// Artwork failure retains all eight real routes.
await p.route('**/assets/final-a/home-scene.webp',r=>r.abort());await p.reload();await p.locator('#kdSplash').waitFor({state:'detached'});assert.equal(await p.locator('.kdArtFallback button:visible').count(),8);
assert.deepEqual(errors,[]);console.log('PASS',count,'language/viewport combinations; fixed wheel states, 12 achievements/internal scroll, touch, translated exit & home, wallet, fallback');
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
