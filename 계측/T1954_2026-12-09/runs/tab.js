// node tab.js <seed…> — 서버 400날 끔 · 띠 · ⓓᶠ 줄(t1894-srv 관찰기 · 가짜 일 로그)
const fs=require('fs');const rd=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse).filter(x=>x.r):null;
const out=['| 시드 | 팔 | 날 400 사람 | 출생 | 굶어 죽음 | 자연사 | 싸움 | 떠남 | 빈 마을(끝) | 농촌9 · 10 · 18 · 20 |','|---|---|---|---|---|---|---|---|---|---|'];
for(const sd of process.argv.slice(2))for(const a of ['off','fake','df']){const L=rd(`/tmp/t1954/srv/${a}-${sd}.jsonl`);if(!L)continue;
const S={b:0,fd:0,nat:0,war:0,em:0};for(const x of L)for(const r of x.r){S.b+=r[2];S.fd+=r[4];S.nat+=r[5];S.war+=r[6];S.em+=r[9];}
const last=L.find(y=>y.d===400)||L[L.length-1];const pop=last.r.reduce((s,r)=>s+r[1],0);const g=n=>{const r=last.r.find(r=>r[0]===n);return r?r[1]:'—'};
out.push(`| ${sd} | ${a==='off'?'끔(정본 판틀)':a==='fake'?'띠(가짜 일)':'ⓓᶠ'} | ${pop}${last.d!==400?' (날 '+last.d+')':''} | ${S.b} | ${S.fd} | ${S.nat} | ${S.war} | ${S.em} | ${last.r.filter(r=>r[1]===0).length} | ${['농촌9','농촌10','농촌18','농촌20'].map(g).join(' · ')} |`);}
console.log(out.join('\n'));
