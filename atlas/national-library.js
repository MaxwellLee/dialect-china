import {labels as categories,checks,voiceNames,matches,hasScope,inCategory,verifiedLanguage} from './voice-filters.js';
const collectionNames={'daily-fill':'乡音',handan:'乡音',minority:'民族语言原声','xinjiang-cities':'新疆城市采录',conversation:'自然对话语料',archive:'乡音苑',douyin:'抖音',localvoices:'乡音',cantonese:'Forvo'};
export let records=[];
const regions=new Map();
const coverage=new Map();
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const srcLink=(v,t)=>/^https?:\/\//.test(v||'')?'<a target="_blank" rel="noopener noreferrer" href="'+esc(v)+'">'+esc(t)+'</a>':'';
function caption(r){return [r.geoScope==='province'?'全疆补充 · 市县未核':null,r.user,r.dialect,[r.title,r.quoteExcerpt].includes(r.listen)?'':r.listen].filter(Boolean).join(' · ')}
const regionId=name=>'r-'+Array.from(name==='云县·忙怀'?'云县·芒怀':name,c=>c.codePointAt(0).toString(36)).join('-');
export async function loadVoices(cities,templates,libraries){
 const res=await fetch('national/records.json',{cache:'no-cache'});
 if(!res.ok)throw Error('catalog');
 records=await res.json();
 const response=await fetch('national/coverage.json',{cache:'no-cache'});
 if(response.ok)for(const row of await response.json())coverage.set(row.region,row);
 for(const r of records){
   let c=regions.get(r.region);
   if(!c){
     c=cities.find(item=>item.name===r.region);
     if(!c){
       c={id:regionId(r.region),name:r.region,region:r.region,latin:'',national:true,genders:['male','female'],intro:[],brief:r.dialect};
       cities.push(c);
       for(const g of ['male','female'])templates[c.id+'-'+g]=templates['shenzhen-male'];
     }
     regions.set(r.region,c);
     c.samples=[];c.dialects=new Set();
   }
   if(!Number.isFinite(c.lng)&&r.lon!=null&&r.lat!=null&&Number(r.lon)>70&&Number(r.lat)>10){c.lng=Number(r.lon);c.lat=Number(r.lat)}
   r.city=c.id;c.dialects.add(r.dialect);if(r.province&&!c.province)c.province=r.province;
   if(r.featured)c.featured=r;
   if(r.audio){
     r.phrase=c.samples.length;
     const excerpt=(r.collection==='archive'||r.source?.includes('phonemica.net/'))&&r.listen&&r.listen.length<=110;
     c.samples.push({...r,audio:r.playbackAudio||r.audio,text:r.quoteExcerpt|| (excerpt?r.listen:r.title),meaning:excerpt?[r.user,r.title].join(' · '):caption(r),duration:Number(r.duration)||Math.max(0,Number(r.end)-Number(r.start))||0,start:Number(r.listenFrom||r.start)||0,end:Number(r.end)||0});
   }
 }
 // Regional selections point to original city recordings. The catalogue keeps one row per source clip.
 for(const r of records){
   for(const station of r.stations||[]){
     const c=regions.get(station),origin=regions.get(r.region);
     const original=origin?.samples[r.phrase];
     if(!c||!original)continue;
     c.samples.push({...original,sourceRegion:original.sourceRegion||r.region});
     c.dialects.add(original.language||original.dialect);
   }
 }
 for(const c of regions.values()){
   const available=[...c.dialects].filter(Boolean);const dialects=(available.some(d=>d!=='分支待核')?available.filter(d=>d!=='分支待核'):available).join(' / ');c.searchDialects=dialects;
   c.distinctPhrases=coverage.get(c.name)?.distinctPhrases;
   c.searchAliases=[c.name==='云县·忙怀'?'芒怀 忙怀 邦六':'',c.name==='乌鲁木齐'?'新疆话 新疆普通话 乌市 乌市话':'',dialects.includes('维吾尔语')?'维语 ئۇيغۇرچە uyghur uighur':'',dialects.includes('藏语')?'བོད་སྐད tibetan':'',c.name==='塔什库尔干'?'塔吉克语 瓦罕语 色勒库尔语 Wakhi Sarikoli':''].join(' ');
   const old=libraries[c.id];
   if(!c.samples.length&&old?.kind==='synthetic')continue;
   libraries[c.id]={...(old||{}),kind:'national',region:c.national?dialects:old.region,phrases:c.samples,note:c.samples.length?'点人物轮播，或选择下面的一段。':'可在原声资料库打开原作品。',source:''};
 }
}
export function areaSummary(c){
 const n=coverage.get(c.name)?.eligible||0;
 return n>=3?'已收齐 3 位 × 3 段':('采集中 · '+n+'/3 位已各有 3 段');
}
export function featuredHtml(c){
 const r=c.featured;
 if(!r)return '';
 return '<p class="db-feature"><strong>'+esc(r.user)+'</strong> · '+srcLink(r.source,r.title)+'</p>';
}

