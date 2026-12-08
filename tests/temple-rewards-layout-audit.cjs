'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const url=process.env.KD_RUNTIME_URL;assert(url,'Use staged HTTP game URL');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const report={languages:[],errors:[],checks:0,failures:[],scope:'Chromium touch-enabled mobile emulation, real web game; no native ads or physical Android'};
try{
const probe=await browser.newPage();await probe.goto(url);const locales=await probe.evaluate(()=>Object.keys(kdLocalization.languages));await probe.close();assert.equal(locales.length,25);
for(const lang of locales){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});p.on('pageerror',e=>report.errors.push(lang+': '+e.message));p.on('dialog',d=>d.dismiss());
 await p.addInitScript(lang=>{localStorage.setItem('kd6_lang',lang);localStorage.setItem('kd64_coins','3000');localStorage.setItem('kd64_level','17');localStorage.setItem('kd64_completed','{"1":3,"2":2}');},lang);
 await p.goto(url);await p.locator('.kdDailyClose').tap();await p.locator('#kdSplash').waitFor({state:'detached'});
 for(const size of [{width:320,height:568},{width:390,height:844},{width:576,height:1280},{width:844,height:390}]){
  await p.setViewportSize(size);
  for(const screen of ['shop','themes','chest','wheel']){
   try{
    await p.evaluate(screen=>{kdNavigate('home');if(screen==='chest')kdOpenExtras('chest');else if(screen==='wheel')kdOpenWheel();else kdNavigate('shop')},screen);
    if(screen==='themes')await p.locator('[data-shop-section=themes]').tap();
    const box=await p.evaluate(screen=>{
     const s=screen==='chest'?'.kdTempleChest .kdV9Card':screen==='wheel'?'.kdTempleWheelCard':'.kdTempleShop';
     const el=document.querySelector(s),vis=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
     const buttons=[...el.querySelectorAll('button')].filter(vis);
     const bad=buttons.filter(e=>{const r=e.getBoundingClientRect();return r.width<36||r.height<36||r.left< -1||r.right>innerWidth+1}).map(e=>({text:e.innerText,w:e.offsetWidth,h:e.offsetHeight}));
     const text=[...el.querySelectorAll('h1,h2,h3,strong,small,.kdTempleDayLabel,.kdTempleDayAmount,.kdTempleDayHint')].filter(vis).filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent);
     return {overflow:el.scrollWidth>el.clientWidth+2,page:document.documentElement.scrollWidth>innerWidth+1,bad,text,w:el.clientWidth,scroll:el.scrollWidth};
    },screen);
    if(box.overflow||box.page||box.bad.length||box.text.length)report.failures.push({lang,size,screen,box});
    if(screen==='chest'){assert.equal(await p.locator('.kdChestDay').count(),7);assert.deepEqual(await p.locator('.kdChestDay').evaluateAll(es=>es.map(e=>[e.dataset.coins,e.dataset.hints])),Array.from({length:7},(_,i)=>['20',i===6?'1':'0']));await p.locator('#v9Close').tap();}
    else if(screen==='wheel'){assert.equal(await p.locator('.kdWheelDisc path').count(),8);await p.locator('.kdWheelClose').tap();}
    else if(screen==='themes'){assert.equal(await p.locator('#kdShop-themes .kdRefTheme:visible').count(),6);await p.locator('[data-shop-section=packs]').tap();assert.equal(await p.locator('[data-shop-buy]:visible').count(),3);}
    else{
     assert.equal(await p.locator('[data-shop-buy]:visible').count(),3);
     assert.equal(await p.locator('#kdShop-themes:visible').count(),0);
     const actions=await p.locator('.kdTempleQuickCard').evaluateAll(cards=>cards.map(card=>{
      const title=card.querySelector('.kdApprovedOfferArt').firstElementChild;
      const picture=card.querySelector('.kdApprovedOfferPicture').getBoundingClientRect();
      const button=card.querySelector('[data-shop-daily], .kdWheelCardAction, :scope[data-shop-ad]>span:last-child');
      const action=button.getBoundingClientRect(),range=document.createRange();
      range.selectNodeContents(title);
      return {height:action.height,width:action.width,pictureEnds:picture.bottom,buttonTop:action.top,
       textEnds:range.getBoundingClientRect().bottom,pictureTop:picture.top,
       titleSize:parseFloat(getComputedStyle(title).fontSize),buttonSize:parseFloat(getComputedStyle(button).fontSize)};
     }));
     assert.equal(actions.length,3);
     for(const a of actions){
      assert(a.height>=44 && a.width>=44,'Quick offer touch target');
      assert(a.titleSize>=12 && a.buttonSize>=13,'Quick offer type size');
      assert(a.textEnds<=a.pictureTop+1 && a.pictureEnds<=a.buttonTop+1,'Quick offer artwork overlaps text or action');
      assert(Math.abs(a.buttonTop-actions[0].buttonTop)<=1,'Quick offer button alignment');
     }
    }
    report.checks++;
   }catch(e){report.failures.push({lang,size,screen,error:String(e)});await p.evaluate(()=>{document.querySelector('.kdWheelClose')?.click();document.querySelector('#v9Close')?.click()});}
  }
 }
 report.languages.push(lang);await p.close();console.log(lang,report.checks,report.failures.length);
}
}finally{await browser.close();fs.writeFileSync(process.env.KD_TEMPLE_LAYOUT_REPORT||'/tmp/kd-temple-layout.json',JSON.stringify(report,null,2));}
assert.deepEqual(report.errors,[]);assert.deepEqual(report.failures,[]);console.log('PASS: 25 languages x four viewports x four screens, real touch tabs and dismissals');
})().catch(e=>{console.error(e);process.exitCode=1});
