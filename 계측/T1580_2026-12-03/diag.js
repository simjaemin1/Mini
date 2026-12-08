const A=require('./raw_all.json'),B=require('../T1569_2026-12-03/raw.json');
const VS=['농촌3','농촌13','농촌18','농촌5','농촌4','임업4'];
const cnt=(a,f)=>{const m={};a.forEach(x=>{const k=f(x);m[k]=(m[k]||0)+1});return m};
const S=(m)=>Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+v).join(',');
const jb=(j)=>['farmer','fisher','hunter','forager','lumberjack','mason','miner'].map(k=>k[0]+(j[k]||0)).join('')+'|o'+Object.entries(j).filter(([k])=>!['farmer','fisher','hunter','forager','lumberjack','mason','miner'].includes(k)).reduce((a,[,v])=>a+v,0);
const med=a=>a.length?a.sort((x,y)=>x-y)[Math.floor(a.length/2)]:null;
for(const V of VS){
 console.log('=== '+V);
 for(const [nm,R] of [['after',A],['before',B]]){
  const st=R.deaths.filter(d=>d.v===V&&/starve|famine/.test(d.cause));
  const first=st.length?Math.min(...st.map(d=>d.day)):null;
  const days=R.days.filter(d=>d.v===V);
  console.log(nm,'기아죽음',st.length,'첫',first,'날분포',S(cnt(st,d=>Math.floor(d.day/25)*25)),'직업',S(cnt(st,d=>d.job)));
  if(first==null)continue;
  const row=(d)=>days.find(x=>x.day===d);
  for(const d of [first-60,first-30,first]){const r=row(d);if(r)console.log(' 날',d,'N',r.N,'곳간/人',r.gN,'h',r.h,jb(r.jobs));}
  const sw=R.sw.filter(e=>e.v===V&&e.day>=first-60&&e.day<first);
  console.log(' 전직(첫-60~첫)',sw.length,'흐름',S(cnt(sw,e=>e.from+'>'+e.to)));
  console.log(' need별',S(cnt(sw,e=>e.ctx?e.ctx.need:'?')));
  const lk=(R.looks||[]).filter(l=>l.v===V&&l.day>=first-60&&l.day<first);
  const h=lk.filter(l=>l.res==='hold545');
  console.log(' looks',lk.length,'hold545',h.length,'need',S(cnt(h,l=>l.need)),'gain중앙',med(h.map(l=>l.gain)),'cost중앙',med(h.map(l=>l.oldValue)),'no-cand',lk.length-h.length,S(cnt(lk.filter(l=>l.res!=='hold545'),l=>l.need)));
  const g=days.filter(x=>x.day>=first-60&&x.day<first);console.log(' h중앙',med(g.map(x=>x.h)),'곳간/人 중앙',med(g.map(x=>x.gN)));
 }
}
