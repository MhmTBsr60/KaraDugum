'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const game = require('./energy-wave-harness.cjs');

const out = process.env.KD_TEST4_REPORT || '/tmp/kd-test4-layout';
fs.mkdirSync(out,{recursive:true});
const server = http.createServer((req,res)=>{
  const file = path.resolve(game.root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(game.root + '/') || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404).end(); return;
  }
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
async function settle(page){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function fit(page,root,selectors){
  const proof=await page.evaluate(({root,selectors})=>{
    const screen=document.querySelector(root);
    const usable=document.body.getBoundingClientRect();
    const bad=[];
    for(const selector of selectors){
      const node=document.querySelector(selector);
      if(!node){bad.push({selector,missing:true});continue;}
      const rect=node.getBoundingClientRect();
      const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      if(rect.top < usable.top-1 || rect.bottom > usable.bottom+1 || rect.left < usable.left-1 ||
         rect.right > usable.right+1 || rect.height<43 ||
         (!node.disabled && !node.contains(hit)))bad.push({selector,rect:rect.toJSON(),interceptor:hit?.outerHTML.slice(0,180)});
    }
    return {size:[innerWidth,innerHeight],lang:document.documentElement.lang,
      overflow:screen.scrollHeight-screen.clientHeight,bad,
      overhang:[...screen.querySelectorAll('button,section,footer')].filter(e=>e.getBoundingClientRect().bottom>usable.bottom+1).map(e=>[e.className,e.getBoundingClientRect().bottom])};
  },{root,selectors});
  assert(proof.overflow<=1,JSON.stringify({root,...proof}));
  assert.deepEqual(proof.bad,[],JSON.stringify({root,...proof}));
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{localStorage.setItem('kd6_lang','tr');localStorage.setItem('kd64_level','152');localStorage.setItem('kd64_completed',JSON.stringify({1:3,2:3,3:3}));});
    await page.goto(base+'index.html');
    await page.locator('.kdDailyClose').click();
    await page.locator('#kdSplash').waitFor({state:'detached'});
    const languages=await page.evaluate(()=>Object.keys(kdLocalization.languages));
    let checks=0;
    for(const [width,height] of [[320,568],[360,640],[390,780],[430,932],[844,390],[390,844]]){
      await page.setViewportSize({width,height});
      if(height===844) await page.evaluate(()=>{
        // Browser layout viewport remains tall while system bars reduce the visible rectangle.
        for(const [name,value] of Object.entries({height:780,width:374,offsetTop:24,offsetLeft:8}))
          Object.defineProperty(visualViewport,name,{configurable:true,get:()=>value});
        visualViewport.dispatchEvent(new Event("resize"));
      });
      for(const code of languages){
        await page.evaluate(code=>{localStorage.setItem('kd6_lang',code);kdNavigate('shop');},code);
        await settle(page);
        await fit(page,'#kdShell',['[data-shop-buy="30"]','[data-shop-daily]','[data-shop-spin]','[data-shop-ad]']);
        await page.evaluate(()=>kdNavigate('levels'));await settle(page);
        await fit(page,'#kdShell',['[data-chapter="6"]','.kdRegionAll','.kdRegionShortcuts .kdGoalCard button','[data-go="daily"]','[data-go="workshop"]']);
        await page.evaluate(()=>{kdNavigate('home');kdOpenExtras('chest');});await settle(page);
        await fit(page,'.kdTempleChest .kdV9Card',['.kdTempleChestClaim button','#v9Close']);
        await page.locator('#v9Close').click();
        // Isolated fixture for the two wheel states. No actual ad or award is issued.
        for(const freeUsed of [false,true]){
          await page.evaluate(freeUsed=>{
            const date=new Date().toLocaleDateString('en-CA');
            localStorage.setItem('kd64_shopWheelDate',JSON.stringify(freeUsed?date:''));
            localStorage.setItem('kd64_wheelState',JSON.stringify({date,freeUsed,adCount:0,adGoal:2,bonusUsed:false,pending:null,lastResult:freeUsed?{id:'fixture',label:'20 kristal',prizeIndex:6,multiplier:1}:null}));
            kdOpenWheel();
          },freeUsed);
          await settle(page);
          await fit(page,'.kdTempleWheelCard',['.kdWheelClose',freeUsed?'.kdWheelAd':'.kdWheelSpin']);
          await page.locator('.kdWheelClose').click();
        }
        checks+=5;
      }
      console.log('PASS',width,height,languages.length,'languages');
    }
    assert.equal(checks,750);
    await page.evaluate(()=>{for(const name of ["height","width","offsetTop","offsetLeft"])delete visualViewport[name];visualViewport.dispatchEvent(new Event("resize"));});
    // Use real touch events to open both shortcuts and return.
    await page.setViewportSize({width:390,height:780});
    await page.evaluate(()=>{localStorage.setItem('kd6_lang','tr');kdNavigate('levels')});
    await page.locator('.kdRegionShortcuts [data-go="daily"]').tap();
    assert(await page.locator('#kdShell').innerText().then(s=>s.includes('GÜNÜN BULMACASI')));
    await page.evaluate(()=>kdNavigate('levels'));
    await page.locator('.kdRegionShortcuts [data-go="workshop"]').tap();
    assert(await page.locator('#kdShell').innerText().then(s=>s.includes('Mekanik Atölyesi')));
    assert.deepEqual(errors,[]);
    await page.close();

    // Real solution of the first puzzle, finite celebration then visible result.
    const win=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true});
    await game.initialize(win,{base});
    await game.solve(win);await win.clock.runFor(2500);
    const layer=await win.evaluate(()=>{
      const canvas=document.querySelector('#kdPipeFlowCanvas'),modal=document.querySelector('#modal'),dialog=modal.querySelector('.dialog');
      return {parent:canvas?.parentElement.tagName,canvasZ:Number(getComputedStyle(canvas).zIndex),
        modalZ:Number(getComputedStyle(modal).zIndex),opacity:Number(getComputedStyle(dialog).opacity),
        showing:modal.classList.contains('show'),celebrating:document.body.classList.contains('kdFlowCelebrating')};
    });
    assert(layer.showing && !layer.celebrating && layer.parent==='BODY' && layer.canvasZ<layer.modalZ && layer.opacity===1,JSON.stringify(layer));
    await win.screenshot({path:path.join(out,'win-modal.png')});
    console.log('PASS 750 no-scroll route/state cases (including visual safe rectangles), real shortcut touch events, solved modal stacking',JSON.stringify(layer));
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1});
