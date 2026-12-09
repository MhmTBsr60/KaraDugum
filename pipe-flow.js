/* Connection-energy design preview. Sole authority: engine masks + fog from kdLessonPreview.
   No storage, puzzle mutation, input handlers, sound, haptic, reward or network writes. */
(()=>{'use strict';
 // Both the WebView and the optional texture worker rasterize the same
 // eighteen strokes. The worker transfers immutable pixels, never game state.
 function paintLumen(surface,spec,bands){
  const painter=surface.getContext('2d');
  if(!painter)return false;
  painter.setTransform(spec.scale,0,0,spec.scale,0,0);
  painter.lineJoin='round';painter.lineCap='butt';trace(spec.points,painter);
  for(const band of bands){
   painter.strokeStyle=band.ink;painter.globalAlpha=band.alpha;
   painter.lineWidth=spec.width*band.scale;painter.stroke();
  }
  return true;
 }
 function rasterizeBatch({data:{jobs,bands}}){
   const images=jobs.map(spec=>{
    const surface=new OffscreenCanvas(Math.ceil(spec.w*spec.scale),Math.ceil(spec.h*spec.scale));
    if(!paintLumen(surface,spec,bands))throw Error('Texture canvas unavailable');
    return surface.transferToImageBitmap();
   });
   self.postMessage(images,images);
 }
 const board=document.getElementById('board'),game=document.getElementById('kdGame');if(!board||!game||!window.kdConnectionModel)return;
 const canvas=document.createElement('canvas');canvas.className='kdPipeFlowCanvas';canvas.id='kdPipeFlowCanvas';canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');if(!ctx)return;
 const palettes={gold:['#ffac24','#ffe09c'],ice:['#b9e4ff','#f3fcff'],fire:['#ffc568','#fff1c0'],shadow:['#d1a5ff','#f7e9ff'],emerald:['#78efb6','#e0ffe8'],ruby:['#ff1d08','#ff4e15']};
 const whites={gold:'#fffef5',ice:'#ffffff',fire:'#fffdf5',shadow:'#fffcff',emerald:'#fafffd',ruby:'#ffe99a'},NORMAL_MS=2200,WIN_MS=2200,TRAVEL_MS=1500;
 const slowDisplay=matchMedia('(update: slow)');
 const low=(navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory>0&&navigator.deviceMemory<=4);
 let values=[],net={edges:[],ports:[],ranks:[],maxRank:0},key='',theme='gold',rect=null,boxes=[],segments=[],frame=0,lastFrame=0,wave=null,lastRun='',revision=0,fading=[];
 const haloSprites=new Map(), channelTextures=new Map(), svgArms=new Map();
 const steady=document.createElement('canvas'),steadyContext=steady.getContext('2d');
 const stoneStencil=document.createElement('canvas'),stoneLight=document.createElement('canvas');
 let stoneScratch=null,stoneScratchContext=null;
 stoneLight.width=stoneLight.height=1;
 const stencilContext=stoneStencil.getContext('2d'),stoneContext=stoneLight.getContext('2d');
 const stoneBrushes=new Map(),stonePaths=new Map();
 const stoneScale=.85;
 const layerNames=['settled','rings','channel','wave'];
 let previewLayer='all', pixelScale=1;
 const previewAllowed=new URLSearchParams(location.search).has('energyPreview');
 const showLayer=name=>previewLayer==='all'||previewLayer===name;
 const emptyEffects=()=>({waves:[],rings:[],fronts:[],reflections:[],layers:{settled:0,rings:0,channel:0,wave:0}});
 const channelWidth=()=>theme==='emerald'||theme==='ruby'?20:13;
 let effects=emptyEffects(),bursts=[],burstId=0,lastMoves=0,lastUndos=0,edgeIds=new Set();
 let stats={frames:0,paintMs:[],updates:0,geometryReads:0};const joined=new Map();
 const enabled=()=>!document.body.classList.contains('kdNoGlow');
 // Capability estimates choose a cheaper animation. Only reduced motion or a genuinely slow display requests still light.
 const staticOnly=()=>reduce.matches||slowDisplay.matches;
 const blocked=()=>game.hidden||document.hidden||!!window.kdOnboarding?.isOpen()||!!window.kdLearning?.isOpen()||!!window.kdStorage?.isOpen?.()||!!window.kdAdPrivacyBusy||!!(document.getElementById('kdRuleHelpOverlay')||document.getElementsByClassName('kdRuleHelpOverlay').length||document.getElementsByClassName('kdDailyOverlay').length);
 const stop=()=>{effects=emptyEffects();bursts=[];wave=null;fading=[];cancelAnimationFrame(frame);frame=0;canvas.remove();if(document.body.classList.contains('kdFlowCelebrating'))document.body.classList.remove('kdFlowCelebrating');};
 // Board size and UI changes invalidate all boxes. Consecutive moves in one
 // animation frame accumulate cell indices until geometry and stencil are current.
 let fullGeometry=true,stoneStencilDirty=true,stoneDirtyAll=true,geometryTheme='';
 const dirtyCells=new Set(),stoneDirtyCells=new Set();
 let planAdjacency=null;
 function geometry(){
  const cells=board.children, scale=Math.min(1.5,devicePixelRatio||1);
  // The HUD can move the board without resizing it (e.g. first-run instructions).
  const b=board.getBoundingClientRect();
  if(!b.width||!b.height)return false;
  const layoutChanged=theme!==geometryTheme||!rect||boxes.length!==values.length||scale!==pixelScale||
   b.left!==rect.x||b.top!==rect.y||b.width!==rect.width||b.height!==rect.height;
  // Modal/notification mutations can request a full layout check halfway
  // through the same win. Remeasure, but keep raster caches for tiles whose
  // board-relative bounds and pipe silhouettes are exactly unchanged.
  const measureAll=fullGeometry||layoutChanged;
  fullGeometry=layoutChanged;
  if(layoutChanged){
   geometryTheme=theme;stoneDirtyAll=true;stoneStencilDirty=true;stoneDirtyCells.clear();
   rect={x:b.left,y:b.top,width:b.width,height:b.height};
   pixelScale=scale;
   const w=Math.ceil(b.width*scale),h=Math.ceil(b.height*scale);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   Object.assign(canvas.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});
   ctx.setTransform(scale,0,0,scale,0,0);
   boxes=[];
  }
  for(const i of measureAll?values.keys():dirtyCells){
   const cell=cells[i];if(!cell?.classList.contains('tile'))return false;
   const svg=cell.querySelector('.kdSculptedPipe');
   let box=boxes[i];const oldBox=box,oldMask=box?.mask,oldShell=box?.shell;
   // A quarter-turn edits paths inside the same fixed viewBox. Scroll, resize,
   // UI layout and theme changes invalidate all boxes; revealing fog replaces the SVG.
   if(measureAll||!box||box.cell!==cell||Boolean(box.svg)!==Boolean(svg)){
    const r=cell.getBoundingClientRect(),v=svg?.getBoundingClientRect()||r;
    box=boxes[i]={cell,svg,x:v.left-rect.x,y:v.top-rect.y,w:v.width,h:v.height,
     tile:{x:r.left-rect.x,y:r.top-rect.y,w:r.width,h:r.height}};
    stats.geometryReads++;
   }
   box.svg=svg;
   box.mask=Number(svg?.dataset.pipeMask);
   box.shell=svg?.querySelector('.kdPipeShell')?.getAttribute('d');
   if(!layoutChanged){
    const boundsChanged=!oldBox||box.x!==oldBox.x||box.y!==oldBox.y||box.w!==oldBox.w||box.h!==oldBox.h||
     box.tile.x!==oldBox.tile.x||box.tile.y!==oldBox.tile.y||box.tile.w!==oldBox.tile.w||box.tile.h!==oldBox.tile.h;
    if(boundsChanged||box.mask!==oldMask||box.shell!==oldShell){
     dirtyCells.add(i);stoneDirtyCells.add(i);stoneStencilDirty=true;
    }
   }
  }
  return boxes.length===values.length;
 }
 const elbowFirstPort={3:1,6:2,12:4,9:8};
 const portPoint={1:[50,0],2:[100,50],4:[50,100],8:[0,50]};
 function readSvgArm(mask,bit,path){
  if(!elbowFirstPort[mask])return [portPoint[bit],[50,50]];
  const length=path.getTotalLength(),from=bit===elbowFirstPort[mask]?0:length;
  const points=Array.from({length:17},(_,step)=>{
   const {x,y}=path.getPointAtLength(from+(length/2-from)*step/16);
   return [x,y];
  });
  return points;
 }
 function arm(mask,bit){
  // Normalised SVG geometry is identical across themes. Each quarter turn
  // comes from the actual path mounted by theme-renderer, with no second elbow formula.
  if(!elbowFirstPort[mask])return [portPoint[bit],[50,50]];
  return svgArms.get(mask)?.get(bit)??[];
 }
 function cacheSvgArms(){
  for(const tile of board.querySelectorAll(':scope>.tile')){
   if(svgArms.size===4)break;
   const svg=tile.querySelector('.kdSculptedPipe');
   const mask=Number(svg?.dataset.pipeMask);
   if(!elbowFirstPort[mask]||svgArms.has(mask))continue;
   const path=svg.querySelector('.kdPipeShell'),arms=new Map();
   for(const bit of [1,2,4,8])if(mask&bit)arms.set(bit,readSvgArm(mask,bit,path));
   svgArms.set(mask,arms);
  }
 }
 function line(a,points,back=false){const b=boxes[a],p=back?points.slice().reverse():points;return p.map(([x,y])=>[b.x+x*b.w/100,b.y+y*b.h/100]);}
 function refreshSegments(){
  const previous=new Map(segments.map(s=>[s.id,s]));
  segments=[];planAdjacency=null;
  cacheSvgArms();
  for(const e of net.edges){
   const old=previous.get(e.id),backwards=net.ranks[e.a]>net.ranks[e.b];
   if(!fullGeometry && !dirtyCells.has(e.a) && !dirtyCells.has(e.b) &&
      old && old.startCell===(backwards?e.b:e.a)){
    old.rank=Math.min(net.ranks[e.a],net.ranks[e.b]);
    segments.push(old);continue;
   }
   const a=arm(values[e.a],e.bit),b=arm(values[e.b],e.opp);
   if(!a.length||!b.length)continue;
   let points=[...line(e.a,a,true),...line(e.b,b)];
   const lengths=[0];
   for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
   // The physical joint lies half-way across the two reciprocal port openings.
   let junctionDistance=(lengths[a.length-1]+lengths[a.length])/2;
   const rank=Math.min(net.ranks[e.a],net.ranks[e.b]);let startCell=e.a,endCell=e.b;
   if(backwards){
    startCell=e.b;endCell=e.a;junctionDistance=lengths.at(-1)-junctionDistance;points=points.reverse();lengths.length=0;lengths.push(0);
    for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
   }
   segments.push({...e,startCell,endCell,points,lengths,length:lengths.at(-1),rank,junctionAt:junctionDistance/Math.max(.001,lengths.at(-1)),width:Math.min(boxes[e.a].w,boxes[e.b].w)/100});
  }
 }
 function dot(s,t){const d=Math.max(0,Math.min(1,t))*s.length;let k=1;while(k<s.lengths.length-1&&s.lengths[k]<d)k++;const f=(d-s.lengths[k-1])/Math.max(.001,s.lengths[k]-s.lengths[k-1]);return [s.points[k-1][0]+(s.points[k][0]-s.points[k-1][0])*f,s.points[k-1][1]+(s.points[k][1]-s.points[k-1][1])*f];}
 function portion(s,from,to){const a=Math.max(0,from),b=Math.min(1,to);if(b<=a)return [];const points=[dot(s,a)];for(let i=1;i<s.lengths.length-1;i++)if(s.lengths[i]>a*s.length&&s.lengths[i]<b*s.length)points.push(s.points[i]);points.push(dot(s,b));return points;}
 // Geometry plans are built only after actual board layout updates, never per paint.
 // Dijkstra distance orders the cosmetic wave on the CURRENT reciprocal graph.
 function planEnergy(seedIds,all=false){
  const allowed=new Set(),roots=[];
  // All active bursts in the same geometry revision share the same undirected graph.
  if(!planAdjacency){planAdjacency=values.map(()=>[]);for(const s of segments){planAdjacency[s.a].push([s.b,s]);planAdjacency[s.b].push([s.a,s]);}}
  const adj=planAdjacency;
  const seeds=all?segments:segments.filter(s=>seedIds.includes(s.id));
  for(const seed of seeds){
   if(allowed.has(seed.a))continue;
   const nodes=[seed.a];allowed.add(seed.a);
   for(let k=0;k<nodes.length;k++)for(const [to]of adj[nodes[k]])if(!allowed.has(to)){allowed.add(to);nodes.push(to);}
   const leaves=nodes.filter(i=>adj[i].length===1);roots.push(Math.min(...(leaves.length?leaves:nodes)));
  }
  const dist=values.map(()=>Infinity),done=new Set();for(const root of roots)dist[root]=0;
  for(let k=0;k<values.length;k++){
   let node=-1;for(const i of allowed)if(!done.has(i)&&(node<0||dist[i]<dist[node]))node=i;
   if(node<0||!Number.isFinite(dist[node]))break;done.add(node);
   for(const [to,s]of adj[node])dist[to]=Math.min(dist[to],dist[node]+s.length);
  }
  const entries=[],bends=new Map();let distance=1;
  for(const source of segments){
   if(!allowed.has(source.a))continue;
   const backwards=dist[source.startCell]>dist[source.endCell],points=backwards?source.points.slice().reverse():source.points;
   const lengths=backwards?source.lengths.map((_,i,a)=>source.length-a[a.length-1-i]):source.lengths;
   const s={...source,points,lengths,startCell:backwards?source.endCell:source.startCell,endCell:backwards?source.startCell:source.endCell,junctionAt:backwards?1-source.junctionAt:source.junctionAt};
   const offset=Math.min(dist[source.a],dist[source.b]);entries.push({s,offset});distance=Math.max(distance,offset+s.length);
   s.channelSource=source;
   for(const [cell,at]of [[s.startCell,0],[s.endCell,1]]){
    if(![3,6,12,9].includes(values[cell])||net.ports[cell]!==values[cell])continue;
    const arrival=offset+at*s.length,old=bends.get(cell);
    if(!old||arrival<old.arrival)bends.set(cell,{cell,center:dot(s,at),arrival,width:s.width,id:s.id});
   }
  }
  return {entries,bends:[...bends.values()],distance};
 }
 function trace(points,target=ctx){
  target.beginPath();
  if(!points.length)return;
  target.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)target.lineTo(points[i][0],points[i][1]);
 }
 function buildRibbon(points,radius){
  const ribbon=new Path2D();
  if(points.length<2)return ribbon;
  // Feed the leading rim straight into Path2D and keep only the far rim.
  // The point order and all floating-point calculations are unchanged.
  const opposite=new Array(points.length*2);
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i],before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)];
   const dx=after[0]-before[0],dy=after[1]-before[1],length=Math.hypot(dx,dy)||1;
   const w=typeof radius==='function'?radius(i/(points.length-1)):radius;
   if(i)ribbon.lineTo(x-dy*w/length,y+dx*w/length);else ribbon.moveTo(x-dy*w/length,y+dx*w/length);
   opposite[2*i]=x+dy*w/length;opposite[2*i+1]=y-dx*w/length;
  }
  for(let i=points.length-1;i>=0;i--)ribbon.lineTo(opposite[2*i],opposite[2*i+1]);
  ribbon.closePath();
  return ribbon;
 }
 const rgbCache=new Map(),bandCache=new Map();
 function rgb(hex){let value=rgbCache.get(hex);if(!value){value=hex.slice(1).match(/../g).map(value=>parseInt(value,16));rgbCache.set(hex,value);}return value;}
 function mix(a,b,t){return a.map((value,i)=>Math.round(value+(b[i]-value)*t));}
 function rgba(hex,alpha){return 'rgba('+rgb(hex).join(',')+','+alpha+')';}
 function stroke(points,color,width,alpha,target=ctx){
  if(points.length<2||alpha<=0)return;
  trace(points,target);target.strokeStyle=color;target.lineWidth=width;target.globalAlpha=alpha;target.stroke();
 }

 // Layer 1: bake the across-pipe colour profile once in a small transparent
 // texture. Revealing a section clips the texture in the direction of travel.
 // Butt edges and the measured lumen keep the pipe casing visible.
 function lumenBands(color,core){
  let bands=bandCache.get(theme);
  if(!bands){
   const edge=rgb(color),shoulder=rgb(core),center=rgb(whites[theme]||whites.gold);
   bands=[];
   for(let step=0;step<18;step++){
    const t=step/17,hot=theme==='ruby'?(t<.70?mix(edge,shoulder,t/.70):mix(shoulder,center,(t-.70)/.30)):(t<.42?mix(edge,shoulder,t/.42):mix(shoulder,center,Math.min(1,(t-.42)/.24)));
    bands.push({ink:'rgb('+hot.join(',')+')',alpha:Math.min(1,.36+t*2.2),scale:1-t*(theme==='ruby'?.77:.56)});
   }
   bandCache.set(theme,bands);
  }
  return bands;
 }
 function textureSpec(s){
  const width=channelWidth()*s.width;
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const [a,b] of s.points){
   left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b);
  }
  const x=Math.floor(left-width/2-2),y=Math.floor(top-width/2-2);
  const w=Math.ceil(right+width/2+2)-x,h=Math.ceil(bottom+width/2+2)-y;
  const points=s.points.map(([a,b])=>[a-x,b-y]);
  const key=[theme,pixelScale,width.toFixed(2),w,h,points.map(p=>p.map(n=>n.toFixed(1)))].join('|');
  return {x,y,w,h,width,scale:pixelScale,points,key};
 }
 function rememberTexture(key,surface){
  if(!channelTextures.has(key)&&channelTextures.size>=64)channelTextures.delete(channelTextures.keys().next().value);
  channelTextures.set(key,surface);
 }
 function lumenTexture(s,color,core){
  const spec=s.textureSpec??(s.textureSpec=textureSpec(s));
  let surface=channelTextures.get(spec.key);
  if(!surface){
   surface=document.createElement('canvas');
   surface.width=Math.ceil(spec.w*spec.scale);surface.height=Math.ceil(spec.h*spec.scale);
   if(!paintLumen(surface,spec,lumenBands(color,core)))return null;
   rememberTexture(spec.key,surface);
  }
  return {surface,x:spec.x,y:spec.y,w:spec.w,h:spec.h};
 }

 // A completion reveals the entire graph. Prepare its remaining channels
 // concurrently. Frames never wait for a texture: the same
 // synchronous renderer remains available on older/offline WebViews.
 let textureWorker=null,workerUnavailable=false,pendingTextures=null;
 function prepareCompletionTextures(event){
  if(low||staticOnly()||values.length<49||workerUnavailable||
     typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||!OffscreenCanvas.prototype.transferToImageBitmap||pendingTextures)return;
  try{
   if(!textureWorker){
    // Android loads this page from file:///android_asset. A same-origin
    // blob avoids a separate file-origin worker fetch and uses no network.
    const script=new Blob([trace.toString(),'\n',paintLumen.toString(),'\nself.onmessage=',rasterizeBatch.toString()],{type:'text/javascript'});
    const url=URL.createObjectURL(script);
    try{textureWorker=new Worker(url);}finally{URL.revokeObjectURL(url);}
    textureWorker.onerror=error=>{error.preventDefault();textureWorker.terminate();textureWorker=null;pendingTextures=null;workerUnavailable=true;};
    textureWorker.onmessage=({data:images})=>{
     const pending=pendingTextures;pendingTextures=null;
     images.forEach((image,i)=>{
      const spec=pending.jobs[i];
      if(wave!==pending.event||theme!==pending.theme){image.close();return;}
      const cached=channelTextures.get(spec.key);
      if(cached)image.close();else rememberTexture(spec.key,image);
      for(const source of pending.sources.get(spec.key)){
       const {x,y,w,h}=source.textureSpec;
       source.texture??={surface:cached||image,x,y,w,h};
      }
     });
    };
   }
   const jobs=new Map(),sources=new Map();
   for(const {s} of event.plan.entries){
    const source=s.channelSource;
    if(source.texture)continue;
    const spec=source.textureSpec??(source.textureSpec=textureSpec(source));
    const cached=channelTextures.get(spec.key);
    if(cached){source.texture={surface:cached,x:spec.x,y:spec.y,w:spec.w,h:spec.h};continue;}
    if(!jobs.has(spec.key)){jobs.set(spec.key,spec);sources.set(spec.key,[]);}
    sources.get(spec.key).push(source);
   }
   if(!jobs.size)return;
   const batch=[...jobs.values()];
   pendingTextures={jobs:batch,sources,event,theme};
   textureWorker.postMessage({jobs:batch,bands:lumenBands(...(palettes[theme]||palettes.gold))});
  }catch(_){
   textureWorker?.terminate();textureWorker=null;workerUnavailable=true;pendingTextures=null;
  }
 }
 function drawChannel(s,points,head,strength){
  if(!showLayer('channel')||points.length<2)return;
  const width=channelWidth()*s.width;
  if(low){
   // No baked textures, gradient allocation or reflection buffers on the lightweight path.
   const [edge,core]=palettes[theme]||palettes.gold;
   trace(points);
   ctx.globalAlpha=strength;ctx.strokeStyle=edge;ctx.lineWidth=width*.96;ctx.stroke();
   ctx.strokeStyle=core;ctx.lineWidth=width*.75;ctx.stroke();
   ctx.globalAlpha=Math.min(1,strength+.22);ctx.strokeStyle=whites[theme]||whites.gold;ctx.lineWidth=width*(theme==='ruby'?.30:.58);ctx.stroke();
   effects.layers.channel++;
   return;
  }
  const source=s.channelSource,[color,core]=palettes[theme]||palettes.gold;
  const texture=source.texture??(source.texture=lumenTexture(source,color,core));
  if(!texture)return;
  if(head<1){ctx.save();ctx.clip(buildRibbon(points,width*.65+1));}
  ctx.globalAlpha=strength;
  ctx.drawImage(texture.surface,texture.x,texture.y,texture.w,texture.h);
  if(head<1)ctx.restore();
  effects.layers.channel++;
 }

 // Layer 2: a shaped leading lobe with longitudinal falloff. Its colour and
 // opacity use global propagation distance, so the crest can cross a seam.
 // The moving crest illuminates nearby stone. Cache its receiving surface
 // by layout: inset tiles keep their grid and every metal silhouette is cut out.
 /* A stable board only changes a few pipe silhouettes per move. Repaint
    precisely their affected pixel rectangle, with enough margin for the
    outer stroke, end caps, collar and antialiasing. The original full mask
    algorithm and draw order are used inside that rectangle. */
 function rebuildStoneStencil(){
  if(!stencilContext||!stoneContext||staticOnly()||low)return;
  const w=Math.ceil(rect.width*stoneScale),h=Math.ceil(rect.height*stoneScale);
  const resized=stoneStencil.width!==w||stoneStencil.height!==h;
  if(resized){stoneStencil.width=w;stoneStencil.height=h;}
  let full=stoneDirtyAll||resized||!stoneDirtyCells.size||stoneDirtyCells.size>1;
  let left=0,top=0,right=w,bottom=h;
  // For a pipe at max width, stroke radius <= (20+12)/2 viewBox
  // units, with collars <= 18 units. A quarter of a tile plus four
  // CSS pixels conservatively covers all masks and antialiasing.
  let margin=4;
  for(const box of boxes)if(box)margin=Math.max(margin,Math.max(box.tile.w,box.tile.h,box.w,box.h)*.25+4);
  if(!full){
   left=w;top=h;right=0;bottom=0;
   // End the clip in the gap around complete tiles, never through an
   // antialiased pipe. One neighbouring row/column covers every possible
   // overlapping stroke from the changed silhouette.
   const n=Math.sqrt(boxes.length);
   for(const i of stoneDirtyCells){
    const row=Math.floor(i/n),col=i%n;
    for(let y=Math.max(0,row-1);y<=Math.min(n-1,row+1);y++)
     for(let x=Math.max(0,col-1);x<=Math.min(n-1,col+1);x++){
      const t=boxes[y*n+x]?.tile;if(!t)continue;
      left=Math.min(left,Math.floor(t.x*stoneScale));top=Math.min(top,Math.floor(t.y*stoneScale));
      right=Math.max(right,Math.ceil((t.x+t.w)*stoneScale));bottom=Math.max(bottom,Math.ceil((t.y+t.h)*stoneScale));
     }
   }
   left=Math.max(0,left);top=Math.max(0,top);right=Math.min(w,right);bottom=Math.min(h,bottom);
   if(right<=left||bottom<=top||(right-left)*(bottom-top)>w*h*.70){full=true;left=0;top=0;right=w;bottom=h;}
  }
  // Rasterize the affected complete silhouettes in an unclipped canvas
  // of the same dimensions. Clipping a stroked Path2D can change Skia's
  // antialias coverage even away from the clip edge. Copy the exact pixel
  // rectangle afterwards instead of clipping the rasterizer.
  if(!full){
   if(!stoneScratch){stoneScratch=document.createElement('canvas');stoneScratchContext=stoneScratch.getContext('2d');}
   if(!stoneScratchContext)full=true;
   else if(stoneScratch.width!==w||stoneScratch.height!==h){stoneScratch.width=w;stoneScratch.height=h;}
  }
  const painter=full?stencilContext:stoneScratchContext;
  painter.save();
  painter.setTransform(1,0,0,1,0,0);
  painter.clearRect(0,0,w,h);
  painter.setTransform(stoneScale,0,0,stoneScale,0,0);
  const l=left/stoneScale,t=top/stoneScale,r=right/stoneScale,b=bottom/stoneScale;
  const intersects=(box,pad=0)=>full||!(box.x+box.w+pad<l||box.x-pad>r||box.y+box.h+pad<t||box.y-pad>b);
  painter.fillStyle='#fff';
  painter.globalCompositeOperation='source-over';
  const inset=2.3;
  for(const box of boxes){
   const t=box.tile;if(!intersects(t))continue;
   painter.beginPath();painter.roundRect(t.x+inset,t.y+inset,t.w-2*inset,t.h-2*inset,3);
   painter.fill();
  }
  painter.globalCompositeOperation='destination-out';
  painter.strokeStyle='#fff';painter.lineJoin='round';painter.lineCap='round';
  for(const box of boxes){
   if(!box.shell||!intersects(box,margin))continue;
   painter.save();painter.translate(box.x,box.y);painter.scale(box.w/100,box.h/100);
   const tube=channelWidth();
   painter.lineWidth=tube+12;
   if(!stonePaths.has(box.shell))stonePaths.set(box.shell,new Path2D(box.shell));
   painter.stroke(stonePaths.get(box.shell));
   if(!elbowFirstPort[box.mask]&&box.mask!==5&&box.mask!==10){
    painter.beginPath();painter.arc(50,50,tube/2+7.5,0,2*Math.PI);painter.fill();
   }
   for(const [bit,x,y] of [[1,50,13],[2,87,50],[4,50,87],[8,13,50]]){
    if(!(box.mask&bit))continue;
    const across=(tube+16)/2,along=6.5,vertical=bit===1||bit===4;
    const rx=vertical?across:along,ry=vertical?along:across;
    painter.fillRect(x-rx,y-ry,rx*2,ry*2);
   }
   painter.restore();
  }
  painter.restore();
  if(!full){
   const target=stencilContext;
   target.save();target.setTransform(1,0,0,1,0,0);target.globalCompositeOperation='source-over';target.globalAlpha=1;
   target.clearRect(left,top,right-left,bottom-top);
   target.drawImage(stoneScratch,left,top,right-left,bottom-top,left,top,right-left,bottom-top);
   target.restore();
  }
  stoneDirtyAll=false;stoneDirtyCells.clear();
 }

 function stoneBrush(color){
  if(stoneBrushes.has(color))return stoneBrushes.get(color);
  const surface=document.createElement('canvas');surface.width=64;surface.height=64;
  const painter=surface.getContext('2d');
  if(!painter)return null;
  const beam=painter.createRadialGradient(32,32,2,32,32,32);
  for(const [at,alpha] of [[0,.34],[.26,.29],[.52,.18],[.77,.06],[1,0]])beam.addColorStop(at,rgba(color,alpha));
  painter.fillStyle=beam;painter.fillRect(0,0,64,64);
  stoneBrushes.set(color,surface);
  return surface;
 }
 function drawStoneReflections(profiles,color){
  if(low||!stoneContext||!stencilContext||!showLayer('wave')||!profiles.size)return;
  const colorOnStone=theme==='gold'||theme==='fire'?'#ffa338':color;
  const brush=stoneBrush(colorOnStone);
  if(!brush)return;
  const limit=values.length>=49?1:3;
  const stamps=effects.reflections;
  for(const {s,frontDistance} of profiles.values()){
   const travel=58*s.width/s.length,hot=frontDistance-travel*.46;
   if(hot<0||hot>1)continue;
   const center=dot(s,hot);
   const tangentA=dot(s,hot-.015),tangentB=dot(s,hot+.015);
   const angle=Math.atan2(tangentB[1]-tangentA[1],tangentB[0]-tangentA[0]);
   // Small boards get a directional reflection following the current pipe.
   // Dense boards keep the cheaper single round stamp.
   const radius=(limit===1?37:45)*s.width;
   stamps.push({id:s.id,center,radius,angle,crossRadius:(limit===1?37:35)*s.width});
   if(stamps.length>=limit)break;
  }
  if(!stamps.length)return;
  if(stoneStencilDirty){rebuildStoneStencil();stoneStencilDirty=false;}
  // Limit the mask and screen composite to the moving footprint. Dense boards
  // use at most one stamp, so the compositor touches only a small stone area.
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const {center:[x,y],radius} of stamps){minX=Math.min(minX,x-radius);minY=Math.min(minY,y-radius);maxX=Math.max(maxX,x+radius);maxY=Math.max(maxY,y+radius);}
  const left=Math.max(0,Math.floor(minX*stoneScale)),top=Math.max(0,Math.floor(minY*stoneScale));
  const right=Math.min(stoneStencil.width,Math.ceil(maxX*stoneScale)),bottom=Math.min(stoneStencil.height,Math.ceil(maxY*stoneScale));
  const width=right-left,height=bottom-top;
  if(width<=0||height<=0)return;
  // A dense board illuminates a small patch. Composite only that patch,
  // retaining a small reusable scratch surface across animation frames.
  if(stoneLight.width<width)stoneLight.width=width;
  if(stoneLight.height<height)stoneLight.height=height;
  const painter=stoneContext;
  painter.setTransform(1,0,0,1,0,0);
  painter.globalCompositeOperation='source-over';
  painter.clearRect(0,0,width,height);
  for(const {center:[x,y],radius,crossRadius,angle}of stamps){
   painter.save();
   painter.translate(x*stoneScale-left,y*stoneScale-top);
   if(crossRadius!==radius)painter.rotate(angle);
   painter.drawImage(brush,-radius*stoneScale,-crossRadius*stoneScale,radius*2*stoneScale,crossRadius*2*stoneScale);
   painter.restore();
  }
  painter.globalCompositeOperation='destination-in';
  painter.drawImage(stoneStencil,left,top,width,height,0,0,width,height);
  ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='screen';
  ctx.drawImage(stoneLight,0,0,width,height,left/stoneScale,top/stoneScale,width/stoneScale,height/stoneScale);
  ctx.restore();
 }

 function drawCrest(s,frontDistance,color,core){
  const travel=58*s.width/s.length;
  const from=Math.max(0,frontDistance-travel),to=Math.min(1,frontDistance);
  if(to<=from)return [];
  const count=low?5:10,points=Array.from({length:count+1},(_,i)=>dot(s,from+(to-from)*i/count));
  const white=whites[theme]||whites.gold;
  if(!showLayer('wave'))return points;
  const width=channelWidth()*s.width;
  const progress=t=>1-(frontDistance-(from+(to-from)*t))/travel;
  const envelope=t=>{
   const p=Math.max(0,Math.min(1,t));
   return p<.76?(p/.76)**.72:((1-p)/.24)**.45;
  };
  if(low){
   ctx.save();ctx.globalAlpha=1;
   ctx.fillStyle=white;
   ctx.fill(buildRibbon(points,t=>width*.48*envelope(progress(t))));
   ctx.restore();effects.layers.wave++;
   return points;
  }
  const gradient=ctx.createLinearGradient(...points[0],...points.at(-1));
  for(let band=0;band<=8;band++){
   const t=band/8,phase=progress(t);
   const tone=phase<.5?color:phase<.74?core:white;
   gradient.addColorStop(t,rgba(tone,Math.min(1,envelope(phase)*1.22)));
  }
  ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  ctx.fillStyle=gradient;
  ctx.fill(buildRibbon(points,t=>width*.48*envelope(progress(t))));
  ctx.restore();
  effects.layers.wave++;
  return points;
 }

 // Layer 3: a narrow annular ridge with soft shoulders and a transparent
 // centre. The SVG elbow's half-length point anchors the outgoing rings.
 function ringBrush(color){
  if(haloSprites.has(color))return haloSprites.get(color);
  const brush=document.createElement('canvas');brush.width=brush.height=96;
  const painter=brush.getContext('2d');if(!painter)return null;
  const gradient=painter.createRadialGradient(48,48,0,48,48,47);
  const shoulder=theme==='gold'||theme==='fire'?'#ff8e22':color,crest=theme==='gold'||theme==='fire'?'#ffbe66':color;
  for(const [at,tone,alpha]of [[0,color,0],[.53,color,0],[.63,shoulder,.06],
   [.71,shoulder,.25],[.752,crest,.94],[.795,crest,.94],[.835,shoulder,.41],[.92,shoulder,.08],[1,color,0]]){
   gradient.addColorStop(at,rgba(tone,alpha));
  }
  painter.fillStyle=gradient;painter.fillRect(0,0,96,96);
  haloSprites.set(color,brush);return brush;
 }
 function drawRing({cell,id,center,width,phase},color){
  const dense=low||values.length>=49;
  if(phase<=0||phase>=1||effects.rings.length>=(dense?8:16))return;
  const brush=ringBrush(color);
  if(!brush)return;
  const spread=1-(1-phase)**2,extent=(dense?14+15*spread:16+22*spread)*width;
  const strength=Math.min(1,phase/.13)*(1-phase)**.55;
  if(showLayer('rings')){
   ctx.save();
   ctx.globalAlpha=strength;
   ctx.drawImage(brush,center[0]-extent,center[1]-extent,extent*2,extent*2);
   const echoPhase=(phase-.17)/.83;
   if(!dense&&echoPhase>0){
    const echo=(13+19*(1-(1-echoPhase)**2))*width;
    ctx.globalAlpha=.62*Math.min(1,echoPhase/.13)*(1-echoPhase)**.63;
    ctx.drawImage(brush,center[0]-echo,center[1]-echo,echo*2,echo*2);
   }
   ctx.restore();effects.layers.rings++;
  }
  effects.rings.push({id,cell,kind:'bend',center,radius:extent*.78,phase,profile:'annular-ridge',haloOuterRadius:extent});
 }

 // Layer 4: prepaint the stationary connected network when layout or masks
 // change. During motion this pass is a single blit, plus finite disconnections.
 // After a move, paint the new steady network straight onto the visible canvas.
 // Bake it only if another animation frame actually reuses the same network.
 let settledEdges=[],settledStyle='',steadyReady=false,steadyPainted=false;
 function rebuildSettled(color,core){
  const style=[color,core,staticOnly(),pixelScale,canvas.width,canvas.height].join('|');
  if(style===settledStyle&&settledEdges.length===segments.length&&
     segments.every((s,i)=>s===settledEdges[i]))return false;
  settledStyle=style;settledEdges=segments;steadyReady=false;steadyPainted=false;
  return true;
 }
 function paintSettled(target){
  const [color,core]=palettes[theme]||palettes.gold,width=channelWidth(),strong=low||staticOnly();
  target.lineJoin='round';target.lineCap='butt';
  for(const s of segments){
   trace(s.points,target);
   const w=width*s.width;
   // Reuse one path for the overlaid colour bands.
   const band=(ink,thickness,alpha)=>{target.strokeStyle=ink;target.lineWidth=w*thickness;target.globalAlpha=alpha;target.stroke();};
   if(theme==='ruby')band(color,1.38,.23);
   band(color,.96,theme==='ruby'?.92:strong?.62:.36);
   band(core,.61,theme==='ruby'?.88:strong?.74:.36);
   if(strong||theme==='ruby')band(whites[theme]||whites.gold,theme==='ruby'?.23:.34,theme==='ruby'?.95:.55);
  }
 }
 function drawSettled(now,color,flat){
  if(!showLayer('settled'))return;
  if(!steadyPainted||!steadyContext){
   paintSettled(ctx);steadyPainted=true;
  }else{
   if(!steadyReady){
    if(steady.width!==canvas.width||steady.height!==canvas.height){
     steady.width=canvas.width;steady.height=canvas.height;
    }
    steadyContext.setTransform(pixelScale,0,0,pixelScale,0,0);
    steadyContext.clearRect(0,0,steady.width/pixelScale,steady.height/pixelScale);
    paintSettled(steadyContext);steadyReady=true;
   }
   ctx.globalAlpha=1;
   ctx.drawImage(steady,0,0,steady.width/pixelScale,steady.height/pixelScale);
  }
  ctx.lineCap='round';ctx.globalAlpha=1;
  effects.layers.settled=segments.length;
  if(!flat)for(const f of fading)stroke(f.points,color,channelWidth()*.8*f.width,.35*(1-(now-f.start)/240));
 }
 function render(now){
  frame=0;if(!enabled()||blocked()||!rect){stop();return;}
  const start=performance.now(),flat=staticOnly();let moving=false;
  effects=emptyEffects();ctx.clearRect(0,0,rect.width,rect.height);ctx.lineCap='round';ctx.lineJoin='round';
  const [color,core]=palettes[theme]||palettes.gold;
  fading=flat?[]:fading.filter(f=>now-f.start<240);
  drawSettled(now,color,flat);
  if(fading.length)moving=true;
  const profiles=new Map(),rings=[];
  bursts=flat?[]:bursts.filter(b=>now-b.start<NORMAL_MS&&b.seedIds.some(id=>edgeIds.has(id)));
  const active=flat?[]:wave?[wave]:bursts;
  for(const event of active){
   const age=now-event.start;
   if(age<0||age>=NORMAL_MS)continue;
   moving=true;
   const plan=event.plan;
   if(!plan)continue;
   const distance=Math.min(1,age/TRAVEL_MS)*plan.distance,finish=Math.min(1,(NORMAL_MS-age)/500),tips=[];
   for(const {s,offset}of plan.entries){
    const frontDistance=(age/TRAVEL_MS*plan.distance-offset)/s.length;
    const head=Math.min(1,Math.max(0,frontDistance));
    if(head<=0)continue;
    const reachedAt=(offset+s.length)/plan.distance*TRAVEL_MS;
    const strength=Math.max(.63,1-Math.max(0,age-reachedAt-120)/2600)*finish;
    const old=profiles.get(s.id);
    if(!old||strength>old.strength)profiles.set(s.id,{s,head,frontDistance,strength,winning:!!wave});
    if(head<1)tips.push({id:s.id,tip:dot(s,head),head});
   }
   for(const bend of plan.bends){
    const phase=(age-bend.arrival/plan.distance*TRAVEL_MS)/690;
    if(phase>0&&phase<1)rings.push({cell:bend.cell,id:bend.id,center:bend.center,width:bend.width,phase});
   }
   effects.fronts.push({id:event.id||'completion',distance,progress:Math.min(1,age/TRAVEL_MS),tips,winning:!!wave});
  }
  drawStoneReflections(profiles,color);
  rings.sort((a,b)=>Math.abs(a.phase-.32)-Math.abs(b.phase-.32));
  const seen=new Set();
  for(const ring of rings){
   if(ring.phase<=0||ring.phase>=1||seen.has(ring.cell))continue;
   seen.add(ring.cell);drawRing(ring,color);
  }
  ctx.save();
  if(low)ctx.lineCap='butt';
  for(const [id,profile]of profiles){
   const {s,head,strength,winning,frontDistance}=profile,width=channelWidth()*s.width,tail=head===1?s.points:portion(s,0,head);
   drawChannel(s,tail,head,strength);
   effects.waves.push({id,head,tip:head===1?s.points[s.points.length-1]:tail[tail.length-1],winning,tail,bright:[],channelWidth:width*.88,pipeInnerWidth:width,strength});
  }
  ctx.restore();
  let index=0;
  for(const {s,frontDistance} of profiles.values()){
   effects.waves[index++].bright=drawCrest(s,frontDistance,color,core);
  }
  ctx.globalAlpha=1;
  if(wave&&(flat||now>=wave.start+wave.duration)){wave=null;bursts=[];document.body.classList.remove('kdFlowCelebrating');}
  stats.frames++;stats.paintMs.push(performance.now()-start);if(stats.paintMs.length>240)stats.paintMs.shift();if(moving)schedule();
 }

 // render() checks blocking once on a drawing tick. Polling modal DOM on
 // every intermediate RAF while waiting for the profile interval is redundant.
 function schedule(){if(frame||!enabled())return;const interval=low?68:net.ports.length>=49?50:33;frame=requestAnimationFrame(now=>{if(now-lastFrame<interval){frame=0;schedule();return;}lastFrame=now;render(now);});}
 function update(host,masks,changedCells){if(host!==board)return;
  if(Array.isArray(changedCells)){for(const i of changedCells)dirtyCells.add(i);}else fullGeometry=true;
  const learning=window.kdConnectionSnapshot?.(),state=window.kdGetLearningState?.();if(!learning||!state)return;const oldValues=values.slice(),oldSegments=segments.slice();values=Array.from(masks||learning.before);const nextKey=[state.level,state.daily?.date||'',window.kdExtra?.layer||0,values.length].join('|'),now=performance.now(),changed=nextKey!==key||state.moves===0&&lastMoves>0&&(state.undos||0)<=lastUndos;lastMoves=state.moves;lastUndos=state.undos||0;
  if(changed){fullGeometry=true;key=nextKey;joined.clear();wave=null;lastRun='';fading=[];bursts=[];}
  const next=kdConnectionModel.graph(values,learning.n,learning.flags.fog);edgeIds=new Set(next.edges.map(e=>e.id));if(!changed&&!staticOnly())for(const old of oldSegments)if(!edgeIds.has(old.id))for(const [cell,bit] of [[old.a,old.bit],[old.b,old.opp]])if(values[cell]===oldValues[cell]&&!learning.flags.fog[cell]&&boxes[cell])fading.push({points:line(cell,arm(values[cell],bit)),width:old.width,start:now});const newIds=changed?[]:next.edges.filter(e=>!joined.has(e.id)).map(e=>e.id);if(newIds.length&&!staticOnly()&&enabled()){bursts.push({id:++burstId,start:null,seedIds:newIds});bursts=bursts.slice(-3);}for(const e of next.edges)if(!joined.has(e.id))joined.set(e.id,changed?-1e9:now);for(const id of joined.keys())if(!edgeIds.has(id))joined.delete(id);net=next;theme=document.documentElement.dataset.kdTheme||'gold';revision++;stats.updates++;
  if(!enabled()||blocked()){stop();return;}
  // Completion is reported by the existing engine/reward flow, not inferred from lit ports.
  if(!state.locked&&lastRun){lastRun='';wave=null;if(document.body.classList.contains('kdFlowCelebrating'))document.body.classList.remove('kdFlowCelebrating');}const run=state.locked&&window.kdLastWin?.id;if(run&&run!==lastRun){lastRun=run;const duration=staticOnly()?0:WIN_MS;wave={start:null,duration};document.body.classList.add('kdFlowCelebrating');}
  cancelAnimationFrame(frame);frame=requestAnimationFrame(time=>{frame=0;if(!enabled()||blocked()){stop();return;}if(!geometry())return;refreshSegments();if(fullGeometry){stoneDirtyAll=true;stoneStencilDirty=true;}const networkChanged=rebuildSettled(...(palettes[theme]||palettes.gold));fullGeometry=false;dirtyCells.clear();
   for(const event of wave?[wave]:bursts){
    if(networkChanged||!event.plan)event.plan=event===wave?planEnergy([],true):planEnergy(event.seedIds);
    if(event.start===null)event.start=performance.now();
    if(event===wave)prepareCompletionTextures(event);
   }
   time=Math.max(time,performance.now());
   if(!canvas.isConnected)document.body.appendChild(canvas);
   else if(!networkChanged&&!wave&&!bursts.length&&!fading.length&&steadyPainted)return;
   render(time);});
 }
 // A broken link never emits new energy. Its unchanged neighbour's real pipe fades for
 // 240 ms; rotated-away arms vanish immediately, so no stale line crosses the stone.
 function sync(){if(!enabled()||blocked()){stop();return;}update(board,values.length?values:undefined);}
 window.kdPipeFlow={afterRender:update,state:()=>({enabled:enabled(),static:staticOnly(),profile:staticOnly()?'still':low?'lightweight':'full',theme,revision,key,edges:net.edges.map(e=>({...e})),ports:net.ports.slice(),ranks:net.ranks.slice(),wave:wave?{start:wave.start,duration:wave.duration}:null,fading:fading.length,canvas:canvas.isConnected,rect:rect?{...rect}:null,segments:segments.map(s=>({id:s.id,points:s.points.map(p=>p.slice())})),previewLayer,stats:{...stats,textureCount:channelTextures.size,paintMs:stats.paintMs.slice(),haloBrushes:haloSprites.size,haloBrushBytes:haloSprites.size*96*96*4},renderer:'canvas2d-four-passes',style:'energy-reference-3-poco',timings:{joinMs:NORMAL_MS,travelMs:TRAVEL_MS,completionMaxMs:WIN_MS,fadeMs:240},effects:JSON.parse(JSON.stringify(effects)),phoneVerified:false})};
 if(previewAllowed)window.kdPipeFlow.showLayer=name=>{
  if(name!=='all'&&!layerNames.includes(name))throw new RangeError('Unknown energy layer');
  previewLayer=name;
  if(rect&&canvas.isConnected){cancelAnimationFrame(frame);render(performance.now());}
 };
 try{window.KaraNative?.setTapLightEnabled?.(false);window.KaraNative?.cancelTapLight?.(0);}catch(_){}
 new MutationObserver(sync).observe(game,{attributes:true,attributeFilter:['hidden','class']});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});new MutationObserver(()=>{update(board);}).observe(document.documentElement,{attributes:true,attributeFilter:['data-kd-theme']});
 new MutationObserver(records=>{
  // The canvas itself is now a body child. Its mount/unmount is not a game layout change.
  if(records.some(record=>[...record.addedNodes,...record.removedNodes].some(node=>node!==canvas)))sync();
 }).observe(document.body,{childList:true});reduce.addEventListener('change',sync);slowDisplay.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('resize',sync);window.addEventListener('scroll',sync,{passive:true});const resize=new ResizeObserver(sync);for(const el of [board,game.querySelector('main'),game.querySelector('.instructions'),game.querySelector('.kdTop')])if(el)resize.observe(el);sync();
})();
