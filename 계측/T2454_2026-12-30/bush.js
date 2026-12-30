#!/usr/bin/env node
// [T2454] 덤불뿐인 숲에서 칸대로만 걷는 손님 — 덤불을 흩뿌린 땅 여럿에서 곡괭이를 만든 자리(나무 · 바위 곁)부터 움집이 설 때까지. 칸 글은 제품 글자(test-t2435 의 vm 손님을 빌림).
//   node bush.js [--view 40] [--n 40] 이름=<70-lobby.js> …   덤불 하나 = 풀 하나 · 보이는 거리 밖은 안 보임 · 갈대 없음 · 다른 짐 kg 와 덤불 성김(걸음 간격)마다 한 줄. 첫 이름이 견줄 바탕
'use strict';
const fs = require('fs'), path = require('path'), H = path.join(__dirname, '..', '..', 'scripts', 'test-t2435-hut-trip.js'), T = fs.readFileSync(H, 'utf8');
const M = { exports: {} }; new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, mulOf, bagKg, OK, HR, RCP, SM, KO, SITE, S32, DIG };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const X = M.exports, { SITE, S32 } = X, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S32;
const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
function land(seed, gap, dist) { const r = rnd(seed), R = 170, P = [], at = (k, x, y) => P.push({ res: k, type: k, x: SITE.x + x * S32, y: SITE.y + y * S32 }), n = Math.round(4 * R * R / (gap * gap)); for (let i = 0; i < n; i++) at('berry_bush', (r() * 2 - 1) * R, (r() * 2 - 1) * R); for (let i = 0; i < 60; i++) at('tree', (r() * 2 - 1) * R, (r() * 2 - 1) * R); at('rock', 0, -dist); at('rock', 30, 40); at('tree', 4, -dist); return P; }
function go(src, seed, gap, dist, rest, view) {
  const C = X.client(src), P = land(seed, gap, dist), dead = new Set(), G = X.G0({ me: { x: SITE.x, y: SITE.y - dist * S32 }, bag: { wood: 6 }, tools: ['crude_axe', 'crude_pick', 'pickaxe'], held: 'pickaxe', rest }); let sec = 0, steps = 0, trips = 0, out = false, mix = 0, last = null; C.clear();
  C.run(`window.__resViewR = ${view * S32}`);
  const near = (t, o) => { const L = P.filter((q) => !dead.has(q) && t.indexOf(q.res) >= 0 && !(o && o.skip && o.skip.has(`${Math.round(q.x)},${Math.round(q.y)}`))).map((q) => ({ q, d: D(q, G.me) })).filter((z) => z.d <= view).sort((a, b) => a.d - b.d).map((z) => Object.assign({ d: z.d, src: z.q }, z.q)); return o && o.many ? L.slice(0, o.many) : L[0] || null; };
  for (let i = 0; i < 400; i++) {
    const q = C.plan(G, { nearRes: near }); if (!q) return null; const mk = q.t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const k = X.OK[mk[1]], r = X.HR[k], c = r ? r.from : X.RCP[k].cost; for (const z of Object.keys(c)) { if ((G.bag[z] || 0) < c[z]) return null; G.bag[z] -= c[z]; } if (r) G.bag[k] = (G.bag[k] || 0) + Object.values(r.to)[0]; else G.tools.push(k); continue; }
    if (/손에 들어야/.test(q.t)) { const k = G.tools.find((z) => q.t.includes(X.KO[z] + '를 손에') || q.t.includes(X.KO[z] + '을 손에')); if (!k || G.held === k) return null; G.held = k; continue; }
    if (q.btn === 'small_hut') { G.stage = 1; continue; }
    if (q.btn === 'hut') { const n = X.SM[G.stage].need; for (const z of Object.keys(n)) { if ((G.bag[z] || 0) < n[z]) return null; G.bag[z] -= n[z]; } if (++G.stage >= 4) return { sec, steps, trips, mix }; continue; }
    const tgt = q.at || { x: SITE.x, y: SITE.y }, home = D(tgt, SITE) < 1, d = D(G.me, tgt), s = Math.min(d, 6), m = X.mulOf(G.rest + X.bagKg(G.bag)); steps += s; sec += s / (2 * m); if (d > 0) G.me = { x: G.me.x + (tgt.x - G.me.x) * s / d, y: G.me.y + (tgt.y - G.me.y) * s / d };
    const o = D(G.me, SITE) > 12; if (o && !out) trips++; out = o; const kind = q.noun; if (last && kind !== last) mix++; last = kind;
    if (!home && D(G.me, tgt) < 0.5) { const p = P.find((z) => !dead.has(z) && D(z, tgt) < 0.5); if (!p) return null; const k = { tree: 'wood', rock: 'stone', berry_bush: 'fiber' }[p.res]; G.bag[k] = (G.bag[k] || 0) + (k === 'fiber' ? 1 : X.DIG); if (k !== 'stone') dead.add(p); }
  }
  return null;
}
const av = process.argv.slice(2), opt = (k, d) => { const i = av.indexOf(k); return i >= 0 ? +av.splice(i, 2)[1] : d; }, view = opt('--view', 40), N = opt('--n', 40), F = av.map((a) => a.split('=')).map(([n, f]) => [n, fs.readFileSync(f, 'utf8')]);
console.log('| 다른 짐 kg | 덤불 간격 | ' + F.map(([n]) => `${n}: 걷는 분(가운데 / 90 %) · 나간 번 · 목표 바뀜 · 바탕보다 0.3분 넘게 느린 땅`).join(' | ') + ' |\n|---|---|' + F.map(() => '---|').join(''));
const q = (L, p) => L.slice().sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(p * L.length))], av1 = (L) => L.reduce((a, b) => a + b, 0) / L.length;
for (const rest of [3, 15, 30, 45]) for (const gap of [12, 25, 40]) { const R = [...Array(N).keys()].map((i) => F.map(([, s]) => go(s, i + 1, gap, [30, 70, 110][i % 3], rest, view))).filter((r) => r.every(Boolean)); if (!R.length) { console.log(`| ${rest} | ${gap} | 없음`); continue; }
  console.log(`| ${rest} | ${gap} | ` + F.map((_, j) => { const L = R.map((r) => r[j]); return `${(q(L.map((z) => z.sec), .5) / 60).toFixed(1)} / ${(q(L.map((z) => z.sec), .9) / 60).toFixed(1)} · ${av1(L.map((z) => z.trips)).toFixed(1)} · ${av1(L.map((z) => z.mix)).toFixed(1)} · ${R.filter((r) => r[j].sec - r[0].sec > 18).length}`; }).join(' | ') + ` | (${R.length})`); }
