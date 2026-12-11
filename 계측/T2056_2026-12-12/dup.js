// T2056 덧 — 시드 1020 첫 100날 · 묶음(k) ↔ 도적 켠 정본(canon100) · 10날 걸음
const fs=require('fs');const rd=(t)=>JSON.parse(fs.readFileSync(`/tmp/t2056/obs-${t}.s1020.json`)).EX;
const A={'정본':rd('canon100'),'묶음':rd('k')};
const grp=(jb)=>({farmer:'농부',fisher:'어부',lumberjack:'나무꾼',hunter:'사냥꾼',forager:'채집',miner:'광부'}[jb]||(['mason','smith','cook','tailor','weaponsmith','armorer','carpenter','potter','weaver','tanner','brewer'].includes(jb)?'장인':'그 밖'));
const med=(a)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[(a.length-1)>>1]:null;};
const G=['농부','어부','나무꾼','사냥꾼','채집','광부','장인','그 밖'];
for(const [nm,E] of Object.entries(A)){console.log(`\n## ${nm}`);console.log('| 날 | '+G.join(' | ')+' | 출생 | 주거 합(날 머리) | 사람 | 집 문 닫힌 마을(날 머리) | 집 문에 막힌 마을-날 | 늘림 > 0 | 늘림 ≤ 0(문 밖) | 먹을 것 날치 가운데 |');console.log('|'+'---|'.repeat(G.length+10));
 for(let k=0;k<=90;k+=10){const row=(E.jobPD||{})[k]||{};const g={};for(const [jb,c] of Object.entries(row)){const x=grp(jb);g[x]=(g[x]||0)+c;}const h=(E.h100||{})[k]||{};const ga=(E.gate100||{})[k]||{};
  console.log(`| ${k} ~ ${k+9} | `+G.map(x=>Math.round(g[x]||0).toLocaleString()).join(' | ')+` | ${(E.bDay||{})[k]||0} | ${Math.round(h.housing||0).toLocaleString()} | ${(h.N||0).toLocaleString()} | ${h.full??'-'} | ${ga.gated??'-'} | ${ga.dpPos??'-'} | ${ga.dpNonPos??'-'} | ${h.fd?med(h.fd):'-'} |`);}
 const tot={};for(let k=0;k<=90;k+=10){for(const [jb,c] of Object.entries((E.jobPD||{})[k]||{})){const x=grp(jb);tot[x]=(tot[x]||0)+c;}}console.log('합(날 0 ~ 99): '+G.map(x=>x+' '+Math.round(tot[x]||0).toLocaleString()).join(' · '));
 const pk={};for(let k=0;k<=90;k+=10)for(const [key,c] of Object.entries((E.pick100||{})[k]||{}))pk[key]=(pk[key]||0)+c;console.log('피커 나간 자리(날 0 ~ 100) 위 8: '+Object.entries(pk).sort((a,b)=>b[1]-a[1]).slice(0,8).map(e=>e.join('×')).join(' · '));}
