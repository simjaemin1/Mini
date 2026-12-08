#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1787 세계 표 · 제품 무변)
// node scripts/t1787-world.js <첫 덩이 시작 날> <폴더>...  — seg-*.json.t1738.json 날 줄을 날 차례로 이어 절대 50날 덩이(951 ~ 1000 꼴) 표
//   굶어 죽음 · 떠남 = 누계 칸(fdTot · emigTot · 마을 평생 누계)의 앞날 차 · 출생 = 날 줄 칸(마디 첫날은 null — 장부 출생과 함께 봄)
'use strict';
const fs = require('fs'), path = require('path');
const [B0, ...DIRS] = process.argv.slice(2);
const rows = new Map();
for (const dir of DIRS) for (const f of fs.readdirSync(dir)) { const m = f.match(/^seg-(\d+)\.json\.t1738\.json$/); if (!m) continue;
  const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); const C = o.cols;
  for (const r of o.rows) { const x = {}; C.forEach((c, i) => x[c] = r[i]); if (!rows.has(x.d) || x.born != null) rows.set(x.d, x); } }
const ds = [...rows.keys()].sort((a, b) => a - b);
const f0 = (x, n = 0) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('en-US', { maximumFractionDigits: n, minimumFractionDigits: n });
const out = ['| 덩이 | 본 날 | 사람(끝) | 출생(날 줄 · null 날) | 굶어 죽음 | 굶는 사람 있던 마을-날 | 빈 마을(끝) | 떠남 | 땔감 모자란 마을-날 | 곳간 날치(평균) | 식량 일꾼 | 나무꾼 | 그 밖 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
for (let b = +B0; b <= ds[ds.length - 1]; b += 50) {
  const D = ds.filter((d) => d >= b && d < b + 50); if (!D.length) continue;
  let born = 0, nul = 0, fd = 0, em = 0, sv = 0, fs_ = 0, food = 0, jf = 0, jl = 0, jo = 0;
  for (const d of D) { const x = rows.get(d), p = rows.get(d - 1);
    if (x.born == null) nul++; else born += x.born;
    if (p) { fd += x.fdTot - p.fdTot; em += x.emigTot - p.emigTot; }
    sv += x.starveV; fs_ += x.fuelShortV; food += x.foodDays; jf += x.jFood; jl += x.jLumber; jo += x.jOther; }
  const z = rows.get(D[D.length - 1]), n = D.length;
  out.push(`| ${b} ~ ${b + 49} | ${n} | ${f0(z.pop)} | ${f0(born)} · ${nul} | ${f0(fd)} | ${f0(sv)} | ${f0(z.emptyV)} | ${f0(em)} | ${f0(fs_)} | ${f0(food / n, 1)} | ${f0(jf / n)} | ${f0(jl / n)} | ${f0(jo / n)} |`);
}
console.log(out.join('\n'));
