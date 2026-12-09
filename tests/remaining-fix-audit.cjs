'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),H=require('./energy-wave-harness.cjs');
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end()}const ext=path.extname(f);res.setHeader('Content-Type',({'.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.html':'text/html'})[ext]||'application/octet-stream');res.end(fs.readFileSync(f))});
const locales=['tr','en','zh','hi','es','ar','fr','bn','pt','ru','ur','id','de','ja','mr','vi','te','ha','ta','pa','sw','tl','fa','ko','jv'];
const sizes=[[320,568],[390,844],[430,932]];
const keys=['Aynı gün aynı bulmaca. İstediğin kadar dene, kendi rekorunu geliştir.','BUGÜNÜN BULMACASINI AÇ','YARIM KALAN DENEMEYE DEVAM ET','YENİDEN MEYDAN OKU','EN AZ HAMLE','İlk çözümünü bekliyor','EN İYİ SÜRE','Kendi hızını keşfet','{0} çözüm','{0} deneme','Son günlük başarıların','İlk günlük çözümün burada yerini alacak.','İpucu / geri alma kullanıldı','Yardımsız çözüm','Yardımlı','Yardımsız','GÜNÜN BULMACASI TAMAMLANDI','DURAKLAT','DURAKLATILDI','Çözülen bulmacalarda {0} hamle','Bulmacaları çözerek {0} dakika oyna','BULUT KAYDI','Google hesabı kontrol ediliyor…','Çevrimdışı: değişiklikler cihazda korunuyor.','Bulut kaydı güncel','Bulut kaydı eşitleniyor…','Son eşitleme:'];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/',b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']}),errors=[],report=[];
try {
 for(const lang of locales){
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await ctx.newPage();
 p.on('pageerror',e=>errors.push([lang,e.message]));await p.addInitScript(lang=>{localStorage.setItem('kd6_lang',lang);localStorage.setItem('kd64_level','300');localStorage.setItem('kd3_sound','0');localStorage.setItem('kd64_coins','1500');for(const theme of ['gold','ice','fire','shadow','emerald','ruby'])localStorage.setItem('kd64_shopTheme_'+theme,'true');},lang);
 await p.goto(base+'index.html');await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('.kdDailyClose')?.click());
 assert.deepEqual(await p.evaluate(({keys,lang})=>lang==='tr'?[]:keys.filter(k=>!kdLocalization.dictionaries[lang]?.[k]||kdLocalization.dictionaries[lang][k]===k),{keys,lang}),[]);
 for(const [width,height] of sizes){
 await p.setViewportSize({width,height});
 await p.evaluate(()=>kdNavigate('daily'));await p.waitForTimeout(80);
 const t=await p.locator('.kdDailyStart').innerText();assert(t.includes(await p.evaluate(()=>kdTranslate('BUGÜNÜN BULMACASINI AÇ'))),lang+': '+t);
 assert.equal(await p.locator('.kdDailyCalendar>div').count(),30);
 await p.evaluate(()=>kdNavigate('settings'));await p.locator('[data-settings-tab=account]').tap();
 assert((await p.locator('.kdSettingsAccountLive .kdCloudStatus strong').innerText()).includes(await p.evaluate(()=>kdTranslate('BULUT KAYDI'))));
 const support=p.locator('[data-settings-tab=support]');await support.tap();assert(await p.locator('[data-review-store]').isVisible());
 await p.evaluate(()=>kdNavigate('shop'));await p.locator('[data-shop-section=themes]').tap();await p.waitForTimeout(40);
 const cardData=await p.locator('#kdShop-themes .kdRefTheme').evaluateAll(cards=>cards.map(c=>{const b=c.querySelector('button'),l=b.querySelector('small'),preview=b.querySelector('.kdMiniBoard'),r=c.getBoundingClientRect(),q=l.getBoundingClientRect(),v=preview.getBoundingClientRect(),t=document.createRange();t.selectNodeContents(l);const z=t.getBoundingClientRect();return {visible:v.width>32&&v.height>32,inside:q.left>=r.left-1&&q.right<=r.right+1&&q.bottom<=r.bottom+1&&q.top>=r.top-1,textFits:z.left>=q.left-1&&z.right<=q.right+1&&z.top>=q.top-1&&z.bottom<=q.bottom+1,label:l.textContent,tiles:preview.querySelectorAll('.tile').length}}));
 assert(cardData.length===6&&cardData.every(c=>c.visible&&c.inside&&c.textFits&&c.tiles>0),JSON.stringify({lang,width,height,cardData}));
 const footer=await p.locator('.kdSevenShopFoot').evaluate(e=>({bottom:e.getBoundingClientRect().bottom,scroll:document.getElementById('kdShell').scrollHeight,win:innerHeight}));
 assert(footer.bottom>=height-2,JSON.stringify({lang,width,height,footer}));
 await p.evaluate(()=>kdNavigate('workshop'));await p.locator('[data-workshop-start]').first().tap();
 const board=p.locator('.kdWorkshopBoard');assert(await board.isVisible());assert.equal(await board.locator('.kdWorkshopTile').count(),9);
 const tile=board.locator('.kdWorkshopTile[aria-disabled=false]').first();let before=await p.locator('.kdWorkshopPlayHeading strong').innerText();await tile.tap();assert.notEqual(await p.locator('.kdWorkshopPlayHeading strong').innerText(),before);
 await p.locator('.kdWorkshopReturn').tap();assert.equal(await p.locator('[data-workshop-start]').count(),6);
 report.push({lang,width,height,themeCards:6,dailyCells:30,workshopTiles:9});
 }
 // Real touch in the landscape catalogue: never collapse to zero-width preview cells.
 await p.setViewportSize({width:568,height:320});await p.evaluate(()=>kdNavigate('shop'));await p.locator('[data-shop-section=themes]').tap();
 const owned=p.locator('[data-shop-theme=ice]');await owned.scrollIntoViewIfNeeded();const hit=await owned.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>=44&&r.height>=44&&(h===e||e.contains(h))});
 assert(hit,lang+' landscape theme hit target');const wallet=await p.evaluate(()=>localStorage.getItem('kd64_coins'));
 await owned.tap();assert(await p.locator('[data-shop-theme=ice]').isDisabled());assert.equal(await p.evaluate(()=>localStorage.getItem('kd64_coins')),wallet);
 await p.locator('[data-shop-theme=gold]').tap();assert(await p.locator('[data-shop-theme=gold]').isDisabled());await p.setViewportSize({width:390,height:844});
 // All three daily start states use actual renderer/records. No campaign or wallet changes are created.
 await p.evaluate(()=>{const d=kdDaily.spec().date;localStorage.setItem('kd64_dailyRecords',JSON.stringify({[d]:{attempts:2,wins:1,stars:2,bestMoves:{moves:9,seconds:51,assisted:false},bestTime:{moves:9,seconds:51,assisted:false}}}));kdNavigate('daily')});
 assert((await p.locator('.kdDailyStart').innerText()).includes(await p.evaluate(()=>kdTranslate('YENİDEN MEYDAN OKU'))));
 await p.locator('.kdDailyStart').tap();await p.evaluate(()=>{kdLearning.leave();kdOnboarding.leave();kdNavigate('daily')});assert((await p.locator('.kdDailyStart').innerText()).includes(await p.evaluate(()=>kdTranslate('YARIM KALAN DENEMEYE DEVAM ET'))));
 await ctx.close();console.log('PASS',lang,3,'viewports, daily states, live six-theme cards and workshop tap');
 }
 // Real pause state: actual timer freeze, modal input isolation, back/resume, menu persistence and return.
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await H.initialize(p,{base,reduce:true});await H.select(p,6);await p.evaluate(()=>kdSetPaused(false));await p.clock.runFor(1200);
 const snapshot=()=>p.evaluate(()=>({tiles:kdLessonPreview().before,moves:kdGetLearningState().moves,coins:localStorage.getItem('kd64_coins'),hints:localStorage.getItem('kd64_hintCoupons')}));
 const before=await snapshot();await p.locator('#kdGame button[onclick="kdPause()"]').tap();assert(await p.locator('.kdPauseDialog[open]').isVisible());
 const frozen=await p.locator('#clock').innerText();await p.clock.runFor(4000);assert.equal(await p.locator('#clock').innerText(),frozen);assert.deepEqual(await snapshot(),before);
 await p.evaluate(()=>kdHandleBack());assert.equal(await p.locator('.kdPauseDialog').count(),0);await p.clock.runFor(2200);assert.notEqual(await p.locator('#clock').innerText(),frozen);
 await p.locator('#kdGame button[onclick="kdPause()"]').tap();await p.locator('[data-pause-menu]').tap();assert(await p.locator('.kdExactHome').isVisible());await p.evaluate(()=>kdNavigate('game'));assert.deepEqual(await snapshot(),before);
 assert.deepEqual(errors,[]);fs.writeFileSync(process.env.KD_REMAINING_FIX_REPORT||'/tmp/kd-remaining-fix-layout.json',JSON.stringify({report,errors},null,2));console.log('PASS',report.length,'locale/viewport pairs, real pause freeze, return and unchanged board/wallet.');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
