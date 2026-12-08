/* Presentation-only adapters for the authenticated, existing game UI.
   All original handlers, account states, receipts and storage remain authoritative. */
(()=>{'use strict';
const asset=name=>'assets/approved/'+name+'.webp';
const node=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const image=(name,cls='')=>{const n=node('img',cls);n.src=asset(name);n.alt='';n.draggable=false;n.decoding='async';return n;};
let settingsTab='game',previousRoute='';
function settings(shell){
 const screen=shell.querySelector('.kdSettingsScreen'),header=shell.querySelector('.kdTop');if(!screen||!header)return;
 screen.classList.add('kdApprovedSettings');header.classList.add('kdApprovedSettingsHeader');
 const tutorial=header.querySelector('[data-onboard-repeat]');if(tutorial){tutorial.removeAttribute('style');tutorial.className='kdApprovedTutorial';tutorial.replaceChildren(node('span','kdApprovedLinkText','Öğreticiyi Tekrar Göster'));}
 const lang=screen.querySelector('.kdLanguageSetting'),audio=screen.querySelector('.kdFeedbackCard'),haptic=screen.querySelector('.kdHapticCard'),light=screen.querySelector('[data-setting="glow"]')?.closest('.kdSettingCard'),theme=screen.querySelector('.kdModernThemeLink'),links=screen.querySelector('.kdPrivacyLinks'),foot=screen.querySelector('.kdModernFoot');
 const tabs=node('nav','kdApprovedSettingsTabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','AYARLAR');
 const labels=[['game','OYUN'],['account','HESAP'],['support','DESTEK']];
 const panels={};
 for(const [id,label] of labels){const tab=node('button','kdApprovedSettingsTab',label);tab.type='button';tab.id='kdSettingsTab-'+id;tab.dataset.settingsTab=id;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','kdSettingsPanel-'+id);tabs.append(tab);const panel=node('section','kdApprovedSettingsPanel');panel.id='kdSettingsPanel-'+id;panel.dataset.settingsPanel=id;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);panels[id]=panel;}
 const effects=node('section','kdApprovedEffects');effects.append(node('h2','kdApprovedEffectsTitle','SES VE EFEKTLER'));
 for(const [r,k] of [[audio,'audio'],[haptic,'haptic'],[light,'light']])if(r){r.classList.add('kdApprovedEffect','kdApprovedEffect-'+k);effects.append(r);}
 if(lang)panels.game.append(lang);panels.game.append(effects);if(theme)panels.game.append(theme);if(tutorial)panels.game.append(tutorial);
 const accountBtn=node('button','kdApprovedAccountNav','OYUNCU MERKEZİ');accountBtn.type='button';accountBtn.dataset.go='profile';panels.account.append(accountBtn);
 const accountLinks=node('nav','kdPrivacyLinks'),supportLinks=node('nav','kdPrivacyLinks');
 if(links){for(const e of Array.from(links.children)){if(e.matches('[data-age-options],[data-delete-account]'))accountLinks.append(e);else supportLinks.append(e);}}
 panels.account.append(accountLinks);panels.support.append(supportLinks);screen.replaceChildren(tabs,...Object.values(panels),foot||node('div','kdModernFoot'));
 function choose(id,focus=false){if(!panels[id])return;settingsTab=id;for(const tab of tabs.children){const active=tab.dataset.settingsTab===id;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;if(active&&focus)tab.focus({preventScroll:true});}for(const [key,panel] of Object.entries(panels))panel.hidden=key!==id;}
 tabs.addEventListener('click',e=>{const t=e.target.closest('[data-settings-tab]');if(t)choose(t.dataset.settingsTab,true);});
 tabs.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const list=labels.map(v=>v[0]),i=list.indexOf(settingsTab);e.preventDefault();choose(e.key==='Home'?list[0]:e.key==='End'?list[2]:list[(i+(e.key==='ArrowRight'?1:2))%3],true);});
 choose(settingsTab);
}
function profile(shell){
 const screen=shell.querySelector('.kdProfileScreen'),header=shell.querySelector('.kdTop');if(!screen||!header)return;
 header.classList.add('kdApprovedProfileHeader');screen.classList.add('kdApprovedProfile');
 const current=screen.querySelector('.kdProfileIdentity'),xp=screen.querySelector('.kdModernXp'),account=screen.querySelector('.kdProfileAccount'),tabs=screen.querySelector('.kdProfileTabs');
 const wallet=node('div','kdApprovedProfileWallet');
 if(xp){const units=xp.querySelector('small');if(units){const values=Array.from(units.children);for(const [i,klass] of [[1,'crystals'],[2,'coupons']])if(values[i]){const val=node('b','kdApprovedProfileBalance '+klass,values[i].textContent.match(/[0-9]+/)?.[0]||'0');val.setAttribute('aria-label',values[i].textContent);wallet.append(val);}if(values[0]){units.replaceChildren(values[0]);}}}
 header.append(wallet);
 if(current&&xp){current.append(xp);const avatar=current.querySelector('.kdAvatar');if(avatar?.textContent.trim()==='◆')avatar.classList.add('kdApprovedAvatar');}
 // Preserve the real age restrictions and existing sign-in/help action.
 if(account){const status=current?.querySelector('div>small')?.textContent||'';const copy=node('div','kdApprovedAccountCopy');copy.append(node('strong','','Google Play Games'));if(status)copy.append(node('small','',status));account.prepend(copy);
  const signIn=account.querySelector('#kdLogin');
  if(signIn&&signIn.textContent.startsWith('◉'))signIn.textContent=signIn.textContent.slice(1).trim();
  const cloud=screen.querySelector('.kdCloudStatus');
  if(cloud){const group=node('div','kdApprovedAccountGroup');account.before(group);group.append(account,cloud);}
 }
 if(tabs){const overview=tabs.querySelector('[data-profile-tab=overview]'),themes=tabs.querySelector('[data-profile-tab=themes]'),ach=tabs.querySelector('[data-profile-tab=achievements]');if(overview&&themes&&ach){themes.textContent='GÖRÜNÜMLER';tabs.replaceChildren(overview,ach,themes);}}
 const journey=screen.querySelector('.kdProfileJourney'),ranking=screen.querySelector('#kdProfileRanking');screen.querySelector('.kdModernSectionHeading')?.classList.add('kdApprovedProfileFooter');if(journey&&ranking){const label=ranking.firstChild;if(label?.nodeType===Node.TEXT_NODE)label.textContent=label.textContent.replace('🏆','').trim();const nav=node('div','kdApprovedProfileActions');journey.before(nav);nav.append(journey,ranking);}
}
function shop(shell){
 const root=shell.querySelector('.kdTempleShop'),header=shell.querySelector('.kdTempleShopHeader');
 if(!root||!header)return;
 root.classList.add('kdApprovedShop');header.classList.add('kdApprovedShopHeader');
 const title=root.querySelector('.kdTempleTitle');if(title)header.append(title);
 const hero=root.querySelector('.kdTempleHero img');
 if(hero){hero.src=asset('shop-hero');hero.classList.add('kdApprovedHeroArt');}
 for(const card of root.querySelectorAll('.kdTemplePack')){
  const art=card.querySelector(':scope > img'),gem=card.querySelector('button img');
  if(art)art.src=asset('shop-bulb');if(gem)gem.src=asset('shop-crystal');
 }
 for(const card of root.querySelectorAll('.kdTempleQuickCard')){
  const title=card.querySelector(':scope > h3, :scope > strong:first-child');
  const amount=card.querySelector(':scope > strong:has(small), :scope > b');
  const art=node('span','kdApprovedOfferArt');
  const picture=node('span','kdApprovedOfferPicture');
  if(title)art.append(title);
  if(amount)picture.append(amount);
  art.append(picture);
  card.prepend(art);
  const adAction=card.matches('[data-shop-ad]')&&card.querySelector(':scope > span:last-child');
  if(adAction?.textContent==='İZLE ▶')adAction.textContent='İZLE';
 }
 const wallet=header.querySelector('.kdBlueCrystal'),ticket=header.querySelector('.kdTempleCouponWallet img');
 if(wallet)wallet.src=asset('shop-crystal');if(ticket)ticket.src=asset('shop-ticket');
}
function decorateShell(route){const shell=document.getElementById('kdShell');if(!shell)return;if(route==='settings'){if(previousRoute!==route)settingsTab='game';settings(shell);}else if(route==='profile')profile(shell);else if(route==='shop')shop(shell);previousRoute=route;}
window.kdApprovedUI={decorateShell};
})();
