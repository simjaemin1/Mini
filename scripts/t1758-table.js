#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1758 표 기계 · 제품 무변)
// node scripts/t1758-table.js <S> <이름=폴더> ...  — t1308 마디 조각 seg-*.json.t1738.json(T1738_DAILY 날 줄)을 이어 날 S 뒤 50날 덩이 · 합을 팔마다 나란히
'use strict';
const fs = require('fs'), path = require('path');
const S = +process.argv[2];
const arms = process.argv.slice(3).map((x) => x.split('='));
const f0 = (x, n = 0) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('en-US', { maximumFractionDigits: n, minimumFractionDigits: n });
const C = { d: 0, pop: 1, born: 2, starveV: 3, emptyV: 4, fdTot: 5, natTot: 6, deadTot: 7, emigTot: 8, foodDays: 9, fuelShortV: 10, jFood: 11, jLumber: 12, jOther: 13 };
function rows(dir) {
  const segs = fs.readdirSync(dir).map((f) => f.match(/^seg-(\d+)\.json\.t1738\.json$/)).filter(Boolean).map((m) => +m[1]).filter((s) => s >= S).sort((a, b) => a - b);
  const out = [];
  for (const s of segs) { const o = JSON.parse(fs.readFileSync(path.join(dir, `seg-${s}.json.t1738.json`), 'utf8')); for (const r of o.rows) if (r[0] > s && (!out.length || r[0] > out[out.length - 1][0])) out.push(r); }
  return out;
}
const R = arms.map(([n, d]) => [n, rows(d)]);
const last = Math.min(...R.map(([, r]) => r.length ? r[r.length - 1][0] : 0));
function span(r, a, b) {
  const x = r.filter((q) => q[0] >= a && q[0] <= b); if (!x.length) return null; const pre = r.find((q) => q[0] === a - 1); const e = x[x.length - 1];
  const sum = (k) => x.reduce((s, q) => s + (q[C[k]] || 0), 0), avg = (k) => sum(k) / x.length;
  return { pop: e[C.pop], born: sum('born'), fd: pre ? e[C.fdTot] - pre[C.fdTot] : null, emig: pre ? e[C.emigTot] - pre[C.emigTot] : null,
    sv: sum('starveV'), ev: e[C.emptyV], fe: avg('foodDays'), fuel: e.length > 10 ? sum('fuelShortV') : null, jf: e.length > 10 ? avg('jFood') : null, jl: e.length > 10 ? avg('jLumber') : null, jo: e.length > 10 ? avg('jOther') : null };
}
const cols = [['사람(끝)', 'pop', 0], ['출생', 'born', 0], ['굶어 죽음', 'fd', 0], ['굶는 사람이 있던 마을-날', 'sv', 0], ['빈 마을(끝)', 'ev', 0], ['떠남', 'emig', 0], ['땔감 모자란 마을-날', 'fuel', 0], ['곳간 날치', 'fe', 1], ['식량 일꾼(날 평균)', 'jf', 0], ['나무꾼', 'jl', 0], ['그 밖 일꾼', 'jo', 0]];
const head = `| 날 | ${cols.map((c) => c[0]).join(' | ')} |`;
const out = [`팔: ${R.map(([n]) => n).join(' / ')} (칸마다 이 차례 · 날 ${S + 1} 은 마디 첫날이라 출생 · 굶어 죽음 기준이 없어 ${S + 2} 부터 · 다른 마디 첫날(끔 팔 761)의 출생은 0 으로 셈)`, '', head, '|---|' + cols.map(() => '---|').join('')];
const line = (lab, a, b) => { const x = R.map(([, r]) => span(r, a, b)); if (x.some((q) => !q)) return; out.push(`| ${lab} | ${cols.map(([, k, n]) => x.map((q) => f0(q[k], n)).join(' / ')).join(' | ')} |`); };
for (let a = S + 2; a <= last; a += 50) line(`${a} ~ ${Math.min(a + 49, last)}`, a, Math.min(a + 49, last));
line(`**합 ${S + 2} ~ ${last}**`, S + 2, last);
const d790 = R.map(([n, r]) => { const a = r.find((q) => q[0] === S + 1), b = r.find((q) => q[0] === 790); return `${n} ${a && b ? b[C.fdTot] - a[C.fdTot] : '—'}`; });
if (S < 790) out.push('', `날 ${S + 1} ~ 790 굶어 죽음(끊는 규칙 50): ${d790.join(' · ')}`);
console.log(out.join('\n'));
