// T1779 덧붙임 — 출생이 가장 크게 갈린 세 마을: 갈린 날 출생 문 값 · 앞 10날 원석 · 쇠 · 식량 들고 남
// 쓰기: node gate79.js <바탕 run> <켬 run>
const fs=require('fs'),path=require('path');const [BD,OD]=process.argv.slice(2);
const J=(d,f)=>JSON.parse(fs.readFileSync(path.join(d,f)));
const gA=J(BD,'seg-400.gate'), gB=J(OD,'seg-400.gate'), oA=J(BD,'seg-400.t1696obs'), oB=J(OD,'seg-400.t1696obs');
const born=(o,v)=>{const L=o.ledger[v];if(!L)return 0;let s=0;for(let i=8;i<=11;i++){const b=L.blk[i];if(b)s+=b.born||0;}return s;};
const vs=[...new Set([...Object.keys(gA),...Object.keys(gB)])].filter(v=>v!=='__err');
const rows=vs.map(v=>({v,a:born(oA,v),b:born(oB,v)})).map(r=>({...r,d:r.b-r.a})).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d));
let ta=0,tb=0;rows.forEach(r=>{ta+=r.a;tb+=r.b;});
console.log(`출생 401 ~ 600 세계 끔 ${ta} ↔ 켬 ${tb} · 갈린 마을 ${rows.filter(r=>r.d).length}/${rows.length}`);
console.log('| 마을 | 출생 끔 ↔ 켬 |');console.log('|---|---|');rows.slice(0,8).forEach(r=>console.log(`| ${r.v} | ${r.a} ↔ ${r.b} (${r.d>0?'+':''}${r.d}) |`));
const M=g=>{const m={};for(const v in g){if(v==='__err')continue;m[v]=new Map(g[v].map(r=>[r[0],r]));}return m;};
const MA=M(gA),MB=M(gB);
const key=r=>r?JSON.stringify([r[1],r[7],r[8],r[9]&&+r[9].toFixed(4)]):'x';
const keyAll=r=>r?JSON.stringify(r.slice(1,10)):'x';
const tl=(o,v,lo,hi)=>{let inn={},out={};for(const t of o.tlog||[]){const [d,f,to,res,amt]=t;if(d<lo||d>hi)continue;if(to===v){inn[res]=(inn[res]||0)+(+amt||0);}if(f===v){out[res]=(out[res]||0)+(+amt||0);}}
 const fm=x=>Object.entries(x).map(([k,n])=>`${k} ${(Math.round(n*10)/10)}`).join(' · ')||'0';return `들옴 ${fm(inn)} / 나감 ${fm(out)}`;};
const dp=r=>{if(!r)return '-';const q=r[10]||{};return `N ${r[1]} · 문1297 ${r[7]} · R1306 ${r[8]} · dP누적 ${r[9]==null?'-':(+r[9]).toFixed(3)} · K ${q.K} · logi ${q.logi} · 굶주림 ${q.hunger} · 건강 ${q.health} · 행복 ${q.happy} · 집 ${q.housing} · 막힘 ${q.gated} · 곳간날치 ${r[2]==null?'-':(+r[2]).toFixed(1)}`;};
for(const r of rows.slice(0,3)){
  const v=r.v;let d0=null,d1=null;
  for(let d=401;d<=600;d++){const a=MA[v]&&MA[v].get(d),b=MB[v]&&MB[v].get(d);if(d1==null&&keyAll(a)!==keyAll(b))d1=d;if(d0==null&&key(a)!==key(b)){d0=d;}if(d0!=null&&d1!=null)break;}
  console.log(`\n### ${v} — 출생 끔 ${r.a} ↔ 켬 ${r.b}`);
  console.log(`첫 칸 갈림(원석 · 쇠 · 곳간 포함) 날 ${d1} · 출생 문 칸(N · 문 · R · dP) 갈림 날 ${d0}`);
  const d=d0||d1; if(!d) continue;
  console.log(`- 끔 날 ${d}: ${dp(MA[v].get(d))}`);console.log(`- 켬 날 ${d}: ${dp(MB[v].get(d))}`);
  const st=(Mx,dd)=>{const r=Mx[v].get(dd);return r?`원석 ${(+r[3]).toFixed(1)} · 구리 ${(+r[4]).toFixed(1)} · 주석 ${(+r[5]).toFixed(1)} · 청동 ${r[6]} · 곳간날치 ${r[2]==null?'-':(+r[2]).toFixed(1)} · 식량일꾼 ${r[11]} · 광부 ${r[12]}`:'-';};
  console.log(`- 앞 10날 곳간(날 ${d-10} → ${d}) 끔: ${st(MA,d-10)} → ${st(MA,d)}`);
  console.log(`- 앞 10날 곳간(날 ${d-10} → ${d}) 켬: ${st(MB,d-10)} → ${st(MB,d)}`);
  console.log(`- 앞 10날 교역 끔: ${tl(oA,v,d-10,d)}`);console.log(`- 앞 10날 교역 켬: ${tl(oB,v,d-10,d)}`);
}
