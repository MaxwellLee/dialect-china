import {templates} from './game-data_20261106_V0.7.js';
const NS='http://www.w3.org/2000/svg';
// Same simple regional projection as the first prototype; decorative relief is not elevation data.
export const project=([lng,lat])=>[(lng-73)*14,(54-lat)*17];
const fmt=p=>p.map(n=>n.toFixed(2)).join(' ');
function polygonPath(rings){return rings.map(r=>r.map((p,i)=>`${i?'L':'M'}${fmt(project(p))}`).join('')+'Z').join('');}
function geometryPath(g){return g.type==='MultiPolygon'?g.coordinates.map(polygonPath).join(''):g.type==='Polygon'?polygonPath(g.coordinates):'';}
function linePath(points){return points.map((p,i)=>`${i?'L':'M'}${fmt(project(p))}`).join('');}
function curve(points){const p=points.map(project);return `M${fmt(p[0])}`+p.slice(1).map((v,i)=>{const prev=p[i],next=p[i+2]||v,before=p[i-1]||prev;return `C${fmt([prev[0]+(v[0]-before[0])/6,prev[1]+(v[1]-before[1])/6])} ${fmt([v[0]-(next[0]-prev[0])/6,v[1]-(next[1]-prev[1])/6])} ${fmt(v)}`;}).join('');}
const palette=['#e9dba8','#d5d9b4','#d7d1c1','#bad2c0','#d9d8bb','#c8d7ce','#e8d0b8','#d3cee0'];
const feet={'harbin-male':{x:.4586,bottom:.9931},'guilin-female':{x:.4814,bottom:.9766},'jingzhou-male':{x:.4458,bottom:.9890}};

