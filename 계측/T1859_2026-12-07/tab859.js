// T1859 — 추위 · 나무꾼 칸 30날 덩이 표 + 추위 마을 표. node tab859.js '<덩이 a-b,...>' <라벨=obs 폴더>...
//   cold-k.jsonl {d, g:t1518Stat 누계, r:[[vid,N,n걸음,추위몸,hp잃음,cold합,froze,f,나무꾼,식량일꾼,통나무재고,오늘벤통나무]]}
const fs = require('fs'), path = require('path');
const W = process.argv[2].split(',').map((s) => s.split('-').map(Number)), arms = process.argv.slice(3).map((s) => s.split('='));
const q = (a, f) => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor((a.length - 1) * f))] : NaN; };
const H = ['팔', '날', '추위 몸-날', '화덕 세기 1 밑 마을-날', '화덕 세기 가운데', '추위로 잃은 HP', '추위 죽음(HP 0)', '집 안 한 걸음(누계 차)', '나무꾼(하루 평균)', '식량 일꾼(하루 평균)', '벤 통나무', '통나무 재고 합(끝날)'];
console.log('| ' + H.join(' | ') + ' |'); console.log('|' + H.map(() => '---').join('|') + '|');
const C = {};
for (const [lab, dir] of arms) {
  const L = new Map(); const p = path.join(dir, 'cold-k.jsonl'); if (fs.existsSync(p)) for (const l of fs.readFileSync(p, 'utf8').split('\n')) if (l) { const j = JSON.parse(l); L.set(j.d, j); }
  C[lab] = L;
  for (const [a, b] of W) {
    let cb = 0, fl = 0, hp = 0, fr = 0, lj = 0, fj = 0, cut = 0, nd = 0, stock = null; const fs_ = []; let g0 = null, g1 = null;
    for (let d = a; d <= b; d++) { const j = L.get(d); if (!j) continue; nd++; if (!g0) g0 = j.g; g1 = j.g; stock = 0;
      for (const r of j.r) { cb += r[3]; hp += r[4]; fr += r[6]; if (r[7] != null) { fs_.push(r[7]); if (r[7] < 1) fl++; } lj += r[8]; fj += r[9]; cut += r[11] || 0; stock += r[10] || 0; } }
    if (!nd) { console.log(`| ${lab} | ${a} ~ ${b} | (줄 없음) |`); continue; }
    console.log(`| ${lab} | ${a} ~ ${b}(${nd}날) | ${cb} | ${fl} | ${q(fs_, 0.5).toFixed(3)} | ${hp} | ${fr} | ${g1 && g0 ? g1.n - g0.n : '–'} | ${(lj / nd).toFixed(0)} | ${(fj / nd).toFixed(0)} | ${Math.round(cut).toLocaleString('en-US')} | ${stock == null ? '–' : Math.round(stock).toLocaleString('en-US')} |`);
  }
}
// 마을 표(첫 팔 = ⓒ 기준 · 추위 몸-날 → 화덕 1 밑 날 → 통나무 재고 낮은 차례)
const [la, lb] = Object.keys(C); if (!la) return;
const a0 = W[0][0], b1 = W[W.length - 1][1], acc = {};
for (const lab of [la, lb].filter(Boolean)) for (const [d, j] of C[lab]) { if (d < a0 || d > b1) continue; for (const r of j.r) { const o = acc[r[0]] || (acc[r[0]] = {}); const x = o[lab] || (o[lab] = { cb: 0, fl: 0, lj: 0, nd: 0, cut: 0, N: r[1], st: r[10] }); x.cb += r[3]; if (r[7] < 1) x.fl++; x.lj += r[8]; x.nd++; x.cut += r[11] || 0; x.N = r[1]; x.st = r[10]; } }
const names = (() => { try { return JSON.parse(fs.readFileSync('/tmp/vn.json', 'utf8')); } catch (e) { return {}; } })();
const rank = Object.entries(acc).filter(([v, o]) => o[la]).sort((x, y) => (y[1][la].cb - x[1][la].cb) || (y[1][la].fl - x[1][la].fl) || (x[1][la].st - y[1][la].st)).slice(0, 5);
console.log(`\n| 마을 | 사람(끝) ${la} | 추위 몸-날 ${la} | 화덕 1 밑 날 ${la} | 나무꾼 하루 평균 ${lb || ''} ↔ ${la} | 벤 통나무 ${lb || ''} ↔ ${la} | 통나무 재고(끝) ${la} |`); console.log('|---|---|---|---|---|---|---|');
for (const [v, o] of rank) { const c = o[la], b = lb ? o[lb] : null;
  console.log(`| ${v} ${names[v] || ''} | ${c.N} | ${c.cb} | ${c.fl} | ${b ? (b.lj / b.nd).toFixed(1) : '–'} ↔ ${(c.lj / c.nd).toFixed(1)} | ${b ? Math.round(b.cut) : '–'} ↔ ${Math.round(c.cut)} | ${Math.round(c.st)} |`); }
