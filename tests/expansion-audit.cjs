const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.html')?'text/html':p.endsWith('.css')?'text/css':p.endsWith('.png')?'image/png':'application/octet-stream');res.end(fs.readFileSync(p));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
const p=await browser.newPage({viewport:{width:390,height:844},locale:'tr-TR',reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.adRequests=[];window.KaraNative={rewardedWheel:id=>adRequests.push(id)}});await p.clock.install({time:new Date('2026-10-29T12:00:00Z')});const url=`http://127.0.0.1:${server.address().port}/index.html`;await p.goto(url);await p.clock.fastForward(2500);await p.locator('.kdDailyClose').click();await p.evaluate(()=>{localStorage.setItem('kd64_coins','3000');kdNavigate('settings')});
const languages=await p.evaluate(()=>Object.keys(kdLocalization.languages));assert.equal(languages.length,25);assert.equal(await p.locator('#kdLangSelect option').count(),26);
for(const code of languages){
 await p.evaluate(code=>localStorage.setItem('kd6_lang',code),code);await p.reload();await p.clock.fastForward(2500);await p.evaluate(()=>kdNavigate('settings'));assert.equal(await p.locator('html').getAttribute('lang'),code);assert.equal(await p.locator('html').getAttribute('dir'),['ar','ur','fa'].includes(code)?'rtl':'ltr');assert.equal(await p.locator('#kdLangSelect').inputValue(),code);assert.equal((await p.locator('[data-setting="sound"]').textContent()).trim(),await p.evaluate(()=>kdTranslate(localStorage.getItem('kd3_sound')!=='0'?'AÇIK':'KAPALI')));
 const bad=await p.evaluate(()=>{const d=kdLocalization.dictionaries[kdLocalization.language()];if(!d)return [];return ['OYNA','AYARLAR','MAĞAZA','TEMALAR','GÜNLÜK ÖDÜL','ŞANS ÇARKI','KRİSTAL','ÜCRETSİZ ÇEVİR','2× ÖDÜLLE ÇEVİR','Tüm bağlantıları birleştir.'].filter(k=>!d[k]||kdTranslate(k)===k&& !['id','jv'].includes(kdLocalization.language())&&k==='KRİSTAL')});assert.deepEqual(bad,[],code);
 await p.evaluate(()=>kdNavigate('shop'));assert.equal(await p.locator('.kdRefTheme').count(),6);assert((await p.locator('#kdShop-wheel').textContent()).includes(await p.evaluate(()=>kdTranslate('ŞANS ÇARKI'))));await p.locator('[data-shop-spin]').click();assert((await p.locator('.kdWheelStatus').textContent()).includes(await p.evaluate(()=>kdTranslate('Günde 1 ücretsiz çevirme.'))));await p.locator('.kdWheelClose').click();await p.evaluate(()=>kdNavigate('game'));assert.equal(await p.locator('#board').evaluate(e=>getComputedStyle(e).direction),'ltr');assert((await p.locator('#kdModeRule').textContent()).includes(await p.evaluate(()=>kdTranslate('Tüm bağlantıları birleştir.'))),code+': '+await p.locator('#kdModeRule').textContent());
 // Timer updates and repeated renders must not restore old scores or untranslated text.
 const moves=await p.locator('#moves').textContent();await p.locator('#board .tile:not(.good)').first().click();assert.notEqual(await p.locator('#moves').textContent(),moves,code);assert.equal(await p.locator('html').getAttribute('lang'),code);
 assert(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2)),code+' horizontal overflow');
 await p.evaluate(()=>{localStorage.setItem('kd64_hintCoupons','1000');let steps=0;while(!window.kdLastWin&&steps++<500)document.getElementById('hint').click();});
 assert(await p.locator('.kdWinPanel').isVisible(),code+' winning panel');assert.equal(await p.locator('.kdWinHeading').textContent(),await p.evaluate(()=>kdTranslate('DÜĞÜM ÇÖZÜLDÜ')));
 await p.locator('.kdWinReplay').click();assert.equal(await p.locator('.kdWinPanel').count(),0);assert.equal(await p.evaluate(()=>window.kdLastWin),null);

}
// Test the actual select, automatic language fallback and persistence.
await p.evaluate(()=>kdNavigate('settings'));await p.locator('#kdLangSelect').selectOption('ar');await p.evaluate(()=>kdNavigate('settings'));assert.equal(await p.locator('#kdLangSelect').inputValue(),'ar');assert.equal(await p.locator('html').getAttribute('dir'),'rtl');await p.evaluate(()=>localStorage.setItem('kd6_lang','auto'));await p.reload();await p.clock.fastForward(2500);assert.equal(await p.locator('html').getAttribute('lang'),'tr');
// All six cards share geometry and palette with the playable SVG; premium pipes are thicker.
await p.evaluate(()=>{for(const id of ['gold','ice','fire','shadow','emerald','ruby'])localStorage.setItem('kd64_shopTheme_'+id,'true');kdNavigate('shop')});for(const id of ['gold','ice','fire','shadow','emerald','ruby']){
 await p.locator('[data-shop-section=themes]').click();
 const readPaint=e=>({width:getComputedStyle(e).strokeWidth,color:getComputedStyle(e).stroke});
 const card=p.locator(`[data-kd-preview="${id}"]`);
 const variants=await card.locator('svg[data-metal-axis]').evaluateAll(nodes=>Object.fromEntries(nodes.map(svg=>{
   const core=getComputedStyle(svg.querySelector('.kdPipeCore'));
   return [svg.dataset.metalAxis,{width:core.strokeWidth,color:core.stroke}];
 })));
 if(await p.locator(`[data-shop-theme="${id}"]`).isEnabled())await p.locator(`[data-shop-theme="${id}"]`).click();await p.evaluate(()=>kdNavigate('game'));

 const axes=await p.locator('#board svg[data-metal-axis]').evaluateAll(nodes=>nodes.map(n=>n.dataset.metalAxis));
 const match=axes.find(a=>variants[a]);assert(match,'shop and board need a pipe of the same orientation');
 const preview=variants[match],game=await p.locator(`#board [data-metal-axis="${match}"] .kdPipeCore`).first().evaluate(readPaint);
 assert.deepEqual(game,preview,id);assert.equal(Number.parseFloat(game.width),['emerald','ruby'].includes(id)?20:13);if(process.env.AUDIT_SCREENSHOTS&&['emerald','ruby'].includes(id)){fs.mkdirSync(process.env.AUDIT_SCREENSHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.AUDIT_SCREENSHOTS,id+'-oyun-v616.png')});}await p.evaluate(()=>kdNavigate('shop'));
}
// Every bonus prize is doubled; free/persisted legacy spins retain their original amount.
for(const [index,coins,hints] of [[0,20,0],[1,50,0],[2,0,2],[3,0,0],[4,30,0],[5,100,0],[6,40,0],[7,60,0]]){
 await p.evaluate(index=>{localStorage.setItem('kd64_coins','100');localStorage.setItem('kd64_hintCoupons','0');localStorage.setItem('kd64_wheelState',JSON.stringify({date:new Date().toLocaleDateString('en-CA'),freeUsed:true,adCount:3,bonusUsed:false,pending:null}));Math.random=()=> (index+.1)/8;kdOpenWheel()},index);assert((await p.locator('.kdWheelSpin').textContent()).includes('2×'));await p.locator('.kdWheelSpin').click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('kd64_wheelState')).pending.multiplier),2);if(index===5){await p.reload();await p.clock.fastForward(2500);await p.evaluate(()=>kdNavigate('shop'));}await p.clock.fastForward(1000);assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),100+coins);assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_hintCoupons'))),hints);if(await p.locator('.kdWheelClose').count())await p.locator('.kdWheelClose').click();await p.reload();await p.clock.fastForward(2500);await p.evaluate(()=>kdNavigate('shop'));assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),100+coins);
}
await p.evaluate(()=>{localStorage.setItem('kd64_coins','100');localStorage.setItem('kd64_wheelState',JSON.stringify({date:new Date().toLocaleDateString('en-CA'),freeUsed:true,adCount:3,bonusUsed:true,pending:{id:'old',prizeIndex:5,readyAt:0}}))});await p.reload();await p.clock.fastForward(2500);assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),150,'Old pending spin changed payout');
assert.deepEqual(errors,[]);console.log('PASS: 25 languages, live selection/reload/auto/RTL/LTR puzzle coordinates and live moves; six actual SVG theme palettes and widths; all 8 doubled bonus prizes, reload and legacy payout compatibility');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
