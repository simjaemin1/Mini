// @harness-only  T1879 마디 표: long.jsonl → 마디 끝(날 D)마다 사람 · 출생(ΔN + Δ죽음 + Δ떠남 · 들어옴 섞임) · 죽음 까닭별 · 떠남 · 빈 마을 ·
//   사람 ≥ 주거 마을-날 % · gated 마을-날 % · 집 칸 · 침상 · 통나무 0 마을-날 % · 식량 일치 가운데 · 하루 초(progress.json 마디 초 ÷ 날 — 가상 시계라 관찰기 벽 간격은 못 씀)
const fs = require('fs');
const rows = {}; for (const l of fs.readFileSync(process.argv[2], 'utf8').trim().split('\n')) { const x = JSON.parse(l); if (x.r && rows[x.d] == null) rows[x.d] = x; }
const ends = (process.argv[3] || '60').split(',').map(Number);
const P = process.argv[4] ? JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) : { segs: [] };
const S = (x, i) => Object.values(x.r).reduce((s, r) => s + (+r[i] || 0), 0);
const med = (a) => { a = a.filter((q) => q != null).sort((p, q) => p - q); return a.length ? a[a.length >> 1] : null; };
console.log('| 마디 | 날 | 사람 | 출생+들어옴 | 죽음(굶음 · 늙음 · 전쟁 · 짐승) | 떠남 | 빈 마을 | 사람 ≥ 주거 | gated | 집 칸 | 침상 | 통나무 0 | 식량 일치 가운데 | 하루 초 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
let prev = 0;
for (const e of ends) {
  const A = rows[prev] || null, B = rows[e]; if (!B) { console.log(`| ${prev} → ${e} | (못 닿음) |`); break; }
  let vd = 0, ge = 0, gt = 0, w0 = 0; const walls = [];
  for (let d = prev + 1; d <= e; d++) { const x = rows[d]; if (!x) continue; if (x.wall) walls.push(x.wall / 1000);
    for (const r of Object.values(x.r)) { vd++; if (r[7] != null && r[0] >= r[7]) ge++; if (r[13]) gt++; if (!(r[10] > 0)) w0++; } }
  const d0 = A ? [0, 1, 2, 3, 4, 5, 6].map((i) => S(A, i)) : [408, 0, 0, 0, 0, 0, 0];
  const d1 = [0, 1, 2, 3, 4, 5, 6].map((i) => S(B, i));
  const born = (d1[0] - d0[0]) + (d1[1] - d0[1]) + (d1[6] - d0[6]);
  const empty = Object.values(B.r).filter((r) => r[0] === 0).length;
  const pc = (k) => (100 * k / vd).toFixed(1) + ' %';
  console.log(`| ${prev} → ${e} | ${e} | ${d1[0]} | ${born} | ${d1[1] - d0[1]}(${d1[2] - d0[2]} · ${d1[3] - d0[3]} · ${d1[4] - d0[4]} · ${d1[5] - d0[5]}) | ${d1[6] - d0[6]} | ${empty} | ${pc(ge)} | ${pc(gt)} | ${S(B, 9)} | ${S(B, 8)} | ${pc(w0)} | ${med(Object.values(B.r).map((r) => r[11]))} | ${(() => { const g = P.segs.find((q) => q.from === prev && q.to === e); return g ? (g.sec / (e - prev)).toFixed(0) : '(도는 중)'; })()} |`);
  prev = e;
}
