'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const H=require('./energy-wave-harness.cjs');

// Compare the actual canvas at identical distances along a solved game's wave.
// Only the served test copies expose this clock. No change to the game clock,
// puzzle, renderer scheduling, or local storage in the production application.
const mount=' window.kdPipeFlow={';
const probe=`
 window.sampleCompletionPixels=async elapsed=>{
  if(!wave)throw Error('Completion event missing');
  cancelAnimationFrame(frame);frame=0;
  render(wave.start+elapsed);
  cancelAnimationFrame(frame);frame=0;
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',pixels));
  return {hash:Array.from(digest).join('.'),width:canvas.width,height:canvas.height,
    layers:effects.layers,edges:net.edges.length,completed:!wave};
 };
`;
async function sample(browser,base,source,level,theme,low,workerAllowed,baselineLayout){
 const page=await browser.newPage({viewport:{width:393,height:873}});
 try{
  await page.addInitScript(({low,workerAllowed,theme})=>{
   Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>low?2:8});
   Object.defineProperty(navigator,'deviceMemory',{get:()=>low?2:8});
   if(!workerAllowed)window.Worker=undefined;
   else {
    const NativeWorker=window.Worker;
    window.Worker=class extends NativeWorker{
     constructor(...args){super(...args);this.addEventListener('message',ev=>{if(Array.isArray(ev.data)&&ev.data[0] instanceof ImageBitmap)window.seenTextureBatch=true;});}
    };
   }
   localStorage.setItem('kd64_shopTheme_'+theme,'true');
   localStorage.setItem('kd64_level','300');localStorage.setItem('kd64_hintCoupons','3000');
   localStorage.setItem('kd3_sound','0');localStorage.setItem('kd6_lang','tr');
  },{low,workerAllowed,theme});
  assert.equal(source.split(mount).length,2);
  await page.route('**/pipe-flow.js',r=>r.fulfill({contentType:'text/javascript',body:source.replace(mount,probe+mount)}));
  if(baselineLayout)await page.route('**/gameplay-ui.js',r=>r.fulfill({contentType:'text/javascript',body:baselineLayout}));
  await H.initialize(page,{base,seed:false,deviceOverride:false});
  await H.select(page,level);
  await H.theme(page,theme);
  assert.equal((await H.state(page)).theme,theme);
  await page.evaluate(()=>{
   for(let i=0;i<800&&!kdGetLearningState().locked;i++)document.getElementById('hint').click();
   if(!kdGetLearningState().locked)throw Error('Actual engine did not complete level');
  });
  await page.clock.runFor(32);
  if(workerAllowed&&!low){
   const deadline=Date.now()+10000;
   while(!await page.evaluate(()=>window.seenTextureBatch)&&Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,20));
   }
   assert(await page.evaluate(()=>window.seenTextureBatch),'Texture worker must return real bitmaps');
  }
  const samples=[];
  for(const ms of [250,510,795,1080,1350,1660,2010,2250]){
   samples.push(await page.evaluate(ms=>sampleCompletionPixels(ms),ms));
  }
  assert(samples.some(s=>s.layers.wave&&s.layers.rings&&s.layers.channel));
  assert(samples.at(-1).completed&&samples.at(-1).layers.settled);
  assert(new Set(samples.map(s=>s.hash)).size>=6);
  return samples;
 }finally{await page.close();}
}
module.exports=async(browser,base)=>{
 const baseline=execFileSync('git',['show','b133ea4:pipe-flow.js'],{cwd:H.root,encoding:'utf8'});
 const oldLayout=execFileSync('git',['show','b133ea4:gameplay-ui.js'],{cwd:H.root,encoding:'utf8'});
 const current=fs.readFileSync(path.join(H.root,'pipe-flow.js'),'utf8');
 for(const theme of ['gold','ice','fire','shadow','emerald','ruby'])for(const level of [76,151])for(const low of [false,true]){
  const old=await sample(browser,base,baseline,level,theme,low,false,oldLayout);
  for(const workerAllowed of low?[true]:[true,false]){
   const next=await sample(browser,base,current,level,theme,low,workerAllowed);
   assert.deepEqual(next,old,`${theme} level ${level} low=${low} worker=${workerAllowed}: original RGBA and all layers at eight times`);
   console.log('PASS eight identical completion frames',theme,level,low?'lightweight':workerAllowed?'worker':'synchronous fallback');
  }
 }
};
