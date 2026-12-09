'use strict';
// The observer exists in the served test copy, never production. Compare
// each incrementally refreshed stone mask against the complete reference
// repaint for the same real engine state, across all six themes.
const {chromium}=require('playwright'),H=require('./energy-wave-harness.cjs'),assert=require('assert/strict'),fs=require('fs'),path=require('path'),http=require('http');
const root=H.root,src=fs.readFileSync(path.join(root,'pipe-flow.js'),'utf8'),mount=' window.kdPipeFlow={';
assert.equal(src.split(mount).length,2);
const observed=src.replace("  const painter=full?stencilContext:stoneScratchContext;\n  painter.save();","  window.__stencilCounts??={full:0,partial:0};window.__stencilCounts[full?'full':'partial']++;\n  const painter=full?stencilContext:stoneScratchContext;\n  painter.save();").replace(mount,`
 window.__compareStoneStencil=()=>{
  if(!rect||!boxes.length||low||staticOnly())return null;
  if(stoneStencilDirty){rebuildStoneStencil();stoneStencilDirty=false;}
  const w=stoneStencil.width,h=stoneStencil.height,first=stencilContext.getImageData(0,0,w,h).data;
  stoneDirtyAll=true;rebuildStoneStencil();
  const reference=stencilContext.getImageData(0,0,w,h).data;
  let difference=0,maximum=0,locations=[];for(let i=3;i<first.length;i+=4){const delta=Math.abs(first[i]-reference[i]);if(delta){difference++;maximum=Math.max(maximum,delta);if(locations.length<12)locations.push([Math.floor(i/4)%w,Math.floor(i/4/w),i%4,first[i],reference[i]]);}}
  return {difference,maximum,locations,width:w,height:h,counts:{...window.__stencilCounts}};
 };
${mount}`);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);if(!f.startsWith(root+'/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(f===path.join(root,'pipe-flow.js')?observed:fs.readFileSync(f));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(String(e)));await H.initialize(p,{base:'http://127.0.0.1:'+server.address().port+'/',low:false,reduce:false});
 let checks=0,worst=0,maxFraction=0;
 for(const theme of ['gold','ice','fire','shadow','emerald','ruby'])for(const level of [1,6,152]){
  await H.select(p,level);await H.theme(p,theme);await p.clock.runFor(500);
  const options=await p.evaluate(()=>[...document.querySelectorAll('#board>.tile:not(.good)')].map(t=>Number(t.dataset.i)));
  for(const i of options.slice(0,5)){
   await H.rotate(p,i);await p.clock.runFor(250);const a=await p.evaluate(()=>__compareStoneStencil());
   assert(a,theme+'/'+level);worst=Math.max(worst,a.maximum);
   // Rasterizing complete silhouettes in an unclipped scratch canvas
   // must produce an identical alpha mask to the full repaint.
   const fraction=a.difference/(a.width*a.height);maxFraction=Math.max(maxFraction,fraction);
   assert.equal(a.difference,0,JSON.stringify({theme,level,i,...a,fraction}));checks++;
  }
 }
 const counts=await p.evaluate(()=>__stencilCounts);assert(counts.partial>0);assert.deepEqual(errors,[]);console.log('PASS',checks,'actual rotated masks, six themes, 4×4–8×8; full vs dirty alpha bounds, partial repaints',counts.partial,'maximum alpha delta',worst,'maximum fraction',maxFraction);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
