export const families = ['汉藏语系','阿尔泰语系','南岛语系','南亚语系','印欧语系'];
export const groups = ['官话','晋语','吴语','闽语','客家话','粤语','湘语','赣语','徽语','平话'];
export const labels = {daily:'日常对话',classic:'经典语录',roast:'问候家人',other:'其他原声'};
export const voiceNames = {male:'男声',female:'女声',mixed:'多人',unknown:'发声者待核'};
export const checks = {verified:'语种有档案或片段依据',supported:'投稿或片源标注',pending:'语言待核',mandarin:'普通话'};
export function inCategory(record,tag){
  return !tag || (tag==='other' ? !record.categories?.length || record.categories.includes('other') : record.categories?.includes(tag));
}
export function matches(record,scope){
  return (!scope.family || record.family===scope.family) && (!scope.group || record.dialectGroup===scope.group)
      && (!scope.voice || record.voice===scope.voice) && inCategory(record,scope.tag);
}
export function verifiedLanguage(r){return Boolean(r.audio)&&['verified','supported'].includes(r.languageStatus);}
export function regionalAudio(r){
  return !['province','speaker-origin'].includes(r.geoScope) && verifiedLanguage(r) && !['decode_failed','decode_error','silent','unusable','failed'].includes(r.qualityStatus);
}
export function hasScope(scope){return Boolean(scope.family||scope.group||scope.voice||scope.tag);}
export function filterControls(host,scope,change){
  function row(title,field,values){
    const group=document.createElement('div');
    group.className='tax-row';group.setAttribute('role','group');group.setAttribute('aria-label',title);
    const heading=document.createElement('strong');heading.textContent=title;group.append(heading);
    const choices=document.createElement('div');choices.className='tax-options';group.append(choices);
    for(const value of ['',...values]){
      const b=document.createElement('button');
      b.type='button';b.dataset.field=field;b.dataset.value=value;
      const caption=value==='平话'?'平话土话':value;
      b.textContent=caption||'全部';b.setAttribute('aria-label',caption||'全部'+title);
      b.onclick=()=>{scope[field]=value;
        if(field==='group'&&value)scope.family='汉藏语系';
        if(field==='family'&&value!=='汉藏语系')scope.group='';
        scope.tag='';scope.voice='';change();
      };choices.append(b);
    }
    host.append(group);
  }
  row('语系','family',families);row('汉语方言','group',groups);
  const refinements=document.getElementById('voice-refinements');
  return ()=>{
    for(const b of host.querySelectorAll('[data-field]'))b.setAttribute('aria-pressed',String(scope[b.dataset.field]===b.dataset.value));
    refinements.replaceChildren();
    for(const [field,title] of [['voice',voiceNames[scope.voice]],['tag',labels[scope.tag]]]){
      if(!title)continue;
      const b=document.createElement('button');b.type='button';b.textContent=title+' ×';b.setAttribute('aria-label','取消'+title+'筛选');
      b.onclick=()=>{scope[field]='';change();};refinements.append(b);
    }
  };
}