function relief(){
 let seed=5731;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const ridge=(a,b,count,size)=>Array.from({length:count},(_,i)=>{const t=i/(count-1),lng=a[0]+(b[0]-a[0])*t+(random()-.5)*1.1,lat=a[1]+(b[1]-a[1])*t+(random()-.5)*1.3,[x,y]=project([lng,lat]),s=size*(.7+random()*.6);return `<use href="#mountain" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"/>`;}).join('');
 const mountains=[[[74,42],[90,43],24,.9],[[79,36],[94,36],28,.9],[[79,30.5],[96,28.4],33,1.15],[[95,39],[103,36],18,.75],[[97.4,33],[101,26.2],23,1],[[104,33.8],[112,33.5],17,.55],[[116.4,41.2],[121,47.8],17,.55],[[126,41.5],[131,45.8],13,.5]].map(a=>ridge(...a)).join('');
 const hills=Array.from({length:95},()=>{const [x,y]=project([104+random()*16,23+random()*9]);return `<use href="#hill" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(.6+random()*.6).toFixed(2)})"/>`;}).join('');
 const plateau=Array.from({length:22},(_,i)=>`<path d="M${40+i*8} ${290+i*4} Q${150+i*4} ${200+i*6} ${330+i*6} ${290+i*7} T${555-i*3} ${370+i*5}"/>`).join('');
 const dunes=Array.from({length:25},(_,i)=>`<path d="M${50+(i%8)*24} ${198+Math.floor(i/8)*17} q12 -9 29 -1 m-24 3 q14 -6 27 -1"/>`).join('');
 const rivers=[
  [[91.3,33.2],[94.9,33.8],[96.5,32.6],[97.2,29.5],[99.6,27.8],[100.3,26.9],[101.9,26.5],[103.6,28.7],[106.5,29.5],[108.6,30.8],[111.2,30.7],[113.5,29.7],[114.4,30.6],[116.2,29.8],[118.4,31.2],[121.7,31.7]],
  [[96,35.4],[98.3,34.1],[100.6,34],[102,33.4],[103,35],[103.8,36.1],[105.8,37.5],[106.7,39.4],[108.4,40.8],[110.7,40.5],[110.7,37],[110.2,34.6],[113.8,34.9],[116,36.1],[118.4,37.8]],
  [[103.6,25.5],[106.4,24.8],[108.3,23.8],[111,23.4],[112.7,23.1],[113.4,22.8]],
  [[111.9,25.6],[112.4,27.5],[112.8,29.3],[113.2,29.6]],
  [[114.7,25.8],[115.5,27.6],[116.1,29.1],[116.3,29.9]]
 ];
 const riverMarkup=rivers.map((r,i)=>`<path class="river-edge" d="${curve(r)}" stroke-width="${i<2?4.7:3.1}"/><path class="river" d="${curve(r)}" stroke-width="${i<2?2.5:1.5}"/>`).join('');
 const lakes=[[100.1,36.9,9,6],[112.8,29.3,4,7],[116.2,29.1,4,8],[120.2,31.2,4,5]].map(([lng,lat,rx,ry])=>{const [x,y]=project([lng,lat]);return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#91bec0" stroke="#e5f0dc" stroke-width="1"/>`;}).join('');
 const plateauShape=polygonPath([[[77,30],[81,36],[91,37],[99,33],[98,27],[87,28]]]);
 const desertShape=polygonPath([[[77,38],[80,41],[89,41],[92,38],[87,36.8],[81,37]]]);
 return `<g class="relief" clip-path="url(#china-clip)"><path d="${plateauShape}" fill="#a9bda2" opacity=".35"/><path d="${desertShape}" fill="#dfc99d" opacity=".52"/><g class="contours">${plateau}</g><g class="dunes">${dunes}</g><g class="mountain-ranges">${mountains}</g><g class="hills">${hills}</g><g class="rivers">${riverMarkup}${lakes}</g><rect x="0" y="0" width="950" height="1000" fill="url(#print-dots)" opacity=".22"/></g>`;
}

export async function createMap({stage,container,markerLayer,cities,onSelect}){
 const [world,china]=await Promise.all(['./assets/world-land.json','./assets/china.json'].map(async url=>{const r=await fetch(url);if(!r.ok)throw new Error('地图资源未加载');return r.json();}));
 if(!Array.isArray(world.features)||!Array.isArray(china.features))throw new Error('地图数据格式错误');
 const paths=china.features.map(f=>geometryPath(f.geometry)).filter(Boolean);
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');svg.classList.add('atlas-map');
 svg.innerHTML=`<defs>
  <clipPath id="china-clip" clipPathUnits="userSpaceOnUse"><path d="${paths.join('')}"/></clipPath>
  <pattern id="print-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#717e68"/></pattern>
  <linearGradient id="land-wash" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff8d5" stop-opacity=".25"/><stop offset=".5" stop-color="#f3eddb" stop-opacity="0"/><stop offset="1" stop-color="#6b9d84" stop-opacity=".13"/></linearGradient>
  <g id="mountain"><path d="M-17 6 -5-15 2-7 8-23 24 7Z" fill="#c6cbb4"/><path d="m-5-15 4 21 6-7 3-22 16 30H-1Z" fill="#93a68e" opacity=".68"/><path d="m-9-8 4-7 3 9 4-1 6-16 5 10-5-3-4 8-3-1-2 4-4-5Z" fill="#f2e9d2"/><path d="m-17 6 12-21 7 8 6-16L24 7m-16-30-3 22m-10-14 4 21" stroke="#667a6c" stroke-opacity=".5" stroke-width=".7" fill="none"/></g>
  <g id="hill"><path d="M-11 3Q-1-10 10 3" fill="#a6bda4" fill-opacity=".45" stroke="#778f79" stroke-opacity=".48" stroke-width=".7"/><path d="M-7 5Q4-6 15 5" fill="none" stroke="#81977d" stroke-opacity=".25" stroke-width=".7"/></g>
 </defs><g id="map-scene"><g class="foreign-land">${world.features.map(f=>`<path d="${geometryPath(f.geometry)}"/>`).join('')}</g>
 <g class="china-base">${paths.map(d=>`<path d="${d}"/>`).join('')}</g>
 <g class="provinces">${paths.map((d,i)=>`<path class="province" d="${d}" fill="${palette[(i*3)%palette.length]}"/>`).join('')}</g>
 <g clip-path="url(#china-clip)"><rect x="0" y="0" width="950" height="1100" fill="url(#land-wash)"/></g>${relief()}
 <g class="province-edges">${paths.map(d=>`<path d="${d}"/>`).join('')}</g></g>`;
 container.append(svg);const scene=svg.querySelector('#map-scene');
 const markers=cities.flatMap(c=>['male','female'].map(gender=>{
  const template=templates[`${c.id}-${gender}`],cal=feet[`${c.id}-${gender}`]||{x:.5,bottom:.98};
  const button=document.createElement('button');button.className='city-marker';button.dataset.city=c.id;button.dataset.gender=gender;button.setAttribute('aria-label',`${c.name}${gender==='male'?'男版':'女版'}，点击听原声`);
  const sprite=document.createElement('span');sprite.className='marker-person sprite';sprite.style.backgroundImage=`url(${template.image})`;sprite.style.transformOrigin=`${cal.x*100}% ${cal.bottom*100}%`;sprite.setAttribute('aria-hidden','true');button.append(sprite);
  button.addEventListener('pointerdown',e=>e.stopPropagation());button.onclick=e=>{e.stopPropagation();onSelect(c.id,gender);};markerLayer.append(button);return {c,gender,template,cal,button,sprite,point:project([c.lng,c.lat])};
 }));
 let width=1,height=1,base=1,k=1,tx=0,ty=0;
 const fit=()=>Math.min((width-42)/910,(height-70)/660);
 function render(){
  scene.setAttribute('transform',`translate(${tx} ${ty}) scale(${base*k})`);stage.dataset.zoom=k.toFixed(3);
  for(const {gender,template,cal,button,sprite,point:[x,y]}of markers){
   const h=(width<600?64:94)*Math.min(1.4,Math.pow(k,.22)),offset=gender==='male'?-1:1;
   const px=tx+x*base*k+offset*h*.2,py=ty+y*base*k+offset*3, w=h*template.ratio,bw=Math.max(44,w*.60);
   button.style.left=`${px}px`;button.style.top=`${py}px`;button.style.width=`${bw}px`;button.style.height=`${h*cal.bottom}px`;button.dataset.anchorX=px.toFixed(3);button.dataset.anchorY=py.toFixed(3);
   sprite.style.width=`${w}px`;sprite.style.height=`${h}px`;sprite.style.left=`${bw/2-cal.x*w}px`;button.style.zIndex=String(100+Math.round(py));button.hidden=px<-50||px>width+50||py<-20||py>height+h;
  }
 }
 function home(){k=1;base=fit();tx=(width-880*base)/2;ty=(height-640*base)/2+15;render();}
 function resize(){const first=width===1,oldWidth=width,oldHeight=height,oldBase=base;const cx=(oldWidth/2-tx)/(oldBase*k),cy=(oldHeight/2-ty)/(oldBase*k);width=stage.clientWidth;height=stage.clientHeight;svg.setAttribute('viewBox',`0 0 ${width} ${height}`);base=fit();if(first||k===1)home();else{tx=width/2-cx*base*k;ty=height/2-cy*base*k;render();}}
 function zoom(factor,x=width/2,y=height/2){const next=Math.max(.7,Math.min(5,k*factor)),ratio=next/k;tx=x-(x-tx)*ratio;ty=y-(y-ty)*ratio;k=next;render();}
 function focus(lng,lat){const [x,y]=project([lng,lat]);k=Math.max(k,1.25);tx=width*.5-x*base*k;ty=height*.56-y*base*k;render();}
 stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0012),e.clientX-r.left,e.clientY-r.top);},{passive:false});
 const pointers=new Map();let gesture=null;
 function captureGesture(){const p=[...pointers.values()];if(!p.length){gesture=null;return;}const mid=p.length===1?p[0]:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};gesture={x:mid.x,y:mid.y,tx,ty,k,distance:p.length===2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0};}
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;stage.setPointerCapture(e.pointerId);const r=stage.getBoundingClientRect();pointers.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});captureGesture();stage.classList.add('dragging');});
 stage.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||!gesture)return;const r=stage.getBoundingClientRect();pointers.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});const p=[...pointers.values()],mid=p.length===1?p[0]:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};if(p.length===2&&gesture.distance){k=Math.max(.7,Math.min(5,gesture.k*Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)/gesture.distance));const ratio=k/gesture.k;tx=mid.x-(gesture.x-gesture.tx)*ratio;ty=mid.y-(gesture.y-gesture.ty)*ratio;}else{tx=gesture.tx+mid.x-gesture.x;ty=gesture.ty+mid.y-gesture.y;}render();});
 const end=e=>{pointers.delete(e.pointerId);captureGesture();if(!pointers.size)stage.classList.remove('dragging');};stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);stage.addEventListener('lostpointercapture',end);
 stage.addEventListener('keydown',e=>{if(e.target!==stage)return;const moves={ArrowLeft:[55,0],ArrowRight:[-55,0],ArrowUp:[0,55],ArrowDown:[0,-55]};if(moves[e.key]){e.preventDefault();tx+=moves[e.key][0];ty+=moves[e.key][1];render();}else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.22);}else if(e.key==='-'){e.preventDefault();zoom(1/1.22);}else if(e.key==='Home'){e.preventDefault();home();}});
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();return {home,zoom,focus,getView(){return {k,cx:(width/2-tx)/(base*k),cy:(height/2-ty)/(base*k)};},setView(v){if(!v)return;k=v.k;tx=width/2-v.cx*base*k;ty=height/2-v.cy*base*k;render();},dispose(){observer.disconnect();svg.remove();markers.forEach(m=>m.button.remove());}};
}
