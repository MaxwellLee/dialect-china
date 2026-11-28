import {cities} from './data_20261104_V0.3.js';
import {voices,recordings} from './voices_20261106_V0.6.js';
import {VoicePlayer} from './audio_20261105_V0.4.js';
import {createMap} from './map_20261106_V0.8.js';
import {createGames} from './games_20261106_V0.8.js';
import {templates} from './game-data_20261106_V0.7.js';
const $=id=>document.getElementById(id),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label,cls='')=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${escape(label)}</a>`;
const colors={harbin:'#f5cd53',guilin:'#94cdb2',jingzhou:'#c3b4de'};
let current=cities.find(c=>c.id===location.hash.slice(1))||cities[0],tab='sounds',indexes=Object.fromEntries(cities.map(c=>[c.id,-1])),map=null,games=null,toastTimer,frameTimer;
let currentGender=current.id==='guilin'?'female':'male';
const dialog=$('dialog');
function toast(text){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3600);}
function openDialog(html){player.stop();$('dialog-body').innerHTML=html;if(!dialog.open)dialog.showModal();$('close-dialog').focus();}
function closeDialog(){dialog.close();$('dialog-body').innerHTML='';}
$('close-dialog').onclick=closeDialog;dialog.addEventListener('close',()=>{$('dialog-body').innerHTML='';});
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();});
function updateFrames(playing){clearInterval(frameTimer);document.querySelectorAll('.sprite').forEach(s=>s.style.setProperty('--frame','0'));if(!playing)return;
 const elements=[$('large-sprite'),document.querySelector(`.city-marker[data-city=${current.id}][data-gender=${currentGender}] .sprite`)].filter(Boolean);
 const sequence=[0,1,2,1,0,1,2,0];const tick=()=>{const f=sequence[Math.floor($('voice').currentTime*5)%sequence.length];elements.forEach(s=>s.style.setProperty('--frame',String(f)));};tick();frameTimer=setInterval(tick,90);
}
const player=new VoicePlayer($('voice'),(state,phrase)=>{
 if(games&&games.getMode()!=='explore'){document.body.classList.remove('is-speaking');updateFrames(false);games.onPlayback(state,phrase);return;}
 const speaking=state==='playing';document.body.classList.toggle('is-speaking',speaking);document.querySelectorAll('.city-marker').forEach(b=>b.classList.toggle('playing',speaking&&b.dataset.city===current.id&&b.dataset.gender===currentGender));updateFrames(speaking);
 const single=voices[current.id].length===1;
 const text={idle:'点人物，听原声',loading:'正在载入声音…',playing:phrase?.full?'正在听 · 完整原声':'正在说 · 再点人物换一句',paused:'已暂停',ended:single?'听完啦 · 再点重听':'说完啦 · 再点听下一句',missing:'这句真人录音还未取得',error:'声音暂时无法播放，请重试'};
 $('play-status').textContent=text[state]||'';$('pause').disabled=!phrase?.audio||state==='error';$('pause').textContent=speaking?'Ⅱ':'▷';$('pause').setAttribute('aria-label',speaking?'暂停声音':'继续播放声音');
 if(state==='idle'||state==='loading'){$('elapsed').textContent='0:00';$('seek').value='0';$('duration').textContent=clock(phrase?.duration||0);}
 $('seek').disabled=!phrase?.audio||['idle','loading','missing','error'].includes(state);
});
$('pause').onclick=()=>player.toggle();
function clock(value){const seconds=Math.max(0,Math.floor(value||0));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;}
function updateProgress(){if(!player.phrase)return;const duration=Number.isFinite(player.audio.duration)?player.audio.duration:player.phrase.duration||0;$('seek').max=String(duration||1);$('seek').value=String(player.audio.currentTime);$('elapsed').textContent=clock(player.audio.currentTime);$('duration').textContent=clock(duration);$('seek').setAttribute('aria-valuetext',`${clock(player.audio.currentTime)} / ${clock(duration)}`);}
$('voice').addEventListener('timeupdate',updateProgress);$('voice').addEventListener('loadedmetadata',updateProgress);
$('seek').oninput=()=>{if(!player.phrase||!Number.isFinite(player.audio.duration))return;player.audio.currentTime=Math.min(player.audio.duration,Math.max(0,Number($('seek').value)));updateProgress();};
function markActive(){document.querySelectorAll('.city-marker').forEach(b=>{const active=b.dataset.city===current.id&&b.dataset.gender===currentGender;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});document.querySelectorAll('[data-phrase]').forEach(b=>b.classList.toggle('active',Number(b.dataset.phrase)===indexes[current.id]));}
function chooseCity(id,{speak=false,focus=false,gender}={}){
 const next=cities.find(c=>c.id===id)||cities[0],changed=next.id!==current.id,nextGender=gender||(changed?(next.id==='guilin'?'female':'male'):currentGender);if(changed||nextGender!==currentGender)player.stop();current=next;currentGender=nextGender;
 history.replaceState(null,'',`#${current.id}`);$('city-region').textContent=recordings[current.id].region;$('city-name').textContent=current.name;
 const template=templates[`${current.id}-${currentGender}`];$('large-sprite').className=`sprite ${current.id}`;$('large-sprite').style.backgroundImage=`url(${template.image})`;$('large-sprite').style.setProperty('--portrait-ratio',template.ratio);$('big-character').style.setProperty('--city-color',colors[current.id]);
 const count=voices[current.id].length;$('big-character').setAttribute('aria-label',`${current.name}${currentGender==='male'?'男版':'女版'}角色，${count>1?'点击播放同城候选原声，再次点击下一句':'点击播放同城完整原声，再次点击重听'}`);$('character-bubble').textContent=count>1?'听一段漓江边的童年':'点我，听这里的原声';document.querySelector('.tap-label').innerHTML=count>1?'点我，换一句 <b>↗</b>':'点我，听原声 <b>↗</b>';
 if(changed){indexes[current.id]=-1;selectTab('sounds');$('sound-panel').scrollTop=0;}else renderContent();markActive();
 if(focus)map?.focus(current.lng,current.lat);
 if(speak)playNext();
}
function playPhrase(index){const list=voices[current.id]||[];if(!list.length)return;indexes[current.id]=((index%list.length)+list.length)%list.length;const phrase=list[indexes[current.id]];$('character-bubble').textContent=phrase.text;markActive();player.play(phrase);if(!phrase.audio)toast('尚未找到可用的这句真人录音；可在“真实现场”打开原作。');}
function playNext(){playPhrase(indexes[current.id]+1);}
$('big-character').onclick=playNext;
window.addEventListener('hashchange',()=>{if(games.getMode()==='explore')chooseCity(location.hash.slice(1),{focus:true});});

