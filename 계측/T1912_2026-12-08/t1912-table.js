// T1912 표 — node t1912-table.js <판 폴더> → 표.md · tables.json(이 폴더에)
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2];
const ARMS = [['a', 'ⓐ 끔'], ['s', 'ⓢ seen'], ['f', '㉱ seen + BUF_AT(기근 문 = (가))'], ['g', '㉱′ seen + 기근 문 = 종전 30(훅)'], ['a2', 'ⓐ₂ 끔 + 저울'], ['s2', '㉲ seen + 저울']];
const SEEDS = [1020, 7, 42];
const med = (a) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const load = (f) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
function st(j, a, b) {
  const c = j.cols, I = {}; c.forEach((k, i) => (I[k] = i));
  const o = { vd: 0, fd: [], need: [], famD: [], famIn: 0, gated: 0, born: 0, dead: 0, dFd: 0, dK: 0, dKcold: 0, dNat: 0, dWar: 0, emig: 0 };
  const h0 = {}, h1 = {};
  for (const r of j.rows) {
    const d = r[I.d]; if (d < a || d > b) continue;
    o.born += r[I.born]; o.dead += r[I.dead]; o.dFd += r[I.fdDead]; o.dK += r[I.dK]; if (r[I.cs1000] > 0) o.dKcold += r[I.dK]; o.dNat += r[I.dNat]; o.dWar += r[I.dWar]; o.emig += r[I.emig];
    if (r[I.N] > 0) { o.vd++; const fe = r[I.fd100] / 100, fm = r[I.famD100] / 100; o.fd.push(fe); o.need.push(r[I.need100] / 100); o.famD.push(fm); if (fe < fm) o.famIn++; o.gated += r[I.gated]; }
    if (d === a) h0[r[I.vi]] = Math.max(0, r[I.hcap]); if (d === b) h1[r[I.vi]] = Math.max(0, r[I.hcap]);
  }
  const sum = (m) => Object.values(m).reduce((x, y) => x + y, 0);
  let popDays = 0; for (const r of j.rows) if (r[I.d] >= a && r[I.d] <= b) popDays += r[I.N];
  const J = {}; for (const r of j.jrows) if (r[0] >= a && r[0] <= b) j.jobs.forEach((k, i) => (J[k] = (J[k] || 0) + r[i + 1]));
  return { needMed: med(o.need), fdMed: med(o.fd), famDMed: med(o.famD), famIn: o.famIn / o.vd, gated: o.gated / o.vd, born: o.born, dead: o.dead, dFd: o.dFd, dK: o.dK, dKcold: o.dKcold, dNat: o.dNat, dWar: o.dWar, emig: o.emig,
    hGrow: sum(h1) - sum(h0), ff: (J.farmer + J.fisher) / popDays, lumb: J.lumberjack / popDays };
}
function whole(j) {
  const c = j.cols, I = {}; c.forEach((k, i) => (I[k] = i));
  const last = j.rows.reduce((m, r) => Math.max(m, r[I.d]), 0), alive = {}, empty = []; let pop = 0, fd1 = 0, fd2 = 0;
  for (const r of j.rows) { if (r[I.N] > 0) alive[r[I.vi]] = 1; else if (alive[r[I.vi]] === 1) { alive[r[I.vi]] = 2; empty.push(`${j.names[r[I.vi]]}(${r[I.d]})`); } if (r[I.d] === last) pop += r[I.N]; if (r[I.d] <= 365) fd1 += r[I.fdDead]; else if (r[I.d] <= 730) fd2 += r[I.fdDead]; }
  return { last, pop, empty, fd1, fd2 };
}
// 해 1 바이트 견줌(마을-날 줄 · 기근 문 날 칸 famD100 빼고)
function same1(x, y) { if (!x || !y) return null; const I = x.cols.indexOf('famD100'), dI = 0; let n = 0, eq = 0;
  for (let i = 0; i < Math.min(x.rows.length, y.rows.length); i++) { if (x.rows[i][dI] > 365) break; n++; const p = x.rows[i].slice(), q = y.rows[i].slice(); p.splice(I, 1); q.splice(I, 1); if (JSON.stringify(p) === JSON.stringify(q)) eq++; }
  return `${eq}/${n}`; }