export function databaseHtml(){
 return `<h2 id="dialog-title">原声资料库</h2>
 <div class="db-controls"><select id="db-region" aria-label="选择地区"><option value="">全国</option></select><input type="search" id="db-query" placeholder="搜方言、作者、原话或作品" aria-label="筛选原声">
 <select id="db-type" aria-label="资料范围"><option value="">全部资料</option><option value="showcase">完整展区（3 人 × 3 段＋三类齐全）</option><option value="complete">三类齐全地区</option><option value="selection">3 人 × 3 段选集</option><option value="audio">站内试听</option><option value="source">作品线索</option></select>
 <select id="db-voice" aria-label="录音发声者"><option value="">全部发声者</option>${Object.entries(voiceNames).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')}</select>
 <select id="db-language" aria-label="语言核验"><option value="">全部核验状态</option>${Object.entries(checks).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')}</select>
 <a href="national/catalog.csv" download="方言中国_原声资料库.csv">导出 CSV</a></div>
 <p id="db-scope" hidden></p><div class="db-tabs" id="db-tabs" role="group" aria-label="语音类别"></div><div class="db-controls"><label class="db-origin"><input type="checkbox" id="db-original"> 隐藏按题词跟读</label><select id="db-film" aria-label="经典片段形式" hidden><option value="">全部经典</option><option value="original">影视原声</option><option value="performance">方言演绎与语录</option></select><select id="db-work" aria-label="选择作品" hidden></select></div>
 <div class="db-playback" id="db-playback" hidden><strong id="db-playing" aria-live="polite"></strong><audio id="db-audio" controls preload="none"></audio></div>
 <details id="db-areas"><summary>按地区查看收录进度</summary><a href="national/regions.csv" download>下载地区覆盖表</a>　<a href="national/regional-phrases.csv" download>下载各地区可听句数</a>　<a href="national/voice-coverage.csv" download>下载男女声与类别覆盖表</a><div id="db-area-list"></div></details>
 <p id="db-count" role="status"></p><div id="db-results"></div><button id="db-more" hidden>查看更多</button>`;
}
export function showDatabase({region='',queryText='',category='',set='',form='',scope={}}={}){
 const el=id=>document.getElementById(id), query=el('db-query'),type=el('db-type'),results=el('db-results');
 const area=el('db-region'),audio=el('db-audio'),tabs=el('db-tabs');
 let limit=40,active,selected=Object.hasOwn(categories,category)?category:'';
 const voice=el('db-voice'),check=el('db-language');voice.value=scope.voice||'';
 if(hasScope(scope)){const hint=el('db-scope');hint.hidden=false;hint.textContent='地图范围 · '+[scope.family,scope.group].filter(Boolean).join(' / ')+'　';const clear=document.createElement('button');clear.textContent='查看全库';clear.onclick=()=>{scope={};hint.hidden=true;selected=voice.value=area.value=check.value='';limit=40;draw();};hint.append(clear);}
 query.value=queryText;
 type.value=['selection','audio','source','complete','showcase'].includes(set)?set:'';
 const film=el('db-film'),work=el('db-work');
 const workName=r=>String(r.work||'').replace(/[《》]/g,'').trim();
 film.value=['original','performance'].includes(form)?form:'';
 function inScope(r){
  if(!type.value)return true;
  if(type.value==='complete'||type.value==='showcase'){const row=coverage.get(r.region);return !!r.audio&&['daily','classic','roast'].every(k=>row?.categories?.[k]>0)&&(type.value==='complete'||row.eligible>=3);}
  if(type.value==='selection')return r.inSelection;
  return Boolean(r.audio)===(type.value==='audio');
 }
 function play(r,original=false){
  const resume=active===r&&!audio.ended?audio.currentTime:0;
  active=r;el('db-playback').hidden=false;el('db-playing').textContent=r.region+' · '+r.user+' · '+r.title;
  const start=Number(r.listenFrom||r.start)||0;
  const position=Math.max(start,resume||0);
  audio.src=(original?r.audio:(r.playbackAudio||r.audio))+(position?'#t='+position+(Number(r.end)?','+Number(r.end):''):'');
  if(r.playbackAudio)el('db-playing').textContent+=original?' · 原录音':' · 处理版';
  audio.play().catch(e=>{if(active===r&&e.name!=='AbortError')el('db-playing').textContent='播放未开始，请点播放器重试。'});
 }
 function draw(){
  const words=query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const pool=records.filter(r=>(!hasScope(scope)||(verifiedLanguage(r)&&matches(r,{family:scope.family,group:scope.group})))&&(!voice.value||voice.value===r.voice)&&(!check.value||check.value===r.languageStatus)&&(!area.value||r.region===area.value||r.stations?.includes(area.value))&&(!el('db-original').checked||!r.isPromptReading)&&inScope(r)&&words.every(w=>[r.region,r.province,r.sourceRegion,r.dialect,r.user,r.userId,r.title,r.listen,r.categoryEvidence,r.quoteExcerpt,r.work,r.role,r.platform||collectionNames[r.collection]].join(' ').toLowerCase().includes(w)));
  const contains=inCategory;
  for(const b of tabs.children){const k=b.dataset.category,n=pool.filter(r=>r.audio&&contains(r,k)).length;b.textContent=(categories[k]||'全部')+' '+n;b.setAttribute('aria-pressed',String(k===selected))}
  film.hidden=selected!=='classic';
  const matching=pool.filter(r=>contains(r,selected)&&(film.hidden||!film.value||Boolean(r.filmOriginal)===(film.value==='original')));
  work.hidden=film.hidden;
  if(!work.hidden){const keep=work.value;const names=[...new Set(matching.map(workName).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh'));work.replaceChildren(new Option('全部作品',''),...names.map(n=>new Option(n,n)));if(names.includes(keep))work.value=keep}
  const filtered=work.hidden||!work.value?matching:matching.filter(r=>workName(r)===work.value);
  if(selected==='classic')filtered.sort((a,b)=>Number(Boolean(b.audio))-Number(Boolean(a.audio))||Number(Boolean(b.filmOriginal))-Number(Boolean(a.filmOriginal))||Number(Boolean(b.isLongScene))-Number(Boolean(a.isLongScene))||Number(b.duration||0)-Number(a.duration||0));
  if(active&&!filtered.includes(active)){active=null;audio.pause();audio.removeAttribute('src');audio.load();el('db-playback').hidden=true}
  const available=filtered.filter(r=>r.audio);
  el('db-count').textContent=filtered.length+' 条资料 · '+available.length+' 段可试听 · '+new Set(filtered.map(r=>r.region)).size+' 个地区';
  results.replaceChildren();
  for(const r of filtered.slice(0,limit)){
    const entry=document.createElement('article');entry.className='db-entry';
    const byline=[voiceNames[r.voice],checks[r.languageStatus],r.language,r.user||'署名待核',r.platform||collectionNames[r.collection]||'原声',r.geoScope==='province'?'全疆补充 · 市县未核':r.geoScope==='speaker-origin'?'乌市出生 · 海外录音':''].filter(Boolean).join(' · ');
    entry.innerHTML='<div class="db-name"><b>'+esc(r.region)+'</b> · '+esc(r.dialect)+'</div><strong>'+esc(r.title)+'</strong><div>'+esc(byline)+'</div><p>'+esc(r.listen)+'</p>';
    const scene=[r.work,r.role,r.performer].filter(Boolean).join(' · ');
    if(scene){const label=document.createElement('small');label.textContent=scene;entry.insertBefore(label,entry.querySelector('p'))}
    const quote=r.quoteExcerpt&&r.quoteExcerpt!==r.title?'「'+r.quoteExcerpt+'」':'';
    const formatTime=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
    const timing=r.sourceEnd>r.sourceStart?'来源片段 '+formatTime(r.sourceStart)+'–'+formatTime(r.sourceEnd):'';
    const details=document.createElement('details');details.className='db-details';
    const summary=document.createElement('summary');summary.textContent='片段与出处说明';details.append(summary);
    const notes=new Set([r.performance,quote,timing,r.sourceUploader?'片源发布者 · '+r.sourceUploader:'',r.categoryEvidence,r.highlight,r.excerpt,r.classificationNote,r.voiceEvidence,r.languageEvidence,r.family,r.dialectGroup,r.qualityStatus==='noise-reduced'?'已降低持续工频噪声；可下载原录音对照。':r.qualityStatus==='gain-adjusted'?'已调整音量；可下载原录音对照。':r.qualityStatus==='review-flagged'?'音质检测提示需复听。':'',r.credit]);
    for(const text of notes)if(text&&text!==r.listen&&text!==byline){const note=document.createElement('small');note.textContent=text;details.append(note)}
    const actions=document.createElement('div');actions.className='db-actions';
    if(r.audio){
      const b=document.createElement('button');b.textContent='▷ 试听';b.setAttribute('aria-label','试听 '+r.title);b.onclick=()=>play(r);actions.append(b);
      if(r.playbackAudio){b.textContent='▷ 处理版';const compare=document.createElement('button');compare.textContent='▷ 原录音';compare.setAttribute('aria-label','对照原录音 '+r.title);compare.onclick=()=>play(r,true);actions.append(compare);}
      if(!/^https?:/.test(r.audio)){const a=document.createElement('a');a.href=r.audio;a.download='';a.textContent=r.playbackAudio?'下载原录音':'下载音频';actions.append(a)}
    }
    const refs=document.createElement('span');refs.innerHTML=[srcLink(r.reviewSource,'核验资料'),srcLink(r.source,'原作品'),srcLink(r.workSource,'作品资料'),srcLink(r.promptSource,r.isPromptReading?'题词出处':'补充出处'),srcLink(r.licenseUrl,'来源许可')].filter(Boolean).join('　');actions.append(refs);
    for(const [url,label] of [[r.photo,'照片'],[r.avatar,'头像']]){
      if(!url||!(/^(https?:\/\/|national\/)/.test(url)))continue;
      const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;actions.append(a);
    }
    entry.insertBefore(actions,entry.querySelector('p'));if(details.children.length>1)entry.append(details);results.append(entry);
  }
  if(!filtered.length)results.textContent=selected&&area.value&&!words.length&&!type.value?'这个地区的「'+categories[selected]+'」尚待补录。':'没有找到匹配资料。';
  el('db-more').hidden=limit>=filtered.length;
 }
 for(const tag of ['',...Object.keys(categories)]){
   const b=document.createElement('button');b.type='button';b.dataset.category=tag;b.onclick=()=>{selected=tag;limit=40;draw()};tabs.append(b);
 }
 for(const c of [...regions.values()].sort((a,b)=>a.name.localeCompare(b.name,'zh'))){
   area.add(new Option(c.name,c.name));
   const b=document.createElement('button');b.textContent=c.name+' · '+(c.samples?.length||0)+' 段 · '+areaSummary(c);b.onclick=()=>{area.value=c.name;query.value='';el('db-areas').open=false;limit=40;draw()};el('db-area-list').append(b);
 }
 area.value=regions.has(region)?region:'';
 if(region&&!area.value&&!query.value)query.value=region;
 voice.onchange=check.onchange=query.oninput=area.onchange=type.onchange=film.onchange=work.onchange=el('db-original').onchange=()=>{limit=40;draw()};el('db-more').onclick=()=>{limit+=40;draw()};draw();
}
