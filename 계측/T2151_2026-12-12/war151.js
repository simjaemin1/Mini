// T2151 덧 표: node war151.js out/z1020.o151.json out/n1020.o151.json
const L=process.argv.slice(2).map(f=>[f.match(/(\w+)\.o151/)[1],require(require('path').resolve(f))]);
console.log('| 판 | 날 | 사람 | 전사 | 전사 목표 합 | 평시 몫(3 %) 합 | 목표 > 평시 마을(위협) | 목표 대비 찬 몫 | 무기 곳간 | 무기 ÷ 전사 | 갑옷 곳간 | 갑옷 ÷ 전사 | 갑옷장이 | 털린 캐러밴 누계 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const [t,j] of L){for(const d of [100,200,300,399]){const m=j.M[d];if(!m)continue;const V=Object.values(m);const s=k=>V.reduce((a,v)=>a+(+v[k]||0),0);const w=s('w');
console.log(`| ${t==='z1020'?'넷 \'0\'':'넷 켬'} | ${d} | ${s('N').toLocaleString()} | ${w} | ${s('wt')} | ${s('peace')} | ${V.filter(v=>v.wt>v.peace).length} | ${Math.round(100*w/s('wt'))} % | ${Math.round(s('we')).toLocaleString()} | ${(s('we')/Math.max(1,w)).toFixed(1)} | ${Math.round(s('ar'))} | ${(s('ar')/Math.max(1,w)).toFixed(2)} | ${s('as')} | ${s('raided')} |`);}}
console.log('\n| 판 | 싸움 죽음 | 친 쪽(원정 나간 몸 · 집에 남은 이) | 막은 쪽(막으러 나선 몸 · 집 주민) |\n|---|---|---|---|');
for(const [t,j] of L){const r=j.rm;console.log(`| ${t==='z1020'?'넷 \'0\'':'넷 켬'} | ${r.atkDraft+r.defDraft+r.atkHome+r.defHome+r.other} | ${r.atkDraft+r.atkHome}(${r.atkDraft} · ${r.atkHome}) | ${r.defDraft+r.defHome}(${r.defDraft} · ${r.defHome}) |`);}
