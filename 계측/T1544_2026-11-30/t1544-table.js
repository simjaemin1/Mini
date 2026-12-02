'use strict';
// t1544-table.js [판 폴더=/root/wt/r1544/runs] — ★끝 날(멈춤 날) 기록은 견줌에서 뺀다 · T1540 표 자(`계측/T1540_2026-11-30/t1540-table.js`) 그대로 · 판 줄만 T1544 것(안 끊은 판 u230on · 껐다 켠 판 c*on/off)
//   "처음 갈리는 날" = 껐다 켠 날 다음부터 인구(pop)·마을별 인구 지문(fp)이 처음 다른 날.
//   "처음 칸 다른 날" = 같은 기간 접은 칸 지문(h)의 어느 마을 · 세계 칸(V · W · econG)이 처음 다른 날(무작위 꼬리 이름 · 합 칸은 거름).
const fs = require('fs'), path = require('path');
const R = process.argv[2] || '/root/wt/r1544/runs';
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const load = (id) => { const f = path.join(R, id, 'obs', 'day-1020.jsonl'); if (!fs.existsSync(f)) return null; const m = new Map(); for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.day != null) m.set(r.day, r); } catch (e) {} } return m; };
const keys = (a, b, d, re) => { const x = a.get(d), y = b.get(d); if (!x || !y) return null; return Object.keys(x.h).filter((k) => x.h[k] !== y.h[k] && !NOISE.test(k) && (!re || re.test(k))); };
const rows = [
  ['u230on', 'c50on', 50, '켬 · 판 자 되살림'], ['u230on', 'c100on', 100, '켬 · 판 자 되살림'], ['u230on', 'c150on', 150, '켬 · 판 자 되살림'], ['u230on', 'c200on', 200, '켬 · 판 자 되살림'],
  ['u230on', 'c100k0b0on', 100, '켬 · 훅 끔(T1308_KEEP=0) + T1445_BOOT_BOUND=0'], ['u230on', 'c100off', 100, '끔(T1544_BANDIT_SAVE 없음) · ① 만'], ['u80nb', 'c50nb', 50, '도적 끔(ENABLE_BANDITS=0 · 안 끊은 쌍 u80nb) — 칸 줄 견줌용'],
];
const out = ['| 껐다 켠 판 | 저장 날 | 조건 | 저장 날까지 같음(지문) | 처음 갈리는 날(인구) | 그날 인구(안 끊음 ↔ 켠) | 저장 다음날 다른 마을·세계 칸 수 | 처음 다른 마을·세계 칸이 나온 날 | 끝 날 인구 차 |', '|---|---|---|---|---|---|---|---|---|'];
for (const [u, c, cut, note] of rows) {
  const U = load(u), C = load(c); if (!U || !C) { out.push(`| ${c} | ${cut} | ${note} | (판 없음) | | | | | |`); continue; }
  const mx = Math.min(Math.max(...C.keys()) - 1, Math.max(...U.keys()));   // ★[T1544] 껐다 켠 판의 끝 날 기록은 뺀다 — 멈춤 날 기록은 멈춤 팔(T722)이 날을 얼리고 마감 · 저장 큐를 비운 뒤라 안 끊은 판과 못 견준다(마디 1 의 멈춤 날 50 · 100 · 150 도 같은 꼴로 다르고 그다음 날은 같다 — 보고 T1544 2 절)
  let pre = 0, preBad = 0; for (let d = 1; d < cut; d++) { const x = U.get(d), y = C.get(d); if (!x || !y) continue; pre++; if (x.pop !== y.pop || x.fp !== y.fp) preBad++; }
  let fp = null, fk = null;
  for (let d = cut + 1; d <= mx; d++) { const x = U.get(d), y = C.get(d); if (!x || !y) continue; if (!fp && (x.pop !== y.pop || x.fp !== y.fp)) fp = d; if (!fk) { const k = keys(U, C, d, /^(V|W|econG)/); if (k && k.length) fk = d; } if (fp && fk) break; }
  const k1 = keys(U, C, cut + 1, /^(V|W|econG)/);
  const e = mx; const xe = U.get(e), ye = C.get(e);
  out.push(`| ${c} | ${cut} | ${note} | ${pre}날 중 다른 ${preBad} | ${fp || '안 갈림(~' + mx + ')'} | ${fp ? U.get(fp).pop + ' ↔ ' + C.get(fp).pop : ''} | ${k1 ? k1.length : ''} | ${fk || ''} | ${xe && ye ? e + '날 ' + xe.pop + ' ↔ ' + ye.pop : ''} |`);
}
console.log(out.join('\n'));
