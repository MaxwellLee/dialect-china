// Original recordings only. Source metadata is evidence, not native-speaker certification.
const folder='assets/audio/originals_20261106_V0.6/';
const license='CC BY-NC-SA 4.0',licenseUrl='https://creativecommons.org/licenses/by-nc-sa/4.0/';
const source=(city,id,speaker,title,region,year,duration,note)=>({
 id:`${city}-original`,text:`《${title}》原声`,meaning:`${speaker} · 完整录音，字幕待核对`,
 audio:`${folder}${city}_full_20261106_V0.6.mp3`,kind:'original',full:true,duration,
 source:`https://phonemica.net/x/${id}/0`,speaker,title,region,year,license,licenseUrl,
 credit:`${speaker} · 乡音苑 Phonemica · ${year}`,note,nativeReviewed:false,
 transcriptStatus:'待核对',modification:'原始 MP3，未剪辑、未合成、未变声。'
});
export const recordings={
 harbin:source('harbin','58da00c12bd553f33dfc1721','木须','萧红','哈尔滨市南岗区',2017,191.111837,'原站标注南岗区、东北官话哈阜片。仅有开头文字，时间标注不能用于逐句剪辑；先完整试听，不将朗读当作日常对话。'),
 guilin:source('guilin','543748062bd553180882aacc','小超','桂林市的一个故事','桂林市（城区归属待核）',2013,81.345306,'原站标注桂林市、西南官话桂柳片桂北小片。转写与时间点来自原站众包标注，尚未完成听审或城区口音认证。'),
 jingzhou:source('jingzhou','5a17ffdf2bd5538b31f3a1c8','雨台山人','沙市简介（含文读）','荆州市沙市区',2017,128.94254,'原站明确标注沙市区。介绍中含文读，不等同于日常白读；暂无可靠转写，先完整试听。')
};
const guilinClip=(index,text,meaning,start,end)=>({...recordings.guilin,id:`guilin-${index}`,text,meaning,audio:`${folder}guilin_${index}_20261106_V0.6.mp3`,full:false,duration:end-start,sourceStart:start,sourceEnd:end,transcriptStatus:'原站转写 · 待听审',modification:`依据原站时间标注截取 ${start.toFixed(2)}–${end.toFixed(2)} 秒；转单声道后重新编码，未合成、未变声。`});
export const voices={
 harbin:[recordings.harbin],
 guilin:[
  guilinClip(1,'小时候咧，喜欢在漓江边游泳','小时候，喜欢在漓江边游泳。',0,6.96),
  guilinClip(2,'那个时候咧，游泳一般有三个地方','那时候，我们通常去三个地方游泳。',6.96,11.55),
  guilinClip(3,'第一个地方伏波山，第二訾洲，第三象鼻山','三个地方分别是伏波山、訾洲和象鼻山。',11.55,17.98)
 ],
 jingzhou:[recordings.jingzhou]
};
