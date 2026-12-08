/* Run with KD_SHOP_BASE=/path/to/previous/source KD_SHOP_SAMPLES=3
   CHROMIUM_PATH=/usr/bin/chromium node tests/shop-entry-profile.cjs.
   Each URL/gesture starts with a fresh browser context. Two RAF timestamps
   bound the presentation opportunity; they do not measure physical scan-out.
   Markup instrumentation is enabled in separate, uncounted contexts. */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium,serve,root}=require('./ux-harness.cjs');
const profiles=[
  {name:'normal',width:360,height:800,dpr:2,cpu:4,cores:8,ram:8},
  {name:'low',width:320,height:568,dpr:1,cpu:6,cores:2,ram:2}
];

async function sample(browser, base, profile, instrument, touch=false) {
  const {width,height,dpr,cpu}=profile;
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:true,hasTouch:true,locale:'tr-TR'});
  try{
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const cdp=await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
    await page.addInitScript(({cores,ram})=>{
      Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>cores});
      Object.defineProperty(navigator,'deviceMemory',{get:()=>ram});
      localStorage.setItem('kd64_level','300');
      localStorage.setItem('kd64_completed',JSON.stringify(Object.fromEntries(Array.from({length:300},(_,i)=>[i+1,1]))));
      localStorage.setItem('kd5_glow','1');
      localStorage.setItem('kd6_lang','tr');
      localStorage.setItem('kd64_coins','1200');
      localStorage.setItem('kd64_dailyDate',JSON.stringify(new Date().toLocaleDateString('en-CA')));
    },profile);
    await page.goto(base+'/index.html');
    await page.locator('#kdSplash').waitFor({state:'detached'});
    await page.evaluate(()=>document.querySelector('.kdDailyClose')?.click());
    if(touch){
      // Start inside the page on trusted input, excluding Playwright's wait for actionability.
      await page.evaluate(()=>{
        let down,clicked;
        document.addEventListener('pointerdown',event=>{if(event.isTrusted&&event.pointerType==='touch')down=performance.now()},{capture:true,once:true});
        document.addEventListener('click',()=>{clicked=performance.now()},{capture:true,once:true});
        window.__shopTouch=new Promise(resolve=>document.addEventListener('click',event=>{
          const handled=performance.now();
          requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({
            trusted:event.isTrusted,handlerMs:handled-clicked,twoFramesMs:performance.now()-clicked,
            pointerToTwoFramesMs:performance.now()-down,visible:!!document.querySelector('#kdShop-packs:not([hidden])')
          })));
        },{once:true}));
      });
      await page.locator('.kdHotShop').tap();
      const result=await page.evaluate(()=>window.__shopTouch);
      assert(result.trusted&&result.visible&&Number.isFinite(result.pointerToTwoFramesMs));
      assert.deepEqual(errors,[]);return result;
    }
    const metrics=await page.evaluate(async instrument=>{
      const shell=document.getElementById('kdShell'), data={};let section;
      if(instrument){
        const svg=window.kdPipeSvg,html=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
        const decorate=window.kdApprovedUI.decorateShell;
        window.kdApprovedUI.decorateShell=function(...args){
          const start=performance.now();try{return decorate(...args)}finally{section.decorateMs+=performance.now()-start}
        };
        window.kdPipeSvg=function(...args){
          const start=performance.now(),result=svg(...args);section.pipeCalls++;section.pipeMs+=performance.now()-start;return result;
        };
        Object.defineProperty(shell,'innerHTML',{configurable:true,get(){return html.get.call(this)},set(markup){
          const start=performance.now();html.set.call(this,markup);section.parseMs+=performance.now()-start;section.markupChars+=markup.length;
        }});
      }
      const frames=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const stages=[
        ['hints',()=>kdNavigate('shop')],
        ['themes',()=>document.querySelector('[data-shop-section=themes]').click()],
        ['returnHints',()=>document.querySelector('[data-shop-section=packs]').click()]
      ];
      await frames();
      for(const [name,action] of stages){
        section={pipeCalls:0,pipeMs:0,parseMs:0,decorateMs:0,markupChars:0};
        const start=performance.now();action();const handled=performance.now();
        await frames();const painted=performance.now();
        const current=document.querySelector('.kdTempleTabPanel:not([hidden])');
        if(current?.id!==(name==='themes'?'kdShop-themes':'kdShop-packs'))throw Error('Wrong visible panel');
        const pipes=shell.querySelectorAll('.kdRefThemeGrid .kdSculptedPipe');
        if(name==='themes'&&(pipes.length!==54||shell.querySelectorAll('.kdRefThemeGrid .kdLivePreview').length!==6))throw Error('Incomplete six theme previews');
        if(document.querySelectorAll('[data-shop-theme]').length!==6)throw Error('Incomplete ownership controls');
        data[name]={handlerMs:handled-start,twoFramesMs:painted-start,pipes:pipes.length,
          shellNodes:instrument?shell.querySelectorAll('*').length:undefined,...(instrument?section:{})};
      }
      return data;
    },instrument);
    assert.deepEqual(errors,[]);return metrics;
  }finally{await context.close()}
}
(async()=>{
  const before=process.env.KD_SHOP_BASE;
  const {server,url}=await serve({beforeRoot:path.resolve(before||root)});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    const count=Number(process.env.KD_SHOP_SAMPLES||5),report={browser:browser.version(),count,profiles:{}};
    const variants=before?['before','after']:['after'];
    for(const profile of profiles){
      const results=report.profiles[profile.name]={config:profile};
      for(const key of variants)results[key]={samples:[],touch:[],diagnostic:null};
      for(let i=0;i<count;i++)for(const key of i%2?[...variants].reverse():variants){
        const metrics=await sample(browser,url+'/'+key,profile,false);
        results[key].samples.push(metrics);
        results[key].touch.push(await sample(browser,url+'/'+key,profile,false,true));
        if(key==='after')assert.equal(metrics.hints.pipes,0,'Hidden decorative previews must not be constructed on entry');
      }
      for(const key of variants)results[key].diagnostic=await sample(browser,url+'/'+key,profile,true);
    }
    console.log(JSON.stringify(report,null,2));
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
