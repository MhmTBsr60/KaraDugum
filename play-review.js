/* Native Play Review eligibility remains installation-local; this adapter only supplies genuine win and safe-screen events. */
(()=>{
'use strict';
const STORE='https://play.google.com/store/apps/details?id=com.orynexa.karadugum';
const overlays='#modal.show,#kdSplash,.kdSplash,[aria-modal="true"],[role="dialog"],dialog[open],.kdExitDialog,.kdThemePurchase,.kdSaveReport,.kdDailyOverlay,.kdV9Overlay,#kdWheelOverlay,#kdRuleHelpOverlay,.kdThemePurchaseOverlay,.kdExitOverlay,#profileBox:not([hidden])';
let timer=0,lastRecordedRun=null;
const visible=el=>!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none';
function canPresent(){
 const age=window.kdAudience?.view();
 if(!age?.available||age.band!=='adult'||age.busy||document.hidden||window.kdAppBackground||window.kdAdPrivacyBusy||window.kdHintAdPending||navigator.onLine===false)return false;
 if(window.kdOnboarding?.isOpen()||window.kdLearning?.isOpen()||window.kdStorage?.isOpen?.()||[...document.querySelectorAll(overlays)].some(visible))return false;
 const page=window.kdReviewScreen?.();
 if(page==='home'||page==='levels')return true;
 const state=window.kdGetLearningState?.();
 return page==='game'&&!!state&&!state.daily&&!state.locked&&state.moves===0;
}
function schedule(){
 if(typeof window.KaraNative?.requestAutoReview!=='function')return;
 clearTimeout(timer);
 // Wait until result/transition/daily windows settle; never interrupt a move in progress.
 timer=setTimeout(()=>{timer=0;if(canPresent())try{window.KaraNative.requestAutoReview();}catch(_){/* Silent opt-in SDK failure */}},650);
}
function recordVisibleWin(){
 const win=window.kdLastWin;
 if(!document.getElementById('modal')?.classList.contains('show')||!win||win.daily||win.priorStar!==0||
    !Number.isInteger(win.level)||win.level<1||win.level>300||!win.id||lastRecordedRun===win.id)return;
 try{
  // Observe the actual result only AFTER the original engine has committed its completion.
  // Read persisted progress, not a shadow/pending save or an imported completion count.
  const completed=JSON.parse(localStorage.getItem('kd64_completed')||'{}');
  if(!(Number(completed[win.level])>0))return;
  lastRecordedRun=win.id;
  window.KaraNative?.recordReviewCompletion?.(win.level);
 }catch(_){/* A review must never change or recover a game save */}
}
document.addEventListener('click',event=>{
 const link=event.target.closest?.('[data-review-store]');
 if(!link)return;
 if(typeof window.KaraNative?.openReviewStore==='function'){
  event.preventDefault();try{window.KaraNative.openReviewStore();}catch(_){/* No automatic review fallback */}
 }
});
document.addEventListener('visibilitychange',schedule);
window.addEventListener('focus',schedule);
window.addEventListener('online',schedule);
// Only watch overlay attachment/removal and the result panel class, not every board/timer mutation.
new MutationObserver(records=>{
 if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n.matches(overlays))))schedule();
}).observe(document.body,{childList:true});
const modal=document.getElementById('modal');
if(modal)new MutationObserver(()=>{recordVisibleWin();schedule()}).observe(modal,{attributes:true,attributeFilter:['class']});
window.kdReview={canPresent,schedule,store:STORE};
schedule();
})();
