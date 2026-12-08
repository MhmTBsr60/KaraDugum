'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),H=require('./energy-wave-harness.cjs');
const root=path.resolve(process.env.KD_RUBY_ROOT||H.root);
const out=process.env.KD_RUBY_REPORT||'/tmp/kd-ruby-fire';fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/')||!fs.statSync(p,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'})[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);});
const report={scope:'Real game browser, isolated synthetic saves; mobile viewport emulation, no physical Android or WebView',layout:[],performance:[],errors:[]};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 if(!process.env.KD_RUBY_PERF_ONLY){
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});p.on('pageerror',e=>report.errors.push(String(e)));await H.initialize(p,{base});await H.theme(p,'ruby');await H.select(p,6);await p.clock.runFor(2400);
 const price=await p.evaluate(()=>{kdNavigate('shop');return document.querySelector('[data-shop-theme="ruby"]')?.textContent});assert(price);await H.select(p,6);
 const unchanged=await H.snapshot(p);await p.evaluate(()=>kdThemeArt.refresh());assert.deepEqual(await H.snapshot(p),unchanged);
 const check=()=>p.evaluate(()=>{const b=document.querySelector('#board'),frame=b.querySelector('.kdRubyOrnament'),tiles=[...b.querySelectorAll(':scope>.tile')],r=b.getBoundingClientRect(),f=frame.getBoundingClientRect(),s=JSON.parse(localStorage.getItem('kd64_activeGame'));return {n:kdLessonPreview().n,valid:tiles.every((t,i)=>s.fog[i]||(+t.querySelector('svg').dataset.pipeMask===s.tiles[i]&&!!t.querySelector('.kdRubyEngraving'))),frame:frame.querySelectorAll('image').length,fit:f.left>=-1&&f.right<=innerWidth+1&&f.top>=-1&&f.bottom<=innerHeight+1,board:r.toJSON(),scroll:document.scrollingElement.scrollHeight-document.scrollingElement.clientHeight,controls:['hint','undo','restart','new'].every(id=>{const e=document.getElementById(id),a=e.getBoundingClientRect();return a.width>=44&&a.height>=44&&a.bottom<=innerHeight+1})}});
 const m=await check();assert(m.valid&&m.frame===16&&m.fit&&m.controls&&m.scroll<=1,JSON.stringify(m));
 await p.screenshot({path:path.join(out,'ruby-level6.png')});
 const step=await H.nextMove(p);assert(step.score>step.base);const before=await H.state(p);await H.rotate(p,step.i);await p.clock.runFor(950);const moving=await H.state(p);assert(moving.edges.length>before.edges.length&&moving.effects.waves.length>0);
 await p.screenshot({path:path.join(out,'ruby-energy.png')});await p.clock.runFor(1800);const settled=await H.state(p);assert.equal(settled.effects.waves.length,0);await p.screenshot({path:path.join(out,'ruby-settled.png')});
 const broken=await H.nextMove(p,{breakLink:true});await H.rotate(p,broken.i);await p.clock.runFor(400);const after=await H.state(p);assert(broken.lost.length&&broken.lost.every(id=>!after.edges.some(e=>e.id===id)));
 await p.evaluate(()=>{kdNavigate('settings');document.querySelector('[data-setting=glow]').click();kdNavigate('game');kdSetPaused(true)});await p.clock.runFor(100);assert.equal(await p.locator('#kdPipeFlowCanvas').count(),0);
 await p.evaluate(()=>{kdNavigate('settings');document.querySelector('[data-setting=glow]').click();kdNavigate('game');kdSetPaused(true)});await p.clock.runFor(100);
 for(const [width,height]of [[320,568],[390,844],[430,932],[844,390]]){await p.setViewportSize({width,height});for(const level of [6,17,38,76,152]){await H.select(p,level);const a=await check();assert(a.valid&&a.fit&&a.controls&&a.scroll<=1,JSON.stringify({width,height,level,a}));report.layout.push({width,height,level,board:a.board.width});} }
 await p.setViewportSize({width:320,height:568});await H.select(p,152);await p.clock.runFor(2500);await p.screenshot({path:path.join(out,'ruby-small-8x8.png')});
 await p.close();
 }
 // Pixel proof: red energy must actually be drawn, including the cached metal layer.
 if(!process.env.KD_RUBY_PERF_ONLY)for(const config of [{low:true},{reduce:true}]){
  const q=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  await H.initialize(q,{base,...config});await H.theme(q,'ruby');await H.select(q,6);
  const move=await H.nextMove(q);await H.rotate(q,move.i);await q.clock.runFor(950);
  const state=await H.state(q),proof=await q.evaluate(()=>{
   const c=document.getElementById('kdPipeFlowCanvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   let red=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>100&&d[i]>200&&d[i]>1.8*d[i+1]&&d[i]>1.8*d[i+2])red++;
   const bitmaps=[...document.querySelectorAll('#board .kdRubyPipeBitmap')];
   return {red,bitmaps:bitmaps.length,valid:bitmaps.every(e=>e.getAttribute('href').endsWith('pipe-'+e.closest('svg').dataset.pipeMask+'.webp')&&getComputedStyle(e).visibility==='visible')};
  });
  assert(proof.red>50);
  if(config.low){assert.equal(state.profile,'lightweight');assert(state.effects.waves.length>0);assert.equal(proof.bitmaps,16);assert(proof.valid);await q.screenshot({path:path.join(out,'ruby-low-hardware.png')});}
  else{assert.equal(state.profile,'still');assert.equal(state.effects.waves.length,0);}
  (report.pixelProof??=[]).push({profile:state.profile,...proof});await q.close();
 }
 // Isolated unmocked timing; real engine clicks, synthetic memory/CPU profile.
 for(const low of [false,true]){
  const q=await browser.newPage({viewport:{width:320,height:568},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  q.on('pageerror',e=>report.errors.push(String(e)));
  await q.addInitScript(low=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>low?2:8});Object.defineProperty(navigator,'deviceMemory',{get:()=>low?2:8});localStorage.setItem('kd6_lang','tr');localStorage.setItem('kd64_level','300');localStorage.setItem('kd64_shopTheme_ruby','true');localStorage.setItem('kd64_shopActiveTheme','ruby');localStorage.setItem('kd3_sound','0');},low);
  await q.goto(base+'index.html');await q.locator('.kdDailyClose').click();await q.locator('#kdSplash').waitFor({state:'detached'});await q.evaluate(()=>{kdNavigate('shop');document.querySelector('[data-shop-theme="ruby"]').click();kdSelectLevel(152);kdNavigate('game');kdOnboarding.leave();kdLearning.leave();kdSetPaused(true)});
  const cdp=await q.context().newCDPSession(q);await cdp.send('Emulation.setCPUThrottlingRate',{rate:low?6:1});
  const perf=await q.evaluate(async()=>{const times=[],longTasks=[];const observer=new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(x=>x.duration)));observer.observe({type:'longtask',buffered:false});let legal=0;for(let i=0;i<120;i++){const s=kdLessonPreview(),options=s.before.map((v,j)=>!s.flags.fixed[j]?j:-1).filter(j=>j>=0);const tile=document.querySelectorAll('#board>.tile')[options[(i*7)%options.length]];const start=performance.now();tile.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));times.push(performance.now()-start);legal++;if(kdGetLearningState().locked){kdSelectLevel(152);kdLearning.leave();kdSetPaused(true)}}await new Promise(r=>setTimeout(r,100));observer.disconnect();return {legal,times,longTasks,profile:kdPipeFlow.state().profile,theme:kdPipeFlow.state().theme,textureCount:kdPipeFlow.state().stats.textureCount};});
  assert.equal(perf.theme,'ruby');assert.equal(perf.profile,low?'lightweight':'full');if(low)assert.equal(perf.textureCount,0);
  const sorted=perf.times.slice().sort((a,b)=>a-b);report.performance.push({low,clicks:perf.legal,profile:perf.profile,p95Ms:sorted[Math.floor(sorted.length*.95)],p99Ms:sorted[Math.floor(sorted.length*.99)],maxMs:sorted.at(-1),longTasks:perf.longTasks.length,longestTaskMs:Math.max(0,...perf.longTasks)});await q.close();
 }
 assert.deepEqual(report.errors,[]);report.status='PASS';console.log(JSON.stringify(report,null,2));
}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
