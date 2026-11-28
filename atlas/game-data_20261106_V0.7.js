const old='assets/characters/',newSuffix='_20261106_V0.7.png';
export const templates=Object.fromEntries(['harbin','guilin','jingzhou'].flatMap(cityId=>['male','female'].map(gender=>{const existing=(cityId==='guilin')===(gender==='female');return [`${cityId}-${gender}`,{cityId,gender,image:old+(existing?`${cityId}_20261105_V0.4.png`:`${cityId}_${gender}${newSuffix}`),ratio:existing&&cityId!=='guilin'?1:.5,voiceStatus:'missing',imageStatus:'ready'}];})));
const preset=(id,title,names,lines)=>({id,title,origin:'preset',revision:1,roles:names.map((name,i)=>({id:`r${i}`,name})),lines:lines.map(([i,text],n)=>({id:`${id}-l${n}`,roleId:`r${i}`,order:n,meaning:text,text,revision:0,status:'missing',audio:null}))});
export const presets=[
 preset('order','少一点，还是多一点？',['顾客','店员'],[[0,'来一碗面，辣椒少放一点。'],[1,'明白，面少一点，辣椒照常。'],[0,'面别少，我今天还没吃饭呢！'],[1,'那我记住了：面认真放，辣椒意思一下。']]),
 preset('travel','导航听谁的',['看地图的','认路的','找吃的'],[[0,'地图上说，往前走十分钟就到了。'],[1,'我认识一条近路，拐过去就看见了。'],[2,'你们说的是景点，还是那家饭馆？'],[0,'我看的是景点。'],[1,'我找的是停车场。'],[2,'挺好，三个人，把一天的行程都安排了。']]),
 preset('court','今天谁来洗碗',['主持','掌勺','买菜','端盘','试味','洗碗官'],[[0,'今日议题只有一个：晚饭之后，谁洗碗？'],[1,'我掌勺，锅里的功劳还热着呢。'],[2,'我买菜，账单还在兜里。'],[3,'我端盘，来回走了十几趟。'],[4,'我试味，每一道都认真尝过。'],[5,'听起来，只有我还没立功。'],[0,'那就请你提一个公平办法。'],[1,'锅我洗，毕竟是我用的。'],[2,'菜盆归我。'],[3,'我擦桌子。'],[4,'我负责把剩菜吃完。'],[5,'碗我洗，但试味的先来帮我擦干！']])
];
export const officialQuestions=[];
export const practiceQuestions=[{id:'p-a7',cityId:'guilin',audio:'assets/quiz/sample-a7.mp3',kind:'original',reviewed:false,uniquePoint:true,leaksLocation:false,text:'那个时候咧，游泳一般有三个地方',meaning:'那时候，我们通常去三个地方游泳。',source:'https://phonemica.net/x/543748062bd553180882aacc/0',speaker:'小超',region:'桂林市（城区归属待核）',license:'CC BY-NC-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc-sa/4.0/',note:'原站 6.96–11.55 秒转写；未完成当地听审，仅作流程练习。'}];
