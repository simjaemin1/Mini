// T1681 표 2 · 3 생성 — T1679 원자료만 읽는다(새 판 0). node t1681tab.js > tab_gen.md
const {R,byDay,ser}=require('./load');const rows=require('./t2b');
const f=(x,d=0)=>x==null?'-':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const cls=x=>{ if(x.U<=0)return '다 심음'; if(x.bpk===0)return 'A 몸 0'; if(x.bpk<=4)return 'B 몸 3~4'; const b=(byDay[125][x.v]||[])[4]||0; return b===0?'C1 농부 빠짐':'C2 몸 있는데 남음'; };
console.log('| 마을 | 사람(날120) | econ 농부 최대 · 날120 | 농부 몸 최대 · 날120 | 갈아 둔 칸(날120) | 심은 칸(날30~117) | 사람당 심은 | 몸(최대)당 심은 | 갈고 못 심은 | 갈래 |');
console.log('|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|');
let T={pop:0,fs:0,pl:0,U:0,bpk:0,efpk:0,bE:0,efE:0};
for(const x of rows){
  const efpk=Math.max(...[...Array(88)].map((_,i)=>(ser[x.v][30+i]||[])[2]||0));
  console.log(`| ${x.v} | ${x.pop} | ${efpk} · ${x.efE} | ${x.bpk} · ${x.bE} | ${x.fs} | ${x.pl} | ${x.pop?f(x.pl/x.pop,1):'-'} | ${x.bpk?f(x.pl/x.bpk,1):'-'} | ${x.U} | ${cls(x)} |`);
  T.pop+=x.pop;T.fs+=x.fs;T.pl+=x.pl;T.U+=x.U;T.bpk+=x.bpk;T.efpk+=efpk;T.bE+=x.bE;T.efE+=x.efE;
}
console.log(`| **세계 51** | ${f(T.pop)} | ${f(T.efpk)} · ${f(T.efE)} | ${f(T.bpk)} · ${f(T.bE)} | ${f(T.fs)} | ${f(T.pl)} | **${f(T.pl/T.pop,1)}** | **${f(T.pl/T.bpk,1)}** | ${f(T.U)} | |`);
