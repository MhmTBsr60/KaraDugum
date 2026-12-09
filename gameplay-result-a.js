/* Presentation only: the existing receipts and native ad checks remain authoritative. */
(()=>{'use strict';
 let nativeReady=null;
 function updateOffer(){
  const panel=document.querySelector('.kdWinApprovedA'),button=panel?.querySelector('.kdWinDouble');if(!button)return;
  const bridge=typeof window.KaraNative?.rewardedDoubleRequest==='function'||typeof window.KaraNative?.rewardedDouble==='function';
  const unavailable=!bridge||nativeReady===false;
  const note=panel.querySelector('.kdDoubleStatus');
  // Do not overwrite the claimed or pending receipt status.
  if(note){const current=note.textContent;const key=bridge?'Reklam hazır değil. Tekrar dene.':'Reklam yalnızca Android uygulamasında açılır.';const message=window.kdTranslate?.(key)||key;
   if(!button.hidden&&!button.disabled&&unavailable&&!current)note.textContent=key;
   else if(!unavailable&&current===message)note.textContent='';
  }
  if(!button.hidden){// A native request must remain retryable: showRewarded owns consent/load
  // recovery. Only a browser without a native bridge cannot initiate a video.
  button.disabled=button.disabled||!bridge;button.dataset.adUnavailable=String(unavailable);}
 }
 const refresh=window.kdRefreshWinRewards;
 window.kdRefreshWinRewards=function(...args){refresh?.apply(this,args);updateOffer();};
 const native=window.kdNativeEvent;
 window.kdNativeEvent=function(event,payload){
  if(event==='adReady'){nativeReady=payload===true||payload==='true';}
  const result=native?.apply(this,arguments);
  if(event==='adReady')window.kdRefreshWinRewards();
  return result;
 };
})();