function sources(){return `<ol class="source-list">${current.sources.map(s=>`<li>${link(s.url,s.title)}</li>`).join('')}</ol>`;}
function audioCredit(){const r=recordings[current.id];return `<div class="original-credit"><strong>${escape(r.region)}</strong><br>${escape(r.credit)}<div class="original-actions">${!voices[current.id][0].full?'<button id="listen-original">听完整录音</button>':''}${link(r.source,'原始出处 ↗')}${link(r.licenseUrl,r.license)}</div></div>`;}
function playOriginal(){indexes[current.id]=-1;markActive();$('character-bubble').textContent=recordings[current.id].text;player.play(recordings[current.id]);}
function intro(){openDialog(`<p class="eyebrow">${current.region}</p><h2 id="dialog-title">认识${current.name}话</h2><p>${current.brief}</p>${current.intro.filter(([title])=>title!=='人物与穿着').map(([title,text])=>`<h3>${title}</h3><p>${text}</p>`).join('')}<h3>人物与穿着</h3><p>${current.id==='harbin'?'阿林：绗缝棉服、针织帽与花纹围巾，呈现寒地城市冬日生活。':current.id==='guilin'?'小桂：印花衬衫、短裤、编织包与红色人字拖，是生活化的个人穿搭设定，不代表所有桂林人。':'阿荆：格纹衬衫、工装裤与刺绣帆布包，呈现当代城市生活，而不是用古代服饰代表今天的荆州人。'}人物为原创虚构漫画角色，并非录音者本人。</p><h3>资料来源</h3>${sources()}`);}
$('intro').onclick=intro;$('dialect-intro').onclick=intro;
$('sources').onclick=()=>{const r=recordings[current.id];openDialog(`<h2 id="dialog-title">声音从哪里来</h2><p>${escape(r.region)} · 2026-11-06 核查</p><h3>${escape(r.title)}</h3><p>${escape(r.credit)}</p><p>${escape(r.note)}</p>${link(r.source,'查看原始来源 ↗','small-link')}<h3>句段与处理</h3>${voices[current.id].map(p=>`<p><b>${escape(p.text)}</b><br>${escape(p.modification)}<br>字幕：${escape(p.transcriptStatus)}</p>`).join('')}<h3>使用许可</h3><p class="license-note">录音及原站转写来自乡音苑 Phonemica，由 Kellen Parker van Dam、Steve Hansen、祁嘉耀编辑；按 ${link(r.licenseUrl,r.license)} 使用。剪辑与释义改编继续采用相同许可，原说话人与平台不为本作品背书。${link('https://phonemica.net/terms','平台条款 ↗')}</p><h3>核验边界</h3><p>已核对来源与音频技术指标；尚未完成当地使用者听审，不称为标准发音。本版未合成、未克隆、未变声。虚构漫画人物不是录音者本人；嘴型由播放状态驱动，并非逐音素精确口型。</p><h3>文字与视频资料</h3>${sources()}`);};
$('about').onclick=()=>openDialog(`<h2 id="dialog-title">方言中国</h2><p>V0.8 · 六人舞台 / 2026-11-06</p><h3>探索原声</h3><p>拖动地图，滚轮或双指缩放。每地男女人物同时出现，悬停放大；点人物听同城候选原声。当前录音未绑定人物性别，女版图像不表示女声音源已经齐备。桂林连点换句；哈尔滨南岗和荆州沙市先听完整原声，可拖动进度。</p><h3>鸡同鸭讲</h3><p>舞台最多六人，演员整体居中，小屏换行后每行仍居中。同城人物可以重复加入；抓住哪个男女角色就加入哪个。六套男女方言声音仍待补，当前提供无声走台预览。DeepSeek 负责对白文本，不代替方言语音模型。</p><h3>听声辨位</h3><p>听声音，在地图选择城市并确认；同地男女人物都是同一个城市答案。正式题库等待听审，当前只有一题未听审流程练习，不作方言能力鉴定。</p><h3>素材边界</h3><p>桂林三段依原站转写切出的候选，城区归属待核；哈尔滨南岗与荆州沙市保留完整原声，短句和字幕待整理。乡音数据申请尚在等待，所有原声仍待本地听审。本版本未克隆、未训练、未变声。</p><h3>地图与人物</h3><p>沿用 V0.5 山川地图。世界轮廓来自 Natural Earth，中国省级轮廓沿用阿里云 DataV。山川为艺术示意，非真实高程数据，颜色不代表方言分区，不用于导航或测绘。漫画人物为虚构向导，不是原声录音者本人。</p>`);
function openVideo(){const v=current.video;openDialog(`<p class="eyebrow">${current.name} · ${v.kind}</p><h2 id="dialog-title">${v.title}</h2><p>${v.author} · ${v.date}</p>${v.embed?`<div class="iframe-wrap"><iframe src="${v.embed}" title="${escape(v.title)}" allow="fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`:'<p>尚未取得可稳定嵌入的原作地址。原报道提供扫码看视频，可前往查看。</p>'}<div class="dialog-actions">${link(v.url,v.embed?'打开抖音原作 ↗':'打开官方出处 ↗','primary')}</div><h3>听什么</h3><p>${v.listen}</p><p>${v.note}</p>`);}
function renderContent(){const content=$('content');content.setAttribute('aria-labelledby',`tab-${tab}`);
 if(tab==='sounds'){
  const list=voices[current.id];content.innerHTML=`<div class="phrase-list">${list.map((p,i)=>`<button class="phrase-button" data-phrase="${i}"><span class="phrase-number">${p.full?'原声':`0${i+1}`}</span><span class="phrase-copy"><strong>${escape(p.text)}</strong><small>${escape(p.meaning)}</small></span><span class="phrase-icon" aria-hidden="true">▷</span></button>`).join('')}</div><p class="review-note">${list[0].full?'暂无可靠逐句字幕，先保留完整原声。可拖动进度试听，短句整理中。':'字幕沿用原站转写，待本地听审。点句子重听，连点人物换句。'}</p>${audioCredit()}`;content.querySelectorAll('[data-phrase]').forEach(b=>b.onclick=()=>playPhrase(Number(b.dataset.phrase)));if($('listen-original'))$('listen-original').onclick=playOriginal;markActive();
 }else if(tab==='words'){
  content.innerHTML=current.expressions.map(e=>`<details class="word"><summary><div><b>${e.sensitive?'情绪表达 · 展开':e.word}</b><em>${e.tone}</em></div><p>${e.sensitive?'含粗俗用语，只作文化理解。':e.meaning}</p></summary><div class="word-extra">${e.sensitive?`<h3>${e.word}</h3><p>${e.meaning}</p>`:''}<p>${e.scene}</p><blockquote>${e.example}</blockquote><p>${e.scope}</p>${link(current.sources[e.source].url,'查看词条依据 ↗')}</div></details>`).join('');
 }else{
  const v=current.video;content.innerHTML=`<div class="video-card"><div class="video-cover"><h3>${current.name}<br>声入日常。</h3><button id="watch-video" aria-label="查看${v.title}"></button></div><div class="video-meta"><h3>${v.title}</h3><p>${v.author} · ${v.date}</p></div></div><div class="listen-tip"><strong>${v.kind}</strong>${v.listen}</div><p class="content-note">${v.note}</p>`;$('watch-video').onclick=openVideo;
 }
}
function selectTab(next){tab=next;document.querySelectorAll('[data-tab]').forEach(b=>{const selected=b.dataset.tab===tab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});renderContent();}
document.querySelectorAll('[data-tab]').forEach(b=>{b.onclick=()=>selectTab(b.dataset.tab);b.onkeydown=e=>{const tabs=['sounds','words','scenes'];let i=tabs.indexOf(tab);if(e.key==='ArrowRight')i=(i+1)%3;else if(e.key==='ArrowLeft')i=(i+2)%3;else if(e.key==='Home')i=0;else if(e.key==='End')i=2;else return;e.preventDefault();selectTab(tabs[i]);$(`tab-${tab}`).focus();};});
function closeSearch(){$('search-results').hidden=true;$('city-search').setAttribute('aria-expanded','false');}
function search(){const q=$('city-search').value.trim().toLowerCase();const matches=cities.filter(c=>`${c.name}${c.region}${c.latin}`.toLowerCase().includes(q));$('search-results').innerHTML=matches.length?matches.map(c=>`<button data-result="${c.id}">${c.name}<small>${c.region}</small></button>`).join(''):'<p>这里还未收录。当前原型收录：哈尔滨、桂林、荆州。</p>';$('search-results').hidden=false;$('city-search').setAttribute('aria-expanded','true');$('search-results').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(games.getMode()==='explore')chooseCity(b.dataset.result,{speak:true,focus:true});else games.selectCity(b.dataset.result);closeSearch();$('city-search').value='';});}
$('city-search').oninput=search;$('city-search').onfocus=search;$('city-search').onkeydown=e=>{if(e.key==='Escape')closeSearch();if(e.key==='ArrowDown'){e.preventDefault();$('search-results').querySelector('button')?.focus();}if(e.key==='Enter')$('search-results').querySelector('button')?.click();};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-box'))closeSearch();});
$('home').onclick=()=>map?.home();$('zoom-in').onclick=()=>map?.zoom(1.22);$('zoom-out').onclick=()=>map?.zoom(1/1.22);
document.addEventListener('visibilitychange',()=>{if(document.hidden){player.audio.pause();updateFrames(false);}});
games=createGames({player,toast,getMap:()=>map,onExplore:()=>chooseCity(current.id)});
chooseCity(current.id);
try{map=await createMap({stage:$('map-stage'),container:$('map-canvas'),markerLayer:$('city-markers'),cities,onSelect:(id,gender)=>{if(games.getMode()==='explore')chooseCity(id,{speak:true,gender});else games.selectCity(id,gender);}});$('map-loading').hidden=true;markActive();games.initMap();document.body.dataset.mapReady='true';}catch(error){$('map-loading').textContent='地图暂未加载，请刷新；仍可通过搜索选择城市。';console.warn(error.message);}
