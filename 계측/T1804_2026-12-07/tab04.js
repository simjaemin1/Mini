// T1804 표 — node tab04.js <날> <이름=war.json>…
const fs=require('fs');const [D,...A]=process.argv.slice(2);
const f2=x=>x==null?'-':(+x).toFixed(2),f1=x=>x==null?'-':(+x).toFixed(1),P=(n,d)=>d?(100*n/d).toFixed(1)+' %':'-';
const W=[];
for(const s of A){const [tag,f]=s.split('=');const r=JSON.parse(fs.readFileSync(f))[D];if(!r){console.log('없음',tag,D);continue;}
  const w={tag,same:r.same,dC:0,dT:0,wC:0,wT:0,vil:[],castZero:[],war:0,bz:0,st:0,poured:0,fd:0,pop:0,smCh:0,smWood:0,kW:0,kC:0,ch:0};
  for(const x of r.rows){const dc=x.def?x.def.champ:0,wc=x.war?x.war.champ:0;w.dC+=dc;w.dT+=x.def?x.def.total:0;w.wC+=wc;w.wT+=x.war?x.war.total:0;
    if(dc>0||wc>0)w.vil.push(x.name+(x.bzMade>0?'':'(안 부음)'));if(x.bzMade>0&&dc===0&&wc===0)w.castZero.push(x.name+(x.warrior?'':'(전사 0)'));
    w.war+=x.warrior;w.bz+=x.bzMade;w.st+=x.stMade;if(x.bzMade>0)w.poured++;w.fd+=x.fdDead||0;w.pop+=x.N;w.smCh+=x.smCh||0;w.smWood+=x.smWood||0;w.kW+=x.kilnWood||0;w.kC+=x.kilnCh||0;w.ch+=x.charcoal||0;}
  w.r=r;W.push(w);}
console.log(`### 세계 한 줄 · 날 ${D}`);
console.log('| 팔 | 지문 같음 | 청동전사 방어 | 청동전사 원정 | 서는 마을 | 부었는데 0 | 전사 합 | 청동 부음 누계 | 석검 만듦 누계 | 부은 마을 | `_fdDeadTot` | 사람 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const w of W)console.log(`| ${w.tag} | ${w.same} | ${w.dC}/${w.dT} (${P(w.dC,w.dT)}) | ${w.wC}/${w.wT} (${P(w.wC,w.wT)}) | ${w.vil.length}: ${w.vil.join(' · ')||'-'} | ${w.castZero.length}: ${w.castZero.join(' · ')||'-'} | ${w.war} | ${f1(w.bz)} | ${f1(w.st)} | ${w.poured} | ${w.fd} | ${w.pop} |`);
console.log(`\n### 숯 · 나무 누계(날 ${D}) — 제련이 뺀 숯 · 통나무(노천) · 숯가마가 쓴 통나무 · 구운 숯 · 곳간 숯`);
for(const w of W)console.log(`- ${w.tag}: 제련 숯 ${f1(w.smCh)} · 제련 통나무 ${f1(w.smWood)} · 숯가마 통나무 ${f1(w.kW)} → 숯 ${f1(w.kC)} · 곳간 숯 ${f1(w.ch)}`);
for(const w of W){console.log(`\n### 마을 표 · ${w.tag} · 날 ${D}`);
  console.log('| 마을 | 사람 | 전사 | 무기 곳간 | 품질 | 검 비중 | 장부 청동 몫 | 장부 청동 자루 | 주석 땅 | 주석 곳간 | 청동 자격 | 부은 청동 누계 | 석검 누계 | 방어 청동/석검/전체 | 원정 청동/석검/전체 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for(const x of w.r.rows){if(!(x.N>0))continue;const g=m=>m?`${m.champ} / ${m.dagger} / ${m.total}`:'-';
    console.log(`| ${x.name} | ${x.N} | ${x.warrior} | ${f1(x.weapon)} | ${f2(x.weapQ)} | ${f2(x.swordFrac)} | ${f2(x.q1344)} | ${f1(x.bzStock)} | ${f2(x.landTin)} | ${f1(x.tin)} | ${x.capable?'예':'-'} | ${f1(x.bzMade)} | ${f1(x.stMade)} | ${g(x.def)} | ${g(x.war)} |`);}}
