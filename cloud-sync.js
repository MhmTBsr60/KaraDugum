/* Account-scoped cloud state. Mutations have durable IDs; raw balances are never merged. */
(()=>{'use strict';const M=window.KdCloudModel,store=localStorage,rawGet=Storage.prototype.getItem,rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem;
const read=(key,d)=>{try{return JSON.parse(store.getItem(key))??d}catch{return d}},put=(key,v)=>rawSet.call(store,key,JSON.stringify(v)),get=(k,d)=>read('kd64_'+k,d),uidOK=v=>typeof v==='string'&&/^([^\u0000-\u001f\u007f]){1,256}$/.test(v),id=()=>('d_'+(window.crypto?.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2))).replace(/[^a-zA-Z0-9_-]/g,'');
const validActor=v=>typeof v==='string'&&/^d_[a-zA-Z0-9_-]{1,180}$/.test(v),storedActor=read('kdCloud_device',null);
let nativeActor=null;try{nativeActor=window.KaraNative?.installationId?.();}catch{}
const actor=/^d_[a-f0-9]{32}$/.test(nativeActor||'')?nativeActor:validActor(storedActor)?storedActor:id();
// Bind legacy prepared counters before replacing an actor copied by Android backup.
// A crash during this migration leaves the old device key intact until every journal is tagged.
for(let i=0;i<store.length;i++){const key=store.key(i);if(!key.startsWith('kdCloud_counter_'))continue;const value=read(key,null);if(value&&typeof value==='object'&&!value.values)put(key,{actor:validActor(storedActor)?storedActor:actor,values:value});}
if(actor!==storedActor)put('kdCloud_device',actor);
let uid=null,model=null,projection=null,ready=false,muted=false,dirty=false,persistTimer=null,syncTimer=null,lastBoardSchedule=0,status='Yerel kayıt',lastSync=0,reconnectTimer=null,reconnectNeeded=false,awaitingOwner=false;
const accountKey=u=>'kdCloud_account_'+encodeURIComponent(u),journalKey=u=>'kdCloud_ops_'+encodeURIComponent(u),counterKey=u=>'kdCloud_counter_'+encodeURIComponent(u);
const stateRaw=k=>'kd64_'+k,managed=key=>/^kd64_/.test(key)&&!key.startsWith('kd64_doubleRequest_');
function localArchive(){const out={};for(let i=0;i<store.length;i++){const k=store.key(i);if(managed(k))out[k]=store.getItem(k);}return out;}
function progress(){return {level:Math.min(300,Math.max(1,M.num(get('level',1)))),completed:get('completed',{}),best:get('best',{})};}
function claimSeed(){const c={};for(const [field,prefix]of [['v9_achievements','achievement'],['journeyClaims','journey'],['kdMilestoneClaims','milestone'],['questFinaleClaims','finale'],['weeklyClaims','weekly'],['dailyFirstClaims','dailyfirst']])for(const [k,v]of Object.entries(get(field,{})))if(v===true)c[prefix+':'+k]=true;
for(const [field,prefix]of [['shopDailyDate','shopdaily'],['dailyDate','login'],['kdRewardChestDay','legacychest']]){const date=get(field,'');if(/^\d{4}-\d{2}-\d{2}$/.test(date))c[prefix+':'+date]=true;}
for(const [date,count,prefix]of [[get('dailyDate',''),get('streak',0),'login'],[get('v12_chest',{}).date,get('v12_chest',{}).streak,'chest']])if(/^\d{4}-\d{2}-\d{2}$/.test(date||''))for(let d=0;d<Math.min(4000,Math.max(1,M.num(count)));d++){const t=new Date(date+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-d);c[prefix+':'+t.toISOString().slice(0,10)]=true;}
const q=get('v9_quest',{});for(const [k,v]of Object.entries(q.claimed||{}))if(v)c['quest:'+q.date+':'+k]=true;const wheel=get('wheelState',{});if(wheel.freeUsed&&(!wheel.pending||wheel.pending.multiplier===2))c['wheel:'+wheel.date+':free']=true;if(wheel.bonusUsed&&(!wheel.pending||wheel.pending.multiplier!==2))c['wheel:'+wheel.date+':bonus']=true;for(let i=0;i<store.length;i++){const k=store.key(i);if(k.startsWith('kd64_doubleClaim_')&&read(k,false))c['double:'+k.slice('kd64_doubleClaim_'.length)]=true;if(k.startsWith('kd64_guestAd_')&&read(k,false))c['ad:'+k.slice('kd64_guestAd_'.length)]=true;}return c;}
function initial(){const root={id:id(),wallet:{},stats:{},owned:M.themes.filter(t=>t==='gold'||get('shopTheme_'+t,false)||get('v9_'+t,false)),claims:claimSeed()};for(const k of M.wallet)root.wallet[k]=M.num(get(k,0));for(const k of M.stats)root.stats[k]=M.num(get(k,0));const q=get('v9_quest',{});root.dailyBase={};if(q.date){root.dailyBase[q.date]={};for(const k of M.stats)root.dailyBase[q.date][k]=Math.max(0,root.stats[k]-M.num(q.baseline?.[k]));}return {schema:1,account:uid,proposal:root,ops:{},counters:{},state:{}};}
function rawValue(key){let v=get(key,null);const live=window.kdGetLearningState?.();if(live?.locked&&(key==='activeGame'&&!window.kdDailyActive?.()||key==='dailyActiveGame'&&window.kdDailyActive?.()))v=null;if(v===null)return null;v=JSON.parse(JSON.stringify(v));if(key==='v9_quest'&&v){v.claimed={};}return v;}
function capture(){if(!model)return;for(const key of M.stateKeys){const v=rawValue(key);if(v===null&&!['activeGame','dailyActiveGame'].includes(key))continue;const old=model.state[key];if(!old||M.canon(v)!==M.canon(old.v)){model.state[key]={n:M.clock(model)+1,d:actor,v};dirty=true;}}}
function checkpoint(){if(!model||!uid)return;capture();put(accountKey(uid),{model,ready,progress:progress(),local:localArchive(),lastSync});rawRemove.call(store,journalKey(uid));rawRemove.call(store,counterKey(uid));dirty=false;}
function schedule(){if(!uid)return;dirty=true;clearTimeout(persistTimer);persistTimer=setTimeout(()=>{try{checkpoint();}catch(e){status='Kayıt cihazda korunuyor; bulut için alan kontrol edilmeli.';renderStatus();}},900);clearTimeout(syncTimer);syncTimer=setTimeout(()=>{if(document.hidden){reconnectNeeded=true;return;}if(window.kdSignedIn&&window.KaraNative?.syncSave)window.kdCloudSync?.();},1800);}
function canSync(){
 if(!model)return true;
 if(navigator.onLine!==false){if(awaitingOwner){status='Google hesabı kontrol ediliyor…';renderStatus();return false;}return true;}
 checkpoint();reconnectNeeded=true;status='Çevrimdışı: değişiklikler cihazda korunuyor.';renderStatus();return false;
}
function reconnect(){
 if(!model||!uid)return;
 reconnectNeeded=true;awaitingOwner=typeof window.KaraNative?.state==='function';clearTimeout(reconnectTimer);clearTimeout(syncTimer);
 if(document.hidden||navigator.onLine===false)return;
 status=awaitingOwner?'Google hesabı kontrol ediliyor…':'Bağlantı geldi; eşitleme bekleniyor.';renderStatus();
 reconnectTimer=setTimeout(()=>{
  if(!model||document.hidden||navigator.onLine===false)return;
  // The Play Games owner may have changed while disconnected; wait for its user callback.
  if(typeof window.KaraNative?.state==='function'){
   try{window.KaraNative.state();}catch{reconnectNeeded=true;status='Eşitleme bekliyor; yerel kayıt korundu.';renderStatus();}
  }else{reconnectNeeded=false;awaitingOwner=false;if(window.kdSignedIn)window.kdCloudSync?.();}
 },350);
}
window.addEventListener('offline',()=>{clearTimeout(reconnectTimer);clearTimeout(syncTimer);if(model){checkpoint();reconnectNeeded=true;status='Çevrimdışı: değişiklikler cihazda korunuyor.';renderStatus();}});
window.addEventListener('online',reconnect);
function streak(prefix,date){let value=0;const d=new Date(date+'T12:00:00Z');while(value<4000&&projection.claims.has(prefix+':'+d.toISOString().slice(0,10))){value++;d.setUTCDate(d.getUTCDate()-1);}return value;}
function applyClaim(op){const parts=op.split(':'),kind=parts.shift(),rest=parts.join(':'),mapNames={achievement:'v9_achievements',journey:'journeyClaims',milestone:'kdMilestoneClaims',finale:'questFinaleClaims',weekly:'weeklyClaims',dailyfirst:'dailyFirstClaims'};if(mapNames[kind]){const map=get(mapNames[kind],{});map[rest]=true;put(stateRaw(mapNames[kind]),map);}else if(kind==='double')put('kd64_doubleClaim_'+rest,true);else if(['login','shopdaily','legacychest','chest'].includes(kind)){const name={login:'dailyDate',shopdaily:'shopDailyDate',legacychest:'kdRewardChestDay'}[kind];if(name){if(rest>get(name,''))put(stateRaw(name),rest);if(kind==='login')put('kd64_streak',streak('login',get('dailyDate',rest)));}else{const current=get('v12_chest',{}),date=rest>(current.date||'')?rest:current.date;put('kd64_v12_chest',{date,streak:streak('chest',date)});}}else if(kind==='quest'){const q=get('v9_quest',{}),date=parts[0],key=parts.slice(1).join(':');if(q.date===date){q.claimed=q.claimed||{};q.claimed[key]=true;put('kd64_v9_quest',q);}}else if(kind==='wheel'){const date=parts[0],which=parts[1],s=get('wheelState',{});if(which==='free'&&date>get('shopWheelDate',''))put('kd64_shopWheelDate',date);if(s.date===date){s[which==='free'?'freeUsed':'bonusUsed']=true;if(s.pending&&((s.pending.multiplier===2?'bonus':'free')===which))s.pending=null;put('kd64_wheelState',s);}}}
function applyAll(){muted=true;try{for(const k of M.wallet)put(stateRaw(k),projection.wallet[k]);for(const k of M.stats)put(stateRaw(k),projection.stats[k]);const pendingWheel=get('wheelState',null);for(const [key,entry]of Object.entries(model.state)){if(key==='wheelState'&&pendingWheel?.pending)continue;if(key==='activeGame'&&document.getElementById('kdGame')&&!document.getElementById('kdGame').hidden&&!window.kdDailyActive?.())continue;if(key==='dailyActiveGame'&&window.kdDailyActive?.())continue;if(entry.v===null)rawRemove.call(store,stateRaw(key));else put(stateRaw(key),entry.v);}for(const t of M.themes){if(t==='gold')continue;for(const prefix of ['shopTheme_','v9_']){if(projection.owned.has(t))put('kd64_'+prefix+t,true);else rawRemove.call(store,'kd64_'+prefix+t);}}
for(const key of ['v9_achievements','journeyClaims','kdMilestoneClaims','questFinaleClaims','weeklyClaims','dailyFirstClaims'])put(stateRaw(key),{});const q=get('v9_quest',null);if(q){q.claimed={};put('kd64_v9_quest',q);}for(let i=store.length-1;i>=0;i--){const key=store.key(i);if(key.startsWith('kd64_doubleClaim_'))rawRemove.call(store,key);}for(const key of ['dailyDate','shopDailyDate','kdRewardChestDay','shopWheelDate','v12_chest'])rawRemove.call(store,stateRaw(key));for(const claim of projection.claims)applyClaim(claim);const pending=get('pendingDoubleReward',null);if(pending&&projection.claims.has('double:'+pending.id))rawRemove.call(store,'kd64_pendingDoubleReward');const theme=get('shopActiveTheme','gold');if(!projection.owned.has(theme))put('kd64_shopActiveTheme','gold');document.documentElement.setAttribute('data-kd-theme',get('shopActiveTheme','gold'));window.kdRefreshHint?.();}finally{muted=false;}}
function recoverJournals(){
 const journal=read(journalKey(uid),{});for(const [key,op]of Object.entries(journal))model.ops[key]=op;
 const record=read(counterKey(uid),null),counter=record?.values;
 if(counter){
  const origin=validActor(record.actor)?record.actor:actor,c=model.counters[origin]||{};
  for(const k of M.stats)c[k]=Math.max(M.num(c[k]),M.num(counter[k]));
  c.days=M.merge({schema:1,account:uid,counters:{[origin]:{days:c.days||{}}}},{schema:1,account:uid,counters:{[origin]:{days:counter.days||{}}}}).counters[origin].days;
  model.counters[origin]=c;
  // Commit the recovered origin before a new actor may reuse the one pending-counter slot.
  if(origin!==actor){put(accountKey(uid),{...read(accountKey(uid),{}),model});rawRemove.call(store,counterKey(uid));}
 }
}
function transact(key,delta,options={}){if(!model)return false;if(projection.claims.has(key)){projection=M.project(model);muted=true;try{for(const k of M.wallet)put(stateRaw(k),projection.wallet[k]);applyClaim(key);window.kdRefreshHint?.();}finally{muted=false;}schedule();return false;}const cost=M.wallet.some(k=>Number(delta[k]||0)<0);if(cost&&!ready){status='Satın alma için ilk bulut eşitlemesini tamamla.';renderStatus();return false;}if(options.theme&&projection.owned.has(options.theme)||M.wallet.some(k=>projection.wallet[k]+Number(delta[k]||0)<0))return false;const op={n:M.clock(model)+1,d:actor,coins:Math.trunc(delta.coins||0),hintCoupons:Math.trunc(delta.hintCoupons||0),xp:Math.trunc(delta.xp||0),...(options.theme?{theme:options.theme}:{})};M.normalize({schema:1,account:uid,ops:{[key]:op}});const j=read(journalKey(uid),{});j[key]=op;put(journalKey(uid),j);model.ops[key]=op;projection.claims.add(key);projection.accepted.add(key);muted=true;try{for(const k of M.wallet){projection.wallet[k]+=op[k];if(op[k])put(stateRaw(k),projection.wallet[k]);}if(op.theme){projection.owned.add(op.theme);put('kd64_shopTheme_'+op.theme,true);put('kd64_v9_'+op.theme,true);}applyClaim(key);if(op.hintCoupons)window.kdRefreshHint?.();}finally{muted=false;}schedule();return true;}
function addStat(k,n){if(!model||!M.stats.includes(k))return false;const counter={...(model.counters[actor]||{})};counter[k]=M.num(counter[k])+M.num(n);const date=new Date().toLocaleDateString('en-CA');counter.days={...(counter.days||{})};counter.days[date]={...(counter.days[date]||{})};counter.days[date][k]=M.num(counter.days[date][k])+M.num(n);put(counterKey(uid),{actor,values:counter});model.counters[actor]=counter;projection.stats[k]+=M.num(n);put(stateRaw(k),projection.stats[k]);schedule();return true;}
const guestWalletKeys=new Set(['kd64_coins','kd64_hintCoupons','kd64_xp']);
let recoveringGuest=false;
function recoverGuest(){
 const j=read('kdCloud_guestReward',null);if(!j||recoveringGuest)return;
 recoveringGuest=true;
 try{
  if(j.themePurchase){
   const {id,balance}=j.themePurchase;
   put('kd64_coins',balance);
   put('kd64_shopTheme_'+id,true);
  }else if(j.login){
   const last=get('dailyDate','');
   // A newer committed date owns its streak and last reward. At the same
   // date replaying absolute targets is safe after interruption.
   if(j.login.date>=last){
    put('kd64_coins',Math.max(M.num(get('coins',0)),j.coinsTarget));
    put('kd64_hintCoupons',Math.max(M.num(get('hintCoupons',0)),j.hintsTarget));
    put('kd64_dailyLastReward',j.login);
    put('kd64_streak',j.streak);
    put('kd64_dailyDate',j.login.date);
   }
  }else{
   put(j.key,Math.max(M.num(read(j.key,0)),j.target));
   if(j.shopDailyDate){const last=get('shopDailyDate','');put('kd64_shopDailyDate',j.shopDailyDate>last?j.shopDailyDate:last);}
   else put('kd64_guestAd_'+j.token,true);
  }
  rawRemove.call(store,'kdCloud_guestReward');
 }
 finally{recoveringGuest=false;}
}
// Settle prepared guest credits before a later wallet read computes a purchase or reward.
// If durable recovery still fails, block writes too; a fallback read must not overwrite the journal's balance.
function settleGuestWallet(key){
 if(model||recoveringGuest)return;
 if(guestWalletKeys.has(key)){
  if(rawGet.call(store,'kdCloud_guestReward')!==null)recoverGuest();
 }else if(key.startsWith('kd64_shopTheme_')&&read('kdCloud_guestReward',null)?.themePurchase)recoverGuest();
}

// A confirmed purchase is durable before either the balance or the entitlement changes.
let pendingThemeProjection=null;
function repairThemeProjection(){
 if(pendingThemeProjection?.owner!==uid)return;
 const theme=pendingThemeProjection.theme;
 put('kd64_coins',projection.wallet.coins);
 if(projection.owned.has(theme)){
  put('kd64_shopTheme_'+theme,true);
  put('kd64_v9_'+theme,true);
 }
 pendingThemeProjection=null;
}
function themeQuote(id){
 try{
  if(model)repairThemeProjection();else recoverGuest();
  return {
   owner:uid,
   balance:model?projection.wallet.coins:M.num(get('coins',0)),
   owned:id==='gold'||!!(projection?.owned.has(id)||get('shopTheme_'+id,false)||get('v9_'+id,false)),
   ready:!model||ready,
  };
 }catch(error){console.warn('Theme purchase recovery is waiting for storage',error);return {owner:uid,error:'storage'};}
}
function purchaseTheme(theme,price,owner){
 if(owner!==uid||theme==='gold'||!M.themes.includes(theme)||!Number.isSafeInteger(price)||price<=0)return 'changed';
 const quote=themeQuote(theme);
 if(quote.error)return quote.error;
 if(quote.owned)return 'owned';
 if(quote.balance<price)return 'funds';
 if(!quote.ready)return 'sync';
 const operation=model?'purchase:'+id():null;
 try{
  if(model)return transact(operation,{coins:-price},{theme})?'purchased':'sync';
  put('kdCloud_guestReward',{themePurchase:{id:theme,balance:quote.balance-price}});
  recoverGuest();
  return 'purchased';
 }catch(error){
  if(model?.ops[operation]){
   // The durable cloud operation can already be present even if its local projection failed.
   projection=M.project(model);
   pendingThemeProjection={owner:uid,theme};
   schedule();
  }
  console.warn('Theme purchase is waiting for storage',error);
  return 'storage';
 }
}

// ISO calendar high-water mark: offline rollback/repeated dates cannot pay again.
// This is not trusted time: forward clock jumps and cleared/edited local data require a server to prevent.
function shopDailyAvailable(date=new Date().toLocaleDateString('en-CA')) {
 return /^\d{4}-\d{2}-\d{2}$/.test(date)&&date>get('shopDailyDate','');
}
function claimShopDaily(date=new Date().toLocaleDateString('en-CA')) {
 try {
  if(!model)recoverGuest();
  if(!shopDailyAvailable(date))return false;
  if(model)return transact('shopdaily:'+date,{coins:25});
  // Write-ahead record recovers the wallet AND date together before another guest mutation or adoption.
  put('kdCloud_guestReward',{key:'kd64_coins',target:M.num(get('coins',0))+25,token:'shopdaily:'+date,shopDailyDate:date});
  recoverGuest();return true;
 } catch(error) {console.warn('Daily shop reward awaiting durable storage',error);return false;}
}
const loginJournalKey=owner=>'kdCloud_login_'+encodeURIComponent(owner);
function recoverAccountLogin(){
 if(!model)return;
 const pending=read(loginJournalKey(uid),null);
 if(!pending)return;
 const key='login:'+pending.date;
 if(!projection.claims.has(key)&&pending.date>=get('dailyDate','')){
  transact(key,{coins:pending.coins,hintCoupons:pending.hints});
 }
 if(projection.claims.has(key)){
  // A failed wallet/date/streak write can leave only the operation committed.
  projection=M.project(model);
  put('kd64_coins',projection.wallet.coins);
  put('kd64_hintCoupons',projection.wallet.hintCoupons);
  applyClaim(key);
  const op=model.ops[key];
  if(get('dailyDate','')===pending.date&&op?.coins===pending.coins&&op?.hintCoupons===pending.hints){
   put('kd64_dailyLastReward',pending);
  }
  schedule();
 }
 rawRemove.call(store,loginJournalKey(uid));
}

// Both account and guest paths use the same local calendar high-water mark.
// Settle a prepared claim before computing the next day's streak or reward.
const loginRewardForDay=day=>Number.isInteger(day)&&day>=1&&day<=7?{coins:[5,10,0,15,20,0,50][day-1],hints:[0,0,1,0,0,1,0][day-1]}:null;
function claimLoginReward(date,yesterday){
 try{
  if(model)recoverAccountLogin();else recoverGuest();
  const previous=get('dailyDate',''),receipt=get('dailyLastReward',null)?.date;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<=previous||
    (/^\d{4}-\d{2}-\d{2}$/.test(receipt||'')&&date<=receipt))return false;
  const streakCount=previous===yesterday?M.num(get('streak',0))+1:1;
  const day=(streakCount-1)%7+1;
  const reward={date,day,...loginRewardForDay(day)};
  if(model){
   put(loginJournalKey(uid),reward);
   recoverAccountLogin();
   if(!projection.claims.has('login:'+date))return false;
   return reward;
  }
  put('kdCloud_guestReward',{login:reward,streak:streakCount,
   coinsTarget:M.num(get('coins',0))+reward.coins,
   hintsTarget:M.num(get('hintCoupons',0))+reward.hints});
  recoverGuest();
  return reward;
 }catch(error){console.warn('Login reward awaiting durable storage',error);return false;}
}
function guestReward(token,kind){recoverGuest();if(read('kd64_guestAd_'+token,false))return;const key=kind==='coins'?'kd64_coins':'kd64_hintCoupons',amount=kind==='coins'?15:1;put('kdCloud_guestReward',{key,target:M.num(read(key,0))+amount,token});recoverGuest();if(kind==='hint'){window.kdHintAdPending=false;const b=document.getElementById('hint');if(b&&!/\d+ ücretsiz/.test(b.textContent))b.textContent='◈ İPUCU ('+M.num(read(key,0))+' kupon)';}window.kdRefreshEconomy?.();}
function activate(next){if(!uidOK(next))return;window.kdWeekly?.recover();window.kdDaily?.recover?.();recoverGuest();if(uid===next){window.kdStorage?.setOwner(next);return;}window.kdHintAdPending=false;const previous=uid;if(previous){window.kdNavigate?.('home');checkpoint();window.kdLastWin=null;document.getElementById('modal')?.classList.remove('show','kdWinModal');document.querySelectorAll('.kdDailyOverlay,.kdV9Overlay,#kdWheelOverlay').forEach(node=>node.remove());}window.kdStorage?.setOwner(next);const saved=read(accountKey(next),null),canAdopt=!read('kdCloud_guestOwner',null)&&!previous;if(!canAdopt){muted=true;try{for(let i=store.length-1;i>=0;i--){const k=store.key(i);if(managed(k))rawRemove.call(store,k);}if(saved?.local)for(const [k,v]of Object.entries(saved.local))if(managed(k))rawSet.call(store,k,v);}finally{muted=false;}}
uid=next;put('kdCloud_activeAccount',uid);if(canAdopt){put('kdCloud_guestOwner',uid);put('kdCloud_migrationBackup',localArchive());const owners=read('kdCloud_rewardOwners',{});for(let i=0;i<store.length;i++){const k=store.key(i);if(k.startsWith('kd64_guestAd_')&&read(k,false))owners[k.slice('kd64_guestAd_'.length)]=uid;}put('kdCloud_rewardOwners',owners);}model=saved?.model?M.normalize(saved.model):initial();ready=!!saved?.ready&&!!model.root;lastSync=saved?.lastSync||0;recoverJournals();capture();projection=M.project(model);applyAll();window.kdWeekly?.adopt();window.kdMechanicQuests?.adopt();window.kdDaily?.recover?.();status=ready?'Kayıt cihazda; eşitleme bekleniyor.':'İlk bulut kaydı eşitleniyor…';checkpoint();window.kdReloadProgress?.();window.kdResetForAccount?.();renderStatus();}
function withoutBoards(f){const state={...(f.state||{})};delete state.activeGame;delete state.dailyActiveGame;return {...f,state};}
function receive(full){if(!model||full?.account!==uid)return false;capture();if(!ready&&full.root&&model.proposal&&full.root.id!==model.proposal.id){model.state={};}const before=new Set(projection.accepted);model=M.merge(full,model);ready=!!model.root;projection=M.project(model);applyAll();lastSync=Date.now();status=[...before].some(k=>projection.rejected.has(k))?'Çevrimdışı satın alma çakışması çözüldü; bakiye ve temalar güncellendi.':navigator.onLine===false?'Çevrimdışı: değişiklikler cihazda korunuyor.':'Bulut kaydı güncel';checkpoint();const needsUpload=M.canon(withoutBoards(model))!==M.canon(withoutBoards(M.normalize(full)));if(needsUpload)schedule();window.kdReloadProgress?.();window.kdRefreshShop?.();window.kdRefreshQuests?.();renderStatus();return true;}
function exportFull(){if(!model)return null;capture();checkpoint();status='Bulut kaydı eşitleniyor…';renderStatus();return M.normalize(model);}
function creditFor(owner,key,delta,points=null){if(!owner||owner===uid){const existed=projection?.claims.has(key);const paid=transact(key,delta);return !!existed||paid;}if(!uidOK(owner))return false;const a=read(accountKey(owner),null);if(!a?.model)return false;const f=M.normalize(a.model),p=M.project(f);if(p.claims.has(key))return true;f.ops[key]={n:M.clock(f)+1,d:actor,coins:delta.coins||0,hintCoupons:delta.hintCoupons||0,xp:delta.xp||0};a.model=f;if(points){const best={...(a.progress?.best||{})};best[points.level]=Math.min(10000000,Math.max(M.num(best[points.level]),points.pts)+points.pts);a.progress={...(a.progress||{}),best};a.local=a.local||{};a.local.kd64_best=JSON.stringify(best);}put(accountKey(owner),a);return true;}
function statusCard(){return `<section class="kdCloudStatus" role="status"><strong><span aria-hidden="true">☁</span> BULUT KAYDI</strong><span>${status}</span><small>${lastSync?'<span>Son eşitleme:</span> '+new Date(lastSync).toLocaleString(window.kdLocalization?.language()||undefined):'Google hesabınla eşitle.'}</small><button data-cloud-sync="1" ${uid&&window.kdSignedIn&&navigator.onLine!==false?'':'disabled'}>ŞİMDİ EŞİTLE</button></section>`;}
function renderStatus(){const card=document.querySelector('.kdCloudStatus');if(card){const host=document.createElement('div');host.innerHTML=statusCard();card.replaceWith(host.firstElementChild);}}
function bind(){const previous=window.kdNativeEvent;window.kdNativeEvent=function(event,payload){if(event==='user'&&payload?.uid){activate(payload.uid);awaitingOwner=false;reconnectNeeded=false;clearTimeout(reconnectTimer);}else if(event==='user'&&!payload){awaitingOwner=false;status='Çevrimdışı: değişiklikler cihazda korunuyor.';renderStatus();}if(event==='cloudSave'&&payload){try{const remote=typeof payload==='string'?JSON.parse(payload):payload;if(remote.full){if(remote.full.account!==uid)return;if(receive(remote.full)&&remote.recoverySlot===true){status='Güvenli bulut kaydı güncel; eski kayıt korundu.';renderStatus();}}}catch(e){status='Bulut kayıt okunamadı; yerel kayıt korundu.';renderStatus();return;}}
if(event==='accountAdUnavailable'){
 const purpose=String(payload?.purpose||'');
 if(!/^(coins|hint):[a-zA-Z0-9_-]{1,100}$/.test(purpose))return;
 if(purpose.startsWith('hint:'))window.kdHintAdPending=false;
 const message='Reklam şu anda hazır değil.';
 alert(typeof payload?.diagnostic==='string'&&payload.diagnostic.startsWith('TEST: ')?(window.kdTranslate?.(message)||message)+'\n'+payload.diagnostic:message);
 return;
}
if(event==='accountAdReward'){const [kind]=String(payload?.purpose||'').split(':');if(['coins','hint'].includes(kind)&&typeof payload.purpose==='string'){const owners=read('kdCloud_rewardOwners',{}),rewardOwner=owners[payload.purpose]||payload.owner||uid||'guest';owners[payload.purpose]=rewardOwner;put('kdCloud_rewardOwners',owners);const delta=kind==='coins'?{coins:15}:{hintCoupons:1};if(model){if(!creditFor(rewardOwner==='guest'?uid:rewardOwner,'ad:'+payload.purpose,delta))return;window.KaraNative?.ackReward?.(payload.purpose);if(kind==='hint'&&rewardOwner===uid)window.kdHintAdPending=false;window.kdRefreshEconomy?.();window.kdCloudSync?.();return;}if(rewardOwner!=='guest')return;guestReward(payload.purpose,kind);window.KaraNative?.ackReward?.(payload.purpose);return;}}
if(event==='adReward'&&model&&(payload==='coins'||payload==='hint'))return;
if(event==='error'&&status.includes('eşitleniyor')){status='Eşitleme bekliyor; yerel kayıt korundu.';renderStatus();}const result=previous?.apply(this,arguments);if(event==='cloudSave'&&model)window.kdRestoreCloudBoard?.();return result;};}
function dayStat(date,k){if(!model)return 0;let n=M.num((model.root||model.proposal)?.dailyBase?.[date]?.[k]);for(const c of Object.values(model.counters))n+=M.num(c.days?.[date]?.[k]);return n;}
function requestAd(kind){if(!['coins','hint'].includes(kind))return false;const native=window.KaraNative;if(typeof native?.rewardedAccountRequest==='function'){native.rewardedAccountRequest(kind,id(),uid||'');return true;}const legacy=kind==='hint'?'rewardedHint':'rewardedAd';if(typeof native?.[legacy]!=='function')return false;native[legacy]();return true;}
window.kdSafeUpload=points=>{const n=window.KaraNative;if(n?.uploadForAccount&&uid)n.uploadForAccount(uid,points);else if(!n?.uploadForAccount&&n?.upload)n.upload(points);};
window.kdEconomy={device:()=>actor,dayStat,active:()=>!!model,owner:()=>uid,ready:()=>ready,transact,addStat,newId:prefix=>prefix+':'+id(),creditFor,requestAd,shopDailyAvailable,claimShopDaily,claimLoginReward,loginRewardForDay,themeQuote,purchaseTheme};window.kdCloud={activate,receive,exportFull,bind,statusCard,canSync,requestSync:()=>reconnectNeeded?reconnect():window.kdCloudSync?.(),changed:schedule,project:()=>projection,model:()=>model};
Storage.prototype.getItem=function(key){if(this===store)settleGuestWallet(String(key));return rawGet.call(this,key);};
Storage.prototype.setItem=function(key,value){if(this===store)settleGuestWallet(String(key));const before=store.getItem(key);rawSet.call(this,key,value);if(this===store&&!muted&&model&&before!==String(value)){if(['kd64_activeGame','kd64_dailyActiveGame'].includes(key)){if(Date.now()-lastBoardSchedule>=30000){lastBoardSchedule=Date.now();schedule();}}else if(M.stateKeys.some(k=>key===stateRaw(k))||['kd64_completed','kd64_best','kd64_level'].includes(key))schedule();}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&model){window.kdSetPaused?.(true);checkpoint();if(window.kdSignedIn)window.kdCloudSync?.();}else if(reconnectNeeded)reconnect();});window.addEventListener('pagehide',()=>{if(model){window.kdSetPaused?.(true);checkpoint();}});
try{recoverGuest();}catch(error){console.warn('Guest reward will retry when storage is available',error);}const prior=read('kdCloud_activeAccount',null);if(uidOK(prior)){const saved=read(accountKey(prior),null);if(saved?.model){uid=prior;window.kdStorage?.setOwner(prior);model=M.normalize(saved.model);ready=!!saved.ready&&!!model.root;lastSync=saved.lastSync||0;recoverJournals();capture();projection=M.project(model);applyAll();}}
})();

