import {cities} from './data_20261104_V0.3.js';
import {voices,recordingLeads} from './voices_20261105_V0.4.js';
import {VoicePlayer} from './audio_20261105_V0.4.js';
import {createMap} from './map_20261105_V0.5.js';
const $=id=>document.getElementById(id),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label,cls='')=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${escape(label)}</a>`;
const colors={harbin:'#f5cd53',guilin:'#94cdb2',jingzhou:'#c3b4de'};
let current=cities.find(c=>c.id===location.hash.slice(1))||cities[0],tab='sounds',indexes=Object.fromEntries(cities.map(c=>[c.id,-1])),map=null,toastTimer,frameTimer;
const dialog=$('dialog');
function toast(text){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3600);}
function openDialog(html){player.stop();$('dialog-body').innerHTML=html;if(!dialog.open)dialog.showModal();$('close-dialog').focus();}
function closeDialog(){dialog.close();$('dialog-body').innerHTML='';}
$('close-dialog').onclick=closeDialog;dialog.addEventListener('close',()=>{$('dialog-body').innerHTML='';});
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();});
function updateFrames(playing){clearInterval(frameTimer);document.querySelectorAll('.sprite').forEach(s=>s.style.setProperty('--frame','0'));if(!playing)return;
 const elements=[$('large-sprite'),document.querySelector(`.city-marker[data-city=${current.id}] .sprite`)].filter(Boolean);
 const sequence=[0,1,2,1,0,1,2,0];const tick=()=>{const f=sequence[Math.floor($('voice').currentTime*5)%sequence.length];elements.forEach(s=>s.style.setProperty('--frame',String(f)));};tick();frameTimer=setInterval(tick,90);
}
const player=new VoicePlayer($('voice'),(state,phrase)=>{
 const speaking=state==='playing';document.body.classList.toggle('is-speaking',speaking);document.querySelectorAll('.city-marker').forEach(b=>b.classList.toggle('playing',speaking&&b.dataset.city===current.id));updateFrames(speaking);
 const text={idle:'选一句，听听看',loading:'正在载入声音…',playing:'正在说 · 再点人物换一句',paused:'已暂停',ended:'说完啦 · 再点听下一句',missing:'这句真人录音还未取得',error:'声音暂时无法播放，请重试'};
 $('play-status').textContent=text[state]||'';$('pause').disabled=!phrase?.audio||state==='error';$('pause').textContent=speaking?'Ⅱ':'▷';$('pause').setAttribute('aria-label',speaking?'暂停声音':'继续播放声音');
});
$('pause').onclick=()=>player.toggle();
function markActive(){document.querySelectorAll('.city-marker').forEach(b=>{b.classList.toggle('active',b.dataset.city===current.id);b.setAttribute('aria-pressed',String(b.dataset.city===current.id));});document.querySelectorAll('[data-phrase]').forEach(b=>b.classList.toggle('active',Number(b.dataset.phrase)===indexes[current.id]));}
function chooseCity(id,{speak=false,focus=false}={}){
 const next=cities.find(c=>c.id===id)||cities[0],changed=next.id!==current.id;if(changed)player.stop();current=next;
 history.replaceState(null,'',`#${current.id}`);$('city-region').textContent=current.region;$('city-name').textContent=current.name;
 $('large-sprite').className=`sprite ${current.id}`;$('large-sprite').style.backgroundImage=`url(assets/characters/${current.id}_20261105_V0.4.png)`;$('big-character').style.setProperty('--city-color',colors[current.id]);
 $('big-character').setAttribute('aria-label',`${current.name}角色，点击播放一句，再次点击下一句`);$('character-bubble').textContent=current.greeting;
 if(changed){indexes[current.id]=-1;selectTab('sounds');$('sound-panel').scrollTop=0;}else renderContent();markActive();
 if(focus)map?.focus(current.lng,current.lat);
 if(speak)playNext();
}
function playPhrase(index){const list=voices[current.id]||[];if(!list.length)return;indexes[current.id]=((index%list.length)+list.length)%list.length;const phrase=list[indexes[current.id]];$('character-bubble').textContent=phrase.text;markActive();player.play(phrase);if(!phrase.audio)toast('尚未找到可用的这句真人录音；可在“真实现场”打开原作。');}
function playNext(){playPhrase(indexes[current.id]+1);}
$('big-character').onclick=playNext;
window.addEventListener('hashchange',()=>chooseCity(location.hash.slice(1),{focus:true}));

