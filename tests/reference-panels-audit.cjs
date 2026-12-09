const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),asset=fs.readFileSync(path.join(root,'assets/kara-dugum-reference.png'));
// This is the approved original image, not a newly drawn approximation.
assert.equal(crypto.createHash('sha256').update(asset).digest('hex'),'cbebfa2011ccd471c62ba3f58d5a5ab22d1aaa92f2c3c76d88b7979f05ce0bb7');
// Lock the approved seven-screen shop and B-settings asset bytes, not obsolete
// reference DOM classes. These are the unchanged assets from 13fba99.
const approvedAssets={
 'design/seven-originals/06-magaza.png':'0249b257824477d1dab1569f8356c1cd385a80c4d9c0e32cfa18be360fd94cd3',
 'assets/seven/shop-hero.webp':'77fa9db5c7e5c6381d3fdb71d980c11dcb59c189aa1caaf00a5a74270b24f2d8',
 'assets/reward-polish/shop-header.webp':'9c622ac0452808ad0c243c672b12483ed7b5c0230477eaed39b5f32ca847d01e',
 'assets/seven/shop-tabs.webp':'21634f7d27fe20c3a6c98eb0acf25cf3c81f9508428631b4cd6b986fa2d98c37',
 'assets/seven/shop-tabs-themes.webp':'ac609a4f8709127c090b079c50c8c414036bff6c2553230bc203a8eba96c60cb',
 'assets/seven/shop-pack-0.webp':'02a740d3ff964f1209bab2d9ddd4323fe6c62415ea52a7f4d99d3dfec3eea9f6',
 'assets/seven/shop-pack-1.webp':'08edc7da2876c0d528f180145ab72e5fcfb281179ee224571b3076f9b9d2f796',
 'assets/seven/shop-pack-2.webp':'5863eb9d489414df04c5a79146453b4710af2247fcd1a600b4444e66d48717c4',
 'assets/seven/shop-rewards.webp':'fc85a1a333c5c950038700230bc7e90597de8f92178d911f62e7f364c287f62d',
 'assets/approved/settings-header.webp':'8cf5c6bab06e100192ed24949d120aeae43b5078373a8e11f61c98e0b2ad1393',
 'assets/approved/settings-tab-on.webp':'176f57700112472d462b987374db51aac116c363f34da6a670bbc517cc5a8914',
 'assets/approved/settings-tab-off.webp':'0e354c0002bb4e4aefca473704afc1505bf301611ad94a665d2c152ee873d9ee',
 'assets/approved/settings-tab-support.webp':'c10e7a6ad74b582d3d56671cc23b025289219f7727ec2a67bd98c6a01b91bfd0',
 'assets/approved/settings-frame.webp':'4a0521692a3cc5655f638d4d45e1802b5bc3a279b6a18e15faf542ad030dfae0',
 'assets/approved/settings-footer.webp':'94fbe8bcfce23158bb418bdb880857546e13eb1113d9f8d1a07400a273e89766'
};
for(const [file,hash] of Object.entries(approvedAssets))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,file);
async function hasArt(locator,file){assert(await locator.isVisible(),file+' host');assert((await locator.evaluate(e=>getComputedStyle(e).backgroundImage)).includes(file),file+' rendered asset');assert(await locator.evaluate(async(e,file)=>{const image=new Image();image.src=file;await image.decode();return image.naturalWidth>0},file));}

