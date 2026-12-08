(function(g){'use strict';
const SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const SUFFIX=['','m','min','maj','5','6','7','9','11','13','maj7','maj9','maj13','m6','m7','m9','m11','m13','m7b5','mMaj7','dim','dim7','aug','sus2','sus4','7sus4','add9','6/9'];
const DEFAULT={title:'晚风练习 · 原创示例',text:'[C]晚风落在[G/B]窗边 / [Am7]我把灯[Fmaj7]点亮\n[Dm7]慢慢数着[G7]拍子 / [C]再唱一遍',shift:2,spelling:'sharp'};
function mod(n){return (n%12+12)%12;}
function pitch(s){const m=/^([A-G])([#b♯♭]?)$/.exec(s);if(!m)throw Error('不支持的音名');return mod({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(['#','♯'].includes(m[2])?1:['b','♭'].includes(m[2])?-1:0));}
function parseChord(s){const m=/^([A-G][#b♯♭]?)(.*)$/.exec(s);if(!m)return null;let suffix=m[2],bass=null;const b=/\/([A-G][#b♯♭]?)$/.exec(suffix);if(b){bass=b[1];suffix=suffix.slice(0,b.index);}if(!SUFFIX.includes(suffix))return null;return {root:m[1],suffix,bass};}
function validate(s){if(!s||typeof s!=='object'||Array.isArray(s))throw Error('备份不是有效对象');if(typeof s.title!=='string'||!s.title.trim()||s.title.length>60)throw Error('标题需为1–60个字符');if(typeof s.text!=='string'||s.text.length>20000)throw Error('原谱最多20000个字符');if(!Number.isInteger(s.shift)||s.shift< -12||s.shift>12)throw Error('半音需为-12到12的整数');if(!['sharp','flat'].includes(s.spelling))throw Error('请选择升号或降号拼写');return {title:s.title,text:s.text,shift:s.shift,spelling:s.spelling};}
function compute(input){const s=validate(input),names=s.spelling==='sharp'?SHARP:FLAT,issues=[],rows=[],parts=[];let pos=0,annotations=0,marks=0;
function problem(index,token,message){const before=s.text.slice(0,index);const line=before.split(/\r\n|\r|\n/).length;const last=Math.max(before.lastIndexOf('\n'),before.lastIndexOf('\r'));issues.push({index,line,column:index-last,token,message});}
for(let i=0;i<s.text.length;i++){
 if(s.text[i]===']'){problem(i,']','缺少左方括号');continue;}
 if(s.text[i]!=='[')continue;
 const end=s.text.indexOf(']',i+1);if(end<0){problem(i,s.text.slice(i,i+40),'缺少右方括号');break;}
 const token=s.text.slice(i+1,end);marks++;if(marks>2000){problem(i,'','最多2000个标记');break;}
 parts.push(s.text.slice(pos,i));
 if(token.startsWith('*')&&token.length>1&&!token.includes('[')){parts.push(s.text.slice(i,end+1));annotations++;}
 else {const c=parseChord(token);if(!c||token.includes('[')){problem(i,token,'未识别；注释请写成[*文字]');parts.push(s.text.slice(i,end+1));}
 else {const root=names[mod(pitch(c.root)+s.shift)],bass=c.bass?names[mod(pitch(c.bass)+s.shift)]:null;const target=root+c.suffix+(bass?'/'+bass:'');parts.push('['+target+']');rows.push({index:i,from:token,to:target,root:c.root,bass:c.bass,newRoot:root,newBass:bass});}}
 pos=end+1;i=end;
}
parts.push(s.text.slice(pos));if(!s.text.trim())problem(0,'','先输入一段原谱');else if(!rows.length&&!issues.length)problem(0,'','没有和弦；请用[C]这样的方括号标记');
const mapping=[];for(const r of rows){let m=mapping.find(x=>x.from===r.from);if(m)m.count++;else mapping.push({from:r.from,to:r.to,count:1});}
return {state:s,ok:issues.length===0,output:issues.length?'':parts.join(''),issues,rows,mapping,count:rows.length,unique:mapping.length,slashCount:rows.filter(r=>r.bass).length,annotations};}
function md(r){if(!r.ok)throw Error('请先修正全部标记');return '# '+r.state.title+'\n\n移调 '+r.state.shift+' 半音；'+(r.state.spelling==='sharp'?'升号':'降号')+'拼写。音级换算，不代表八度或调性拼写。\n\n'+r.output+'\n\n## 和弦映射\n'+r.mapping.map(m=>'- '+m.from+' → '+m.to+'（'+m.count+'次）').join('\n');}
function csv(r){if(!r.ok)throw Error('请先修正全部标记');const q=x=>'"'+String(x).replace(/"/g,'""')+'"';return '\ufeff原和弦,新和弦,出现次数\r\n'+r.mapping.map(x=>[x.from,x.to,x.count].map(q).join(',')).join('\r\n');}
const api={DEFAULT,SUFFIX,SHARP,FLAT,mod,pitch,parseChord,validate,compute,md,csv};g.AppCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
