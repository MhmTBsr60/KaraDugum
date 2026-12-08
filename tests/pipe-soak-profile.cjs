/* One measured run. Alternate two immutable source directories at least three times per profile.
   KD_PERF_ROOT=... PERF_OUT=... PIPE_PROFILE=normal|low CHROMIUM_PATH=... node tests/pipe-soak-profile.cjs */
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict'),{chromium}=require('playwright'),trace=require('./mobile-render-trace.cjs');
const root=path.resolve(process.env.KD_PERF_ROOT||path.join(__dirname,'..'));
const out=path.resolve(process.env.PERF_OUT||'/tmp/kd-pipe-soak'),profile=process.env.PIPE_PROFILE||'normal';
const specs={normal:{width:360,height:800,dpr:2,cpu:4,cores:8,ram:8},low:{width:320,height:568,dpr:1,cpu:6,cores:2,ram:2}};
assert(Object.hasOwn(specs,profile));const spec=specs[profile],digest=data=>crypto.createHash('sha256').update(data).digest('hex');
fs.mkdirSync(out,{recursive:true});
const files=['index.html','pipe-flow.js','theme-renderer.js','board-renderer.js','gameplay-ui.js','wheel.js','wheel-motion.js','approved-ui.js','approved-ui.css'];
const hashes=()=>Object.fromEntries(files.map(name=>[name,digest(fs.readFileSync(path.join(root,name)))])),source=hashes();
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),anchor="const savedGame=get64('activeGame',null);";
assert.equal(html.split(anchor).length,2);
const observedHtml=html.replace(anchor,'window.__soakState=()=>({level,n,mode,locked,moves,history:history.length,blocked:window.kdExtra.blockedIndex,tiles:tiles.slice(),hints,usedHints,undos});'+anchor);
const flow=fs.readFileSync(path.join(root,'pipe-flow.js'),'utf8');
const functions=['geometry','refreshSegments','rebuildSettled','planEnergy','lumenTexture','render','rebuildStoneStencil','drawSettled','drawStoneReflections','drawChannel','drawCrest','drawRing'];
if(flow.includes('function paintSettled('))functions.push('paintSettled');
const hooks=functions.map(name=>{assert(new RegExp('function '+name+'\\(').test(flow),name+' instrumentation anchor');return name+"=measure('"+name+"',"+name+");"}).join('\n');
const mount=' window.kdPipeFlow={';
assert.equal(flow.split(mount).length,2);
// The wrappers are inserted into the served copy only, identically for both variants.
// Record raw intervals, not one expensive user-timing event per texture or edge.
const observedFlow=flow.replace(" const board=document.getElementById('board')",` const requestAnimationFrame=callback=>window.requestAnimationFrame(measure('energyRaf',callback));
 function measure(name,callback){return function(...args){const p=window.__pipePhases;if(!p)return callback.apply(this,args);
 const start=performance.now(),misses=p.misses;
 try{return callback.apply(this,args);}finally{const key=name==='lumenTexture'?(p.misses===misses?'textureHit':'textureMiss'):name;
 (p.times[key]||=[]).push(start,performance.now());}}}
 const board=document.getElementById('board')`).replace(mount,`
 ${hooks}
 const textureLookup=channelTextures.get.bind(channelTextures);
 channelTextures.get=key=>{const value=textureLookup(key);if(!value&&window.__pipePhases)window.__pipePhases.misses++;return value;};
${mount}`);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
 res.end(file===path.join(root,'index.html')?observedHtml:file===path.join(root,'pipe-flow.js')?observedFlow:fs.readFileSync(file));
});
async function bounded(promise){let t;try{return await Promise.race([promise,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('Unresponsive beyond 20 seconds: 100-click sub-batch')),20000);})]);}finally{clearTimeout(t);}}
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const errors=[],report={profile,spec,source,warmupClicks:40,watchdogMs:20000,browser:await b.version(),completed:0,errors};
 try{
  const ctx=await b.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:spec.dpr,isMobile:true,hasTouch:true,locale:'tr-TR',reducedMotion:'no-preference'});
  await ctx.addInitScript(spec=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>spec.cores});Object.defineProperty(navigator,'deviceMemory',{get:()=>spec.ram});localStorage.setItem('kd64_level','300');localStorage.setItem('kd64_completed',JSON.stringify(Object.fromEntries(Array.from({length:300},(_,i)=>[i+1,1]))));localStorage.setItem('kd6_lang','tr');localStorage.setItem('kd5_glow','1');},spec);
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
  const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:spec.cpu});
  await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');await p.locator('.kdDailyClose').click();await p.locator('#kdSplash').waitFor({state:'detached'});
  const select=()=>p.evaluate(()=>{kdSelectLevel(152);kdNavigate('game');kdLearning.leave();});
  await select();
  const clicks=({offset,n})=>p.evaluate(async({offset,n})=>{
   let previous=window.__soakFrameStart;
   for(let i=offset;i<offset+n;i++){
    if(__soakState().locked)throw Error('Unexpected win');
    const cells=[...document.querySelectorAll('#board>.tile:not(.good)')],target=cells[(i*11+5)%cells.length];
    window.__soakInput?.push(Number(target.dataset.i));const start=performance.now();target.click();
    if(window.__pipePhases)window.__pipePhases.times.dispatch.push(start,performance.now());
    await new Promise(r=>requestAnimationFrame(r));const now=performance.now();
    if(window.__pipePhases&&previous!==undefined)window.__pipePhases.frames.push(now-previous);
    previous=now;
   }
   window.__soakFrameStart=previous;
   return __soakState();
  },{offset,n});
  await bounded(clicks({offset:0,n:40}));await select();await p.waitForTimeout(2400);await cdp.send('HeapProfiler.collectGarbage');
  report.initial=await p.evaluate(()=>__soakState());assert.equal(report.initial.moves,0);assert.equal(report.initial.n,8);
  report.device=await p.evaluate(()=>({cores:navigator.hardwareConcurrency,ram:navigator.deviceMemory,flow:kdPipeFlow.state().profile,glow:kdPipeFlow.state().enabled,reduce:matchMedia('(prefers-reduced-motion:reduce)').matches}));
  assert.equal(report.device.flow,profile==='normal'?'full':'lightweight');assert(report.device.glow&&!report.device.reduce);
  await p.evaluate(()=>{window.__phoneMetrics={longTasks:[]};new PerformanceObserver(l=>{for(const e of l.getEntries())__phoneMetrics.longTasks.push({start:e.startTime,duration:e.duration});}).observe({type:'longtask'});});
  const anchor=await trace.start(cdp,p);
  await p.evaluate(()=>{window.__pipePhases={misses:0,times:{dispatch:[]},frames:[]};});
  for(let batch=0;batch<4;batch++){
   for(let offset=0;offset<500;offset+=100){
    await p.evaluate(()=>{window.__soakFrameStart=performance.now();});
    const status=await bounded(clicks({offset,n:100}));report.completed+=100;assert.equal(status.moves,report.completed);assert(status.history<=120);
    const block=await p.evaluate(()=>{const x=window.__pipePhases;window.__pipePhases={misses:0,times:{dispatch:[]},frames:[]};return x;});
    fs.appendFileSync(path.join(out,'phases.ndjson'),JSON.stringify(block)+'\n');
    if(report.completed%500===0)console.log('Completed '+report.completed+' real inputs');
   }
   await p.evaluate(i=>performance.mark('kd-soak-gc-begin-'+i),batch);await cdp.send('HeapProfiler.collectGarbage');await p.evaluate(i=>performance.mark('kd-soak-gc-end-'+i),batch);
  }
  report.end=await p.evaluate(()=>__soakState());assert(!report.end.locked&&report.end.moves===2000);
  await p.evaluate(()=>{window.__pipePhases=null;});
  const time=await p.evaluate(()=>performance.now());report.durationMs=time-anchor;
  await p.waitForTimeout(80);
  Object.assign(report,await trace.finish(cdp,p,out,anchor,{longTaskIndex:0},report.end));
  await p.reload();await p.locator('#kdSplash').waitFor({state:'detached'});const restored=await p.evaluate(()=>__soakState());
  assert.deepEqual(restored.tiles,report.end.tiles);assert.equal(restored.moves,report.end.moves);report.reloadPreserved=true;
  assert.deepEqual(hashes(),source);assert.deepEqual(errors,[]);report.passed=true;
 }catch(e){errors.push(e.message);throw e;}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await b.close();server.close();}
}
if(fs.existsSync(path.join(out,'phases.ndjson')))throw Error('Supply a new PERF_OUT directory for each run');
main().catch(e=>{console.error(e);process.exitCode=1;});
