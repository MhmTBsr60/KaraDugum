'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':file.endsWith('.webp')?'image/webp':'text/html');res.end(fs.readFileSync(file));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']}),errors=[],dialogs=[];try{
 async function page(){const p=await browser.newPage({viewport:{width:390,height:844},locale:'tr-TR',reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{dialogs.push(d.message());d.accept()});await p.addInitScript(()=>{
  window.adRequests=[];window.acks=[];window.remote={};window.sdkPlayerId='';
  window.KaraNative={upload(){},achievements(){},ackReward:purpose=>acks.push(purpose),
   syncSave(raw){const incoming=JSON.parse(raw),uid=incoming.full.account;remote[uid]={...incoming,full:KdCloudModel.merge(remote[uid]?.full,incoming.full)};kdNativeEvent('cloudSave',remote[uid])},
   rewardedAd(){adRequests.push({kind:'coins',id:'legacy_'+adRequests.length,owner:sdkPlayerId})},
   rewardedHint(){adRequests.push({kind:'hint',id:'legacy_'+adRequests.length,owner:sdkPlayerId})},
   rewardedAccountRequest(kind,id,owner){adRequests.push({kind,id,owner})}
  };
 });await p.clock.install({time:new Date('2026-10-30T12:00:00Z')});await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);await p.clock.fastForward(2500);if(await p.locator('.kdDailyClose').count())await p.locator('.kdDailyClose').click();return p;}
 const wallet=p=>p.evaluate(()=>({coins:+localStorage.getItem('kd64_coins')||0,hints:+localStorage.getItem('kd64_hintCoupons')||0,xp:+localStorage.getItem('kd64_xp')||0}));
 async function user(p,uid){await p.evaluate(uid=>kdNativeEvent('user',{uid,name:uid}),uid);await p.clock.fastForward(2500);if(await p.locator('.kdDailyClose').count())await p.locator('.kdDailyClose').click();assert(await p.evaluate(()=>kdEconomy.ready()));}
 async function coins(p){await p.evaluate(()=>kdNavigate('shop'));await p.locator('[data-shop-ad]').click();return p.evaluate(()=>({...adRequests.at(-1)}));}
 async function deliver(p,r){await p.evaluate(r=>kdNativeEvent('accountAdReward',{purpose:r.kind+':'+r.id,owner:r.owner}),r);}
 const p=await page();await p.evaluate(()=>localStorage.setItem('kd64_coins','1000'));await user(p,'alice');const alice=await wallet(p),a=await coins(p);assert.deepEqual(await wallet(p),alice,'Requesting a video pays nothing');
 // checkSignIn clears the native player ID while its asynchronous profile request is pending.
 await user(p,'bob');const bob=await wallet(p);await deliver(p,a);assert.deepEqual(await wallet(p),bob,'A delayed Alice video must not credit Bob when native authentication was pending');await user(p,'alice');assert.equal((await wallet(p)).coins,alice.coins+15);assert.equal(a.owner,'alice','The account is captured at the request, independently of SDK identity refresh');await deliver(p,a);assert.equal((await wallet(p)).coins,alice.coins+15);
 // A stale SDK player ID must not override the account displayed by the actual game.
 await user(p,'bob');await p.evaluate(()=>sdkPlayerId='alice');const b=await coins(p);assert.equal(b.owner,'bob');assert.notEqual(a.id,b.id);const beforeA=await wallet(p);await user(p,'alice');const aAgain=await wallet(p);await deliver(p,b);assert.deepEqual(await wallet(p),aAgain);await user(p,'bob');assert.equal((await wallet(p)).coins,beforeA.coins+15);
 // The real hint button binds one earned coupon to the requesting account, not the account at dismissal.
 await p.evaluate(()=>{sdkPlayerId='';kdSelectLevel(1);kdNavigate('game')});await p.locator('[data-onboard-skip]').click();for(let i=0;i<3;i++)await p.locator('#hint').click();await p.locator('#hint').click();const hint=await p.evaluate(()=>({...adRequests.at(-1)})),beforeHint=await wallet(p);assert.equal(hint.kind,'hint');assert.equal(hint.owner,'bob');await user(p,'alice');assert.equal(await p.evaluate(()=>kdHintAdPending),false,'A new account must not inherit the old hint-video waiting state');const unchanged=await wallet(p);await deliver(p,hint);assert.deepEqual(await wallet(p),unchanged);await user(p,'bob');assert.equal((await wallet(p)).hints,beforeHint.hints+1);await deliver(p,hint);assert.equal((await wallet(p)).hints,beforeHint.hints+1);
 await p.reload();await p.clock.fastForward(2500);await user(p,'bob');const restored=await wallet(p);await deliver(p,hint);await deliver(p,b);assert.deepEqual(await wallet(p),restored,'Reload and native receipt redelivery cannot repeat awards');
 // Test older APK bridges as well as guest requests before their first account binding.
 await p.evaluate(()=>{delete KaraNative.rewardedAccountRequest;sdkPlayerId='bob'});const legacy=await coins(p),legacyBefore=await wallet(p);assert(legacy.id.startsWith('legacy_'));await deliver(p,legacy);assert.equal((await wallet(p)).coins,legacyBefore.coins+15);
 const guest=await page();await guest.evaluate(()=>{delete KaraNative.rewardedAd;delete KaraNative.rewardedHint});const g=await coins(guest);assert.equal(g.owner,'');const guestBefore=await wallet(guest);await deliver(guest,g);assert.equal((await wallet(guest)).coins,guestBefore.coins+15);await user(guest,'guest_owner');const adopted=await wallet(guest);await deliver(guest,g);assert.deepEqual(await wallet(guest),adopted);await user(guest,'other_owner');const other=await wallet(guest);await deliver(guest,g);assert.deepEqual(await wallet(guest),other,'A guest receipt stays with its first bound account');
 // A TEST failure with a diagnostic payload must remain a failure, and expose the SDK reason.
 const failedBefore=await wallet(p);
 await p.evaluate(()=>{KaraNative.rewardedAccountRequest=(kind,id)=>kdNativeEvent('accountAdUnavailable',{purpose:kind+':'+id,diagnostic:'TEST: UMP 2: network (30s)'});kdNavigate('shop')});
 await p.locator('[data-shop-ad]').click();
 assert.deepEqual(await wallet(p),failedBefore);
 assert(dialogs.at(-1).includes('TEST: UMP 2: network (30s)'),'TEST diagnostic should reach the actual shop failure alert');
 // An unrelated shop failure must not erase a pending wheel or hint request.
 await p.evaluate(()=>{localStorage.setItem('kd64_wheelAdPending',JSON.stringify({id:'pending-wheel',date:new Date().toLocaleDateString('en-CA'),at:Date.now()}));window.kdHintAdPending=true;});
 await p.locator('[data-shop-ad]').click();
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('kd64_wheelAdPending')).id),'pending-wheel');
 assert.equal(await p.evaluate(()=>kdHintAdPending),true);
 await p.evaluate(()=>kdNativeEvent('accountAdUnavailable',{purpose:'hint:failed-hint'}));
 assert.equal(await p.evaluate(()=>kdHintAdPending),false);
 assert.deepEqual(await wallet(p),failedBefore);
 await p.evaluate(()=>localStorage.removeItem('kd64_wheelAdPending'));

 // Native-start errors must leave the actual shop/hint UI usable and pay nothing.
 await p.evaluate(()=>{KaraNative.rewardedAccountRequest=()=>{throw Error('simulated bridge failure')}});const failedShop=await wallet(p);await p.evaluate(()=>kdNavigate('shop'));await p.locator('[data-shop-ad]').click();assert.deepEqual(await wallet(p),failedShop);
 await guest.evaluate(()=>{KaraNative.rewardedAccountRequest=()=>{throw Error('simulated bridge failure')};kdSelectLevel(1);kdNavigate('game')});await guest.locator('[data-onboard-skip]').click();for(let i=0;i<3;i++)await guest.locator('#hint').click();const failedHint=await wallet(guest);await guest.locator('#hint').click();assert.equal(await guest.evaluate(()=>kdHintAdPending),false);assert.deepEqual(await wallet(guest),failedHint);assert.match(await guest.locator('#status').innerText(),/Reklam başlatılamadı/);
 assert.deepEqual(errors,[]);console.log('PASS: actual shop/hint requests pin their account before native auth refresh; delayed/reordered receipts stay with owners; one coupon, duplicate/reload safety, legacy bridges and guest adoption');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
