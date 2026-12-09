'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright'),H=require('./energy-wave-harness.cjs');
const root=H.root;
for(const file of ['connection-model.js','board-renderer.js','theme-renderer.js','feedback.js','onboarding.js','cloud-model.js','cloud-sync.js','reward-receipts.js','MainActivity.java','AndroidManifest.xml','admob-units.json'])assert.deepEqual(fs.readFileSync(path.join(root,file)),execFileSync('git',['show','b855c41:'+file],{cwd:root}),file+' must be byte-identical to approved baseline');
// Wheel artwork was intentionally revised; protect its actual selection,
 // reservation, payout, ad request and native receipt logic separately.
const wheel=fs.readFileSync(path.join(root,'wheel.js'),'utf8'),oldWheel=execFileSync('git',['show','b855c41:wheel.js'],{cwd:root,encoding:'utf8'});
for(const [start,end]of [['/* Daily reward wheel:', 'function prizeText('],['function spin(){','window.kdOpenWheel='],['const previous=window.kdNativeEvent;',null]]){
 const part=str=>str.slice(str.indexOf(start),end?str.indexOf(end):undefined);
 assert.equal(part(wheel),part(oldWheel),'wheel reward logic must be unchanged: '+start);
}
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+'/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 await require('./completion-wave-pixel-comparison.cjs')(b,'http://127.0.0.1:'+server.address().port+'/');
 for(const low of [false,true]){
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await H.initialize(p,{base:'http://127.0.0.1:'+server.address().port+'/',low,reduce:false});
  for(const theme of ['gold','ice','fire','shadow','emerald','ruby']){
   await H.select(p,1);await H.theme(p,theme);await p.clock.runFor(1800);
   const before=await H.snapshot(p);await H.rotate(p,4);const after=await H.snapshot(p);assert.notDeepEqual(before.tiles,after.tiles);await p.clock.runFor(350);const state=await H.state(p);
   assert.equal(state.theme,theme);assert(state.edges.length>0);
   const edgeCheck=await p.evaluate(()=>{const s=kdLessonPreview(),actual=kdPipeFlow.state();return JSON.stringify(kdConnectionModel.graph(s.before,s.n,s.flags.fog).edges)===JSON.stringify(actual.edges)});assert(edgeCheck);
   const canvas=await p.evaluate(()=>{const c=document.querySelector('#kdPipeFlowCanvas'),b=document.querySelector('#board');const a=c.getBoundingClientRect(),r=b.getBoundingClientRect();return {shown:getComputedStyle(c).display!=='none',w:a.width,h:a.height,boardW:r.width,boardH:r.height,pointer:getComputedStyle(c).pointerEvents}});assert(canvas.shown&&canvas.w>=canvas.boardW&&canvas.h>=canvas.boardH&&canvas.pointer==='none',JSON.stringify(canvas));
   assert.deepEqual(await H.snapshot(p),after,'Animation must not mutate save or currency');
   await p.evaluate(()=>{kdNavigate('settings');document.querySelector('[data-setting=glow]').click();kdNavigate('game');kdSetPaused(true)});await p.clock.runFor(200);assert(await p.evaluate(()=>{const c=document.querySelector('#kdPipeFlowCanvas');return !c||getComputedStyle(c).display==='none'}));await p.evaluate(()=>{kdNavigate('settings');document.querySelector('[data-setting=glow]').click();kdNavigate('game');kdSetPaused(true)});await p.clock.runFor(200);assert(await p.locator('#kdPipeFlowCanvas').evaluate(e=>getComputedStyle(e).display!=='none'));console.log('PASS',low?'low':'normal',theme,'actual graph, visible non-intercepting canvas, independent toggle, no save/economy changes');
  }assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS 12 actual theme/profile energy cases and byte-identical protected core');
 }finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
