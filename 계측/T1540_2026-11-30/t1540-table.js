'use strict';
// t1540-table.js [판 폴더=/home/user/t1540-out/runs] — 안 끊은 판(u230) ↔ 껐다 켠 판들의 날 지문 견줌 → 표(markdown)
//   칸 = obs/day-1020.jsonl 의 h{경로:해시}(깊이 ≤ 3 접은 합) · pop · fp.  "처음 갈리는 날" = 껐다 켠 날 다음부터 처음으로 pop · fp 또는 h 의 어느 칸이 다른 날.
const fs = require('fs'), path = require('path');
const R = process.argv[2] || '/home/user/t1540-out/runs';
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;   // 무작위 꼬리 이름(playerId · packId)이 섞이는 합 칸
const load = (id) => { const f = path.join(R, id, 'obs', 'day-1020.jsonl'); if (!fs.existsSync(f)) return null; const m = new Map(); for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.day != null) m.set(r.day, r); } catch (e) {} } return m; };
const cmp = (a, b, d) => { const x = a.get(d), y = b.get(d); if (!x || !y) return null; const ks = new Set([...Object.keys(x.h || {}), ...Object.keys(y.h || {})]); const dk = []; for (const k of ks) if (x.h[k] !== y.h[k] && !NOISE.test(k)) dk.push(k); return { pop: [x.pop, y.pop], fp: x.fp !== y.fp, dk }; };
const out = [];
const pairs = [['u230', 'c50', 50], ['u230', 'c100', 100], ['u230', 'c150', 150], ['u230', 'c200', 200], ['u230', 'c100k0', 100], ['u130b0', 'c100k0b0', 100], ['u130b0', 'c100b0', 100]];
out.push('| 껐다 켠 판 | 저장 날 | 같음 확인(≤저장 날) | 처음 갈리는 날 | 그날 인구(안 끊음 ↔ 켠) | 그날 다른 칸 수 | 처음 다른 칸(상위) |', '|---|---|---|---|---|---|---|');
for (const [u, c, cut] of pairs) {
  const U = load(u), C = load(c); if (!U || !C) { out.push(`| ${c} | ${cut} | (판 없음/덜 됨) | | | | |`); continue; }
  let maxC = Math.max(...C.keys()); let pre = 0, preBad = 0;
  for (let d = 1; d <= cut; d++) { const r = cmp(U, C, d); if (!r) continue; pre++; if (r.fp || r.dk.length) preBad++; }
  let first = null;
  for (let d = cut + 1; d <= maxC; d++) { const r = cmp(U, C, d); if (r && (r.fp || r.dk.length || r.pop[0] !== r.pop[1])) { first = [d, r]; break; } }
  out.push(`| ${c} | ${cut} | ${pre}날 중 다른 ${preBad} | ${first ? first[0] : '안 갈림(~' + maxC + ')'} | ${first ? first[1].pop.join(' ↔ ') : ''} | ${first ? first[1].dk.length : ''} | ${first ? first[1].dk.filter((k) => k.split(/[.\[]/).length <= 3).slice(0, 8).join(' · ') : ''} |`);
}
console.log(out.join('\n'));
