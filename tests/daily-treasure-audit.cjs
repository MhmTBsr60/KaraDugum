'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const repo=path.resolve(__dirname,'..'),root=process.env.KD_RUNTIME_ROOT||repo,out=process.env.KD_TREASURE_REPORT||path.join(require('node:os').tmpdir(),'kd-vault-660-audit');fs.mkdirSync(out,{recursive:true});
const report={status:'RUNNING',phoneVerified:false,apkAssetsTested:root!==repo&&!process.env.KD_RUNTIME_URL,stagedWebAssetsTested:root!==repo&&!!process.env.KD_RUNTIME_URL,errors:[],payouts:[],layouts:[],clock:[],scope:'Real Chromium game, original reward entry points, synthetic saves/dates; not a trusted server clock'};
const entry=folder=>process.env.KD_RUNTIME_URL||'file://'+folder+'/index.html';
const amounts=[5,10,0,15,20,0,50],coupons=[0,0,1,0,0,1,0];
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 async function page(folder,day,language='tr',viewport={width:430,height:932},reduce='reduce'){
  const p=await browser.newPage({viewport,deviceScaleFactor:2,reducedMotion:reduce});p.on('pageerror',e=>report.errors.push(String(e)));p.on('dialog',d=>d.accept());
  await p.addInitScript(({day,language})=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});if(localStorage.getItem('kdTreasure_fixtureSeed')==='1')return;localStorage.setItem('kdTreasure_fixtureSeed','1');localStorage.setItem('kd6_lang',language);localStorage.setItem('kd64_dailyDate',JSON.stringify('2026-11-18'));localStorage.setItem('kd64_streak',JSON.stringify(day-1));localStorage.setItem('kd64_coins','500');localStorage.setItem('kd64_hintCoupons','7');localStorage.setItem('kd64_level','17');localStorage.setItem('kd64_completed','{"1":3,"2":2}');localStorage.setItem('kd64_best','{"1":4200,"2":3100}');localStorage.setItem('kd3_sound','0');localStorage.setItem('kd_fx_volume','65');},{day,language});
  await p.clock.install({time:new Date('2026-11-19T12:00:00Z')});await p.goto(entry(folder));await p.clock.fastForward(2600);await p.clock.runFor(650);await p.evaluate(()=>document.fonts.ready);assert.equal(await p.locator('#kdSplash,.kdSplash').count(),0);if(folder===root)await p.locator('.kdTreasureHero img').evaluate(im=>im.decode());return p;
 }
 const balances=p=>p.evaluate(()=>({coins:JSON.parse(localStorage.getItem('kd64_coins')),hints:JSON.parse(localStorage.getItem('kd64_hintCoupons'))}));
 const stable=p=>p.evaluate(()=>Object.fromEntries(['dailyDate','streak','coins','hintCoupons','dailySeen','dailyLastReward','level','completed','best','xp'].map(k=>[k,localStorage.getItem('kd64_'+k)])));
 // Every day is awarded once by the new economy, never by the decorator.
 for(let day=1;day<=7;day++){
  const p=await page(root,day);assert.deepEqual(await balances(p),{coins:500+amounts[day-1],hints:7+coupons[day-1]});
  assert.equal(await p.locator('.kdTreasureDay').count(),7);
  assert.deepEqual(await p.locator('.kdTreasureDay').evaluateAll(cells=>cells.map(e=>[Number(e.dataset.coins),Number(e.dataset.hints)])),amounts.map((n,i)=>[n,coupons[i]]));
  assert.match(await p.locator('.kdTreasureWeekly').textContent(),/100.*2/);
  assert.equal(await p.locator('.kdTreasureGrand').getAttribute('data-day'),'7');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('kd64_level'))),17);assert.equal(await p.locator('.kdTreasureDay.today').getAttribute('data-day'),String(day));assert.equal(await p.locator('.kdTreasureDay.claimed').count(),day-1);assert.equal(await p.locator('.kdTreasureDay.future').count(),7-day);
  const before=await stable(p);await p.evaluate(()=>kdDailyTreasure.decorate(document.querySelector('.kdDailyOverlay')));assert.deepEqual(await stable(p),before,'Re-decoration never pays or rewrites saves');
  if(day===3||day===7)await p.screenshot({path:path.join(out,'day-'+day+'.png'),animations:'disabled'});
  await p.locator('.kdDailyClose').click();await p.evaluate(()=>{kdNavigate('home');kdNavigate('home')});await p.clock.runFor(200);assert.equal(await p.locator('.kdDailyOverlay').count(),0);assert.deepEqual(await stable(p),before);
  await p.reload();await p.clock.fastForward(2600);await p.clock.runFor(650);assert.equal(await p.locator('.kdDailyOverlay').count(),0,JSON.stringify({day,before,after:await stable(p),clock:await p.evaluate(()=>new Date().toISOString())}));assert.deepEqual(await stable(p),before,'Reload must never grant/consume resources');
  report.payouts.push({day,coins:amounts[day-1],hints:coupons[day-1],duplicateReloadBlocked:true});await p.close();
 }
 // Approved V6: inspect real rendered text ranges, not just the span's own scroll size.
 const v6Sizes=[{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:430,height:932},{width:576,height:1280},{width:844,height:390}];
 report.v6Layouts=[];
 for(let day=1;day<=7;day++){
  const p=await page(root,day);for(const size of v6Sizes){await p.setViewportSize(size);await p.clock.runFor(50);
   const layout=await p.evaluate(()=>{
    const q=s=>document.querySelector(s), card=q('.kdTreasureCard').getBoundingClientRect();
    function gap(selector,parent){const r=document.createRange();r.selectNodeContents(q(selector));const a=r.getBoundingClientRect(),b=q(parent).getBoundingClientRect();return Math.min(a.left-b.left,b.right-a.right,a.top-b.top,b.bottom-a.bottom);}
    return {top:card.top/innerHeight,bottom:(innerHeight-card.bottom)/innerHeight,prize:gap('.kdTreasureUnit','.kdTreasurePrize'),amount:gap('.kdTreasureAmount','.kdTreasurePrize'),
     coupon3:gap('[data-day="3"] .kdTreasureRewardUnit','[data-day="3"]'),coupon6:gap('[data-day="6"] .kdTreasureRewardUnit','[data-day="6"]'),
     heroLoaded:q('.kdTreasureHero img').naturalWidth>0,icons:[...q('.kdTreasureCard').querySelectorAll('.kdTreasureIcon-crystal,.kdTreasureIcon-hint,.kdTreasureGrandChest')].every(el=>getComputedStyle(el).backgroundImage.includes('approved/')),svg:q('.kdTreasureCard').querySelectorAll('svg').length};
   });
   assert(Math.abs(layout.top-.2)<.002&&Math.abs(layout.bottom-.2)<.002,JSON.stringify({day,size,layout}));
   assert(Math.min(layout.prize,layout.amount,layout.coupon3,layout.coupon6)>=1.5,JSON.stringify({day,size,layout}));
   assert(layout.heroLoaded&&layout.icons&&layout.svg===0,JSON.stringify({day,size,layout}));
   report.v6Layouts.push({day,size,...layout});
  }await p.close();
 }
 // Same date / rollback / corrected date cannot pay again. Forward dates are local, NOT trusted.
 const clock=await page(root,3);await clock.context().setOffline(true);
 for(const date of ['2026-11-19','2026-11-20','2026-11-19','2026-11-20','2026-11-21']){await clock.evaluate(()=>document.querySelector('.kdDailyClose')?.click());await clock.clock.setSystemTime(new Date(date+'T12:00:00Z'));await clock.evaluate(()=>kdNavigate('home'));await clock.clock.runFor(120);report.clock.push({date,...await balances(clock),last:await clock.evaluate(()=>JSON.parse(localStorage.getItem('kd64_dailyDate')))});}
 assert.deepEqual(report.clock.map(v=>v.coins),[500,515,515,515,535]);assert.deepEqual(report.clock.map(v=>v.hints),[8,8,8,8,8]);report.offline=true;report.forwardClockTrusted=false;await clock.close();
 // Calendar rows remain horizontal and text remains within its own box at every locale/size.
 const probe=await browser.newPage();await probe.goto(entry(root));const locales=await probe.evaluate(()=>Object.keys(kdLocalization.languages));await probe.close();assert.equal(locales.length,25);
 const sizes=[{width:320,height:568},{width:360,height:640},{width:430,height:932},{width:568,height:320},{width:844,height:390},{width:768,height:1024}];
 for(const language of locales){for(const day of [3,7]){const p=await page(root,day,language);for(const size of sizes){await p.setViewportSize(size);const layout=await p.evaluate(()=>{
   const c=document.querySelector('.kdTreasureCard'),items=[...document.querySelectorAll('.kdTreasureDay')],buttons=[...document.querySelectorAll('.kdTreasureConfirm')];const texts=[...c.querySelectorAll('h2,p,.kdTreasureAmount,.kdTreasureUnit,.kdTreasureDayUnit,.kdTreasureRewardUnit,.kdTreasureWeekly')];
   return {pageOverflow:document.documentElement.scrollWidth-innerWidth,cardOverflow:c.scrollWidth-c.clientWidth,rows:[...new Set(items.map(e=>Math.round(e.getBoundingClientRect().top)))].length,textOverflow:texts.filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>({text:e.textContent,width:e.clientWidth,scroll:e.scrollWidth})),buttonHeight:buttons[0].getBoundingClientRect().height,calendarOverflow:items.filter(e=>e.scrollWidth>e.clientWidth+1).length,internalVerticalScroll:c.scrollHeight>c.clientHeight+1,heading:c.querySelector('h2').textContent,unit:c.querySelector('.kdTreasureUnit').textContent,motion:document.querySelector('.kdTreasureOverlay').dataset.motion};
  });assert(layout.pageOverflow<=1,JSON.stringify({language,day,size,layout}));assert(layout.cardOverflow<=1,JSON.stringify({language,day,size,layout}));assert.equal(layout.rows,1);assert.equal(layout.calendarOverflow,0,JSON.stringify({language,day,size,layout}));assert.deepEqual(layout.textOverflow,[],JSON.stringify({language,day,size,layout}));assert(layout.buttonHeight>=44);assert.equal(layout.motion,'static');if(language!=='tr'&&day===3)assert.notEqual(layout.unit,'ipucu kuponu',language);
  report.layouts.push({language,day,size,internalVerticalScroll:layout.internalVerticalScroll});
  if(language==='tr'&&day===3&&size.width===320)await p.screenshot({path:path.join(out,'small-android-320x568.png'),animations:'disabled'});
  }await p.close();}}
 // An existing player's active board, undo checkpoint, purchased theme and progress
 // must be unchanged when a new reward is paid and the window is decorated/dismissed.
 const existing=await page(root,2);
 await existing.evaluate(()=>{
  document.querySelector('.kdDailyClose').click();
  localStorage.setItem('kd64_shopTheme_emerald','true');
  kdNavigate('shop');document.querySelector('[data-shop-section=themes]').click();document.querySelector('[data-shop-theme="emerald"]').click();
  kdSelectLevel(6);kdNavigate('game');kdOnboarding.leave();kdLearning.leave();kdSetPaused(true);
 });
 await existing.clock.runFor(100);
 const tiles=await existing.evaluate(()=>{const d=kdLessonPreview();return d.flags.fixed.map((fixed,i)=>fixed?-1:i).filter(i=>i>=0).slice(0,2)});
 assert.equal(tiles.length,2);
 for(const i of tiles)await existing.locator('#board>.tile').nth(i).click();
 await existing.evaluate(()=>{kdSetPaused(true);kdNavigate('home');kdPrepareExit()});
 const savedProgress=p=>p.evaluate(()=>{
  const raw=localStorage.getItem('kd64_activeGame'),board=JSON.parse(raw),undo=JSON.parse(localStorage.getItem('kdExitUndo:campaign:guest'));
  return {board,undo,level:localStorage.getItem('kd64_level'),completed:localStorage.getItem('kd64_completed'),best:localStorage.getItem('kd64_best'),theme:localStorage.getItem('kd64_shopActiveTheme'),owned:localStorage.getItem('kd64_shopTheme_emerald'),language:localStorage.getItem('kd6_lang')};
 });
 const prior=await savedProgress(existing),walletBefore=await balances(existing);
 assert.equal(prior.board.level,6);assert.equal(prior.board.moves,2);assert(prior.undo?.frames.length>=2);assert.equal(prior.owned,'true');assert.equal(prior.theme,'"emerald"');
 await existing.clock.setSystemTime(new Date('2026-11-20T12:00:00Z'));
 await existing.evaluate(()=>kdNavigate('home'));await existing.clock.runFor(200);assert.equal(await existing.locator('.kdTreasureDay.today').getAttribute('data-day'),'3');
 assert.deepEqual(await balances(existing),{coins:walletBefore.coins,hints:walletBefore.hints+1});
 await existing.locator('.kdTreasureConfirm').click();assert.deepEqual(await savedProgress(existing),prior);
 await existing.reload();await existing.clock.fastForward(2600);await existing.clock.runFor(650);assert.equal(await existing.locator('.kdDailyOverlay').count(),0);
 const resumed=await savedProgress(existing);assert.deepEqual(resumed.board,prior.board);for(const key of ['level','completed','best','theme','owned','language'])assert.equal(resumed[key],prior[key]);
 assert.deepEqual(await balances(existing),{coins:walletBefore.coins,hints:walletBefore.hints+1});
 await existing.evaluate(()=>kdNavigate('game'));const movesBefore=await existing.evaluate(()=>kdGetLearningState().moves);await existing.locator('#undo').click();assert.equal(movesBefore,2);assert.equal(await existing.evaluate(()=>kdGetLearningState().moves),1);
 report.existingSave={activeBoard:true,undoAfterReload:true,purchasedTheme:true,progress:true,language:true,wallet:true};await existing.close();
 // A complete streak, rollover and skipped-day reset; previous progress remains intact.
 const seq=await page(root,1);let totals=await balances(seq);
 for(let i=1;i<=7;i++){
  await seq.evaluate(()=>document.querySelector('.kdDailyClose')?.click());
  await seq.clock.setSystemTime(new Date(Date.UTC(2026,10,19+i,12)));
  await seq.evaluate(()=>kdNavigate('home'));await seq.clock.runFor(150);
  const before=totals;totals=await balances(seq);
  const idx=i%7;assert.deepEqual(totals,{coins:before.coins+amounts[idx],hints:before.hints+coupons[idx]});
 }
 assert.deepEqual(totals,{coins:605,hints:9});
 await seq.evaluate(()=>document.querySelector('.kdDailyClose')?.click());
 await seq.clock.setSystemTime(new Date('2026-12-01T12:00:00Z'));await seq.evaluate(()=>kdNavigate('home'));await seq.clock.runFor(150);
 assert.deepEqual(await balances(seq),{coins:610,hints:9});await seq.close();
 // Legacy day-seven receipt already paid at 40 remains paid and is not topped up.
 const legacy=await page(root,7);await legacy.evaluate(()=>{document.querySelector('.kdDailyClose')?.click();localStorage.setItem('kd64_coins','540');localStorage.setItem('kd64_dailyLastReward',JSON.stringify({date:'2026-11-19',day:7,coins:40,hints:0}));});
 await legacy.reload();await legacy.clock.fastForward(3500);assert.deepEqual(await balances(legacy),{coins:540,hints:7});assert.equal(await legacy.locator('.kdDailyOverlay').count(),0);await legacy.close();
 // Authenticated claim is persisted as one 50-crystal operation; repeated merges and navigation do not duplicate.
 const account=await page(root,6);await account.evaluate(()=>{document.querySelector('.kdDailyClose')?.click();kdCloud.activate('vault-fixture-account')});await account.clock.runFor(200);
 await account.clock.setSystemTime(new Date('2026-11-20T12:00:00Z'));await account.evaluate(()=>kdNavigate('home'));await account.clock.runFor(200);
 const auth=await account.evaluate(()=>({wallet:kdCloud.project().wallet,full:kdCloud.exportFull()}));
 assert.equal(auth.full.ops['login:2026-11-20'].coins,50);
 for(let i=0;i<3;i++){await account.evaluate(full=>{document.querySelector('.kdDailyClose')?.click();kdCloud.receive(full);kdNavigate('home')},auth.full);await account.clock.runFor(200);}
 assert.deepEqual(await account.evaluate(()=>kdCloud.project().wallet),auth.wallet);await account.close();
 report.locales=locales.length;report.errors.length&&assert.fail(report.errors.join('\n'));report.status='PASS';console.log(JSON.stringify({status:report.status,payouts:report.payouts.length,layouts:report.layouts.length,v6Layouts:report.v6Layouts.length,locales:report.locales,clock:report.clock,phoneVerified:false,apkAssetsTested:root!==repo&&!process.env.KD_RUNTIME_URL,stagedWebAssetsTested:root!==repo&&!!process.env.KD_RUNTIME_URL},null,2));
}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
