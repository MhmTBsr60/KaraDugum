/* Patch only changed cells; masks and gameplay decisions stay in the original game. */
(()=>{
 'use strict';
 const cache=new WeakMap();
 function render(board,tiles,signature,markup){
  let entry=cache.get(board);
  if(!entry||entry.nodes.length!==tiles.length||entry.nodes.some(node=>node.parentNode!==board)){
   board.innerHTML=tiles.map(markup).join('')+(window.kdThemeArt?.frame()||'');
   entry={nodes:[...board.querySelectorAll(':scope>.tile')],signatures:tiles.map((_,i)=>signature(i))};
   cache.set(board,entry);
   board.dataset.boardSize=String(Math.sqrt(tiles.length));
   window.kdObsidian?.afterRender(board,tiles,null);
   window.kdPipeFlow?.afterRender(board,tiles);
   return;
  }
  const changed=[];
  for(let i=0;i<tiles.length;i++){
   const before=entry.signatures[i],after=signature(i);
   if(before===after)continue;
   const node=entry.nodes[i];
   changed.push(i);
   entry.signatures[i]=after;
   // The engine's first signature field is the pipe mask. A change to any
   // subsequent field (fog, key, colour, seal, etc.) needs the full markup.
   const oldFields=before.indexOf('|'),newFields=after.indexOf('|');
   if(oldFields>=0&&newFields>=0&&before.slice(oldFields)===after.slice(newFields)
      &&window.kdThemeArt?.orientPipe(node,tiles[i]))continue;
   const holder=document.createElement('template');
   holder.innerHTML=markup(tiles[i],i);
   const fresh=holder.content.firstElementChild;
   for(const attr of fresh.attributes){
    if(attr.name!=='class'&&node.getAttribute(attr.name)!==attr.value)node.setAttribute(attr.name,attr.value);
   }
   node.classList.toggle('good',fresh.classList.contains('good'));
   node.replaceChildren(...fresh.childNodes);
  }
  window.kdObsidian?.afterRender(board,tiles,changed);
  window.kdPipeFlow?.afterRender(board,tiles,changed);
 }
 window.kdFastBoard={render};
})();
