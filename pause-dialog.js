/* Pause is a real game state, not another capture of the home screen.
   It owns no progression, wallet or board state. */
(()=>{
 'use strict';
 let dialog=null,focus=null;
 const isOpen=()=>!!dialog;
 function close(resume=true){
   if(!dialog)return false;
   const previous=dialog;dialog=null;previous.close();previous.remove();
   if(resume){
     window.kdSetPaused?.(document.hidden||document.getElementById('kdGame')?.hidden);
     if(focus?.isConnected)focus.focus({preventScroll:true});
   }
   focus=null;return true;
 }
 function open(){
   if(dialog)return true;
   if(document.getElementById('kdGame')?.hidden||document.querySelector('#modal.show,dialog[open],#kdOnboardingOverlay,#kdLearningOverlay'))return false;
   const current=document.createElement('dialog');current.className='kdPauseDialog';
   current.setAttribute('aria-labelledby','kdPauseTitle');
   current.innerHTML='<div class="kdPauseCard"><h2 id="kdPauseTitle">DURAKLATILDI</h2><div class="kdPauseActions"><button type="button" data-pause-resume autofocus>OYUNA DEVAM ET</button><button type="button" data-pause-menu>MENÜYE DÖN</button></div></div>';
   dialog=current;focus=document.activeElement;window.kdSetPaused?.(true);
   current.querySelector('[data-pause-resume]').onclick=()=>close();
   current.querySelector('[data-pause-menu]').onclick=()=>{close(false);window.kdNavigate?.('home');};
   current.addEventListener('cancel',e=>{e.preventDefault();close();});
   current.addEventListener('click',e=>{if(e.target===current)close();});
   document.body.append(current);current.showModal();return true;
 }
 window.kdPauseDialog={isOpen,open,close};
})();
