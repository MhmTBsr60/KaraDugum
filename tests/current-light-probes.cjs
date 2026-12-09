'use strict';
const assert = require('node:assert/strict');
const {PNG} = require('playwright-core/lib/utilsBundle');
const {chromium,serve} = require('./ux-harness.cjs');
const H = require('./energy-wave-harness.cjs');

function changedPixels(left,right){
 const a=PNG.sync.read(left), b=PNG.sync.read(right);
 assert.equal(a.width,b.width);assert.equal(a.height,b.height);
 let count=0;
 for(let i=0;i<a.data.length;i+=4){
  if(Math.max(...[0,1,2].map(k=>Math.abs(a.data[i+k]-b.data[i+k])))>8)count++;
 }
 return count;
}

async function run(kind){
 const {server,url}=await serve();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try {
  const cases=kind==='pixels'?[[320,568],[393,873],[844,390]]:[[393,873]];
  for(const [width,height] of cases)for(const limited of [false,true]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{window.__nativeDraws=0;window.KaraNative={drawTapLight(){window.__nativeDraws++;return true},setTapLightEnabled(){}}});
   await H.initialize(p,{base:url+'/after/',low:limited});
   const before=await H.snapshot(p),tile=p.locator('#board>.tile').nth(4);
   const box=await tile.boundingBox(),cdp=await p.context().newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
   await p.clock.runFor(500);assert.deepEqual(await H.snapshot(p),before);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.clock.runFor(880);
   const after=await H.snapshot(p),flow=await H.state(p);
   assert.equal(after.game.moves,before.game.moves+1);
   assert.equal(flow.profile,limited?'lightweight':'full');
   assert(flow.effects.waves.length>0&&flow.effects.waves.every(w=>flow.edges.some(edge=>edge.id===w.id)));
   assert.equal(await p.evaluate(()=>window.__nativeDraws),0);
   assert.equal(await p.locator('.kdTapGlint').count(),0);
   if(kind==='pixels'){
    const canvas=p.locator('#kdPipeFlowCanvas'),board=p.locator('#board');
    const on=await board.screenshot();
    await canvas.evaluate(e=>e.style.setProperty('visibility','hidden','important'));
    const off=await board.screenshot();
    const negative=await board.screenshot();
    assert(changedPixels(on,off)>20,'Composited board must show energy pixels');
    assert.equal(changedPixels(off,negative),0,'Invisible canvas cannot pass pixel proof');
    await canvas.evaluate(e=>e.style.removeProperty('visibility'));
   }
   await p.locator('#undo').click();await p.clock.runFor(300);
   const undo=await H.snapshot(p);assert.deepEqual(undo.tiles,before.tiles);assert.equal(undo.coins,before.coins);assert.equal(undo.hints,before.hints);
   await p.evaluate(()=>{kdNavigate('settings');document.querySelector('[data-setting=glow]').click();kdNavigate('game')});
   await tile.tap();await p.clock.runFor(600);assert.equal((await H.state(p)).enabled,false);
   assert.equal(await p.locator('#kdPipeFlowCanvas,.kdTapGlint').count(),0);
   assert.deepEqual(errors,[]);await p.close();
  }
  console.log('PASS current pipe energy:',kind);
 }finally{await browser.close();server.close()}
}
module.exports={run};
