import {cities as previousCities} from './data_20261104_V0.3.js';
import {templates as previousTemplates} from './game-data_20261106_V0.7.js';

export const cities=[...previousCities,{id:'shenzhen',name:'深圳',latin:'SHENZHEN',region:'广东 · 深圳',lng:114.06,lat:22.55,
 brief:'这一站体验广府粤语的日常口语，不把它当作深圳唯一的本地语言，也不声称合成声就是深圳某个村落的口音。',
 intro:[['这一站听什么','以问候、吃饭、通勤、买东西和下班闲聊为主。用粤语口语稿合成，不是把普通话稿换一个声音来朗读。'],['人物与穿着','男角色是深蓝西装、白衬衫与砖红人字拖；女角色是浅灰条纹西装、墨绿半裙与青绿人字拖。两位都是虚构的通勤者，穿搭是本作品的艺术设定，不代表所有深圳人。'],['声音边界','计划使用 CosyVoice 预置粤语男、女音色，无需克隆真人。AI 合成不属于真人原声；生成后仍需粤语使用者逐句核听。']],
 sources:[{title:'阿里云百炼 · CosyVoice 官方音色列表',url:'https://help.aliyun.com/zh/model-studio/cosyvoice-voice-list'}]}];

export const templates={...previousTemplates,...Object.fromEntries(['male','female'].map(gender=>[`shenzhen-${gender}`,{
 cityId:'shenzhen',gender,image:`assets/characters/shenzhen_${gender}_20261110_V0.9.png`,ratio:.5,
 frameOffsets:gender==='male'?[0,19,34.5]:[0,30,64.5]
}]))};

export const libraries={
 harbin:{region:'黑龙江 · 哈尔滨',kind:'original',verified:0,target:30,phrases:[],
  note:'生活方言原声待补。旧《萧红》朗读缺少可核验的生活短句与逐句字幕；另一条资料的实际音频时长与转写冲突，本版均不播放。',
  source:'https://phonemica.net/x/58da00c12bd553f33dfc1721/0'},
 guilin:{region:'广西 · 桂林市（城区归属待核）',kind:'candidate',verified:0,target:30,phrases:[],
  note:'小超讲述童年游泳的故事节选；原站标注桂林市。字幕含“克、那凯、小吧爷”等方言线索，但尚未完成本地听审。不是30条已验收的生活短句。',
  source:'https://phonemica.net/x/543748062bd553180882aacc/0',credit:'小超《桂林市的一个故事》 · 乡音苑 Phonemica · 2013-04-20',
  license:'CC BY-NC-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc-sa/4.0/'},
 jingzhou:{region:'湖北 · 荆州城区 / 沙市待核',kind:'original',verified:0,target:30,phrases:[],
  note:'地道生活原声待补。旧“沙市简介（含文读）”已按你的反馈撤出试听，不再把城市简介或普通话朗读当作本地方言。',
  source:'https://web.xiangyin.mobi/#/xy//sentence/374$6466'},
 shenzhen:{region:'广东 · 深圳 · 粤语体验',kind:'synthetic',verified:0,target:30,phrases:[],
  note:'30句粤语口语稿已备好。计划使用 CosyVoice 预置粤语男、女声；目前尚未调用付费 API，未生成音频。',
  source:'https://help.aliyun.com/zh/model-studio/cosyvoice-voice-list'}
};

// Only validated local filenames enter the player. No browser API key or Mandarin TTS fallback.
export function bindGeneratedAudio(lines,manifest,gender){
 const clips=Array.isArray(manifest?.clips)?manifest.clips:[];
 return lines.map(line=>{const expected=`assets/audio/shenzhen_20261110_V0.9/${line.id}_${gender}.wav`;
  const clip=clips.find(c=>c.id===line.id&&c.gender===gender&&c.text===line.text&&c.audio===expected&&c.model==='cosyvoice-v3-flash'&&c.voice===(gender==='male'?'longanyue_v3':'longjiaxin_v3'));
  return {...line,audio:clip?.audio||null,duration:clip?.duration||0,kind:'synthetic'};
 });
}
