// T1905 표 — node t1905-table.js <판 폴더> <T1893 판 폴더> → 표.md · tables.json(이 폴더에)
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2], D93 = process.argv[3];
const ARMS = [['a', 'ⓐ 끔'], ['b', 'ⓑ seen'], ['ka', '㉮ seen + 링 한 해 전 30날'], ['kb', '㉯ seen + 링 한 해 전 무수확 구간']];
const SEEDS = [1020, 7, 42];
const med = (a) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const f3 = (x) => Number.isFinite(x) ? x.toFixed(3) : '—';
const f1 = (x) => Number.isFinite(x) ? x.toFixed(1) : '—';
function load(f) { if (!fs.existsSync(f)) return null; return JSON.parse(fs.readFileSync(f, 'utf8')); }
function stat(j, from) {
  const c = j.cols, I = (k) => c.indexOf(k), iD = I('d'), iV = I('vi'), iN = I('N'), iF = I('fd100'), iNe = I('need100'), iFD = I('fdDead'), iL = I('lumb');
  const last = j.rows.reduce((m, r) => Math.max(m, r[iD]), 0);
  const yr = (d) => Math.floor((d - from - 1) / 365) + 1;
  const Y = {}, alive = {}, empty = [];
  const g = (y) => (Y[y] = Y[y] || { fd: 0, need: [], food: [], lz: 0, vd: 0, days: new Set() });
  let pop = {};
  for (const r of j.rows) {
    const d = r[iD], y = yr(d), o = g(y); o.days.add(d);
    o.fd += r[iFD];
    if (r[iN] > 0) { if (r[iNe] >= 0) o.need.push(r[iNe] / 100); o.food.push(r[iF] / 100); o.vd++; if (r[iL] === 0) o.lz++; alive[r[iV]] = 1; }
    else if (alive[r[iV]] === 1) { alive[r[iV]] = 2; empty.push(`${j.names[r[iV]]}(날 ${d - from})`); }
    pop[d] = (pop[d] || 0) + r[iN];
  }
  // 겨울 줄: 해 넘김 겨울(날 361 ~ 450) 굶어 죽음
  let w = 0; for (const r of j.rows) { const k = r[iD] - from; if (k >= 361 && k <= 450) w += r[iFD]; }
  const out = { last: last - from, empty, popEnd: pop[last], winter: w, years: {} };
  for (const y in Y) { const o = Y[y]; out.years[y] = { fd: o.fd, needMed: med(o.need), foodMed: med(o.food), foodQ1: (() => { const s = [...o.food].sort((a, b) => a - b); return s[Math.floor(s.length / 4)]; })(), lz: o.vd ? o.lz / o.vd : NaN, nDays: o.days.size, pop: pop[Math.max(...o.days)] }; }
  return out;
}
const T = {}, L = [];
L.push('# T1905 표 — 랩 부팅 800날 · 팔 넷 · 시드 셋(관찰기 `T1893` · 훅 `t1905-hook.cjs`)\n');
for (const s of SEEDS) {
  L.push(`## 시드 ${s}\n`);
  L.push('| 팔 | 굶어 죽음 해 1 · 해 2 | 해 넘김 겨울(날 361 ~ 450) | 빈 마을(날) | 사람(날 800) | 쌓으려는 날 가운데 해 1 · 해 2 | 곳간 날치 가운데 해 1 · 해 2 | 곳간 날치 아래 사분위 해 1 · 해 2 | 나무꾼 0 마을-날 해 1 · 해 2 |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  for (const [a, nm] of ARMS) {
    const j = load(path.join(D, `${a}-${s}.json`)); if (!j) { L.push(`| ${nm} | (판 없음) |||||||| `); continue; }
    const x = stat(j, 0); T[`${a}-${s}`] = x; const y1 = x.years[1] || {}, y2 = x.years[2] || {};
    L.push(`| ${nm} | ${y1.fd} · ${y2.fd == null ? '—' : y2.fd} | ${x.winter} | ${x.empty.join(' · ') || '없음'} | ${x.last === 800 ? x.popEnd.toLocaleString('en') : `(날 ${x.last} 에서 끊김) ${x.popEnd}`} | ${f1(y1.needMed)} · ${f1(y2.needMed)} | ${f1(y1.foodMed)} · ${f1(y2.foodMed)} | ${f1(y1.foodQ1)} · ${f1(y2.foodQ1)} | ${f3(y1.lz)} · ${f3(y2.lz)} |`.replace(/(\d)\.(\d)\b(?= ·| \|)/g, '$1.$2'));
  }
  L.push('');
}
// 덧붙임 — 뜬 세계 1020 ㉮ vs T1893 ⓐ · ⓑ
const la = load(path.join(D, 'la-1020.json'));
if (la) {
  L.push('## 덧붙임 — 뜬 세계(날 800 · 시드 1020) ㉮ 한 판 ↔ T1893 ⓐ · ⓑ(띠 = T1893 가짜 일 띠)\n');
  const a = stat(load(path.join(D93, 'a-1020.json')), 800), b = stat(load(path.join(D93, 'b-1020.json')), 800), k = stat(la, 800);
  T.la = k; T.a93 = a; T.b93 = b;
  const tb = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'T1893_2026-12-08', 'tables.json'), 'utf8'));
  L.push('| 해 | 칸 | ⓐ | ⓑ seen | ㉮ | ㉮ − ⓐ | T1893 띠 |');
  L.push('|---|---|---|---|---|---|---|');
  for (const y of [1, 2, 3, 4, 5]) {
    if (!k.years[y]) continue;
    const band = (key) => { let m = null; for (const sd of [1020, 7]) for (const f of ['ka', 'kb']) { const A = tb['a' + sd] && tb['a' + sd].y[y], K = tb[f + sd] && tb[f + sd].y[y]; if (A && K && A[key] != null && K[key] != null) m = Math.max(m || 0, Math.abs(K[key] - A[key])); } return m; };
    const row = (lab, A, B, K, bk, fmt) => L.push(`| ${y} | ${lab} | ${fmt(A)} | ${fmt(B)} | ${fmt(K)} | ${fmt(K - A)} | ${bk != null ? fmt(bk) : '—'} |`);
    row('사람(해 끝)', a.years[y].pop, b.years[y].pop, k.years[y].pop, band('pop'), (x) => String(x));
    row('굶어 죽음', a.years[y].fd, b.years[y].fd, k.years[y].fd, null, (x) => String(x));
    row('곳간 날치 가운데', a.years[y].foodMed, b.years[y].foodMed, k.years[y].foodMed, band('fdMed'), f1);
    row('쌓으려는 날 가운데', a.years[y].needMed, b.years[y].needMed, k.years[y].needMed, null, f1);
  }
  L.push(`\n빈 마을: ㉮ ${k.empty.join(' · ') || '없음'} · 판 끝 날 ${k.last}`);
}
fs.writeFileSync(path.join(__dirname, '표.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, 'tables.json'), JSON.stringify(T, null, 1));
console.log(L.join('\n'));
