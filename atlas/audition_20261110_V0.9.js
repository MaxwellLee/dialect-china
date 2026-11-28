import {families,groups,labels,voiceNames,inCategory,matches,hasScope,verifiedLanguage,regionalAudio,filterControls} from './voice-filters.js';
import {cities,templates,libraries} from './audition-data_20261110_V0.9.js';
import {records,loadVoices,databaseHtml,showDatabase,areaSummary,featuredHtml} from './national-library.js?v=20261128-area12';
import {VoicePlayer} from './audio_20261105_V0.4.js';
import {createMap} from './map_20261110_V0.9.js?v=20261128-area12';
const $=id=>document.getElementById(id);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
const initialRegion=location.hash.slice(1);
let current=cities.find(c=>c.id===initialRegion)||cities.find(c=>c.id==='guilin');
let gender=current.id==='guilin'?'female':'male',map,frameTimer,toastTimer;
const indexes={},colors={harbin:'#f5cd53',guilin:'#94cdb2',jingzhou:'#c3b4de',shenzhen:'#afd2c4'};
const key=()=>`${current.id}-${gender}`;
const scope={family:'',group:'',voice:'',tag:''};
let regional=false;
const chosen=new Map();
const modeName=()=>regional?'地区原声':voiceNames[gender];
const tax=()=>({family:scope.family,group:scope.group});
const singleVoice=(c,sex,filter)=>c.samples?.some(r=>r.guideEligible&&r.voice===sex&&matches(r,filter));
const choiceKey=()=>[current.id,regional?'region':gender,scope.family,scope.group].join('|');
const allPhrases=()=>(current.samples||[]).filter(r=>(regional?regionalAudio(r):r.guideEligible&&r.voice===gender)&&matches(r,tax()));
function category(){
 if(scope.tag)return scope.tag;
 const list=allPhrases(),order=current.featured?['classic','daily','other','roast']:['daily','classic','other','roast'];
 return chosen.get(choiceKey())||order.find(tag=>list.some(p=>inCategory(p,tag)))||'daily';
}
function phrases(){return allPhrases().filter(p=>inCategory(p,category()));}
const cursorKey=()=>choiceKey()+'|'+category();
function refreshScope({speak=false,preferId=current.id,preferGender=gender,areaMode=false}={}){
 player.stop();updateControls();
 const filtered=hasScope(scope);
 for(const c of cities){
  const matched=filtered?(c.samples||[]).filter(r=>(scope.voice?r.guideEligible:regionalAudio(r))&&matches(r,scope)):[];
  c.matchingVoices=filtered?new Set(matched.filter(r=>r.guideEligible).map(r=>r.voice)):null;
  if(filtered&&!scope.voice&&matched.length&&!c.matchingVoices.size)c.matchingVoices.add(c.guideGender||'male');
  c.matchingDialects=filtered?[...new Set(matched.flatMap(r=>[r.language,r.dialectGroup,r.family]).filter(Boolean))].join(' '):'';
 }
 const available=c=>!filtered||c.matchingVoices.size>0;
 const next=cities.find(c=>c.id===preferId&&available(c))||cities.find(available);
 $('filter-empty').hidden=Boolean(next);$('sound-panel').classList.toggle('empty-scope',!next);
 if(next){
   const nextGender=!filtered||next.matchingVoices.has(preferGender)?preferGender:[...next.matchingVoices][0];
   chooseCity(next.id,{nextGender,speak,areaMode});
   if(filtered&&map&&!document.querySelector('.map-guide.active:not([hidden])'))map.home();
 }else{
   const n=records.filter(r=>verifiedLanguage(r)&&matches(r,scope)).length;
   $('empty-scope-note').textContent=n?'资料库有 '+n+' 段符合条件的原声，发声者尚不能与单人向导对应。':'这个组合的原声待补录。';
   $('scope-library').hidden=!n;history.replaceState(null,'',location.pathname+location.search);map?.select('','');
 }
 if(!$('search-panel').hidden)search();
}
const updateControls=filterControls($('language-filters'),scope,()=>refreshScope());updateControls();
$('clear-filters').onclick=()=>{Object.assign(scope,{family:'',group:'',voice:'',tag:''});refreshScope();};
function pickGuide(id,nextGender){
 const city=cities.find(c=>c.id===id);
 if((scope.family||scope.group)&&city&&singleVoice(city,nextGender,{...tax(),tag:scope.tag})){
  scope.voice=nextGender;refreshScope({speak:true,preferId:id,preferGender:nextGender});
 }else chooseCity(id,{speak:true,nextGender});
}
function renderCategories(){
 const regionList=(current.samples||[]).filter(r=>regionalAudio(r)&&matches(r,tax()));
 const bar=$('area-categories'),list=allPhrases(),focused=bar.contains(document.activeElement)?document.activeElement.dataset.tag:null;bar.replaceChildren();
 bar.hidden=false;
 for(const [tag,label] of Object.entries(labels)){
  const count=list.filter(p=>inCategory(p,tag)).length;
  const regionalCount=!count&&!regional&&!scope.voice?regionList.filter(p=>inCategory(p,tag)).length:0;
  const b=document.createElement('button');b.type='button';b.dataset.tag=tag;
  b.setAttribute('aria-pressed',String(category()===tag));
  b.setAttribute('aria-label',label+'，'+(count?count+' 段':regionalCount?'播放地区原声 '+regionalCount+' 段':'待补录'));
  b.append(document.createTextNode(label));const small=document.createElement('small');small.textContent=count||(regionalCount?'地区 '+regionalCount:'待补');b.append(small);
  b.onclick=()=>{
   if(regionalCount){
    chosen.set([current.id,'region',scope.family,scope.group].join('|'),tag);
    if(scope.family||scope.group){scope.tag=tag;refreshScope({speak:true,areaMode:true});}
    else chooseCity(current.id,{areaMode:true,speak:true});
    return;
   }
   chosen.set(choiceKey(),tag);if(scope.family||scope.group){scope.tag=tag;refreshScope({speak:true,areaMode:regional});}else{player.stop();renderContent();playNext();}};
  bar.append(b);if(focused===tag)b.focus({preventScroll:true});
 }
}
const clock=value=>{const s=Math.max(0,Math.floor(value||0));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3600);}
function updateFrames(playing){
 clearInterval(frameTimer);document.querySelectorAll('.sprite').forEach(s=>{s.style.setProperty('--frame','0');s.style.setProperty('--frame-shift','0px');});
 if(!playing||current.national)return;
 const elements=[$('large-sprite'),document.querySelector(`.city-marker[data-city=${current.id}][data-gender=${gender}] .sprite`)].filter(Boolean);
 const offsets=current.guide?.[gender]?.motion?[0,0,0]:(templates[key()].frameOffsets||[0,0,0]);
 const tick=()=>{const f=[0,1,2,1,0,1,2,0][Math.floor($('voice').currentTime*5)%8];for(const s of elements){s.style.setProperty('--frame',String(f));s.style.setProperty('--frame-shift',`${offsets[f]*s.clientHeight/1024}px`);}};
 tick();frameTimer=setInterval(tick,100);
}
const player=new VoicePlayer($('voice'),(state,phrase)=>{
 const speaking=state==='playing';document.body.classList.toggle('is-speaking',speaking);updateFrames(speaking);
 document.querySelector('.map-guide.playing')?.classList.remove('playing');
 if(speaking)document.querySelector('.map-guide.active')?.classList.add('playing');
 const message={idle:phrases().length?'点人物，换一句':modeName()+' · 此类原声待补',loading:'正在载入声音…',playing:'正在播放 · 再点人物换一句',paused:'已暂停',ended:'再点人物，听下一句',missing:current.id==='shenzhen'?'此句待合成 · 当前仅展示文本':'此地原声待补',error:'声音加载失败，请重试'};
 $('play-status').textContent=regional&&speaking&&phrase?'地区原声 · '+(voiceNames[phrase.voice]||'发声者待核')+' · 再点换一句':message[state]||'';
 $('pause').disabled=!phrase?.audio||['idle','missing','error'].includes(state);$('pause').textContent=speaking?'Ⅱ':'▷';$('pause').setAttribute('aria-label',speaking?'暂停声音':'继续播放声音');
 $('seek').disabled=!phrase?.audio||['idle','loading','missing','error'].includes(state);
 if(['idle','loading','missing'].includes(state)){$('elapsed').textContent='0:00';$('seek').value='0';$('duration').textContent=clock(phrase?.duration);}
});
$('pause').onclick=()=>player.toggle();
function updateProgress(){if(!player.phrase?.audio)return;const start=player.phrase.start||0,d=Math.max(0,(player.phrase.end||player.audio.duration||0)-start);$('seek').max=String(d||1);$('seek').value=String(Math.max(0,player.audio.currentTime-start));$('elapsed').textContent=clock(player.audio.currentTime-start);$('duration').textContent=clock(d);$('seek').setAttribute('aria-valuetext',`${clock(player.audio.currentTime-start)} / ${clock(d)}`);}
$('voice').addEventListener('timeupdate',updateProgress);$('voice').addEventListener('loadedmetadata',updateProgress);
$('seek').oninput=()=>{if(player.phrase?.audio&&Number.isFinite(player.audio.duration)){player.audio.currentTime=Math.max(0,Math.min((player.phrase.start||0)+Number($('seek').value),player.phrase.end||player.audio.duration));updateProgress();}};
function markActive(){

 document.querySelectorAll('[data-phrase]').forEach(b=>b.classList.toggle('active',Number(b.dataset.phrase)===indexes[cursorKey()]));
 document.querySelectorAll('.voice-switch [data-gender]').forEach(b=>b.setAttribute('aria-pressed',String(!regional&&b.dataset.gender===gender)));
}
function renderContent(){
 $('region-voice').setAttribute('aria-pressed',String(regional));
 renderCategories();const r=libraries[current.id],list=phrases(),ready=list.filter(p=>p.audio).length;
 const languages=[...new Set(list.map(p=>p.language||p.dialect).filter(Boolean))];
 if(languages.length)$('city-region').textContent=[current.province,...languages].filter(Boolean).join(' · ');
 $('library-count').textContent=allPhrases().length+' 段';
 if(regional&&!scope.family&&!scope.group&&current.distinctPhrases!=null)$('library-count').textContent+=' · '+current.distinctPhrases+' 种表达';
 $('audio-disclosure').textContent=ready?modeName()+' · '+labels[category()]+' · '+ready+' 段':'当前组合待补录';
 const note='';
 $('content').innerHTML=list.length?`${r.kind==='national'?'':'<p class="library-note">'+escape(note)+'</p>'}<div class="phrase-list">${list.map((p,i)=>`<button class="phrase-button ${p.audio?'':'pending'}" data-phrase="${i}" aria-label="${escape(p.text)}${p.audio?'，播放':'，待合成'}"><span class="phrase-number">${String(i+1).padStart(2,'0')}</span><span class="phrase-copy"><strong>${escape(p.text)}</strong><small>${escape((regional?(voiceNames[p.voice]||'')+' · ':'')+(p.sourceRegion?p.sourceRegion+' · ':'')+p.meaning)}</small></span><span class="phrase-icon" aria-hidden="true">${p.audio?'▷':'·'}</span></button>`).join('')}</div>`:`<div class="empty-library"><h3>${escape(current.name)} · ${escape(labels[category()])}</h3><p>这一类的${escape(modeName())}录音待补。</p></div>`;
 if(!list.length){
  const tax={family:scope.family,group:scope.group};
  const local=(current.samples||[]).filter(r=>!hasScope(tax)||verifiedLanguage(r)&&matches(r,tax));
  if(local.length){
   const browse=document.createElement('button');browse.className='outline-button';
   browse.textContent='查看当地 '+local.length+' 段原声';browse.onclick=()=>openLibrary(current.name,'','','','',tax);
   $('content').querySelector('.empty-library')?.append(browse);
  }
 }
 if(regional&&!scope.family&&!scope.group&&current.distinctPhrases<3){
  const note=document.createElement('p');note.className='library-note';
  note.textContent='本地已核实 '+current.distinctPhrases+' 句完整表达。单词和数数另作发音示范。';
  $('content').prepend(note);
 }
 if(list.some(r=>r.featured)&&category()==='classic')$('content').insertAdjacentHTML('afterbegin',featuredHtml(current));
 $('content').querySelectorAll('[data-phrase]').forEach(b=>b.onclick=()=>playPhrase(Number(b.dataset.phrase)));
 markActive();
}
function chooseCity(id,{speak=false,focus=false,nextGender,areaMode=false}={}){
 const next=cities.find(c=>c.id===id);if(!next||next.matchingVoices?.size===0)return;const changed=next.id!==current.id;
 let newGender=nextGender||(changed?(next.guideGender||'male'):gender);
 if(next.matchingVoices&&!next.matchingVoices.has(newGender))newGender=[...next.matchingVoices][0];
 const filter={...tax(),tag:scope.tag};
 const nextRegional=!scope.voice&&(areaMode||!singleVoice(next,newGender,filter));
 if(changed||newGender!==gender||regional!==nextRegional)player.stop();
 current=next;gender=newGender;regional=nextRegional;
 history.replaceState(null,'',`#${current.id}`);$('city-region').textContent=[current.province,libraries[current.id].region].filter((v,i,a)=>v&&v!==current.name&&a.indexOf(v)===i).join(' · ');$('city-name').textContent=current.name;
 const guide=current.guide?.[gender],template=guide||templates[key()];$('large-sprite').className=`sprite ${current.id}${guide&&!guide.motion?' still-guide':''}`;$('large-sprite').style.backgroundImage=`url(${template.motion||template.image})`;$('large-sprite').style.setProperty('--portrait-ratio',template.ratio);$('big-character').style.setProperty('--city-color',colors[current.id]||'#afd2c4');
 const national=libraries[current.id].kind==='national';
 for(const b of document.querySelectorAll('.voice-switch [data-gender]')){const male=b.dataset.gender==='male';b.textContent=male?'男声':'女声';
  b.disabled=!singleVoice(next,b.dataset.gender,filter);}
 $('region-voice').disabled=!next.samples?.some(r=>regionalAudio(r)&&matches(r,filter));
 $('big-character').setAttribute('aria-label',`${current.name}，点击播放下一段`);
 const list=phrases(),active=list[indexes[cursorKey()]];
 $('character-bubble').textContent=active?.text||(list.length?'点我，听一段乡音':modeName()+' · 此类原声待补');
 renderContent();map?.select(current.id,gender);if(changed)$('sound-panel').scrollTop=0;if(focus&&Number.isFinite(current.lng))map?.focus(current.lng,current.lat);
 if(speak)playNext();else if(player.state==='idle')player.setState('idle');
}
function playPhrase(index){
 const list=phrases();
 if(!list.length){player.stop();const msg=current.name+'的「'+labels[category()]+'」待补录';$('character-bubble').textContent=msg;$('play-status').textContent=msg;return;}
 indexes[cursorKey()]=((index%list.length)+list.length)%list.length;const phrase=list[indexes[cursorKey()]];
 if(regional&&phrase.guideEligible&&phrase.voice!==gender)chooseCity(current.id,{areaMode:true,nextGender:phrase.voice});
 $('character-bubble').textContent=phrase.text;markActive();player.play(phrase);
}
function playNext(){
 const list=phrases(),ready=list.flatMap((p,i)=>p.audio?[i]:[]),previous=indexes[cursorKey()]??-1;
 playPhrase(ready.find(i=>i>previous)??ready[0]??previous+1);
}
$('big-character').onclick=playNext;
document.querySelectorAll('.voice-switch [data-gender]').forEach(b=>b.onclick=()=>{
 const nextGender=b.dataset.gender;
 if(scope.family||scope.group){scope.voice=nextGender;refreshScope({speak:true,preferGender:nextGender});}
 else chooseCity(current.id,{speak:true,nextGender});
});
$('region-voice').onclick=()=>{
 if(scope.voice){scope.voice='';refreshScope({speak:true,areaMode:true});}
 else chooseCity(current.id,{speak:true,areaMode:true});
};
const dialog=$('dialog');
dialog.addEventListener('close',()=>{const audio=$('db-audio');if(audio){audio.pause();audio.removeAttribute('src');audio.load()}});
function openDialog(html){player.stop();$('db-audio')?.pause();$('dialog-body').innerHTML=html;if(!dialog.open)dialog.showModal();$('close-dialog').focus();}
$('close-dialog').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{$('dialog-body').innerHTML='';});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
function intro(){if(current.national){openDialog('<h2 id="dialog-title">'+escape(current.name)+'</h2><p>'+escape(current.searchDialects)+'</p>'+(current.mapAnchor?.displayNote?'<p>'+escape(current.mapAnchor.displayNote)+(current.mapAnchor.source?' '+link(current.mapAnchor.source,'位置出处'):'')+'</p>':'')+'<p>'+current.samples.length+' 段站内原声。人物为原创地图向导。'+escape([current.guide?.label,current.guide?.note].filter(Boolean).join(' · '))+'</p>'+((current.guide?.sources||[]).slice(0,2).map((url,i)=>/^https?:/.test(url)?link(url,'服饰参考 '+(i+1)):'').join('　')));return;}openDialog(`<h2 id="dialog-title">${escape(current.name)} · 方言小档案</h2><p>${escape(current.brief)}</p>${current.intro.map(([title,text])=>`<h3>${escape(title)}</h3><p>${escape(text)}</p>`).join('')}<h3>当前声音</h3><p>${escape(libraries[current.id].note)}</p><p>人物为原创虚构向导，不是原声录音者本人。</p>`);}
$('intro').onclick=intro;$('dialect-intro').onclick=intro;
function openLibrary(region='',category='',queryText='',set='',form='',filter=scope){openDialog(databaseHtml());dialog.classList.add('library-dialog');showDatabase({region,category:category||filter.tag,queryText,set,form,scope:{...filter}});}
$('database').onclick=()=>openLibrary();$('scope-library').onclick=()=>openLibrary();
dialog.addEventListener('close',()=>dialog.classList.remove('library-dialog'));
$('sources').onclick=()=>{const r=libraries[current.id];if(r.kind==='national'){openLibrary(current.name);return;}openDialog(`<h2 id="dialog-title">声音来源与核验</h2><p>2026-11-10 · ${escape(current.name)}</p><h3>${r.kind==='synthetic'?'粤语合成准备':r.kind==='candidate'?'原声候选，尚未验收':'暂无合格生活句库'}</h3><p>${escape(r.note)}</p>${link(r.source,'查看原始资料 ↗')}${r.credit?`<h3>署名与许可</h3><p>${escape(r.credit)}。乡音苑由 Kellen Parker van Dam、Steve Hansen、祁嘉耀编辑。</p><p>${link(r.licenseUrl,r.license)}。本版按原站时间轴节选、转码，释义是辅助理解；节选与改编沿用相同许可。录音者及平台不为本作品背书。</p>${link('https://phonemica.net/terms','乡音苑使用条款 ↗')}`:''}${r.kind==='synthetic'?'<h3>模型与声音</h3><p>cosyvoice-v3-flash；男声 longanyue_v3，女声 longjiaxin_v3。文本为 AI 整理的粤语口语稿。不是真人原声，也不代表经过认证的深圳本地口音。密钥只在本地生成脚本中通过环境变量读取，网页不收集密钥。</p>':''}<h3>验收边界</h3><p>每城目标30条。目前三城已完成本地听审的条数均为0；桂林只提供带方言词线索的故事片段试听。不能仅凭上传地点或文字认定发音地道。嘴型随真实播放状态变化，并非音素级口型。</p>${r.kind==='candidate'?`<h3>节选记录</h3>${r.phrases.map(p=>`<p><b>${escape(p.text)}</b><br>${p.sourceStart}–${p.sourceEnd} 秒 · 原站转写，未听审${p.note?`<br>${escape(p.note)}`:''}</p>`).join('')}`:''}`);};
$('about').onclick=()=>openDialog('<h2 id="dialog-title">方言中国</h2><p>收录 '+new Set(records.filter(r=>r.audio).map(r=>r.region)).size+' 个可试听地区，共 '+records.filter(r=>r.audio).length+' 段录音。</p><p>点击左下角的语系或汉语方言，可查看有匹配原声的人物。男、女向导仅播放有发声者和语言依据的对应录音。多人对话、待核原声可在资料库试听。五语系和十大汉语方言的按钮沿用教育部《中国语言文字概况》的分类。最后一组沿用 2021 年版的“平话土话”，每段仍标明桂南平话或湘南土话等具体名称。全国视图显示每个地区的男女向导。移到人物上可放大，点击试听并保持选中。缩小后显示各省代表，定位键可回到全国视图。选择地名下的类别后，点人像会在同一类里轮换录音。搜索可查地名、方言和民族语言。</p><p>资料库区分站内录音和站外作品，保留每条素材的出处。</p><p>分类依据见 <a href="https://www.moe.gov.cn/jyb_xxgk/xxgk/neirong/fenlei/sxml_zwgk/yuyanwenzi/202610/t20261023_1455676.html" target="_blank" rel="noopener noreferrer">教育部《中国语言文字概况》</a>与<a href="https://www.moe.gov.cn/jyb_xxgk/xxgk/neirong/fenlei/sxml_zwgk/yuyanwenzi/202108/t20210827_554992.html" target="_blank" rel="noopener noreferrer">2021 年版</a>。</p><p>地图沿用艺术化山川示意，颜色不代表方言分区，不用于导航或测绘。</p><p>太湖岸线与岛屿数据 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>。</p>');
function closeSearch(){$('search-toggle').setAttribute('aria-expanded','false');$('search-panel').hidden=true;$('search-results').hidden=true;$('city-search').setAttribute('aria-expanded','false');}
function search(){const q=$('city-search').value.trim().toLowerCase(),matches=cities.filter(c=>(!c.matchingVoices||c.matchingVoices.size>0)&&`${c.name} ${c.province||''} ${c.matchingVoices?c.matchingDialects:[c.region,c.searchDialects,c.searchAliases].join(' ')} ${c.latin}`.toLowerCase().includes(q));$('search-results').innerHTML=matches.length?matches.map(c=>`<button data-result="${c.id}">${escape(c.name)}<small>${escape(c.province||c.searchDialects||c.region)}</small></button>`).join(''):'<p>没有找到匹配地区，可以换个地名或方言名称。</p>';$('search-results').hidden=false;$('city-search').setAttribute('aria-expanded','true');$('search-results').querySelectorAll('button').forEach(b=>b.onclick=()=>{chooseCity(b.dataset.result,{speak:true,focus:true});closeSearch();$('city-search').value='';});}
$('city-search').oninput=search;$('city-search').onfocus=search;$('city-search').onkeydown=e=>{if(e.key==='Escape'){closeSearch();$('search-toggle').focus();}if(e.key==='ArrowDown'){e.preventDefault();$('search-results').querySelector('button')?.focus();}if(e.key==='Enter')$('search-results').querySelector('button')?.click();};
$('search-toggle').onclick=()=>{if(!$('search-panel').hidden){closeSearch();return;}$('search-panel').hidden=false;$('search-toggle').setAttribute('aria-expanded','true');$('city-search').focus();search();};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.atlas-search'))closeSearch();});
$('search-panel').addEventListener('keydown',e=>{if(e.key==='Escape'){closeSearch();$('search-toggle').focus();}});
$('home').onclick=()=>map?.home();$('zoom-in').onclick=()=>map?.zoom(1.22);$('zoom-out').onclick=()=>map?.zoom(1/1.22);
window.addEventListener('hashchange',()=>chooseCity(location.hash.slice(1),{focus:true}));document.addEventListener('visibilitychange',()=>{if(document.hidden){player.audio.pause();updateFrames(false);}});
async function readData(file){const r=await fetch(file);if(!r.ok)throw new Error('data');return r.json();}

