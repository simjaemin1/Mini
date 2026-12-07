// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1674 할 일 3) 세 판(끔 · T1652 켬 · 가)의 출생 · 죽음 · 떠남 · 닿음 맞춤
// 쓰는 법: node scripts/t1674-recon.js <내보낼 JSON> <꼬리표=판 폴더> … (보통 off=… t1652=… ga=…)
//   마을 × 판: 처음 사람 · 출생(born) · 식의 죽음(fdel) · 빚 굶어 죽음(fdd) · 늙어 죽음(날 안 남는 수 = N + 출생 − 식 − 빚 − 떠남 − 날 끝 사람 · t1206 자연사)
//             · 떠남(out) · 닿음(길 장부 to · arrived) · 그 밖(날 사이 사람 차 − 닿음 = 전쟁 · 사로잡힘 …) · 끝 사람
//   맞춤: 처음 + 출생 − 식 − 빚 − 늙음 − 떠남 + 닿음 + 그 밖 = 끝(마을마다 0 이어야 한다 — 표에 어긋남 칸)
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [OUTF, ...specs] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const kind = (n) => n.replace(/[0-9]+$/, '');
const W = [[0, 100], [100, 200], [200, 300], [300, 401]];
function load(D) {
  const J = gz(path.join(D, 'probe.json.gz')), ci = Object.fromEntries(J.cols.map((c, i) => [c, i]));
  const rf = path.join(D, 'road.json.gz'), road = fs.existsSync(rf) ? gz(rf) : [];
  const V = {};
  const rows = J.rows.slice().sort((a, b) => a[ci.v] - b[ci.v] || a[ci.d] - b[ci.d]);
  for (const r of rows) {
    const g = (k) => r[ci[k]] || 0, n = J.names[r[ci.v]];
    const o = V[n] || (V[n] = { start: g('N'), born: 0, fdel: 0, fdd: 0, nat: 0, out: 0, arr: 0, gap: 0, end: 0, last: null, bornW: [0, 0, 0, 0], days: 0, bornDays: 0 });
    o.born += g('born'); o.fdel += g('fdel'); o.fdd += g('fdd'); o.out += g('out');
    o.nat += g('N') + g('born') - g('fdel') - g('fdd') - g('out') - g('pop2');
    if (o.last != null) o.gap += g('N') - o.last;
    o.last = g('pop2'); o.end = g('pop2'); o.days++;
    if (g('born') > 0) o.bornDays++;
    const d = g('d'); for (let i = 0; i < W.length; i++) if (d >= W[i][0] && d < W[i][1]) o.bornW[i] += g('born');
  }
  for (const r of road) if (r.t1641 && V[r.to]) V[r.to].arr += r.arrived || 0;
  for (const o of Object.values(V)) { o.other = o.gap - o.arr; delete o.last; delete o.gap; o.chk = o.start + o.born - o.fdel - o.fdd - o.nat - o.out + o.arr + o.other - o.end; }
  return V;
}
const runs = {};
for (const s of specs) { const [t, d] = s.split('='); runs[t] = load(d); }
const tags = Object.keys(runs), base = tags[0];
const F = ['start', 'born', 'fdel', 'fdd', 'nat', 'out', 'arr', 'other', 'end', 'chk'];
const tot = (V, pick) => { const o = {}; for (const f of [...F, 'bornW']) o[f] = f === 'bornW' ? [0, 0, 0, 0] : 0; o.n = 0; for (const [n, v] of Object.entries(V)) { if (pick && !pick(n)) continue; o.n++; for (const f of F) o[f] += v[f]; for (let i = 0; i < 4; i++) o.bornW[i] += v.bornW[i]; } return o; };
const res = { tags, world: {}, kind: {}, cls: {}, vill: {} };
for (const t of tags) res.world[t] = tot(runs[t]);
const kinds = [...new Set(Object.keys(runs[base]).map(kind))];
for (const k of kinds) { res.kind[k] = {}; for (const t of tags) res.kind[k][t] = tot(runs[t], (n) => kind(n) === k); }
// 갈래: 각 켬 판 자기 흐름으로 — 받는(닿음 − 떠남 ≥ 10) · 보내는(떠남 − 닿음 ≥ 10) · 오가는(떠남 · 닿음 둘 다 ≥ 10 이고 차 < 10) · 거의 안 움직임(나머지)
const cls = (o) => o.arr - o.out >= 10 ? '받는 마을(닿음−떠남≥10)' : o.out - o.arr >= 10 ? '보내는 마을(떠남−닿음≥10)' : (o.out >= 10 && o.arr >= 10) ? '오가는 마을' : '거의 안 움직임';
for (const t of tags.slice(1)) {
  res.cls[t] = {};
  const by = {}; for (const [n, o] of Object.entries(runs[t])) { const c = cls(o); (by[c] || (by[c] = [])).push(n); }
  for (const [c, ns] of Object.entries(by)) { const S = new Set(ns); res.cls[t][c] = { n: ns.length, names: ns, [t]: tot(runs[t], (x) => S.has(x)), [base]: tot(runs[base], (x) => S.has(x)) }; }
}
for (const n of Object.keys(runs[base])) { res.vill[n] = {}; for (const t of tags) res.vill[n][t] = runs[t][n] ? Object.fromEntries([...F, 'bornW', 'bornDays'].map((f) => [f, runs[t][n][f]])) : null; }
fs.writeFileSync(OUTF, JSON.stringify(res, null, 1));
// 마크다운 표
const L = [];
const row = (lab, o) => `| ${lab} | ${o.born} | ${o.fdel} | ${o.fdd} | ${o.nat} | ${o.out} | ${o.arr} | ${o.other} | ${o.end} | ${o.chk} |`;
const H = '| 칸 | 출생 | 식의 죽음 | 빚 굶어 죽음 | 늙어 죽음 | 떠남 | 닿음 | 그 밖(전쟁 · 사로잡힘 …) | 끝 인구 | 어긋남 |\n|---|---|---|---|---|---|---|---|---|---|';
L.push('## 세계(마을 51 · 처음 ' + res.world[base].start + ')', H); for (const t of tags) L.push(row(t, res.world[t]));
L.push('', '## 마을 갈래(이름 앞 글자)', '| 갈래 · 판 | 출생 | 식의 죽음 | 빚 굶어 죽음 | 늙어 죽음 | 떠남 | 닿음 | 그 밖 | 끝 인구 | 어긋남 |\n|---|---|---|---|---|---|---|---|---|---|');
for (const k of kinds) for (const t of tags) L.push(row(`${k}(${res.kind[k][t].n}) ${t}`, res.kind[k][t]));
for (const t of tags.slice(1)) {
  L.push('', `## ${t} 판 흐름으로 가른 마을 — 출생 ${t} − ${base}`, '| 갈래 | 마을 | 출생 ' + base + ' | 출생 ' + t + ' | 차 | 차(0~99 · 100~199 · 200~299 · 300~399날) | 굶어 죽음(식+빚) ' + base + ' → ' + t + ' | 떠남 | 닿음 | 끝 ' + base + ' | 끝 ' + t + ' | 끝 차 |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [c, o] of Object.entries(res.cls[t])) { const a = o[base], b = o[t]; L.push(`| ${c} | ${o.n} | ${a.born} | ${b.born} | ${b.born - a.born} | ${b.bornW.map((x, i) => x - a.bornW[i]).join(' · ')} | ${a.fdel + a.fdd} → ${b.fdel + b.fdd} | ${b.out} | ${b.arr} | ${a.end} | ${b.end} | ${b.end - a.end} |`); }
}
fs.writeFileSync(OUTF.replace(/\.json$/, '.md'), L.join('\n') + '\n');
console.log('ok');