function sources(){return `<ol class="source-list">${current.sources.map(s=>`<li>${link(s.url,s.title)}</li>`).join('')}</ol>`;}
function recordingLead(){const lead=recordingLeads[current.id];return lead?`<div class="listen-tip"><strong>找到一条真人录音线索</strong><p>${escape(lead.text)}</p>${link(lead.url,'前往乡音试听 ↗','small-link')}<p>${escape(lead.credit)}</p><small>${escape(lead.note)}</small></div>`:'';}
function intro(){openDialog(`<p class="eyebrow">${current.region}</p><h2 id="dialog-title">认识${current.name}话</h2><p>${current.brief}</p>${current.intro.filter(([title])=>title!=='人物与穿着').map(([title,text])=>`<h3>${title}</h3><p>${text}</p>`).join('')}<h3>人物与穿着</h3><p>${current.id==='harbin'?'阿林：绗缝棉服、针织帽与花纹围巾，呈现寒地城市冬日生活。':current.id==='guilin'?'小桂：印花衬衫、短裤、编织包与红色人字拖，是生活化的个人穿搭设定，不代表所有桂林人。':'阿荆：格纹衬衫、工装裤与刺绣帆布包，呈现当代城市生活，而不是用古代服饰代表今天的荆州人。'}人物为原创虚构漫画角色，并非录音者本人。</p><h3>资料来源</h3>${sources()}`);}
$('intro').onclick=intro;$('dialect-intro').onclick=intro;
$('sources').onclick=()=>{const list=voices[current.id];openDialog(`<h2 id="dialog-title">声音从哪里来</h2><p>${current.name} · 2026-11-05 核查</p>${list.map(p=>`<h3>${escape(p.text)}</h3><p>${p.audio?escape(p.credit||'来源见音源记录'):'暂未取得可直接播放的可靠真人录音。'}${p.note?' '+escape(p.note):''}</p>${p.source?link(p.source,'查看原始来源 ↗','small-link'):''}`).join('')}<h3>合成演示与真人方言分开</h3><p>本版经项目发起人确认，使用合成普通话测试点击、切句、暂停和人物动作，不代表三地地道发音。真实音源仍在寻找。人物嘴型是由播放状态驱动的漫画逐帧动画，不是逐音素精确口型。</p>${recordingLead()}<h3>文字与视频资料</h3>${sources()}`);};
$('about').onclick=()=>openDialog(`<h2 id="dialog-title">方言中国</h2><p>V0.5 · 山川地图 / 2026-11-05</p><h3>怎么玩</h3><p>拖动平面地图，滚轮或双指缩放。人物脚底落在城市坐标上；点击播放，继续点击换下一句。城市名称与详细介绍在右侧查看，也可以用搜索定位。同一时间只保留一个声音。</p><h3>画面</h3><p>人物保持鲜明的漫画色彩；中国以柔和的波普配色和山川线条呈现，周边地区灰化。地图不显示省市文字和位置牌。缩放时人物位置跟随坐标，人物尺寸适度增长，避免占满地图。</p><h3>地图与素材</h3><p>世界陆地轮廓来自 Natural Earth 公共领域数据，中国省级轮廓沿用阿里云 DataV。山脉、丘陵、高原、沙地和河流是依据大致地理位置绘制的艺术示意，非真实高程数据；颜色不代表方言分区。这里是文化探索原型，不用于导航或测绘。</p><h3>声音</h3><p>沿用 9 段本机生成的合成普通话，仅供交互演示，不是地道方言样本。真实音源与待核验项见每城“声音来源”。视频可能受到平台登录或网络条件限制。</p>`);
function openVideo(){const v=current.video;openDialog(`<p class="eyebrow">${current.name} · ${v.kind}</p><h2 id="dialog-title">${v.title}</h2><p>${v.author} · ${v.date}</p>${v.embed?`<div class="iframe-wrap"><iframe src="${v.embed}" title="${escape(v.title)}" allow="fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`:'<p>尚未取得可稳定嵌入的原作地址。原报道提供扫码看视频，可前往查看。</p>'}<div class="dialog-actions">${link(v.url,v.embed?'打开抖音原作 ↗':'打开官方出处 ↗','primary')}</div><h3>听什么</h3><p>${v.listen}</p><p>${v.note}</p>`);}
function renderContent(){const content=$('content');content.setAttribute('aria-labelledby',`tab-${tab}`);
 if(tab==='sounds'){
  const list=voices[current.id];content.innerHTML=`<div class="phrase-list">${list.map((p,i)=>`<button class="phrase-button" data-phrase="${i}"><span class="phrase-number">0${i+1}</span><span class="phrase-copy"><strong>${escape(p.text)}</strong><small>${escape(p.meaning||'日常表达')}</small>${!p.audio?'<span class="pending-small">录音未取得</span>':''}</span><span class="phrase-icon" aria-hidden="true">${p.audio?'▷':'◌'}</span></button>`).join('')}</div><p class="content-note">${list.some(p=>p.kind==='demo')?'本版为合成普通话。点击句子重听，连点人物换句。':list.some(p=>p.audio)?'点击句子重听；连点人物，依次换句。录音与地域信息见“声音来源”。':'正在寻找真实本地音源，暂不使用合成替代。可以先去“真实现场”听原作。'}</p>${recordingLead()}`;content.querySelectorAll('[data-phrase]').forEach(b=>b.onclick=()=>playPhrase(Number(b.dataset.phrase)));markActive();
 }else if(tab==='words'){
  content.innerHTML=current.expressions.map(e=>`<details class="word"><summary><div><b>${e.sensitive?'情绪表达 · 展开':e.word}</b><em>${e.tone}</em></div><p>${e.sensitive?'含粗俗用语，只作文化理解。':e.meaning}</p></summary><div class="word-extra">${e.sensitive?`<h3>${e.word}</h3><p>${e.meaning}</p>`:''}<p>${e.scene}</p><blockquote>${e.example}</blockquote><p>${e.scope}</p>${link(current.sources[e.source].url,'查看词条依据 ↗')}</div></details>`).join('');
 }else{
  const v=current.video;content.innerHTML=`<div class="video-card"><div class="video-cover"><h3>${current.name}<br>声入日常。</h3><button id="watch-video" aria-label="查看${v.title}"></button></div><div class="video-meta"><h3>${v.title}</h3><p>${v.author} · ${v.date}</p></div></div><div class="listen-tip"><strong>${v.kind}</strong>${v.listen}</div><p class="content-note">${v.note}</p>`;$('watch-video').onclick=openVideo;
 }
}
function selectTab(next){tab=next;document.querySelectorAll('[data-tab]').forEach(b=>{const selected=b.dataset.tab===tab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});renderContent();}
document.querySelectorAll('[data-tab]').forEach(b=>{b.onclick=()=>selectTab(b.dataset.tab);b.onkeydown=e=>{const tabs=['sounds','words','scenes'];let i=tabs.indexOf(tab);if(e.key==='ArrowRight')i=(i+1)%3;else if(e.key==='ArrowLeft')i=(i+2)%3;else if(e.key==='Home')i=0;else if(e.key==='End')i=2;else return;e.preventDefault();selectTab(tabs[i]);$(`tab-${tab}`).focus();};});
function closeSearch(){$('search-results').hidden=true;$('city-search').setAttribute('aria-expanded','false');}
function search(){const q=$('city-search').value.trim().toLowerCase();const matches=cities.filter(c=>`${c.name}${c.region}${c.latin}`.toLowerCase().includes(q));$('search-results').innerHTML=matches.length?matches.map(c=>`<button data-result="${c.id}">${c.name}<small>${c.region}</small></button>`).join(''):'<p>这里还未收录。当前原型收录：哈尔滨、桂林、荆州。</p>';$('search-results').hidden=false;$('city-search').setAttribute('aria-expanded','true');$('search-results').querySelectorAll('button').forEach(b=>b.onclick=()=>{chooseCity(b.dataset.result,{speak:true,focus:true});closeSearch();$('city-search').value='';});}
$('city-search').oninput=search;$('city-search').onfocus=search;$('city-search').onkeydown=e=>{if(e.key==='Escape')closeSearch();if(e.key==='ArrowDown'){e.preventDefault();$('search-results').querySelector('button')?.focus();}if(e.key==='Enter')$('search-results').querySelector('button')?.click();};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-box'))closeSearch();});
$('home').onclick=()=>map?.home();$('zoom-in').onclick=()=>map?.zoom(1.22);$('zoom-out').onclick=()=>map?.zoom(1/1.22);
document.addEventListener('visibilitychange',()=>{if(document.hidden){player.audio.pause();updateFrames(false);}});
chooseCity(current.id);
try{map=await createMap({stage:$('map-stage'),container:$('map-canvas'),markerLayer:$('city-markers'),cities,onSelect:id=>chooseCity(id,{speak:true})});$('map-loading').hidden=true;markActive();document.body.dataset.mapReady='true';}catch(error){$('map-loading').textContent='地图暂未加载，请刷新；仍可通过搜索选择城市。';console.warn(error.message);}
