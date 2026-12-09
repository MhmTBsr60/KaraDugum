'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+'/')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();res.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'}[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{localStorage.setItem('kd6_lang','tr');localStorage.setItem('kd64_level','152');localStorage.setItem('kd64_coins','1234');localStorage.setItem('kd64_hintCoupons','0')});
 await p.clock.install({time:new Date('2026-12-09T12:00:00Z')});await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');await p.clock.fastForward(2600);await p.locator('.kdDailyClose').click();await p.clock.fastForward(200);
 const wallet=()=>p.evaluate(()=>({coins:Number(localStorage.getItem('kd64_coins')),hints:Number(localStorage.getItem('kd64_hintCoupons'))||0}));
 const start=await wallet();
 for(let day=1;day<=7;day++){
  await p.clock.setSystemTime(new Date(Date.UTC(2026,11,8+day,12)));await p.evaluate(()=>kdOpenExtras('chest'));await p.clock.runFor(100);
  assert.equal(await p.locator('.kdTempleStreakCount').getAttribute('aria-valuenow'),String(day-1));
  await p.locator('.kdTempleChestClaim button').tap();await p.clock.runFor(100);
  assert.equal(await p.locator('.kdTempleStreakCount').getAttribute('aria-valuenow'),String(day));assert.equal(await p.locator('.kdChestDay.done').count(),day);
  assert.equal(await p.locator('.kdV9Toast').count(),0);assert.equal(await p.locator('.kdTempleChestClaim button').isDisabled(),true);
  assert.equal((await wallet()).coins,start.coins+day*20);assert.equal((await wallet()).hints,start.hints+(day===7?1:0));
  const message=day===7?'+20 kristal ve +1 ipucu kazandın!':'+20 kristal kazandın!';assert.equal(await p.locator('.kdChestNotice').textContent(),message);
  if(process.env.AUDIT_SCREENSHOTS&&[1,7].includes(day))await p.screenshot({path:path.join(process.env.AUDIT_SCREENSHOTS,'chest-day-'+day+'.png')});
  await p.locator('#v9Close').tap();await p.evaluate(()=>kdOpenExtras('chest'));await p.clock.runFor(100);assert.equal(await p.locator('.kdChestNotice').textContent(),'Yarın yeni sandık açılır.');assert(await p.locator('.kdTempleChestClaim button').isDisabled());await p.locator('#v9Close').tap();
 }
 // Replay presentation of the actual day-seven receipt in every installed
 // locale, without invoking a second claim or mutating any wallet state.
 await p.evaluate(()=>kdOpenExtras('chest'));const saved=await wallet(),langs=await p.evaluate(()=>Object.keys(kdLocalization.languages));
 for(const [width,height]of [[320,568],[390,844],[430,932],[844,390]]){await p.setViewportSize({width,height});for(const lang of langs){await p.evaluate(lang=>{localStorage.setItem('kd6_lang',lang);document.querySelector('.kdChestNotice').textContent='+20 kristal ve +1 ipucu kazandın!'},lang);await p.clock.runFor(100);assert.equal(await p.locator('.kdChestNotice').textContent(),await p.evaluate(()=>kdTranslate('+20 kristal ve +1 ipucu kazandın!')));assert.deepEqual(await wallet(),saved);
  const fit=await p.evaluate(()=>{const n=document.querySelector('.kdChestNotice').getBoundingClientRect(),c=document.querySelector('.kdTempleChestClaim').getBoundingClientRect(),b=document.querySelector('.kdTempleChestClaim button').getBoundingClientRect();return n.left>=c.left&&n.right<=c.right&&n.bottom<=c.bottom+1&&(n.top>=b.bottom-1||n.right<=b.left+1)});
  assert(fit,JSON.stringify({width,height,lang,notice:await p.locator('.kdChestNotice').textContent()}));
 }}
 assert.deepEqual(errors,[]);console.log('PASS 7 actual daily chest claims, 140 crystals + 1 coupon, exactly once, inline notice and 100 translated receipt layouts');
 }finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