const f1 = (x) => Number.isFinite(x) ? x.toFixed(1) : '—', pc = (x) => Number.isFinite(x) ? (x * 100).toFixed(1) + ' %' : '—', sg = (x) => (x > 0 ? '+' : '') + x;
const T = {}, L = ['# T1912 표 — 랩 부팅 800날 · 팔 여섯 · 시드 셋 · 해 2 = 날 366 ~ 730\n'];
// 맨 위 차
L.push('## 차(날 800 사람 · 해 2 출생 · 해 2 죽음 · 해 2 굶어 죽음)\n');
L.push('| 시드 | ⓢ − ⓐ | ㉱ − ⓐ | ㉱′ − ⓐ | ㉲ − ⓐ₂ |'); L.push('|---|---|---|---|---|');
const R = {};
for (const s of SEEDS) { R[s] = {}; for (const [a] of ARMS) { const j = load(path.join(D, `${a}-${s}.json`)); if (j) R[s][a] = { j, w: whole(j), y2: st(j, 366, 730), y1: st(j, 1, 365) }; } }
for (const s of SEEDS) {
  const d = (x, y) => (R[s][x] && R[s][y]) ? `${sg(R[s][x].w.pop - R[s][y].w.pop)} · ${sg(R[s][x].y2.born - R[s][y].y2.born)} · ${sg(R[s][x].y2.dead - R[s][y].y2.dead)} · ${sg(R[s][x].y2.dFd - R[s][y].y2.dFd)}` : '(판 없음)';
  L.push(`| ${s} | ${d('s', 'a')} | ${d('f', 'a')} | ${d('g', 'a')} | ${d('s2', 'a2')} |`);
}
L.push('\n해 1 바이트 견줌(마을-날 줄 · 기근 문 날 칸 빼고): ' + SEEDS.map((s) => `${s}: ㉱=ⓢ ${same1(R[s].f && R[s].f.j, R[s].s && R[s].s.j)} · ㉱′=ⓢ ${same1(R[s].g && R[s].g.j, R[s].s && R[s].s.j)}`).join(' / ') + '\n');
for (const s of SEEDS) {
  L.push(`## 시드 ${s} · 해 2\n`);
  L.push('| 칸 | ' + ARMS.map(([, n]) => n).join(' | ') + ' |'); L.push('|---|' + ARMS.map(() => '---|').join(''));
  const line = (lab, f) => L.push(`| ${lab} | ` + ARMS.map(([a]) => R[s][a] ? f(R[s][a]) : '—').join(' | ') + ' |');
  line('쌓으려는 날 가운데', (x) => f1(x.y2.needMed));
  line('기근 문이 읽는 날 가운데', (x) => f1(x.y2.famDMed));
  line('곳간 날치 가운데', (x) => f1(x.y2.fdMed));
  line('기근 문 안 마을-날', (x) => pc(x.y2.famIn));
  line('농부 + 어부 몫', (x) => pc(x.y2.ff));
  line('나무꾼 몫', (x) => pc(x.y2.lumb));
  line('주거 상한 늘어남', (x) => x.y2.hGrow);
  line('출생 주거 문 막힘', (x) => pc(x.y2.gated));
  line('출생', (x) => x.y2.born);
  line('죽음 합', (x) => x.y2.dead);
  line('· 굶음', (x) => x.y2.dFd);
  line('· 식 고리(K′ · 건강) [추운 날]', (x) => `${x.y2.dK} [${x.y2.dKcold}]`);
  line('· 늙음', (x) => x.y2.dNat);
  line('· 싸움 · 짐승(`_t1206Due`)', (x) => x.y2.dWar);
  line('굶어 죽음 해 1 · 해 2', (x) => `${x.w.fd1} · ${x.w.fd2}`);
  line('빈 마을(날)', (x) => x.w.empty.join(' · ') || '없음');
  line('날 800 사람', (x) => x.w.last === 800 ? x.w.pop : `(날 ${x.w.last}) ${x.w.pop}`);
  L.push('');
  T[s] = {}; for (const [a] of ARMS) if (R[s][a]) T[s][a] = { w: R[s][a].w, y1: R[s][a].y1, y2: R[s][a].y2 };
}
// 덧붙임 뜬 세계
const ls = load(path.join(D, 'ls-1020.json')), lg = load(path.join(D, 'lg-1020.json'));
if (ls && lg) {
  L.push('## 덧붙임 — 뜬 세계(시드 1020 · 날 800 저장본 · ⓢ ↔ ㉱′)\n');
  L.push('| 해 | ⓢ 사람 · 굶어 죽음 · 기근 문 안 | ㉱′ 사람 · 굶어 죽음 · 기근 문 안 |'); L.push('|---|---|---|');
  for (let y = 1; y <= 5; y++) { const a = 800 + 365 * (y - 1) + 1, b = 800 + 365 * y; const p = (j) => { const S = st(j, a, b), I = j.cols.indexOf('N'); const pop = j.rows.filter((r) => r[0] === b).reduce((t, r) => t + r[I], 0); return `${pop} · ${S.dFd} · ${pc(S.famIn)}`; }; L.push(`| ${y} | ${p(ls)} | ${p(lg)} |`); }
  L.push(`\n빈 마을: ⓢ ${whole(ls).empty.join(' · ') || '없음'} · ㉱′ ${whole(lg).empty.join(' · ') || '없음'}`);
}
fs.writeFileSync(path.join(__dirname, '표.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, 'tables.json'), JSON.stringify(T));
console.log(L.join('\n'));
