'use strict';
// Current engine and four-pass renderer; no dependency on archived commits.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),H=require('./energy-wave-harness.cjs');
const fs=require('fs'),path=require('path'),http=require('http'),root=H.root;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);if(!f.startsWith(root+'/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const errors=[];try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 p.on('pageerror',e=>errors.push(e.message));await H.initialize(p,{base});
 for(const theme of ['gold','ice','fire','shadow','emerald','ruby']){
  await H.select(p,1);await H.theme(p,theme);await p.clock.runFor(2400);
  const before=await H.snapshot(p);
  await H.rotate(p,4);const after=await H.snapshot(p);
  await p.clock.runFor(350);const early=await H.state(p);await p.clock.runFor(550);const middle=await H.state(p);
  assert.equal(middle.theme,theme);assert.equal(middle.profile,'full');assert(middle.canvas);
  assert(middle.effects.waves.length&&middle.effects.rings.length&&middle.effects.reflections.length,theme+' four-layer moving wave');
  assert(middle.effects.layers.settled&&middle.effects.layers.channel&&middle.effects.layers.wave&&middle.effects.layers.rings,theme+' drawn layers');
  for(const layer of ['waves','rings','reflections'])assert(middle.effects[layer].every(w=>middle.edges.some(e=>e.id===w.id)),theme+' active reciprocal edges '+layer);
  assert(early.effects.reflections.length&&middle.effects.reflections.length);assert.notDeepEqual(early.effects.reflections[0].center,middle.effects.reflections[0].center,theme+' moving reflection');
  assert.deepEqual(await H.snapshot(p),after,theme+' animation cannot affect saves or wallet');
  await p.clock.runFor(2400);const settled=await H.state(p);assert(!settled.effects.waves.length&&!settled.effects.rings.length);assert(settled.effects.layers.settled);
  const frame=settled.stats.frames;await p.clock.runFor(400);assert.equal((await H.state(p)).stats.frames,frame,theme+' idle does not repaint');
  const broken=await H.nextMove(p,{breakLink:true});assert(broken.lost.length);await H.rotate(p,broken.i);const state=await H.state(p);assert(broken.lost.every(id=>!state.edges.some(e=>e.id===id)));
  await p.clock.runFor(320);assert.equal((await H.state(p)).fading,0);
  await p.locator('#undo').click();assert.deepEqual((await H.snapshot(p)).tiles,after.tiles);
  assert.equal((await H.snapshot(p)).coins,before.coins);assert.equal((await H.snapshot(p)).hints,before.hints);
  const beforeOff=await H.snapshot(p);
  await p.evaluate(()=>{kdNavigate('settings');document.querySelector('[data-setting=glow]').click();kdNavigate('game');kdSetPaused(true)});
  await p.clock.runFor(100);assert(!(await H.state(p)).enabled);assert.equal(await p.locator('#kdPipeFlowCanvas').count(),0);assert.deepEqual(await H.snapshot(p),beforeOff);
  await p.evaluate(()=>{kdNavigate('settings');document.querySelector('[data-setting=glow]').click();kdNavigate('game');kdSetPaused(true)});
  await p.clock.runFor(2400);assert((await H.state(p)).canvas);
 }
 await H.select(p,1);await H.solve(p);await p.clock.runFor(300);assert((await H.state(p)).wave);await p.clock.runFor(2500);assert.equal((await H.state(p)).wave,null);assert(await p.locator('.kdWinPanel').isVisible());
 for(const config of [{low:true},{reduce:true}]){
  const q=await b.newPage({viewport:{width:320,height:568}});q.on('pageerror',e=>errors.push(e.message));await H.initialize(q,{base,...config});await H.rotate(q,4);await q.clock.runFor(900);const active=await H.state(q);
  assert.equal(active.profile,config.low?'lightweight':'still');assert(active.effects.layers.settled);
  if(config.low){assert(active.effects.layers.wave&&active.effects.layers.channel);assert(!active.effects.reflections.length,'Existing lightweight path has no reflection buffers');}
  else {assert(!active.effects.waves.length&&!active.effects.rings.length&&!active.effects.reflections.length);}
  await q.clock.runFor(2400);const frame=(await H.state(q)).stats.frames;await q.clock.runFor(400);assert.equal((await H.state(q)).stats.frames,frame);
  await q.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS six themes: moving four-pass effects, real edges, moving reflections, break/fade/undo/off/on, finite completion, lightweight/reduced motion, unchanged engine save/wallet');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
