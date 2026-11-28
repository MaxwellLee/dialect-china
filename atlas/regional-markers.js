import {regionalAudio} from './voice-filters.js';
// Portraits share a geographic anchor with the map. Their ordering only affects overlap.
export function regionMarkers(layer,cities,project,onSelect){
 const stage=layer.parentElement,points=[],fragment=document.createDocumentFragment();
 const members=new Map(),cells=new Map(),cellSize=48;
 let activeId='',activeGender='',selectedPoint=null,hovered=null,rect=null;
 let latest=null,frame=0;
 const cellKey=(col,row)=>col+','+row;
 function indexPoint(p){
  const left=Math.floor((p.hitX-p.h*.29)/cellSize),right=Math.floor((p.hitX+p.h*.29)/cellSize);
  const top=Math.floor((p.y-p.h)/cellSize),bottom=Math.floor((p.y+2)/cellSize);
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
   const key=cellKey(col,row);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(p);
  }
 }

 const sexTitle={male:'男向导',female:'女向导'};
 for(const city of cities){
  const anchor=project([city.lng,city.lat]);
  for(const sex of ['male','female']){
   const button=document.createElement('button');button.type='button';button.className='city-marker map-guide';
   button.dataset.city=city.id;button.dataset.gender=sex;
   const hasVoice=city.samples?.some(r=>r.guideEligible&&r.voice===sex);
   const title=city.name+' · '+(hasVoice?sexTitle[sex]:city.samples?.some(regionalAudio)?'地区原声':sexTitle[sex]+' · 原声待补');
   button.setAttribute('aria-label',title+(hasVoice?'，播放本类下一段':''));
   const image=document.createElement('img');image.className='marker-person';image.alt='';image.draggable=false;
   const label=document.createElement('span');label.className='guide-label';label.textContent=title;
   const guide=city.guide?.[sex],url=guide?.thumb||guide?.image;
   if(url)image.src=url;
   button.append(image,label);fragment.append(button);
   const foot=project(city.mapAnchor?.[sex]||[city.lng,city.lat]);
   const p={city,sex,anchor,foot,button,x:0,y:0,h:0,visible:false};
   button.onclick=e=>{
    const target=e.detail?pick(e.clientX,e.clientY)||p:p;
    onSelect(target.city.id,target.sex);
   };
   points.push(p);members.set(city.id+'|'+sex,p);
  }
 }
 layer.replaceChildren(fragment);
 function highlight(p){
  if(p===hovered)return;
  hovered?.button.classList.remove('is-hovered');hovered=p;
  hovered?.button.classList.add('is-hovered');
 }
 function pick(clientX,clientY){
  if(!rect)rect=stage.getBoundingClientRect();
  const mx=clientX-rect.left,my=clientY-rect.top;
  let closest=null,best=Infinity;
  for(const p of cells.get(cellKey(Math.floor(mx/cellSize),Math.floor(my/cellSize)))||[]){
   const dx=mx-p.hitX,dy=my-(p.y-p.h*.48);
   if(Math.abs(dx)>p.h*.29||my<p.y-p.h||my>p.y+2)continue;
   const score=(dx*1.8)**2+dy**2;
   if(score<best){best=score;closest=p;}
  }
  if(!closest){
   const retained=[hovered,selectedPoint].find(p=>p?.visible&&Math.abs(mx-p.x)<p.h*.37&&my>=p.y-p.h*1.65&&my<=p.y);
   if(retained)closest=retained;
  }
  return closest;
 }
 function clearHover(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;latest=null;highlight(null);
 }
 function updateHover(){
  frame=0;if(latest)highlight(pick(latest.clientX,latest.clientY));
 }
 function resetBounds(){rect=null;}
 window.addEventListener('scroll',resetBounds,{capture:true,passive:true});
 stage.addEventListener('pointerenter',resetBounds);
 stage.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||e.buttons){clearHover();return;}
  latest=e;if(!frame)frame=requestAnimationFrame(updateHover);
 },{passive:true});
 stage.addEventListener('click',e=>{
  if(!e.detail||e.target.closest('.map-guide'))return;
  const p=pick(e.clientX,e.clientY);if(p)onSelect(p.city.id,p.sex);
 });
 stage.addEventListener('pointerleave',clearHover);
 stage.addEventListener('pointerdown',clearHover);
 function render(view){
  cells.clear();resetBounds();
  const {width,height,scale,tx,ty,k}=view,compact=width<560,overview=k<.9999;
  const h=Math.round((compact?28:42)*Math.min(1.5,Math.max(.76,k**.18)));
  layer.style.setProperty('--guide-height',h+'px');stage.dataset.viewMode=overview?'overview':'all';
  let visible=0;
  for(const p of points){
   const selected=p.city.id===activeId&&p.sex===activeGender;
   // Both soles stay on the prechecked land segment, even when zoomed far in.
   const vx=(p.foot[0]-p.anchor[0])*scale,vy=(p.foot[1]-p.anchor[1])*scale;
   const compression=Math.min(1,(compact?5:8)/(Math.hypot(vx,vy)||1));
   const x=tx+scale*p.anchor[0]+vx*compression,y=ty+scale*p.anchor[1]+vy*compression;
   const representative=p.city.mapAnchor?.representative&&p.sex===(p.city.id===activeId?activeGender:(p.city.guideGender||'male'));
   const allowed=p.city.matchingVoices;
   const show=(!allowed||allowed.has(p.sex))&&(!overview||allowed||representative||selected)&&x>=-16&&x<=width+16&&y>=0&&y<=height+h;
   const separation=Math.hypot(vx,vy)*compression;
   const lean=(p.sex==='male'?-1:1)*Math.max(0,Math.min(9,9-separation*1.25));
   const hitX=x+Math.sin((selected?0:lean)*Math.PI/180)*h*.48;
   Object.assign(p,{x,y,hitX,h,visible:show});p.button.style.setProperty('--lean',lean+'deg');p.button.dataset.hitX=String(hitX);p.button.hidden=!show;
   p.button.classList.toggle('active',selected);p.button.setAttribute('aria-pressed',String(selected));
   if(!show)continue;
   indexPoint(p);visible++;
   p.button.style.left=x+'px';p.button.style.top=y+'px';
   const depth=String(100+Math.round(y*2)+(p.sex==='female'?1:0));p.button.style.zIndex=depth;p.button.style.setProperty('--guide-depth',depth);
  }
  if(hovered&&!hovered.visible)highlight(null);
  stage.dataset.visibleGuides=visible;
 }
 return {render,select(id,sex){activeId=id;activeGender=sex;selectedPoint=members.get(id+'|'+sex);},dispose(){clearHover();window.removeEventListener('scroll',resetBounds,true);layer.replaceChildren();}};
}
