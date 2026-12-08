// T1800 덧붙임 — 덩이마다 사람 증감 가르기 + 출생 문 줄. node why76.js <obs 폴더> [덩이들 a-b,...]
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const dir = process.argv[2], W = (process.argv[3] || '541-570,571-600,601-630,631-659').split(',').map((s) => s.split('-').map(Number));
const rd = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : zlib.gunzipSync(fs.readFileSync(p + '.gz')).toString('utf8'); };
const D = new Map(); for (const l of rd('t1655-k-1020.days.jsonl').trim().split('\n')) { const j = JSON.parse(l); D.set(j.day, new Map(j.rows.map((r) => [r[0], r]))); }
const V79 = new Map(); for (const l of rd('t1655-k-1020.days79.jsonl').trim().split('\n')) { const j = JSON.parse(l); V79.set(j.day, j.v); }
const near = (d) => { for (let e = d; e > 0; e--) if (D.has(e)) return D.get(e); };
const tot = (m, i) => { let s = 0; for (const r of m.values()) s += r[i]; return s; };
const prev = new Map(), born = new Map(); for (const d of [...D.keys()].sort((a, b) => a - b)) { let s = 0; for (const [v, r] of D.get(d)) { const p = prev.get(v), b = r[8] || 0; s += p == null ? b : (b >= p ? b - p : b); prev.set(v, b); } born.set(d, s); }
const med = (a) => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[(a.length - 1) >> 1] : NaN; };
let Cr = null; try { Cr = require('/home/user/Mini/server/crops'); } catch (e) {}
console.log('| 날 | 사람 앞 → 끝 | 출생 | 죽음 합 | 늙어 | 굶어 | 그 밖 죽음 | 떠남 | 장부 밖(출생 − Δ사람 − 죽음 − 떠남) | 달 | 1297 문 닫힌 마을-날 / 마을-날 | 문턱 날 수 가운데 | 곳간 사람당 날치 가운데 | dP 가운데 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [a, b] of W) {
  const A = near(a - 1), B = near(b); let bs = 0; for (let d = a; d <= b; d++) bs += born.get(d) || 0;
  const dP = tot(B, 1) - tot(A, 1), dead = tot(B, 4) - tot(A, 4), old = tot(B, 6) - tot(A, 6), st = tot(B, 5) - tot(A, 5), left = tot(B, 7) - tot(A, 7);
  let gc = 0, gn = 0; const need = [], gd = [], dp = [];
  for (let d = a; d <= b; d++) { const v = V79.get(d); if (!v) continue; for (const r of v) { const g = (r[16] || []).find((x) => x[0] === '1297'); if (g) { gn++; if (g[2]) gc++; need.push(g[1]); } if (r[11] > 0) gd.push(r[12] / r[11]); dp.push(r[13]); } }
  const mo = Cr && Cr.monthOf ? [...new Set([Cr.monthOf(a), Cr.monthOf(b)])].join('~') : '-';
  console.log(`| ${a} ~ ${b} | ${tot(A, 1)} → ${tot(B, 1)} | ${bs} | ${dead} | ${old} | ${st} | ${dead - old - st} | ${left} | ${bs - dP - dead - left} | ${mo} | ${gc} / ${gn} | ${med(need)} | ${med(gd).toFixed(1)} | ${med(dp).toFixed(3)} |`);
}
