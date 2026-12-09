/* Real-game presentation adapter, no reward claims or storage writes. */
(()=>{
'use strict';
const art=(kind,cls='')=>{const img=document.createElement('img');img.className='kdTempleItem '+cls;img.src='assets/approved/'+({ 'open-chest':'chest-hero',crystal:'daily-card-crystal',ticket:'daily-ticket'}[kind]||'daily-card-crystal')+'.webp';img.alt='';img.draggable=false;img.decoding='async';return img;};
const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
function decorateChest(d,chest,claimed,today){
 d.classList.add('kdTempleChest');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','v9Heading');
 const card=d.querySelector('.kdV9Card'),hero=d.querySelector('.kdModernExtraHero'),summary=d.querySelector('.kdPanelSummary'),days=d.querySelector('.kdChestDays'),rows=d.querySelector('#v9Rows');
 if(!card||!hero||!summary||!days||!rows||rows.children.length<2)return;
 const head=d.querySelector('.kdModernExtraHeader');if(!head.querySelector('.kdTempleBrand')){const brand=el('div','kdTempleBrand','KARA DÜĞÜM');brand.setAttribute('data-no-translate','');head.prepend(brand);}
 hero.replaceChildren(art('open-chest'),el('strong','kdTempleChestTitle','GÜNLÜK SANDIK'));
 const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
 const streak=Math.max(0,Number(chest.streak)||0),current=Math.max(0,Math.min(7,claimed?((streak-1)%7)+1:chest.date===yesterday.toLocaleDateString('en-CA')?streak%7:0));
 const count=el('b','kdTempleStreakCount',current+'/7 gün');count.setAttribute('role','progressbar');count.setAttribute('aria-valuemin','0');count.setAttribute('aria-valuemax','7');count.setAttribute('aria-valuenow',String(current));count.setAttribute('aria-label','7 GÜNLÜK SANDIK SERİSİ');summary.replaceChildren(el('strong','kdTempleStreakTitle','7 GÜNLÜK SANDIK SERİSİ'),count);
 for(const [i,cell] of [...days.children].entries()){
  cell.dataset.day=String(i+1);cell.dataset.coins='20';cell.dataset.hints=i===6?'1':'0';
  const icon=el('span','kdTempleDayArt');icon.append(art('crystal'));if(i===6)icon.append(art('ticket','kdTempleDayTicket'));cell.replaceChildren(el('strong','kdTempleDayLabel',(i+1)+'. GÜN'),icon,el('b','kdTempleDayAmount','+20'));
  if(i===6)cell.append(el('small','kdTempleDayHint','+1 '+(window.kdTranslate?.('İPUCU')||'İPUCU')));
  if(i<current)cell.append(el('span','kdTempleDayCheck','✓'));
  cell.setAttribute('aria-label',(i+1)+'. '+(window.kdTranslate?.('GÜN')||'GÜN')+' · +20 '+(window.kdTranslate?.('kristal')||'kristal')+(i===6?' · +1 '+(window.kdTranslate?.('ipucu')||'ipucu'):''));
 }
 const first=rows.children[0],second=rows.children[1];
 first.classList.add('kdTempleChestClaim');second.classList.add('kdTempleChestBonus');
 // The original claim button (and its callback/disabled state) remain intact.
 const desc=first.querySelector('span>small'),label=first.querySelector('span');if(label&&desc){desc.className='kdChestNotice';desc.setAttribute('role','status');desc.textContent=d.dataset.chestNotice||(claimed?'Yarın yeni sandık açılır.':'ÖDÜL HAZIR');label.replaceChildren(el('strong','kdTempleChestAmount','+20'),el('b','kdTempleChestUnit','KRİSTAL'));first.append(desc)}
 first.querySelector('.kdModernRowIcon')?.replaceChildren(art('crystal'));
 const bonusLabel=second.querySelector('span'),bonusDesc=bonusLabel?.querySelector('small');
 if(bonusLabel&&bonusDesc)bonusLabel.replaceChildren(el('strong','kdTempleChestAmount','+1 İPUCU'),el('b','kdTempleBonusCopy','7 günlük seriyi tamamla'));
 second.querySelector('.kdModernRowIcon')?.replaceChildren(art('ticket'));
}
window.kdTempleRewards={decorateChest};
document.addEventListener('keydown',e=>{
 const tab=e.target.closest?.('.kdTempleTabs [role="tab"]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();const next=e.key==='Home'?'packs':e.key==='End'?'themes':tab.dataset.shopSection==='packs'?'themes':'packs';
 document.querySelector('.kdTempleTabs [data-shop-section="'+next+'"]')?.click();
});
})();