const server=http.createServer((req,res)=>{const f=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':f.endsWith('.js')?'text/javascript':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':'application/octet-stream');res.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
const p=await browser.newPage({viewport:{width:390,height:844},locale:'tr-TR',reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.addInitScript(()=>{localStorage.setItem('kd6_lang','tr');window.__hapticCalls=[];window.KaraNative={hapticAvailable:()=>true,feedbackAudioAllowed:()=>true,setHapticsEnabled:enabled=>__hapticCalls.push(['enabled',enabled]),haptic:kind=>__hapticCalls.push(['haptic',kind])};});await p.clock.install({time:new Date('2026-10-29T12:00:00Z')});await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);await p.clock.fastForward(2500);await p.locator('.kdDailyClose').click();
await p.evaluate(()=>{localStorage.setItem('kd64_coins','3000');localStorage.setItem('kd64_hintCoupons','0');localStorage.setItem('kd64_xp','1450');localStorage.setItem('kd64_shopTheme_ice','true');kdNavigate('shop')});assert.equal(await p.locator('.kdTempleHero img').getAttribute('src'),'assets/seven/shop-hero.webp');
assert(await p.locator('.kdTempleHero img').evaluate(async e=>{await e.decode();return e.naturalWidth>0}));
await hasArt(p.locator('.kdSevenShopHeader'),'assets/reward-polish/shop-header.webp');
await hasArt(p.locator('.kdSevenShop .kdTempleTabs'),'assets/seven/shop-tabs.webp');
assert.equal(await p.locator('.kdSevenPack').count(),3);
for(let i=0;i<3;i++)await hasArt(p.locator('.kdSevenPack').nth(i),'assets/seven/shop-pack-'+i+'.webp');
await hasArt(p.locator('.kdSevenOffers'),'assets/seven/shop-rewards.webp');
assert.equal(await p.locator('[data-shop-section=packs]').getAttribute('aria-selected'),'true');
assert.equal(await p.locator('[data-shop-section=themes]').getAttribute('aria-selected'),'false');assert.deepEqual(await p.locator('.kdRefQuantity').allTextContents(),['5 İpucu','15 İpucu','30 İpucu']);assert.equal(await p.locator('.kdRefThemeGrid .kdRefTheme').count(),6);assert.deepEqual(await p.locator('.kdRefThemeGrid strong').allTextContents(),['KADİM TAŞ','GECE TAPINAĞI','ÇÖL HARABELERİ','GECE MORU','ZÜMRÜT MABEDİ','YAKUT ATEŞİ']);await p.locator('[data-shop-section=themes]').click();assert(await p.locator('#kdShop-themes').isVisible());assert(!(await p.locator('#kdShop-packs').isVisible()));await hasArt(p.locator('.kdSevenShop .kdTempleTabs'),'assets/seven/shop-tabs-themes.webp');
assert.equal(await p.locator('#kdShop-themes .kdLivePreview:visible').count(),6);
for(const preview of await p.locator('#kdShop-themes .kdLivePreview').all())assert.equal(await preview.locator('.kdMiniBoard .tile').count(),9);
for(const e of await p.locator('.kdRefCrop img:visible').all())assert(await e.evaluate(async e=>{await e.decode();return e.naturalWidth>0}));await p.locator('[data-shop-section=packs]').click();
for(const [qty,price] of [[5,225],[15,600],[30,1050]]){const balance=await p.evaluate(()=>Number(localStorage.getItem('kd64_coins')));await p.locator(`[data-shop-buy="${qty}"]`).click();assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),balance-price);}assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_hintCoupons'))),50);
const shopRewardBefore=await p.evaluate(()=>Number(localStorage.getItem('kd64_coins')));
const dailyButton=p.locator('[data-shop-daily]');assert(await dailyButton.isEnabled());
await dailyButton.click();assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),shopRewardBefore+25);
assert(await dailyButton.isDisabled());await dailyButton.evaluate(e=>e.click());assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),shopRewardBefore+25);
await p.locator('.kdSevenShopHeader [data-go=home]').click();await p.evaluate(()=>kdNavigate('settings'));
assert(await p.locator('.kdApprovedSettings').isVisible());
await hasArt(p.locator('.kdApprovedSettingsHeader'),'assets/approved/settings-header.webp');
assert.deepEqual(await p.locator('[data-settings-tab]').evaluateAll(es=>es.map(e=>e.dataset.settingsTab)),['game','account','support']);
const game=p.locator('[data-settings-panel=game]');
assert(await game.isVisible());
assert.equal(await p.locator('[data-settings-tab=game]').getAttribute('aria-selected'),'true');
await hasArt(p.locator('[data-settings-tab=game]'),'assets/approved/settings-tab-on.webp');
await hasArt(p.locator('[data-settings-tab=account]'),'assets/approved/settings-tab-off.webp');
await hasArt(p.locator('[data-settings-tab=support]'),'assets/approved/settings-tab-support.webp');
assert((await game.locator('.kdApprovedEffects').evaluate(e=>getComputedStyle(e).borderImageSource)).includes('assets/approved/settings-frame.webp'));
assert.equal(await game.locator('#kdLangSelect').count(),1);
assert.equal(await game.locator('.kdApprovedEffects [data-setting]').count(),3);
assert.deepEqual(await game.locator('.kdApprovedEffects [data-setting]').evaluateAll(es=>es.map(e=>e.dataset.setting)),['sound','haptics','glow']);
assert.equal(await game.locator('[data-feedback-test]').count(),2);
assert(await game.locator('[data-onboard-repeat]').isVisible());
const before=await game.locator('[data-setting=sound]').getAttribute('aria-checked');
await game.locator('[data-setting=sound]').click();assert.notEqual(await game.locator('[data-setting=sound]').getAttribute('aria-checked'),before);
if(await game.locator('[data-setting=sound]').getAttribute('aria-checked')==='false')await game.locator('[data-setting=sound]').click();
assert(await game.locator('[data-feedback-test=sound]').isEnabled());
await game.locator('[data-feedback-test=sound]').click();
await game.locator('#kdFxVolume').fill('73');assert.equal(await p.evaluate(()=>localStorage.getItem('kdUX_fxVolume')),'73');
const haptics=game.locator('[data-setting=haptics]');assert(await haptics.isEnabled());
const hapticBefore=await haptics.getAttribute('aria-checked');await haptics.click();assert.notEqual(await haptics.getAttribute('aria-checked'),hapticBefore);
if(await haptics.getAttribute('aria-checked')==='false')await haptics.click();
assert.equal(await p.evaluate(()=>localStorage.getItem('kdUX_haptics')),'1');
await p.clock.runFor(100);const hapticCount=await p.evaluate(()=>__hapticCalls.filter(x=>x[0]==='haptic').length);
await game.locator('[data-feedback-test=haptics]').click();await p.clock.runFor(100);assert(await p.evaluate(()=>__hapticCalls.filter(x=>x[0]==='haptic').length)>hapticCount);
const glow=game.locator('[data-setting=glow]'),glowBefore=await glow.getAttribute('aria-checked');await glow.click();assert.notEqual(await glow.getAttribute('aria-checked'),glowBefore);assert.equal(await p.evaluate(()=>kdPipeFlow.state().enabled),glowBefore==='false');await glow.click();assert.equal(await glow.getAttribute('aria-checked'),glowBefore);
await p.locator('[data-settings-tab=account]').click();assert(await p.locator('[data-settings-panel=account]').isVisible());assert(await p.locator('[data-settings-panel=account] [data-delete-account]').isVisible());assert(!(await game.isVisible()));
await p.locator('[data-settings-tab=support]').click();assert(await p.locator('[data-settings-panel=support] [data-privacy-policy]').isVisible());assert(await p.locator('[data-settings-panel=support] [data-review-store]').isVisible());
await p.locator('[data-settings-tab=game]').click();
await p.locator('[data-open-profile="themes"]').click();assert(await p.locator('[data-profile-tab="themes"]').evaluate(e=>e.classList.contains('active')));assert.equal(await p.locator('.kdProfileThemeGrid .kdRefTheme').count(),6);const balance=await p.evaluate(()=>Number(localStorage.getItem('kd64_coins')));await p.locator('[data-shop-theme="ice"]').click();assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),balance,'Owned theme charged again in profile');assert.equal(await p.locator('html').getAttribute('data-kd-theme'),'ice');await p.evaluate(()=>kdNavigate('game'));assert.equal((await p.locator('#kdGame').evaluate(e=>getComputedStyle(e).getPropertyValue('--pipe-tone'))).trim(),'#8cbedc');
await p.evaluate(()=>kdNavigate('profile'));await p.locator('[data-profile-tab="overview"]').click();assert.equal(await p.locator('.kdModernMetricGrid>div').count(),4);assert.equal((await p.locator('.kdProfileLevel').innerText()).replace(/\s+/g,'').trim(),'10SEVİYE');await p.locator('[data-profile-tab="achievements"]').click();assert.equal(await p.locator('.kdModernAchievementGrid article').count(),12);await p.locator('[data-extra="achievements"]').click();assert(await p.locator('.kdModernOverlay').isVisible());await p.locator('#v9Close').click();
await p.evaluate(()=>{kdNavigate('home');const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);localStorage.setItem('kd64_v12_chest',JSON.stringify({date:yesterday.toLocaleDateString('en-CA'),streak:6}))});await p.locator('.kdHotChest').click();assert.equal(await p.locator('.kdChestDay').count(),7);const chestBefore=await p.evaluate(()=>({coins:Number(localStorage.getItem('kd64_coins')),hints:Number(localStorage.getItem('kd64_hintCoupons'))}));const oldChest=await p.locator('.kdV9Row button').first().elementHandle();await oldChest.click();assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),chestBefore.coins+20);assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_hintCoupons'))),chestBefore.hints+1);await oldChest.evaluate(e=>e.click());assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),chestBefore.coins+20);assert.equal(await p.locator('.kdChestDay.done').count(),7);await p.locator('#v9Close').click();
await p.evaluate(()=>{const q=JSON.parse(localStorage.getItem('kd64_v9_quest'));for(const [field,amount] of [['wins',3],['moves',40],['perfect',1]])localStorage.setItem('kd64_'+field,String((q.baseline[field]||0)+amount))});await p.locator('.kdHotTasks').click();assert.equal(await p.locator('.kdV9Row [role="progressbar"]').count(),3);const questCoins=await p.evaluate(()=>Number(localStorage.getItem('kd64_coins')));const staleQuest=await p.locator('.kdV9Row').first().locator('button').elementHandle();await staleQuest.click();await staleQuest.evaluate(e=>e.click());assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),questCoins+15);for(let i=1;i<3;i++)await p.locator('.kdV9Row').nth(i).locator('button').click();assert.equal(await p.evaluate(()=>Number(localStorage.getItem('kd64_coins'))),questCoins+40);assert.equal(await p.locator('.kdV9Row button:disabled').count(),3);await p.locator('#v9Close').click();
for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){await p.setViewportSize(viewport);for(const route of ['shop','settings','profile']){await p.evaluate(route=>kdNavigate(route),route);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow');}await p.evaluate(()=>kdNavigate('home'));for(const selector of ['.kdHotChest','.kdHotTasks']){await p.locator(selector).click();assert(await p.locator('.kdV9Card').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Overlay horizontal overflow');await p.locator('#v9Close').click();}}
assert.deepEqual(errors,[]);console.log('PASS: original and current approved asset hashes, live shop tabs and 5/15/30 purchases; B settings sound/haptics/glow, profile tabs, owned themes, actual game palette, chest seven-day reward, stale/duplicate quest protection and three viewports');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