try{await loadVoices(cities,templates,libraries);}catch{toast('全国原声资料暂未载入，可刷新重试。');}
try{
 const guides=await readData('assets/regional-guides/guides.json?v=12');
 for(const c of cities){c.guide=guides[c.name];c.guideGender=c.guide?.defaultGender;}
}catch{toast('地区人物图册加载失败，请刷新。');}
try{
 const anchors=await readData('assets/city-anchors.json?v=12');
 for(const c of cities){const anchor=anchors[c.name];if(anchor){c.mapAnchor=anchor;c.lng=anchor.lon;c.lat=anchor.lat;if(anchor.province)c.province=anchor.province;}}
}catch{toast('城市定位数据加载失败，可刷新重试。');}
current=cities.find(c=>c.id===location.hash.slice(1))||current;
const preferred=current.guideGender||gender;
const voices=(current.samples||[]).filter(r=>r.guideEligible);
chooseCity(current.id,{nextGender:voices.some(r=>r.voice===preferred)?preferred:voices[0]?.voice||preferred});
try{map=await createMap({stage:$('map-stage'),container:$('map-canvas'),markerLayer:$('city-markers'),cities:cities.filter(c=>Number.isFinite(c.lng)&&Number.isFinite(c.lat)),onSelect:pickGuide});$('map-loading').hidden=true;map.select(current.id,gender);markActive();document.body.dataset.mapReady='true';}catch{$('map-loading').textContent='地图暂未加载，可用搜索选择城市。';}
const params=new URLSearchParams(location.search);
const familyParam=params.get('family'),groupParam=params.get('group');
if(families.includes(familyParam)||groups.includes(groupParam)){
 scope.group=groups.includes(groupParam)?groupParam:'';
 scope.family=scope.group?'汉藏语系':familyParam;
 scope.voice=['male','female'].includes(params.get('voice'))?params.get('voice'):'';
 scope.tag=Object.hasOwn(labels,params.get('category'))?params.get('category'):'';
 refreshScope();
}
if(params.get('view')==='library')openLibrary(params.get('region')||'',params.get('category')||'',params.get('q')||'',params.get('set')||'',params.get('form')||'');
