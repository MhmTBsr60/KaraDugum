/* Daily reward wheel: one free spin and one extra spin after 2 completed ads. */
(()=>{'use strict';
const key='kd64_wheelState',pendingAdKey='kd64_wheelAdPending';
const prizes=[{label:'10 kristal',coins:10},{label:'25 kristal',coins:25},{label:'1 ipucu',hints:1},{label:'Boş',coins:0},{label:'15 kristal',coins:15},{label:'50 kristal',coins:50},{label:'20 kristal',coins:20},{label:'30 kristal',coins:30}];
const day=()=>new Date().toLocaleDateString('en-CA');
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const amount=value=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):0;
let rotation=0,sequence=0,settleTimer=null,returnFocus=null;
const id=()=>Date.now().toString(36)+'_'+(++sequence)+'_'+Math.random().toString(36).slice(2,12);
function state(){
 let s=read(key,null);
 if(!s||typeof s!=='object'||Array.isArray(s))s={};
 if(s.date!==day()){
  // Keep an unsettled spin through midnight and apply its already selected reward first.
  if(s.pending&&validPrize(s.pending.prizeIndex))settle(s,true);
  s={date:day(),freeUsed:read('kd64_shopWheelDate','')===day(),adCount:0,bonusUsed:false,pending:null};
  write(key,s);localStorage.removeItem(pendingAdKey);
 }
 // Preserve verified historical completions and already consumed/reserved bonus spins.
 const count=Math.min(2,amount(s.adCount)),used=!!s.freeUsed||read('kd64_shopWheelDate','')===day();
 if(s.adGoal!==2||s.adCount!==count||s.freeUsed!==used){s.adGoal=2;s.adCount=count;s.freeUsed=used;write(key,s);}
 return s;
}
function validPrize(index){return Number.isInteger(index)&&index>=0&&index<prizes.length;}
 // Badge reads must never settle an old spin, roll over storage, or grant currency.
 function availability(){const today=day(),raw=read(key,null),s=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},current=s.date===today,pending=!!s.pending,freeUsed=current&&!!s.freeUsed||read('kd64_shopWheelDate','')===today,freeReady=!pending&&!freeUsed,bonusReady=!pending&&current&&freeUsed&&amount(s.adCount)>=2&&!s.bonusUsed;return {freeReady,bonusReady,pending,total:Number(freeReady)+Number(bonusReady)};}
 const changed=()=>window.dispatchEvent(new Event('kd:rewards-changed'));
 function changedIf(before){const after=availability();if(['freeReady','bonusReady','pending','total'].some(k=>before[k]!==after[k]))changed();}
 window.kdWheel={availability};
