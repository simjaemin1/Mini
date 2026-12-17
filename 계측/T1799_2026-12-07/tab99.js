// T1799 표 — node tab99.js <off war.json> <on war.json> <날> [t1696obs 들(tlog 로 사 온 무기)…]
const fs=require('fs'),zlib=require('zlib');
const [FA,FB,D,...OBS]=process.argv.slice(2);
const L=f=>JSON.parse(f.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(f)):fs.readFileSync(f));
const bought={off:{},on:{}};
for(const s of OBS){const [arm,f]=s.split('=');const o=L(f);if(arm!=='both')for(const t of o.tlog||[]){const [d,from,to,res,amt]=t;if(res==='weapon'&&d<=+D){bought[arm][to]=(bought[arm][to]||0)+(+amt||0);}}
  if(arm==='both'){for(const t of o.tlog||[]){const [d,from,to,res,amt]=t;if(res==='weapon'&&d<=+D){bought.off[to]=(bought.off[to]||0)+(+amt||0);bought.on[to]=(bought.on[to]||0)+(+amt||0);}}}}
const f2=x=>x==null?'-':(+x).toFixed(2),f1=x=>x==null?'-':(+x).toFixed(1);
function arm(file,tag){const r=JSON.parse(fs.readFileSync(file))[D];if(!r){console.log('없음',tag,D);return null;}
  console.log(`\n### ${tag} · 날 ${D} · 부르기 앞뒤 세계 지문 같음: ${r.same}`);
  console.log('| 마을 | 사람 | 전사 | 무기 곳간 | 품질 | 검 비중 | 주석 땅 | 주석 곳간 | 청동 자격 | 부은 청동 누계 | 사 온 무기(교역 기록) | 방어 청동전사 / 석검 / 전체 | 원정 청동전사 / 석검 / 전체 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const W={dC:0,dT:0,wC:0,wT:0,vil:0,vilNoCast:0,castZero:0,names:[],noCast:[],cz:[]};
  for(const x of r.rows){const b=bought[tag][x.name]||0;const dc=x.def?x.def.champ:0,wc=x.war?x.war.champ:0;
    console.log(`| ${x.name} | ${x.N} | ${x.warrior} | ${f1(x.weapon)} | ${f2(x.weapQ)} | ${f2(x.swordFrac)} | ${f2(x.landTin)} | ${f1(x.tin)} | ${x.capable?'예':'-'} | ${f1(x.bzMade)} | ${f1(b)} | ${x.def?`${dc} / ${x.def.dagger} / ${x.def.total}`:'-'} | ${x.war?`${wc} / ${x.war.dagger} / ${x.war.total}`:'-'} |`);
    W.dC+=dc;W.dT+=x.def?x.def.total:0;W.wC+=wc;W.wT+=x.war?x.war.total:0;
    if(dc>0||wc>0){W.vil++;W.names.push(x.name);if(!(x.bzMade>0)&&!(b>0)){W.vilNoCast++;W.noCast.push(x.name);}}
    if(x.bzMade>0&&dc===0&&wc===0){W.castZero++;W.cz.push(x.name);} }
  return W;}
const A=arm(FA,'off'),B=arm(FB,'on');
const P=(n,d)=>d?(100*n/d).toFixed(1)+' %':'-';
console.log(`\n### 세계 한 줄 · 날 ${D} (끔 ↔ 켬)`);
console.log(`- 싸울 사람 가운데 청동전사: 방어 ${A.dC}/${A.dT} (${P(A.dC,A.dT)}) ↔ ${B.dC}/${B.dT} (${P(B.dC,B.dT)}) · 원정 ${A.wC}/${A.wT} (${P(A.wC,A.wT)}) ↔ ${B.wC}/${B.wT} (${P(B.wC,B.wT)})`);
console.log(`- 청동전사가 서는 마을: ${A.vil} ↔ ${B.vil} / 51 (끔: ${A.names.join(' · ')} / 켬: ${B.names.join(' · ')})`);
console.log(`- 그 가운데 한 번도 안 붓고 안 사 온 마을: ${A.vilNoCast} ↔ ${B.vilNoCast} (${A.noCast.join(' · ')||'없음'} / ${B.noCast.join(' · ')||'없음'})`);
console.log(`- 부었는데 청동전사 0: ${A.castZero} ↔ ${B.castZero} (${A.cz.join(' · ')||'없음'} / ${B.cz.join(' · ')||'없음'})`);
