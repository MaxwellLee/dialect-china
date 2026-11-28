// User approved synthetic interaction demos on 2026-11-05. Never label these as dialect recordings.
const demo=(city,index,text,meaning)=>({text,meaning,audio:`assets/audio/${city}-${index}_demo_20261105_V0.4.wav`,kind:'demo',credit:'Microsoft Huihui · 本机生成的普通话合成语音 · 2026-11-05',note:'仅供交互演示，不是当地真人录音，不代表当地口音。音高差异仅为区分虚构角色。'});
export const voices={
 harbin:[demo('harbin',1,'你好啊，欢迎来哈尔滨！','见面问候'),demo('harbin',2,'吃饭了吗？咱们一块儿吃点吧。','吃饭寒暄'),demo('harbin',3,'谢谢你啊，咱们下回再聊！','感谢与道别')],
 guilin:[demo('guilin',1,'你好呀，欢迎来桂林玩！','见面问候'),demo('guilin',2,'早上好，要不要一起吃碗米粉？','早餐邀约'),demo('guilin',3,'今天去哪里逛？我带你看看。','日常邀约')],
 jingzhou:[demo('jingzhou',1,'你好啊，欢迎来荆州！','见面问候'),demo('jingzhou',2,'早饭吃了吗？一起去吃点东西吧。','吃饭寒暄'),demo('jingzhou',3,'有空再来玩，路上慢点啊！','日常道别')]
};
// Public catalogue entries, not verified playable audio or certified urban accents.
export const recordingLeads={
 guilin:{url:'https://web.xiangyin.mobi/#/xy//sentence/374$24087',credit:'乡音 · 我得回家吃饭饭了 · 2022-02-24',text:'你来的好早哦，你吃早饭了吗，我听不懂你说什么',note:'上传者自报“广西桂林 / 家乡话”；城区归属、实际读音及播放可用性待核验。'},
 jingzhou:{url:'https://web.xiangyin.mobi/#/xy//sentence/374$6466',credit:'乡音 · 小猴子北鼻 · 2019-08-29',text:'你来的好早哦，你吃早饭了吗，我听不懂你说什么',note:'上传者自报“湖北荆州 / 家乡话”；城区归属、实际读音及播放可用性待核验。'}
};
