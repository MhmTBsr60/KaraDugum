'use strict';
// Real DOM and computed geometry checks, not a dictionary-only audit.
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);if(!f.startsWith(root+'/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
const locales=['tr','en','zh','hi','es','ar','fr','bn','pt','ru','ur','id','de','ja','mr','vi','te','ha','ta','pa','sw','tl','fa','ko','jv'];
const fallback=/\b(setting|settings|player|games?|board|puzzles?|levels?|account|cloud|save|sync|daily|targets?|lock|locked|unlock|hints?|undo|review|ads?|rewards?|free|spin|wheel|buy|store|shop|retry|resume|continue|play|profile|help|support|success|progress|complete|completed|normal|hard|easy|chapter|moves?|gameplay|sound|volume|feedback|offline|online|login|logout|reset|close|cancel|next|back|start|home|exit|loading|guest|error|delete|language|phone|device|performance|reduce|motion|tutorial|tip|challenge|history|stars?|score|time|record|mission|quest|achievement|avatar|mode|privacy|themes?|energy|pause|completion|purchase|crystal)\b/i;
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/',b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const errors=[],report=[];try{
 for(const lang of locales){
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});p.on('pageerror',e=>errors.push([lang,e.message]));
  await p.addInitScript(lang=>{localStorage.setItem('kd6_lang',lang);localStorage.setItem('kd64_level','300');localStorage.setItem('kd3_sound','0');for(const t of ['gold','ice','fire','shadow','emerald','ruby'])localStorage.setItem('kd64_shopTheme_'+t,'true')},lang);
  await p.goto(base+'index.html');await p.waitForTimeout(650);await p.evaluate(()=>document.querySelector('.kdDailyClose')?.click());
  const dictionary=await p.evaluate(lang=>{let d=kdLocalization.dictionaries;if(lang==='tr')return{missing:[],same:[]};return {missing:Object.keys(d.en).filter(k=>!d[lang][k]),same:Object.keys(d.en).filter(k=>d[lang][k]===d.en[k]),cloud:d[lang]['BULUT KAYDI']}},lang);
  assert.deepEqual(dictionary.missing,[]);
  if(lang==='fa')assert.equal(dictionary.cloud,'ذخیرهٔ ابری');
  if(['tl','jv'].includes(lang)){
   assert.deepEqual(dictionary.same.filter(k=>!['{0}×{1} · {2}','{0} • {1}×{2} • {3}','{0} XP'].includes(k)),[]);
   const entries=await p.evaluate(lang=>Object.entries(kdLocalization.dictionaries[lang]),lang);
   assert.deepEqual(entries.filter(([,v])=>fallback.test(v.replace(/Google Play Games|VORYNEXA GAMES|Play Store/gi,''))),[],lang+' remaining English dictionary text');
  }
  const scan=async(route,selectors)=>{
   const result=await p.evaluate(({selectors,lang})=>{
    const shell=document.getElementById('kdShell'),bad=[],checked=[];
    for(const [selector,min] of selectors){for(const e of shell.querySelectorAll(selector)){
     if(e.closest('[hidden]')||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;
     const text=e.innerText?.trim();if(!text)continue;
     const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);const t=range.getBoundingClientRect();
     const font=parseFloat(getComputedStyle(e).fontSize);
     if(font<min-.1||t.left<r.left-2||t.right>r.right+2||t.top<r.top-2||t.bottom>r.bottom+2||text.includes('\ufffd'))bad.push({selector,font,text,box:[r.x,r.y,r.width,r.height],textBox:[t.x,t.y,t.width,t.height]});
     checked.push({selector,font,text});
    }}
    const walker=document.createTreeWalker(shell,NodeFilter.SHOW_TEXT),visible=[];
    for(let n;n=walker.nextNode();){const e=n.parentElement,v=n.nodeValue.trim();if(v&&e&&!e.closest('script,style,svg,[hidden],[data-no-translate],#kdLanguageControl')&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')visible.push(v);}
    return {bad,checked,visible,overflow:shell.scrollWidth-shell.clientWidth,lang:kdLocalization.language(),dir:document.documentElement.dir};
   },{selectors,lang});
   assert.equal(result.lang,lang);assert(result.overflow<=1,JSON.stringify({lang,route,overflow:result.overflow}));assert(result.checked.length>0);assert.deepEqual(result.bad,[],JSON.stringify({lang,route,bad:result.bad}));
   if(['tl','jv'].includes(lang)){const english=result.visible.filter(s=>fallback.test(s.replace(/Google Play Games|VORYNEXA GAMES|Play Store/gi,'')));assert.deepEqual(english,[],JSON.stringify({lang,route,english}));}
   return result.checked.length;
  };
  for(const [width,height] of [[320,568],[390,844],[430,932]]){
   await p.setViewportSize({width,height});await p.evaluate(()=>kdNavigate('daily'));await p.waitForTimeout(60);
   const daily=await scan('daily',[['.kdDailyStart',12],['.kdDailyIntro',11],['.kdDailyBadgeGrid article strong',12],['.kdDailyBadgeGrid article b',11],['.kdDailyBadgeGrid article small',11],['.kdDailyMetrics article small',11],['.kdDailyInfo',11]]);
   assert((await p.locator('.kdDailyStart').innerText()).includes(await p.evaluate(()=>kdTranslate('BUGÜNÜN BULMACASINI AÇ'))));
   assert(await p.locator('.kdDailyStart .kdUiArrow').evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=10&&r.height>=10&&getComputedStyle(e,'::before').content!=='none'&&e.textContent===''}));
   if(process.env.KD_LOCALE_SCREENSHOTS&&width===390)await p.screenshot({path:path.join(process.env.KD_LOCALE_SCREENSHOTS,lang+'-daily.jpg'),type:'jpeg',quality:80});
   await p.evaluate(()=>kdNavigate('settings'));await p.locator('[data-settings-tab=account]').tap();
   const account=await scan('account',[['.kdSettingsAccountStatus small',12],['.kdSettingsAccountLive .kdCloudStatus>strong',14],['.kdSettingsAccountLive .kdCloudStatus>span',13],['.kdSettingsAccountLive .kdCloudStatus>small',11],['.kdSettingsAccountLive .kdCloudStatus button',11]]);
   const heading=await p.locator('.kdSettingsAccountLive .kdCloudStatus strong').innerText();assert(heading.includes(await p.evaluate(()=>kdTranslate('BULUT KAYDI'))));assert(!heading.includes('CLOD SAVE'));
   if(process.env.KD_LOCALE_SCREENSHOTS&&width===390)await p.screenshot({path:path.join(process.env.KD_LOCALE_SCREENSHOTS,lang+'-account.jpg'),type:'jpeg',quality:80});
   await p.evaluate(()=>kdNavigate('workshop'));const workshop=await scan('workshop',[['.kdWorkshopCards button>small',11],['.kdWorkshopCards button>strong',11]]);
   await p.locator('[data-workshop-start]').nth(3).tap();const arrows=await p.locator('.kdWorkshopArrow').evaluateAll(a=>a.map(e=>({direction:Number(e.dataset.direction),glyph:e.textContent,svg:!!e.querySelector('.kdUiArrow'),width:e.getBoundingClientRect().width})));assert(arrows.length&&arrows.every(a=>[1,2,4,8].includes(a.direction)&&!a.glyph&&a.svg&&a.width>=12));
   await p.evaluate(()=>kdNavigate('shop'));await p.locator('[data-shop-section=themes]').tap();const themes=await scan('themes',[['#kdShop-themes .kdRefTheme button>small',11],['#kdShop-themes .kdRefTheme strong',11]]);
   report.push({lang,width,height,daily,account,workshop,themes,arrows:arrows.length});
  }
  await p.close();console.log('PASS',lang,'3 viewports / real labels, font sizes, text rectangles, geometric arrows');
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(process.env.KD_FINAL_LOCALE_REPORT||'/tmp/kd-final-locale-render.json',JSON.stringify({report,errors},null,2));console.log('PASS 25 languages, 75 viewport combinations, no fallback in Filipino/Javanese, Persian headline and font-independent arrows.');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
