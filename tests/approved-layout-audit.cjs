'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const url=process.env.KD_RUNTIME_URL;assert(url,'Use staged game URL');
const out=process.env.KD_APPROVED_REPORT||'/tmp/kd-approved-settings-profile.json';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const report={checks:0,errors:[],failures:[],languages:[],scope:'Chromium touch-enabled web game, not a native Android WebView'};
try{const probe=await b.newPage();await probe.goto(url);const locales=await probe.evaluate(()=>Object.keys(kdLocalization.languages));await probe.close();assert.equal(locales.length,25);
for(const lang of locales){const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});p.on('pageerror',e=>report.errors.push(lang+': '+e.message));await p.addInitScript(lang=>{localStorage.setItem('kd6_lang',lang);localStorage.setItem('kd64_coins','3000');localStorage.setItem('kd64_level','17');localStorage.setItem('kd64_completed','{"1":3,"2":2}');},lang);
await p.goto(url);await p.locator('.kdDailyClose').tap();await p.locator('#kdSplash').waitFor({state:'detached'});
for(const size of [{width:320,height:568},{width:390,height:844},{width:576,height:1280},{width:844,height:390}]){await p.setViewportSize(size);for(const screen of ['settings','profile']){try{
await p.evaluate(screen=>{kdNavigate('home');kdNavigate(screen)},screen);
if(screen==='settings'){await p.locator('#kdLangSelect').waitFor({state:'visible'});assert.equal(await p.locator('[data-setting]:visible').count(),3);const toggle=await p.locator('[data-setting=sound]').getAttribute('aria-checked');await p.locator('[data-setting=sound]').tap();assert.notEqual(await p.locator('[data-setting=sound]').getAttribute('aria-checked'),toggle);await p.locator('[data-setting=sound]').tap();assert.equal(await p.locator('[data-setting=sound]').getAttribute('aria-checked'),toggle);
const boxes=await p.locator('.kdSettingToggle').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));assert(boxes.every(x=>Math.abs(x.x-boxes[0].x)<2&&Math.abs(x.width-boxes[0].width)<2&&x.height>=44),JSON.stringify(boxes));
const conflicts=await p.locator('.kdApprovedEffects').evaluate(group=>{
  const conflicts=[];
  for(const row of group.querySelectorAll('.kdApprovedEffect')){
    const controls=[...row.querySelectorAll('button, input, output, strong')].filter(el=>el.getClientRects().length);
    for(let i=0;i<controls.length;i++){
      const a=controls[i].getBoundingClientRect();
      for(const other of controls.slice(i+1)){
        const b=other.getBoundingClientRect();
        if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1 &&
           Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)conflicts.push([controls[i].outerHTML,other.outerHTML]);
      }
    }
  }
  return conflicts;
});assert.deepEqual(conflicts,[],'Effect switches, tests, slider and value must occupy independent space');
await p.locator('#kdFxVolume').fill('73');assert.equal(await p.locator('#kdFxVolumeValue').textContent(),'73%');await p.locator('[data-settings-tab=account]').tap();assert(await p.locator('[data-delete-account]').isVisible());await p.locator('[data-settings-tab=support]').tap();assert(await p.locator('[data-review-store]').isVisible());assert(await p.locator('[data-privacy-policy]').isVisible());await p.locator('[data-settings-tab=game]').tap();}
else{assert(await p.locator('.kdProfileIdentity').isVisible());assert.equal(await p.locator('.kdProfileTabs button').count(),3);assert.equal(await p.locator('.kdModernMetricGrid>div').count(),4);await p.locator('[data-profile-tab=themes]').tap();assert.equal(await p.locator('.kdProfileThemeGrid .kdRefTheme').count(),6);await p.locator('[data-profile-tab=achievements]').tap();assert.equal(await p.locator('.kdModernAchievementGrid article').count(),12);await p.locator('[data-profile-tab=overview]').tap();assert(await p.locator('.kdAvatarGrid').isVisible());assert(await p.locator('#kdProfileRanking').isVisible());}
const geometry=await p.evaluate(()=>{const host=document.getElementById('kdShell'),visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';return {overflow:host.scrollWidth>host.clientWidth+2||document.documentElement.scrollWidth>innerWidth+1,buttons:[...host.querySelectorAll('button,select,input[type=range],a')].filter(visible).filter(e=>{const r=e.getBoundingClientRect();return r.width<32||r.height<32||r.x< -2||r.right>innerWidth+2}).map(e=>({text:e.textContent,rect:e.getBoundingClientRect().toJSON()})),text:[...host.querySelectorAll('strong,small,h2,h3')].filter(visible).filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.textContent)}});if(geometry.overflow||geometry.buttons.length||geometry.text.length)report.failures.push({lang,size,screen,geometry});report.checks++;
}catch(e){report.failures.push({lang,size,screen,message:String(e)});}}}report.languages.push(lang);console.log(lang,report.checks,report.failures.length);await p.close();}
}finally{await b.close();fs.writeFileSync(out,JSON.stringify(report,null,2));}assert.deepEqual(report.errors,[]);assert.deepEqual(report.failures,[]);console.log('PASS: settings and profile 25 languages × four viewports; real tab/toggle/slider actions');
})().catch(e=>{console.error(e);process.exitCode=1});
