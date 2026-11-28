export const cityIds=['harbin','guilin','jingzhou'];
export const MAX_ACTORS=6;
export function makeActor(cityId,gender,index){if(!cityIds.includes(cityId)||!['male','female'].includes(gender))throw Error('无效人物模板');return {id:crypto.randomUUID(),cityId,gender,name:`演员 ${index}`,templateId:`${cityId}-${gender}`};}
export function castIssues(actors,script,bindings){
 if(!script)return ['先选择或生成剧本'];const issues=[],used=new Set();
 for(const role of script.roles){const id=bindings[role.id];if(!actors.some(a=>a.id===id))issues.push(`“${role.name}”尚未分配演员`);else if(used.has(id))issues.push('一个演员不能同时饰演两个角色');else used.add(id);}
 const spare=actors.filter(a=>!used.has(a.id));if(spare.length)issues.push(`${spare.length} 名演员未分配角色`);return issues;
}
export function invalidateActor(script,bindings,actorId){if(!script)return;const roles=new Set(Object.keys(bindings).filter(r=>bindings[r]===actorId));for(const line of script.lines)if(roles.has(line.roleId))invalidateLine(line);}
export function invalidateLine(line){line.revision=(line.revision||0)+1;line.audio=null;line.audioKey=null;line.status='missing';}
export function lineKey(line,actor){return JSON.stringify([line.id,line.revision,line.text,actor.cityId,actor.gender,actor.templateId]);}
export function validateGenerated(value,actors){
 if(actors.length>MAX_ACTORS)throw Error(`舞台最多 ${MAX_ACTORS} 位演员`);
 if(!value||typeof value.title!=='string'||!value.title.trim()||value.title.length>80||!Array.isArray(value.lines))throw Error('AI 返回的剧本格式不完整');
 if(value.lines.length<actors.length||value.lines.length>actors.length*4)throw Error('AI 返回的台词数量不合要求，请重试');
 const ids=new Set(actors.map(a=>a.id)),covered=new Set();
 for(const line of value.lines){if(!line||!ids.has(line.actorId)||typeof line.text!=='string'||!line.text.trim()||line.text.length>300)throw Error('AI 台词引用了未知演员或包含无效文本');covered.add(line.actorId);}
 if(covered.size!==ids.size)throw Error('AI 遗漏了演员，请重试');
 return {id:crypto.randomUUID(),title:value.title.trim(),origin:'ai',revision:1,roles:actors.map(a=>({id:a.id,name:a.name})),lines:value.lines.map((l,i)=>({id:crypto.randomUUID(),roleId:l.actorId,order:i,meaning:l.text.trim(),text:l.text.trim(),revision:0,status:'missing',audio:null}))};
}
export function eligibleQuestions(pool){return pool.filter(q=>q.reviewed===true&&q.uniquePoint===true&&q.leaksLocation===false&&q.kind==='original'&&cityIds.includes(q.cityId)&&q.audio);}
export function makeRound(pool,count=5,random=Math.random){const seen=new Set();const buckets=cityIds.map(id=>pool.filter(q=>q.cityId===id&&!seen.has(q.id)&&seen.add(q.id)));for(const b of buckets)for(let i=b.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}const result=[];const order=[...buckets];while(result.length<count&&order.some(b=>b.length)){order.sort(()=>random()-.5);for(const b of order){if(b.length&&result.length<count)result.push(b.pop());}}return result;}
export function submitAnswer(question,selection,reveal=false){if(question.answered||(!reveal&&!cityIds.includes(selection)))return null;question.answered=true;question.correct=!reveal&&selection===question.cityId;return {correct:question.correct,point:question.correct?1:0};}
