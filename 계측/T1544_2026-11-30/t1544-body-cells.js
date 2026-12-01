// t1544-body-cells.js [판 폴더=/root/wt/r1544/runs] — 껐다 켠 다음날 ~ 끝 날 앞까지 몸 칸(`P[…]` · `S.bodyExits` · `V[*].npcPids`)이 안 끊은 판과 다른 칸 수 · 그리고 되살린 순간 덤프의 몸 수 · 직업별(도적 포함)
const fs = require('fs'), path = require('path'); const R = process.argv[2] || '/root/wt/r1544/runs';
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const L = (id) => { const m = new Map(); for (const l of fs.readFileSync(path.join(R, id, 'obs', 'day-1020.jsonl'), 'utf8').split('\n')) { if (!l) continue; const r = JSON.parse(l); m.set(r.day, r); } return m; };
const U = L('u230on'); const out = ['| 껐다 켠 판 | 날 | 몸 칸 다른 칸 수 | 처음 다른 날 | 예 | 되살린 순간 몸(안 끊음 ↔ 켠) | 되살린 순간 도적 몸(안 끊음 ↔ 켠) | 안 끊은 판에만 있는 몸 |', '|---|---|---|---|---|---|---|---|'];
for (const [c, a, b] of [['c50on', 51, 79], ['c100on', 101, 129], ['c150on', 151, 179], ['c200on', 201, 229], ['c100k0b0on', 101, 129], ['c100off', 101, 129]]) {
  const C = L(c); const s = new Set(); let first = null;
  for (let d = a; d <= b; d++) { const x = U.get(d), y = C.get(d); for (const k of Object.keys(x.h)) if (x.h[k] !== y.h[k] && !NOISE.test(k) && /^(P\[|S\.bodyExits|V\[\*\]\.npcPids)/.test(k)) { s.add(k); if (first == null) first = d; } }
  const cut = a - 1, fu = path.join(R, 'u230on', 'obs', `dump-1020-d${cut}-u230on.json`), fc = path.join(R, c, 'obs', `dump-1020-d${cut}-${c}-first.json`);
  let bodies = '', bandits = '', only = '';
  if (fs.existsSync(fu) && fs.existsSync(fc)) { const A = JSON.parse(fs.readFileSync(fu)), B = JSON.parse(fs.readFileSync(fc)); const sj = (D) => { const m = {}; for (const k of Object.keys(D)) { const r = /^P\[([^\]]+)\]\.simJob$/.exec(k); if (r) m[r[1]] = D[k]; } return m; }; const SA = sj(A), SB = sj(B); const nb = (S) => Object.values(S).filter((v) => v === 'sbandit').length;
    bodies = `${Object.keys(SA).length} ↔ ${Object.keys(SB).length}`; bandits = `${nb(SA)} ↔ ${nb(SB)}`; only = Object.keys(SA).filter((p) => !(p in SB)).map((p) => `${p}(${SA[p].slice(1)})`).join(' · ') || '없음'; }
  out.push(`| ${c} | ${a} ~ ${b} | ${s.size} | ${first || '—'} | ${[...s].slice(0, 4).map((k) => '`' + k + '`').join(' · ')} | ${bodies} | ${bandits} | ${only} |`);
}
console.log(out.join('\n'));