function settle(s,force=false){
 const pending=s.pending;if(!pending||!validPrize(pending.prizeIndex)||(!force&&Date.now()<pending.readyAt))return false;
 const prize=prizes[pending.prizeIndex],multiplier=pending.multiplier===2?2:1;
 // Remove the receipt before applying it so repeated callbacks cannot pay twice.
 s.pending=null;s.lastResult={id:pending.id,label:prize.label,prizeIndex:pending.prizeIndex,multiplier};write(key,s);
 if(window.kdEconomy?.active())window.kdEconomy.transact('wheel:'+s.date+':'+(multiplier===2?'bonus':'free'),{coins:(prize.coins||0)*multiplier,hintCoupons:(prize.hints||0)*multiplier});else{
 if(prize.coins)write('kd64_coins',amount(read('kd64_coins',0))+prize.coins*multiplier);
 if(prize.hints)write('kd64_hintCoupons',amount(read('kd64_hintCoupons',0))+prize.hints*multiplier);
 }
 window.kdRefreshShop?.();window.kdCloudSync?.();render();if(document.getElementById('kdWheelOverlay'))window.kdFeedback?.play(prize.coins||prize.hints?'reward':'empty');changed();return true;
}
function finishPending(){const s=state();if(s.pending){if(!settle(s)){clearTimeout(settleTimer);settleTimer=setTimeout(finishPending,Math.max(1,s.pending.readyAt-Date.now()));}}}
function prizeLabel(prize,multiplier=1){return prize.coins?`${prize.coins*multiplier} kristal`:prize.hints?`${prize.hints*multiplier} ipucu`:prize.label;}
// Two readable rows; amounts, units and prize semantics stay unchanged.
function prizeText(label,x,y){
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const parts=label.match(/^(\d+)\s+(.+)$/u);
 if(!parts)return escape(label);
 // Filipino plural markers are optional after a number; omit them in the compact label.
 const unit=window.kdLocalization?.language?.()==='tl'?parts[2].replace(/^mga\s+/i,''):parts[2];
 return `<tspan class="kdWheelValue" x="${x}" y="${y-5}">${escape(parts[1])} </tspan><tspan class="kdWheelUnit" x="${x}" y="${y+12}" ${unit.length>=8?'textLength="80" lengthAdjust="spacingAndGlyphs"':''}>${escape(unit)}</tspan>`;
}
function drawWheel(multiplier=1){
 const point=(r,degrees)=>{const a=degrees*Math.PI/180;return [160+r*Math.cos(a),160+r*Math.sin(a)]};
 const t=value=>window.kdTranslate?.(value)||value;
 const filigree=Array.from({length:32},(_,i)=>{const [x,y]=point(150,i*11.25);return `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="2.5" transform="rotate(${i*11.25+90} ${x} ${y})" fill="none" stroke="#a66a25" stroke-width=".7"/>`}).join('');
 const gems=Array.from({length:8},(_,i)=>{const [x,y]=point(151,-90+i*45);return `<polygon points="${x},${y-5} ${x+4},${y} ${x},${y+5} ${x-4},${y}" fill="url(#kdWheelGem)" stroke="#ffe0a1" stroke-width=".8"/>`}).join('');
 return `<svg class="kdWheelDisc" viewBox="0 0 320 320" role="img" aria-label="${t('Şans çarkı: kristal ödülleri, bir ipucu ve boş dilim')}"><defs><radialGradient id="kdWheelObsidian"><stop stop-color="#124769"/><stop offset=".72" stop-color="#071b30"/><stop offset="1" stop-color="#03101f"/></radialGradient><radialGradient id="kdWheelWarm"><stop stop-color="#1c5276"/><stop offset="1" stop-color="#061725"/></radialGradient><linearGradient id="kdWheelMetal" x2="1" y2="1"><stop stop-color="#86430c"/><stop offset=".17" stop-color="#ffe5a0"/><stop offset=".36" stop-color="#a9671a"/><stop offset=".55" stop-color="#fff0b6"/><stop offset=".8" stop-color="#b2752a"/><stop offset="1" stop-color="#59320b"/></linearGradient><linearGradient id="kdWheelGem" x2="1" y2="1"><stop stop-color="#f0feff"/><stop offset=".42" stop-color="#08cbff"/><stop offset=".7" stop-color="#0454d0"/><stop offset="1" stop-color="#012544"/></linearGradient></defs><circle cx="160" cy="160" r="159" fill="url(#kdWheelMetal)" stroke="#7d4813" stroke-width="1"/><circle cx="160" cy="160" r="155" fill="url(#kdWheelMetal)" stroke="#ffda86" stroke-width="1"/><circle cx="160" cy="160" r="145" fill="#020a12" stroke="#ffdc8a" stroke-width="1"/>${filigree}${gems}${prizes.map((p,i)=>{const start=-90+i*45,end=start+45,[x1,y1]=point(143,start),[x2,y2]=point(143,end),[tx,ty]=point(99,start+22.5),icon=p.coins?'crystal':p.hints?'ticket':null;return `<path d="M160 160 L${x1} ${y1} A143 143 0 0 1 ${x2} ${y2} Z" fill="url(#${i%2?'kdWheelWarm':'kdWheelObsidian'})" stroke="#d6a450" stroke-width="2"/>${icon?`<image href="assets/temple-${icon}.webp" x="${tx-17}" y="${ty-40}" width="34" height="34" preserveAspectRatio="xMidYMid meet" data-wheel-label-pivot="${tx} ${ty}"/>`:''}<text x="${tx}" y="${ty}" fill="#fff0c7" class="kdWheelPrize" data-no-translate data-prize-index="${i}" direction="ltr" font-size="16" font-weight="750" text-anchor="middle" dominant-baseline="middle" data-wheel-label-pivot="${tx} ${ty}">${prizeText(t(prizeLabel(p,multiplier)),tx,ty)}</text>`}).join('')}<circle cx="160" cy="160" r="144" fill="none" stroke="#f0c16d" stroke-width="2"/><circle cx="160" cy="160" r="33" fill="url(#kdWheelMetal)" stroke="#28150a" stroke-width="3"/><circle cx="160" cy="160" r="27" fill="#071b2b" stroke="#ecc47a" stroke-width="2"/><polygon points="160,142 178,160 160,178 142,160" fill="url(#kdWheelMetal)" stroke="#dfb15b" stroke-width="1"/><polygon points="160,147 173,160 160,173 147,160" fill="url(#kdWheelGem)" stroke="#fff0b0" stroke-width="1.2"/><text x="160" y="163" font-size="9" text-anchor="middle" fill="#fff6bd">✦</text></svg>`;
}
function orientWheelLabels(disc,degrees){for(const item of disc.querySelectorAll("[data-wheel-label-pivot]"))item.setAttribute("transform","rotate("+(-degrees)+" "+item.dataset.wheelLabelPivot+")");}
function render(){
 const overlay=document.getElementById('kdWheelOverlay');if(!overlay)return;
 const s=state(),pending=s.pending,free=!s.freeUsed,bonus=s.freeUsed&&s.adCount>=2&&!s.bonusUsed;
 let request=read(pendingAdKey,null);if(request&&(request.date!==day()||Date.now()-request.at>300000)){localStorage.removeItem(pendingAdKey);request=null;}
 const multiplier=pending?.multiplier===2||bonus||s.bonusUsed&&s.lastResult?.multiplier===2?2:1;
 const stage=overlay.querySelector('.kdWheelStage');if(stage.dataset.multiplier!==String(multiplier)){stage.dataset.multiplier=String(multiplier);stage.querySelector('svg').outerHTML=drawWheel(multiplier);}
 const spin=overlay.querySelector('.kdWheelSpin'),ad=overlay.querySelector('.kdWheelAd'),status=overlay.querySelector('.kdWheelStatus');
 spin.disabled=!!pending||!(free||bonus);spin.textContent=pending?'ÇARK DÖNÜYOR…':free?'ÜCRETSİZ ÇEVİR':bonus?'2× ÖDÜLLE ÇEVİR':'BUGÜNLÜK HAKLARIN BİTTİ';
 ad.hidden=free||s.bonusUsed||s.adCount>=2;ad.disabled=!!pending||!!request;ad.textContent=request?'REKLAM BEKLENİYOR…':`▶ REKLAM İZLE · ${s.adCount}/2`;
 const result=overlay.querySelector('.kdWheelResult');const resultLabel=s.lastResult?(validPrize(s.lastResult.prizeIndex)?prizeLabel(prizes[s.lastResult.prizeIndex],s.lastResult.multiplier===2?2:1):String(s.lastResult.label).replace(/jeton/gi,'kristal')):'';result.textContent=pending?'Ödülün belirleniyor…':s.lastResult?(resultLabel==='Boş'?'Boş dilim ödül vermez.':`Kazandın: ${resultLabel}!`):'';
 status.textContent=pending?'Ödülün belirleniyor…':free?'Günde 1 ücretsiz çevirme.':s.bonusUsed?'Bugün tamamlandı. Yarın tekrar gel.':s.adCount>=2?'Ek çevirmen hazır: 2× ödül.':'2 reklamla ek çevirme: 2× kristal ve ipucu.';
 if(!free&&!pending){const progress=document.createElement('span');progress.className='kdWheelAdCount';progress.textContent=' · '+s.adCount+'/2';status.appendChild(progress);}
 overlay.dataset.spinning=String(!!pending);overlay.dataset.result=pending?'pending':s.lastResult?(resultLabel==='Boş'?'blank':'won'):'none';
 if(!pending&&s.lastResult&&validPrize(s.lastResult.prizeIndex)){const disc=overlay.querySelector('.kdWheelDisc');disc.style.transition='none';const resting=360-(s.lastResult.prizeIndex+.5)*45;disc.style.transform=`rotate(${resting}deg)`;orientWheelLabels(disc,resting);}
 if(pending){const disc=overlay.querySelector('.kdWheelDisc');rotation=(window.kdWheelMotion?.baseRotation||1800)+(360-(pending.prizeIndex+.5)*45);disc.style.transition=`transform ${Math.max(0,pending.readyAt-Date.now())}ms ${window.kdWheelMotion?.easing||"ease-in-out"}`;requestAnimationFrame(()=>{if(disc.isConnected)disc.style.transform=`rotate(${rotation}deg)`});}
}
function spin(){
 const s=state();if(s.pending)return;
 const multiplier=s.freeUsed?2:1;
 if(!s.freeUsed)s.freeUsed=true;
 else if(s.adCount>=2&&!s.bonusUsed)s.bonusUsed=true;
 else return;
 const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?200:4200;
 s.lastResult=null;s.pending={id:id(),date:day(),prizeIndex:Math.floor(Math.random()*prizes.length),multiplier,readyAt:Date.now()+duration};
 write(key,s);write('kd64_shopWheelDate',day());changed();
 const disc=document.querySelector('.kdWheelDisc');if(disc){disc.style.transition='none';disc.style.transform='rotate(0deg)';orientWheelLabels(disc,0);disc.getBoundingClientRect();}
 render();finishPending();window.kdFeedback?.play('wheel');if(disc)window.kdWheelMotion?.start(rotation,duration,disc);
}
function requestAd(){
 const s=state();if(!s.freeUsed||s.bonusUsed||s.adCount>=2||s.pending||read(pendingAdKey,null))return;
 if(typeof window.KaraNative?.rewardedWheel!=='function'){document.querySelector('.kdWheelStatus').textContent='Reklam hazır değil. Tekrar dene.';return;}
 const request={id:id(),date:day(),at:Date.now()};write(pendingAdKey,request);render();
 try{KaraNative.rewardedWheel(request.id)}catch(e){localStorage.removeItem(pendingAdKey);render();document.querySelector('.kdWheelStatus').textContent='Reklam hazır değil. Tekrar dene.';}
}
window.kdCloseWheel=()=>{window.kdWheelMotion?.stop();document.getElementById('kdWheelOverlay')?.remove();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null;changed();};
window.kdOpenWheel=()=>{
 if(document.getElementById('kdWheelOverlay'))return;
 returnFocus=document.activeElement;
 const overlay=document.createElement('div');overlay.id='kdWheelOverlay';overlay.className='kdWheelOverlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','kdWheelTitle');
 overlay.innerHTML=`<div class="kdWheelCard kdTempleWheelCard"><div class="kdTempleBrand" data-no-translate>KARA DÜĞÜM</div><button class="kdWheelClose" aria-label="Çarkı kapat">×</button><h2 id="kdWheelTitle"><span aria-hidden="true">✧</span> ŞANS ÇARKI</h2><p class="kdWheelStatus"></p><div class="kdWheelStage"><span class="kdWheelPointer" aria-hidden="true">▼</span>${drawWheel()}</div><p class="kdWheelResult" aria-live="polite"></p><button class="kdWheelSpin"></button><button class="kdWheelAd"></button><small><span>Günde 1 ücretsiz çevirme.</span><br><span>2 reklamla ek çevirme: 2× kristal ve ipucu.</span><br><span>Boş dilim ödül vermez.</span></small></div>`;
 document.body.appendChild(overlay);overlay.querySelector('.kdWheelClose').onclick=window.kdCloseWheel;overlay.querySelector('.kdWheelSpin').onclick=spin;overlay.querySelector('.kdWheelAd').onclick=requestAd;overlay.onclick=e=>{if(e.target===overlay)window.kdCloseWheel()};overlay.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();window.kdCloseWheel();return;}if(e.key==='Tab'){const buttons=[...overlay.querySelectorAll('button')].filter(b=>!b.disabled&&!b.hidden);const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}};render();finishPending();overlay.querySelector('.kdWheelClose').focus({preventScroll:true});
};
const previous=window.kdNativeEvent;
window.kdNativeEvent=function(event,payload){
 const request=read(pendingAdKey,null);
 if(event==='adReward'&&typeof payload==='string'&&payload.startsWith('wheel:')){
  if(!request||payload!=='wheel:'+request.id)return;
  const before=availability();localStorage.removeItem(pendingAdKey);
  const s=state();if(request.date===day()&&s.freeUsed&&!s.bonusUsed){s.adCount=Math.min(2,s.adCount+1);write(key,s);}render();changedIf(before);return;
 }
 if((event==='adUnavailable'||event==='wheelAdUnavailable'&&request&&payload===request.id)&&request){const before=availability();localStorage.removeItem(pendingAdKey);render();changedIf(before);const status=document.querySelector('.kdWheelStatus');if(status)status.textContent='Reklam hazır değil. Tekrar dene.';return;}
 if(typeof previous==='function')return previous.apply(this,arguments);
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){finishPending();render();}});
finishPending();changed();
})();
