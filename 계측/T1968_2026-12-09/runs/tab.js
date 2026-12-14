// node tab.js <seed…> — T1968 서버 400날 끔 · 띠 · ⓒᶠ(T1954) · ⓓᶠ 셋(T1968) + K 위 출생 몫 + 떠남 30날 칸
const fs=require('fs');const rd=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse).filter(x=>x.r):null;
const P={off:'/tmp/t1954/srv/off-',fake:'/tmp/t1954/srv/fake-',df:'/tmp/t1954/srv/df-',df3:'/tmp/t1968/srv/df3-'};
const NM={off:'끔(정본 판틀)',fake:'띠(가짜 일)',df:'ⓒᶠ 둘(T1954)',df3:'ⓓᶠ 셋'};
const out=['| 시드 | 팔 | 날 400 사람 | 출생 | K 위 출생 몫 | 굶어 죽음 | 자연사 | 싸움 | 떠남 | 빈 마을 | 농촌9 · 10 · 18 · 20 |','|---|---|---|---|---|---|---|---|---|---|---|'];
const em30=['| 시드 | 팔 | 떠남 30날 칸(1 ~ 30 · 31 ~ 60 …) |','|---|---|---|'];
for(const sd of process.argv.slice(2))for(const a of Object.keys(P)){const L=rd(`${P[a]}${sd}.jsonl`);if(!L)continue;
const S={b:0,bk:0,fd:0,nat:0,war:0,em:0};const E=[];for(const x of L){const i=Math.floor((x.d-1)/30);for(const r of x.r){const b=Math.max(0,r[2]);S.b+=r[2];if(r[17])S.bk+=b;S.fd+=r[4];S.nat+=r[5];S.war+=r[6];S.em+=r[9];E[i]=(E[i]||0)+r[9];}}
const last=L.find(y=>y.d===400)||L[L.length-1];const pop=last.r.reduce((s,r)=>s+r[1],0);const g=n=>{const r=last.r.find(r=>r[0]===n);return r?r[1]:'—'};
out.push(`| ${sd} | ${NM[a]} | ${pop}${last.d!==400?' (날 '+last.d+')':''} | ${S.b} | ${(100*S.bk/Math.max(1,S.b)).toFixed(1)} % | ${S.fd} | ${S.nat} | ${S.war} | ${S.em} | ${last.r.filter(r=>r[1]===0).length} | ${['농촌9','농촌10','농촌18','농촌20'].map(g).join(' · ')} |`);
em30.push(`| ${sd} | ${NM[a]} | ${Array.from(E,v=>v||0).join(' · ')} |`);}
console.log(out.join('\n')+'\n\n'+em30.join('\n'));
