'use strict';
if(process.argv.includes('--legacy-tap-light'))require('./poco-runtime-audit-legacy.cjs');
else {
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright'),http=require('node:http'),root=path.resolve(process.env.KD_RUNTIME_ROOT||path.join(__dirname,'..')),out=process.env.KD_POCO_REPORT||'/tmp/kd-poco-runtime';fs.mkdirSync(out,{recursive:true});
const snapshot=p=>p.evaluate(()=>{const s=kdGetLearningState();delete s.elapsed;return {s,coins:localStorage.getItem('kd64_coins'),hints:localStorage.getItem('kd64_hintCoupons'),owned:['gold','ice','fire','shadow','emerald','ruby'].map(t=>localStorage.getItem('kd64_shopTheme_'+t))};});
const report={scope:'Mobile Chromium HTTP; four bridge/hardware profiles, engine boards and real economy handlers',errors:[],themes:[],light:[],migration:[]};
const serve=async()=>{const server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);r.end();return;}r.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'})[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f));});await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,url:'http://127.0.0.1:'+server.address().port}};
(async()=>{const {server,url}=await serve(),b=await chromium.launch({args:['--no-sandbox']});try{
async function page({file=false,native=false,motion='no-preference',limited=false}={}){const p=await b.newPage({viewport:{width:393,height:873},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:motion});p.on('pageerror',e=>report.errors.push(e.message));p.on('dialog',d=>d.accept());await p.addInitScript(({native,limited})=>{localStorage.setItem('kd64_level','300');localStorage.setItem('kd64_coins','510');localStorage.setItem('kd64_hintCoupons','7');localStorage.setItem('kd3_sound','0');for(const t of ['gold','ice','fire','shadow','emerald','ruby'])localStorage.setItem('kd64_shopTheme_'+t,'true');Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>limited?2:8});Object.defineProperty(navigator,'deviceMemory',{get:()=>limited?2:8});window.__lightNative={enabled:[],draws:[]};if(native)window.KaraNative={setTapLightEnabled:on=>__lightNative.enabled.push(on),drawTapLight:(...args)=>{__lightNative.draws.push(args);queueMicrotask(()=>kdLightFeedback.nativePainted(args.at(-1)));return true;}};},{native,limited});await p.clock.install({time:new Date('2026-11-18T12:00:00Z')});await p.goto(file?'file://'+path.join(root,'index.html'):url+'/index.html');await p.clock.fastForward(2700);if(await p.locator('.kdDailyClose').count())await p.locator('.kdDailyClose').click();await p.clock.pauseAt(await p.evaluate(()=>Date.now()+20));assert.equal(await p.evaluate(()=>typeof window.kdLightFeedback),'undefined','Retired tap renderer cannot intercept the board');return p;}
for(const low of [false,true])for(const native of [false,true]){
 const p=await page({native,limited:low});
 await p.evaluate(()=>{kdSelectLevel(17);kdNavigate('game');kdLearning.leave();kdOnboarding.leave();kdSetPaused(true)});
 const appearances=[];
 for(const theme of ['gold','ice','fire','shadow','emerald','ruby']){
  const before=await snapshot(p);
  await p.evaluate(()=>kdNavigate('shop'));await p.locator('[data-shop-section=themes]').click();
  const apply=p.locator(`[data-shop-theme="${theme}"]`);if(await apply.isEnabled())await apply.click();
  await p.evaluate(()=>kdNavigate('game'));await p.clock.runFor(200);
  assert.deepEqual(await snapshot(p),before);
  const paint=await p.evaluate(()=>{
   const svg=document.querySelector('#board .kdSculptedPipe'),tile=svg.closest('.tile');
   return {theme:svg.dataset.pipeTheme,shell:svg.querySelector('.kdPipeShell').style.stroke,
    background:getComputedStyle(document.querySelector('#kdGame')).backgroundPosition,
    tone:getComputedStyle(svg).getPropertyValue('--pipe-tone'),stone:getComputedStyle(tile).background};
  });
  assert.equal(paint.theme,theme);assert(paint.shell.includes(theme));appearances.push(paint);
  const move=await require('./energy-wave-harness.cjs').nextMove(p);
  await p.locator('#board>.tile').nth(move.i).tap();await p.clock.runFor(600);
  const flow=await p.evaluate(()=>kdPipeFlow.state());assert.equal(flow.theme,theme);
  assert.equal(flow.profile,low?'lightweight':'full');assert(flow.canvas);
  assert.equal(await p.evaluate(()=>__lightNative.draws.length),0);
  await p.locator('#undo').click();await p.clock.runFor(100);const restored=await snapshot(p);
  assert.equal(restored.s.moves,before.s.moves);assert.equal(restored.coins,before.coins);
  assert.equal(restored.hints,before.hints);assert.deepEqual(restored.owned,before.owned);
 }
 for(const field of ['background','tone','stone'])assert.equal(new Set(appearances.map(v=>v[field])).size,6,field);
 report.themes.push({low,native,appearances});await p.close();
}
const p=await page();await p.evaluate(()=>kdNavigate('shop'));
for(const oldCount of [0,1,2,3])for(const used of [false,true]){await p.evaluate(({oldCount,used})=>{kdCloseWheel();const date=new Date().toLocaleDateString('en-CA');localStorage.setItem('kd64_wheelState',JSON.stringify({date,freeUsed:true,adCount:oldCount,bonusUsed:used,pending:null}));localStorage.setItem('kd64_shopWheelDate',JSON.stringify(date));kdOpenWheel();},{oldCount,used});const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('kd64_wheelState')));assert.equal(s.adCount,Math.min(2,oldCount));assert.equal(s.bonusUsed,used);assert.equal(await p.locator('.kdWheelSpin').isEnabled(),oldCount>=2&&!used);report.migration.push({oldCount,used});}
const locales=await p.evaluate(()=>Object.keys(kdLocalization.languages));for(const lang of locales){await p.evaluate(lang=>{localStorage.setItem('kd6_lang',lang);kdCloseWheel();localStorage.setItem('kd64_wheelState',JSON.stringify({date:new Date().toLocaleDateString('en-CA'),freeUsed:true,adCount:0,bonusUsed:false}));kdOpenWheel()},lang);await p.clock.runFor(30);const text=await p.locator('#kdWheelOverlay').innerText();assert(text.includes('0/2'),lang);assert(!text.includes('0/3'),lang);await p.evaluate(()=>{kdCloseWheel();kdNavigate('shop')});await p.clock.runFor(30);assert.equal(await p.locator('.kdWheelCardAction').textContent(),await p.evaluate(()=>kdTranslate('ÇARKI AÇ')),lang+' shop wheel caption');const key='2 reklamla ek çevirme: 2× kristal ve ipucu.';if(lang!=='tr')assert.notEqual(await p.evaluate(k=>kdTranslate(k),key),key,lang);}
await p.close();assert.deepEqual(report.errors,[]);report.status='PASS';console.log('PASS: 24 live theme/bridge/profile combinations; undo and wallet invariants; eight migrations and 25 wheel translations');
}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await b.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
}
