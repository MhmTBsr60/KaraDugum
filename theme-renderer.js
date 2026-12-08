/* Cosmetic renderer only. Tile masks, hit targets, rules and save data belong to the game. */
(()=>{'use strict';
const themes={
 gold:{name:'KADİM TAŞ',metal:['#42270f','#bc8135','#fff1b5','#dfa94e','#694019'],gem:['#744214','#ffe8a4','#bc8437']},
 ice:{name:'GECE TAPINAĞI',metal:['#223849','#809bad','#f1faff','#a8c8dc','#38586c'],gem:['#224e7f','#b5e7ff','#5498ce']},
 fire:{name:'ÇÖL HARABELERİ',metal:['#613610','#ca893b','#ffebaa','#dbaa54','#7d4b1d'],gem:['#8f5414','#ffe89d','#d5a052']},
 shadow:{name:'GECE MORU',metal:['#372544','#9f82b4','#f1e7ff','#bea4cd','#644c78'],gem:['#4b1b79','#e4c7ff','#9562c1']},
 emerald:{name:'ZÜMRÜT MABEDİ',metal:['#47300d','#bd923a','#fff2b0','#d8b557','#71501b'],gem:['#06492b','#a8ffcd','#21935c']},
 ruby:{name:'YAKUT ATEŞİ',metal:['#452a14','#bb853a','#ffedb8','#dbae57','#744d24'],gem:['#61091d','#ffc1a6','#cf2941']}
};
const rubyLightweight=(navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory>0&&navigator.deviceMemory<=4);
const current=()=>Object.hasOwn(themes,document.documentElement.getAttribute('data-kd-theme'))?document.documentElement.getAttribute('data-kd-theme'):'gold';
function gradient(id,colors,axis='x'){return `<linearGradient id="${id}" x1="0" y1="0" x2="${axis==='y'?'0':'1'}" y2="${axis==='x'?'0':'1'}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;}
function finishGradients(id, theme){
 const warm=['gold','fire','emerald','ruby'].includes(id);
 const [shade,middle,shine,body,edge]=id==='ruby'?['#1c0b06','#8a4517','#ffe4a4','#b57830','#4c160a']:warm?
  ['#301907','#965019','#ffdc84','#cc9139','#4a270d']:theme.metal;
 const lighting=(name,x1,y1,x2,y2,stops)=>'<linearGradient id="kd-metal-'+id+'-'+name+'" gradientUnits="userSpaceOnUse" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'">'+
  stops.map(([at,tone,opacity=1])=>'<stop offset="'+at+'" stop-color="'+tone+'" stop-opacity="'+opacity+'"/>').join('')+'</linearGradient>';
 const cross={x:[38,0,62,0],y:[0,38,0,62],a:[10,3,90,97]};
 if(id==='emerald'||id==='ruby'){cross.x=[34,0,66,0];cross.y=[0,34,0,66];}
 const bevel=[[0,shade],[.13,middle],[.24,shine],[.39,body],[.64,middle],[.86,shade],[1,edge]];
 const lustre=[[0,shine,.12],[.24,shine,.60],[.39,shine,.29],[.57,body,.19],[.85,shade,.61],[1,shade,.49]];
 return Object.entries(cross).map(([axis,points])=>lighting('shell-'+axis,...points,bevel)+lighting('lustre-'+axis,...points,lustre)).join('')+
  lighting('cuff',-18,0,18,0,[[0,shade],[.20,middle],[.34,shine],[.42,body],[.68,middle],[.89,shade],[1,edge]])+
  lighting('cuff-face',-13,-4.2,10,4.2,[[0,shade],[.19,body],[.32,shine],[.47,body],[.70,middle],[.92,shade],[1,edge]])+
  lighting('cuff-lip',0,-5,0,5,[[0,shine],[.18,body],[.39,shade],[.57,middle],[.83,edge],[1,shade]])+
  '<radialGradient id="kd-metal-'+id+'-hub" cx="36%" cy="29%" r="72%"><stop stop-color="'+shine+'"/><stop offset=".54" stop-color="'+body+'"/><stop offset=".8" stop-color="'+middle+'"/><stop offset="1" stop-color="'+shade+'"/></radialGradient>';
}
function definitions(){return Object.entries(themes).map(([id,theme])=>finishGradients(id,theme)).join('')+ Object.entries(themes).map(([id,t])=>['x','y','a'].map(axis=>gradient(`kd617-${id}-${axis}`,t.metal,axis)).join('')+gradient(`kd617-${id}-gem`,t.gem,'a')).join('')+gradient('kd617-lustre-x',['#0008','#fff9','#fff1','#0006'],'x')+gradient('kd617-lustre-y',['#0008','#fff9','#fff1','#0006'],'y')+gradient('kd617-lustre-a',['#0007','#fffa','#fff1','#0005'],'a');}
const elbows={3:'M50 0 V25 Q50 50 75 50 H100',6:'M100 50 H75 Q50 50 50 75 V100',12:'M50 100 V75 Q50 50 25 50 H0',9:'M0 50 H25 Q50 50 50 25 V0'};
// The static renderer and the in-place quarter-turn use the same 16 shapes.
const directions=[
 [1,'M50 50V0','translate(50 13) rotate(0)'],
 [2,'M50 50H100','translate(87 50) rotate(90)'],
 [4,'M50 50V100','translate(50 87) rotate(180)'],
 [8,'M50 50H0','translate(13 50) rotate(270)']
];
const shapes=Array.from({length:16},(_,mask)=>{
 const arms=directions.filter(([bit])=>mask&bit);
 return {
  axis:[1,4,5].includes(mask)?'x':[2,8,10].includes(mask)?'y':'a',
  path:elbows[mask]||(mask===5?'M50 0V100':mask===10?'M0 50H100':arms.map(([,path])=>path).join('')),
  collars:arms.map(([, ,transform])=>transform),
  hub:!elbows[mask]&&mask!==5&&mask!==10
 };
});
// A single precomputed engraved relief follows the real pipe geometry.
function rubyEngraving(mask){
 const ports={1:[50,0],2:[100,50],4:[50,100],8:[0,50]},bits=[1,2,4,8].filter(b=>mask&b);
 let paths=[];
 const line=(a,b)=>Array.from({length:51},(_,i)=>a.map((v,j)=>v+(b[j]-v)*i/50));
 if(elbows[mask]){
  const first={3:1,6:2,12:4,9:8}[mask],a=ports[first],b=ports[bits.find(b=>b!==first)],c=[50,50];
  const p=a.map((v,i)=>(v+c[i])/2),q=b.map((v,i)=>(v+c[i])/2);
  paths=[line(a,p).concat(Array.from({length:51},(_,i)=>{const t=i/50;return p.map((v,j)=>(1-t)**2*v+2*t*(1-t)*c[j]+t*t*q[j])}),line(q,b))];
 }else if(mask===5||mask===10)paths=[line(ports[bits[0]],ports[bits[1]])];
 else paths=bits.map(b=>line(ports[b],[50,50]));
 const parts=[];
 for(const path of paths){
  let distance=0,next=19;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!length)continue;
   while(next<=distance+length){
    const t=(next-distance)/length,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,ux=(b[0]-a[0])/length,uy=(b[1]-a[1])/length;
    if(x>18&&x<82&&y>18&&y<82&&(!shapes[mask].hub||Math.hypot(x-50,y-50)>16)){
     const xy=(u,v)=>[x+u*ux-v*uy,y+u*uy+v*ux].map(n=>n.toFixed(1)).join(' ');
     parts.push('M'+xy(-4,0)+'Q'+xy(-1,-6)+' '+xy(3,-6)+'Q'+xy(4,-2)+' '+xy(0,0)+'Q'+xy(4,2)+' '+xy(3,6)+'Q'+xy(-1,6)+' '+xy(-4,0)+'ZM'+xy(-2,0)+'Q'+xy(0,-3)+' '+xy(2,-4)+'M'+xy(-2,0)+'Q'+xy(0,3)+' '+xy(2,4));
    }
    next+=8;
   }
   distance+=length;
  }
 }
 return parts.join('');
}
const rubyEngravings=Array.from({length:16},(_,mask)=>rubyEngraving(mask));
function pipe(mask,index,theme){
 const id=Object.hasOwn(themes,theme)?theme:current(),color=Number.isInteger(index)?window.kdExtra?.colors?.[index]:null;
 const {axis,path:d,collars:transforms,hub}=shapes[mask];
 const width=['emerald','ruby'].includes(id)?20:13,collarWidth=width+14;
 const warm=['gold','fire','emerald','ruby'].includes(id);
 const [metalShadow,metalFace,metalHighlight]=id==='ruby'?['#502507','#835019','#ffe8b2']:warm?['#763b10','#c9842d','#fff1b9']:
  [themes[id].metal[0],themes[id].metal[3],themes[id].metal[2]];
 const metalVars='--kd-metal-shadow:'+metalShadow+';--kd-metal-face:'+metalFace+';--kd-metal-highlight:'+metalHighlight;
 const collars=transforms.map(transform=>`<g class="kdPipeCollar" transform="${transform}"><rect class="kdPipeCuffShell" x="${-collarWidth/2}" y="-5" width="${collarWidth}" height="10" rx="2" fill="url(#kd617-${id}-x)" stroke="#302011" stroke-width="1"/><path class="kdPipeCuffBevel" d="M${-collarWidth/2+2} -3.7h${collarWidth-4}m-${collarWidth-4} 7.4h${collarWidth-4}" fill="none"/><path d="M${-collarWidth/2+3} -3v6m${collarWidth-6} -6v6M-4 -2l4 4 4-4" fill="none" stroke="#ffebb3" stroke-opacity=".55" stroke-width="1"/><g class="kdPipeCuffInset" stroke="none">
  <rect x="${-collarWidth/2+1.7}" y="-3.15" width="${collarWidth-3.4}" height="6.3" rx="1.45"/>
  <path class="kdPipeCuffGroove" d="M${-collarWidth/2+2.6} 1.55H${collarWidth/2-2.6}" fill="none"/>
  <path class="kdPipeCuffRivets" d="M${-collarWidth/2+4.2} -1.3h1.3M${collarWidth/2-5.5} -1.3h1.3" fill="none"/>
 </g></g>`).join('');
 const rubyTerminal=id==='ruby'&&transforms.length===1&&!color;
 const rubyRaster=id==='ruby'&&rubyLightweight&&Number.isInteger(index)&&!color;
 const joint=!hub?'':`<circle class="kdPipeJoint" cx="50" cy="50" r="${width/2+6}" style="fill:url(#kd617-${id}-a);stroke:#443013;stroke-width:1.5"/><circle cx="50" cy="50" r="${width/2+1}" class="kdPipeJointLight"/><path d="M45 44q5-4 10 0" fill="none" stroke="#fff4d9" stroke-opacity=".8" stroke-width="2"/>`;
 return `<svg viewBox="0 0 100 100" data-pipe-mask="${mask}" data-pipe-theme="${id}" class="kdSculptedPipe${rubyRaster?' kdRubyRaster':''}" data-metal-axis="${axis}" style="--kd-metal-shell:url(#kd-metal-${id}-shell-${axis});--kd-metal-lustre:url(#kd-metal-${id}-lustre-${axis});--kd-metal-cuff:url(#kd-metal-${id}-cuff);--kd-metal-hub:url(#kd-metal-${id}-hub);--kd-metal-cuff-face:url(#kd-metal-${id}-cuff-face);--kd-metal-cuff-lip:url(#kd-metal-${id}-cuff-lip);${metalVars}${color?';--pipe-tone:'+color+';--skin-energy:'+color:''}" aria-hidden="true"><path class="kdPipeCastShadow" d="${d}"/><path class="kdPipeShell" d="${d}" style="stroke:url(#kd617-${id}-${axis})"/><path class="kdPipeMetalShoulder" d="${d}" fill="none"/><path class="kdPipeCore" d="${d}" ${color?`style="stroke:${color}"`:''}/><path class="kdPipeEnergy" d="${d}"/><path class="kdPipeLustre" d="${d}" style="stroke:url(#kd617-lustre-${axis})"/><path class="kdPipeMetalSatin" d="${d}" fill="none"/><path class="kdPipeMetalEdge" d="${d}" fill="none"/><path class="kdPipeFilament" d="${d}"/>${id==='ruby'?'<path class="kdRubyEngraving" d="'+rubyEngravings[mask]+'"/>':''}${collars}${joint}${rubyTerminal?'<image class="kdRubyTerminal" href="assets/ruby/terminal.webp" x="20" y="20" width="60" height="60"/>':''}${rubyRaster?'<image class="kdRubyPipeBitmap" href="assets/ruby/pipe-'+mask+'.webp" width="100" height="100"/>':''}</svg>`;
}
// A pure rotation keeps the cuff count, metal material and accessories.
function orientPipe(tile,mask){
 const svg=tile.firstElementChild;
 if(!svg?.classList.contains('kdSculptedPipe')||svg.dataset.pipeTheme!==current())return false;
 const old=shapes[Number(svg.dataset.pipeMask)],next=shapes[mask];
 if(!old||!next||old.hub!==next.hub||old.collars.length!==next.collars.length)return false;
 const id=svg.dataset.pipeTheme;
 let cuff=0;
 for(const part of svg.children){
  if(part.classList.contains('kdPipeCollar')){
   part.setAttribute('transform',next.collars[cuff++]);
  }else if(part.classList.contains('kdRubyPipeBitmap')){
   part.setAttribute('href','assets/ruby/pipe-'+mask+'.webp');
  }else if(part.classList.contains('kdRubyEngraving')){
   part.setAttribute('d',rubyEngravings[mask]);
  }else if(part.getAttribute('d')===old.path){
   part.setAttribute('d',next.path);
  }
 }
 if(old.axis!==next.axis){
  svg.dataset.metalAxis=next.axis;
  svg.style.setProperty('--kd-metal-shell',`url(#kd-metal-${id}-shell-${next.axis})`);
  svg.style.setProperty('--kd-metal-lustre',`url(#kd-metal-${id}-lustre-${next.axis})`);
  svg.querySelector('.kdPipeShell').style.stroke=`url(#kd617-${id}-${next.axis})`;
  svg.querySelector('.kdPipeLustre').style.stroke=`url(#kd617-lustre-${next.axis})`;
 }
 svg.dataset.pipeMask=String(mask);
 tile.dataset.pipe=String(mask);
 return true;
}
function diamond(id,x,y,angle=0,scale=1){return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"><path d="M0-26 20 0 0 26-20 0Z" fill="url(#kd617-${id}-a)" stroke="#f4d791" stroke-width="1.5"/><path d="M0-20 13 0 0 20-13 0Z" fill="url(#kd617-${id}-gem)" stroke="#1e2419" stroke-width="2"/><path d="M0-20-13 0 0-4Z" fill="#ffffff55"/><path d="M0-20 13 0 0-4Z" fill="#0004"/><path d="M-13 0 0 20 0-4Z" fill="#0006"/><path d="M13 0 0 20 0-4Z" fill="#ffffff22"/><path d="M-24-12-12 0-24 12M24-12 12 0 24 12" fill="none" stroke="#cca55c" stroke-width="3"/></g>`;}
function rubyFrame(){
 // Separate crops of the approved artwork; no artwork inside the grid.
 const parts=[
 ['corner-tl',0,0,41,48],['corner-tr',559,0,41,48],['corner-bl',0,552,41,48],['corner-br',559,552,41,48],
 ['rail-top',45,5,220,21],['rail-top',335,5,220,21],['rail-bottom',45,574,220,21],['rail-bottom',335,574,220,21],
 ['rail-left',4,37,24,236],['rail-left',4,327,24,236],['rail-right',572,37,24,236],['rail-right',572,327,24,236],
 ['jewel-top',261,0,78,30],['jewel-bottom',261,570,78,30],['jewel-left',0,268,37,64],['jewel-right',563,268,37,64]];
 return '<svg class="kdBoardOrnament kdRubyOrnament" data-frame-theme="ruby" viewBox="0 0 600 600" aria-hidden="true" focusable="false">'+[...parts.slice(4),...parts.slice(0,4)].map(([name,x,y,w,h])=>'<image href="assets/ruby/'+name+'.webp" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none"/>').join('')+'</svg>';
}
function frame(theme){const id=Object.hasOwn(themes,theme)?theme:current();if(id==='ruby')return rubyFrame();return `<svg class="kdBoardOrnament" data-frame-theme="${id}" viewBox="0 0 600 600" aria-hidden="true" focusable="false"><rect x="14" y="14" width="572" height="572" rx="13" fill="none" stroke="#20150c" stroke-width="16"/><rect x="14" y="14" width="572" height="572" rx="13" fill="none" stroke="url(#kd617-${id}-a)" stroke-width="11"/><rect x="24" y="24" width="552" height="552" rx="6" fill="none" stroke="#f6d797" stroke-opacity=".75" stroke-width="1.5"/>${[0,90,180,270].map(angle=>`<g transform="rotate(${angle} 300 300)"><path transform="translate(14 14) scale(.78) translate(-14 -14)" d="M14 70V25L25 14H70L58 28H31V58Z" fill="url(#kd617-${id}-a)" stroke="#f2d194" stroke-width="1.2"/><path transform="translate(14 14) scale(.78) translate(-14 -14)" d="M30 36 47 21 40 44 22 55Z" fill="url(#kd617-${id}-gem)" stroke="#cfad6b" stroke-width="2"/><path d="M86 13l14 5 14-5 14 5 14-5m36 0 14 5 14-5m-70 8 7 3 7-3m17 0 7 3 7-3" fill="none" stroke="#e3c37f" stroke-width="1.2" opacity=".7"/></g>`).join('')}${diamond(id,300,14)}${diamond(id,300,586,180)}${diamond(id,14,300,-90,.8)}${diamond(id,586,300,90,.8)}</svg>`;}
function refresh(){
 const game=document.getElementById('kdGame');if(!game)return;
 const id=current();let label=document.getElementById('kdGameThemeLabel');if(!label){label=document.createElement('div');label.id='kdGameThemeLabel';label.className='kdGameThemeLabel';game.prepend(label);}const name=window.kdTranslate?.(themes[id].name)||themes[id].name;if(label.textContent!==name)label.textContent=name;
 const boards=[document.getElementById('board'),...document.querySelectorAll('.kdLessonBoard')];
 for(const board of boards){
  if(!board)continue;
  if(board.classList.contains('kdLessonBoard')&&board.dataset.kdPreview!==id)board.dataset.kdPreview=id;
  for(const tile of board.querySelectorAll('.tile[data-pipe]')){const svg=tile.querySelector('svg');if(svg&&svg.dataset.pipeTheme!==id)svg.outerHTML=pipe(Number(tile.dataset.pipe),Number(tile.dataset.i),id);}
  const ornament=board.querySelector('.kdBoardOrnament');if(ornament&&ornament.dataset.frameTheme!==id)ornament.outerHTML=frame(id);
 }
}
window.kdThemeArt={pipe,orientPipe,frame,refresh,themes};
function mount(){const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');defs.setAttribute('class','kdThemeDefinitions');defs.setAttribute('aria-hidden','true');defs.setAttribute('width','0');defs.setAttribute('height','0');defs.innerHTML='<defs>'+definitions()+'</defs>';document.body.prepend(defs);refresh();new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-kd-theme']});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
