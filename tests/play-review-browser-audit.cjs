'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end()}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':file.endsWith('.webp')?'image/webp':'text/html');res.end(fs.readFileSync(file))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.addInitScript(()=>{
  if(!localStorage.getItem('kdReviewFixture')){localStorage.setItem('kdReviewFixture','1');localStorage.setItem('kd6_lang','tr');localStorage.setItem('kd64_hintCoupons','5000');localStorage.setItem('kd3_sound','0');}
  const a=window.reviewFixture={levels:[],calls:[],requests:0,manual:0,band:'adult',busy:false,attempted:false};
  window.sendReviewAge=()=>kdNativeEvent('audienceState',{band:a.band,accountsAllowed:a.band==='adult',busy:a.busy});
  window.KaraNative={ageOptions(){},audienceState(){sendReviewAge()},privacyState(){kdNativeEvent('privacyState',{required:true,busy:false,formOpen:false})},privacyOptions(){},recordReviewCompletion(level){a.calls.push(level);if(a.band==='adult'&&!a.levels.includes(level))a.levels.push(level)},requestAutoReview(){assertSafe();if(a.levels.length>=15&&!a.attempted){a.requests++;a.attempted=true}},openReviewStore(){a.manual++},levelCompletedForAds(){a.busy=true;sendReviewAge()}};
  function assertSafe(){if(a.band!=='adult'||a.busy||!kdReview.canPresent())throw Error('Unsafe review dispatch')}
 });
 // Keep the 650 ms review debounce and test advances on one monotonic virtual clock.
 // With a running clock the driver can restore an earlier time between runFor calls.
 await p.clock.install({time:new Date('2026-12-08T11:59:00Z')});
 await p.clock.pauseAt(new Date('2026-12-08T12:00:00Z'));
 await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');await p.clock.fastForward(3000);await p.clock.runFor(800);await p.evaluate(()=>{document.querySelector('.kdDailyClose')?.click();sendReviewAge()});
 // Actual legal game moves through 15 campaign levels. No test sets completion or invokes the review bridge directly.
 for(let level=1;level<=15;level++){
  await p.evaluate(level=>{kdSelectLevel(level);kdNavigate('game');kdOnboarding.leave();kdLearning.leave();kdSetPaused(true)},level);
  const result=await p.evaluate(()=>{let count=0;while(!kdGetLearningState().locked&&count++<1000)document.getElementById('hint').click();return{win:window.kdLastWin?.level,state:kdGetLearningState().locked,recorded:reviewFixture.levels.slice()}});
  assert.equal(result.win,level,JSON.stringify(result));assert(result.state);assert.equal(await p.evaluate(()=>reviewFixture.levels.length),level);
  await p.clock.runFor(900);assert.equal(await p.evaluate(()=>reviewFixture.requests),0,'No review over result panel');
  await p.evaluate(()=>kdAdvanceLevel(false));await p.clock.runFor(900);
  assert.equal(await p.evaluate(()=>reviewFixture.requests),0,'No review while interstitial is in progress');
  await p.evaluate(()=>{reviewFixture.busy=false;sendReviewAge();kdOnboarding.leave();kdLearning.leave();});
  // Before milestone, even a safe menu does not produce an SDK request.
  if(level<15){await p.clock.runFor(800);assert.equal(await p.evaluate(()=>reviewFixture.requests),0);}
 }
 await p.evaluate(()=>kdNavigate('levels'));await p.clock.runFor(900);assert.equal(await p.evaluate(()=>reviewFixture.requests),1);
 assert.deepEqual(await p.evaluate(()=>reviewFixture.levels),Array.from({length:15},(_,i)=>i+1));
 // A completed level replay cannot add a new review completion.
 await p.evaluate(()=>{kdSelectLevel(1);kdNavigate('game');kdOnboarding.leave();kdLearning.leave();while(!kdGetLearningState().locked)document.getElementById('hint').click()});
 assert.equal(await p.evaluate(()=>reviewFixture.levels.length),15);assert.equal(await p.evaluate(()=>reviewFixture.calls.length),15,'Replay cannot dispatch a review completion');
 await p.evaluate(()=>{kdHandleBack();kdNavigate('home')});
 // Age, privacy, modal, background and active moves gates.
 for(const band of ['under13','teen','unknown','pending']){await p.evaluate(band=>{reviewFixture.band=band;sendReviewAge()},band);assert.equal(await p.evaluate(()=>kdReview.canPresent()),false,band);}
 await p.evaluate(()=>{reviewFixture.band='adult';reviewFixture.busy=true;sendReviewAge()});assert.equal(await p.evaluate(()=>kdReview.canPresent()),false);
 await p.evaluate(()=>{reviewFixture.busy=false;sendReviewAge();kdNativeEvent('privacyState',{required:true,busy:true,formOpen:true})});assert.equal(await p.evaluate(()=>kdReview.canPresent()),false);
 await p.evaluate(()=>kdNativeEvent('privacyState',{required:true,busy:false,formOpen:false}));assert.equal(await p.evaluate(()=>kdReview.canPresent()),true);
 await p.evaluate(()=>{window.kdAppBackground=true});assert.equal(await p.evaluate(()=>kdReview.canPresent()),false);await p.evaluate(()=>{window.kdAppBackground=false});
 await p.evaluate(()=>kdExitDialog.open());assert.equal(await p.evaluate(()=>kdReview.canPresent()),false);await p.evaluate(()=>kdExitDialog.close());
 await p.evaluate(()=>{kdSelectLevel(6);kdNavigate('game');kdLearning.leave();kdOnboarding.leave();const s=kdLessonPreview(),i=s.flags.fixed.findIndex(v=>!v);document.querySelector('#board>.tile[data-i="'+i+'"]').click()});assert.equal(await p.evaluate(()=>kdReview.canPresent()),false);
 await p.evaluate(()=>kdNavigate('settings'));await p.locator('[data-settings-tab=support]').click();const before=await p.evaluate(()=>({...localStorage}));await p.locator('[data-review-store]').click();assert.equal(await p.evaluate(()=>reviewFixture.manual),1);assert.deepEqual(await p.evaluate(()=>({...localStorage})),before,'Manual rating link must not change any balance or save');
 const languages=await p.evaluate(()=>Object.keys(kdLocalization.languages));assert.equal(languages.length,25);let layouts=0;
 for(const code of languages){
  await p.evaluate(code=>{localStorage.setItem('kd6_lang',code);window.kdLocalization.refresh?.();kdNavigate('settings')},code);await p.locator('[data-settings-tab=support]').click();
  // Translation observer handles new settings nodes without restarting or modifying the board.
  await p.clock.runFor(100);
  const expected=await p.evaluate(code=>kdTranslate('Oyunu Değerlendir',code),code);
  const link=p.locator('[data-review-store]');assert.equal(await link.innerText(),expected);assert(expected&& (code==='tr'||expected!=='Oyunu Değerlendir'),code);
  assert.equal(await link.getAttribute('href'),'https://play.google.com/store/apps/details?id=com.orynexa.karadugum');
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:740,height:360},{width:568,height:320}]){
   await p.setViewportSize(viewport);const r=await link.evaluate(e=>{const r=e.getBoundingClientRect(),q=document.createRange();q.selectNodeContents(e);const t=q.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,winW:innerWidth,winH:innerHeight,textFits:t.left>=r.left-1&&t.right<=r.right+1&&t.top>=r.top-1&&t.bottom<=r.bottom+1}});
   assert(r.w>0&&r.h>=34&&r.x>=0&&r.y>=0&&r.right<=r.winW+1&&r.bottom<=r.winH+1&&r.textFits,JSON.stringify({code,viewport,r}));layouts++;
  }
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: 15 real first-clear wins, replay exclusion, modal/ad/age/background/active-play gates, manual store dispatch and '+layouts+' language/viewport checks');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
