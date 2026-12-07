// T1810 표 5 — 마을 줄. node vil810.js a b <바탕 obs> <켬 obs>(폴더 여럿은 + 로 이음 · 뒤가 덮음) [n=5] — 바탕에서 a~b "그 밖 죽음"(dead − old − starved) 많은 마을 n 곳, 두 팔의 그 기간 줄
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const [A0, B0] = [+process.argv[2], +process.argv[3]], [a, b] = [A0, B0], dirs = process.argv.slice(4).filter((x) => isNaN(+x)), n = +(process.argv.slice(4).find((x) => !isNaN(+x)) || 5);
const rdL = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : fs.existsSync(p + '.gz') ? zlib.gunzipSync(fs.readFileSync(p + '.gz')).toString() : '';
function load(dirs) {
  const D = new Map(), V = new Map(), K = new Map();
  for (const dir of dirs.split('+')) {
  for (const l of rdL(path.join(dir, 't1655-k-1020.days.jsonl')).split('\n')) if (l) { const j = JSON.parse(l); D.set(j.day, new Map(j.rows.map((r) => [r[0], r]))); }
  for (const l of rdL(path.join(dir, 't1655-k-1020.days79.jsonl')).split('\n')) if (l) { const j = JSON.parse(l); V.set(j.day, new Map(j.v.map((r) => [r[0], r]))); }
  for (const f of fs.readdirSync(dir).filter((f) => /^k-.*\.jsonl$/.test(f))) for (const l of rdL(path.join(dir, f)).split('\n')) if (l) { const j = JSON.parse(l); K.set(j.d, new Map(j.r.map((r) => [r[0], r]))); }
  }
  const near = (d) => { for (let e = d; e > d - 5; e--) if (D.has(e)) return D.get(e); };
  return { D, V, K, near };
}
const A = dirs.map(load);
function row(S, vid, a = A0, b = B0) {
  const p = S.near(a - 1), q = S.near(b); const P = p && p.get(vid), Q = q && q.get(vid); if (!P || !Q) return null;
  let born = 0, prev = null; for (let d = a; d <= b; d++) { const r = S.D.get(d) && S.D.get(d).get(vid); if (!r) continue; const bb = r[8] || 0; born += prev == null ? 0 : (bb >= prev ? bb - prev : bb); prev = bb; }
  let fc = 0, fn = 0, fsd = 0, wm = 0, hs = 0, gd = 0, gn = 0, war0 = null, war1 = null;
  for (let d = a; d <= b; d++) { const k = S.K.get(d) && S.K.get(d).get(vid); if (k) { if (k[2] != null) { fc += k[2]; fn++; if (k[2] < 1) fsd++; } if (k[9] != null) hs += k[9]; if (k[17] != null) { if (war0 == null) war0 = k[17]; war1 = k[17]; } }
    const v = S.V.get(d) && S.V.get(d).get(vid); if (v && v[11] > 0) { gd += v[12] / v[11]; gn++; } }
  return { N: `${P[1]} → ${Q[1]}`, fc: fn ? (fc / fn).toFixed(2) : '–', fsd, health: fn ? (hs / fn).toFixed(2) : '–', dead: Q[4] - P[4], other: (Q[4] - P[4]) - (Q[6] - P[6]) - (Q[5] - P[5]), st: Q[5] - P[5], old: Q[6] - P[6], war: war1 != null ? war1 - war0 : '–', born, left: Q[7] - P[7], gran: gn ? (gd / gn).toFixed(1) : '–' };
}
const RK = (process.env.RANK || '').split('-').map(Number), ra = RK[0] || A0, rb = RK[1] || B0;   // ★[T1838] 줄 세울 기간(RANK=a-b · 없으면 같은 기간)
const B = A[0], last = B.near(rb), ids = [...last.keys()];
const top = ids.map((v) => [v, row(B, v, ra, rb)]).filter((x) => x[1]).sort((x, y) => y[1].other - x[1].other).slice(0, n);
console.log('| 마을 | 팔 | 사람 | 땔감 충당 평균 | 모자란 날 | 건강 평균 | 죽음 합 | 그 밖(식) | 굶어 | 늙어 | 싸움 | 출생 | 떠남 | 곳간 날치 평균 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const LB = (process.env.LABELS || '바탕,T1457 켬').split(',');
for (const [v] of top) for (const [i, S] of A.entries()) { if (process.env.RANK && i === 0) continue; const r = row(S, v); if (!r) continue; console.log(`| ${v} | ${LB[i] || i} | ${r.N} | ${r.fc} | ${r.fsd} | ${r.health} | ${r.dead} | ${r.other} | ${r.st} | ${r.old} | ${r.war} | ${r.born} | ${r.left} | ${r.gran} |`); }
