// T1844 표: node 계측/T1844_2026-12-07/table.js <off.jsonl> <on.jsonl> [덩이 날=10]
const fs = require('fs'); const [fa, fb, nb] = process.argv.slice(2); const N = +nb || 10;
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
const A = rd(fa), B = rd(fb);
const blk = (L) => { const out = []; for (let i = 0; i < L.length; i += N) { const s = L.slice(i, i + N), last = s[s.length - 1], prev = i ? L[i - 1] : null;
  const S = (k) => s.reduce((a, r) => a + (+r[k] || 0), 0); const res = {}; for (const r of s) for (const k in r.lootRes) res[k] = (res[k] || 0) + r.lootRes[k];
  out.push({ d: `${s[0].d}~${last.d}`, loot: S('loot'), lootAmt: +S('lootAmt').toFixed(1), res: Object.entries(res).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' · ') || '—', tk: last.tk - (prev ? prev.tk : 0),
    calls: S('calls'), hitO: S('hitO'), hitI: S('hitI'), hitOArr: S('hitOArr'), gangs: last.gangs, members: last.members, midArr: S('midArr'), midArrRaided: S('midArrRaided'),
    arr: (last.t1789.arr | 0) - (prev ? prev.t1789.arr | 0 : 0), set: (last.t1789.set | 0) - (prev ? prev.t1789.set | 0 : 0), cpuMax: Math.max(...s.map((r) => r.cpu)) }); } return out; };
const head = '| 날 | 약탈 | 빼앗긴 양(품목) | 행상 죽음 | 만남 물음 | 만남 바깥길 · 귀로 | 바깥길 만남 중 같은 걸음 도착 | 단 · 총원 | 하루 한가운데 도착(그중 길에서 털린 것) | 장 손님 도착 · 정산 | 하루 CPU 초 최대 |\n|---|---|---|---|---|---|---|---|---|---|---|';
const row = (r) => `| ${r.d} | ${r.loot} | ${r.lootAmt}${r.loot ? ' (' + r.res + ')' : ''} | ${r.tk} | ${r.calls} | ${r.hitO} · ${r.hitI} | ${r.hitOArr} | ${r.gangs} · ${r.members} | ${r.midArr} (${r.midArrRaided}) | ${r.arr} · ${r.set} | ${r.cpuMax} |`;
for (const [n, L] of [['끔', A], ['켬', B]]) { console.log(`\n### ${n} (${L.length}날)\n` + head); for (const r of blk(L)) console.log(row(r)); }
const la = A[A.length - 1], lb = B[B.length - 1], pc = (a, b) => a ? ((b - a) / a * 100).toFixed(1) + ' %' : '—';
const cs = (L) => L.slice(1).reduce((a, r) => a + r.cpu, 0) / (L.length - 1);
console.log(`\n### 세계 줄(날 ${la.d} 끝)\n| 줄 | 끔 | 켬 | 켬 − 끔 |\n|---|---|---|---|`);
for (const [k, n] of [['pop', '사람'], ['fd', '굶어 죽음 누계'], ['gran', '곳간 합'], ['tl', '교역 기록 수'], ['car', '떠난 캐러밴 누계'], ['bLoot', '도적 약탈 누계(도적 층)'], ['tk', '행상 죽음 누계'], ['raided', '털린 캐러밴 누계']]) console.log(`| ${n} | ${la[k]} | ${lb[k]} | ${pc(la[k], lb[k])} |`);
console.log(`| 하루 CPU 초(날 1 ~ · 평균) | ${cs(A).toFixed(1)} | ${cs(B).toFixed(1)} | ${pc(cs(A), cs(B))} |`);
