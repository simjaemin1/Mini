#!/usr/bin/env node
// [T2435] 칸대로만 걷는 손님 — 온 마을(site-hook.js 의 걸음 표)에서 집터를 잡은 뒤 움집이 설 때까지를 옛 칸 ↔ 새 칸으로. 칸 글은 제품 글자(새 하네스의 vm 손님을 빌림).
//   node sim35.js [-v] [--rest 5,15,30] <옛 70-lobby.js> 이름=site.json …   걸음 = 물 · 벽을 센 길(없으면 직선 × 1.2) · 분 = 걸음 ÷ (2 × 짐 배수) · 캐는 · 만드는 · 먹는 초는 안 셈 · 나무는 한 그루에 6개 한 번
'use strict';
const fs = require('fs'), path = require('path'), H = path.join(__dirname, '..', '..', 'scripts', 'test-t2435-hut-trip.js'), T = fs.readFileSync(H, 'utf8'), cut = T.indexOf('const A = say(LSRC);');
const M = { exports: {} }; new Function('require', '__dirname', 'module', T.slice(0, cut).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, mulOf, bagKg, OK, HR, RCP, SM, KO, SITE, S32, DIG, LSRC };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const X = M.exports, { SITE, S32 } = X;
function go(src, v, rest) {
  const C = X.client(src), o = v.N[0].at, pt = (a) => ({ x: SITE.x + (a[0] - o[0]) * S32, y: SITE.y + (a[1] - o[1]) * S32 }), N = v.N.map((n) => pt(n.at)), dead = new Set(), G = X.G0({ me: N[0], bag: {}, tools: ['crude_axe', 'crude_pick'], rest }); let at = 0, sec = 0, steps = 0, trips = 0, out = false, slow = 0, low = 1;
  const near = (k) => { let b = null; v.N.forEach((n, j) => { if (n.k !== k || dead.has(j)) return; const d = v.D[0][j]; if (d != null && d <= 20 && (!b || d < b.d)) b = { d, x: N[j].x, y: N[j].y }; }); return b; };
  for (let i = 0; i < 300; i++) {
    C.clear(true); v.N.forEach((n, j) => { if (j && !dead.has(j)) C.put(n.k, N[j]); }); G.seen = { at: { tree: near('tree'), rock: near('rock') } };
    if (at === 0) C.note(G); const q = C.plan(G); if (!q) return null; const mk = q.t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const k = X.OK[mk[1]], r = X.HR[k], c = r ? r.from : X.RCP[k].cost; for (const z of Object.keys(c)) { if ((G.bag[z] || 0) < c[z]) return null; G.bag[z] -= c[z]; } if (r) G.bag[k] = (G.bag[k] || 0) + Object.values(r.to)[0]; else G.tools.push(k); continue; }
    if (/손에 들어야/.test(q.t)) { const k = G.tools.find((z) => q.t.includes(X.KO[z] + '를 손에') || q.t.includes(X.KO[z] + '을 손에')); if (!k || G.held === k) return null; G.held = k; continue; }
    if (q.btn === 'small_hut') { G.stage = 1; continue; }
    if (q.btn === 'hut') { const n = X.SM[G.stage].need; for (const z of Object.keys(n)) { if ((G.bag[z] || 0) < n[z]) return null; G.bag[z] -= n[z]; } if (++G.stage >= 4) return { sec, steps, trips, slow, low }; continue; }
    if (!q.at) return null; const j = N.findIndex((p, x) => !dead.has(x) && Math.hypot(p.x - q.at.x, p.y - q.at.y) < 1); if (j < 0) return null;
    const d = v.D[at][j] != null ? v.D[at][j] : Math.hypot(N[at].x - N[j].x, N[at].y - N[j].y) / S32 * 1.2, m = X.mulOf(G.rest + X.bagKg(G.bag)); steps += d; sec += d / (2 * m); if (d > 0) low = Math.min(low, m); if (m < 0.6) slow += d / (2 * m); at = j; G.me = N[j];
    const far = j !== 0 && (v.D[0][j] == null || v.D[0][j] > 6); if (far && !out) trips++; out = j === 0 ? false : out || far;
    if (j) { const k = { tree: 'wood', rock: 'stone', reed: 'fiber' }[v.N[j].k]; G.bag[k] = (G.bag[k] || 0) + (k === 'fiber' ? 1 : X.DIG); if (k === 'wood') dead.add(j); }
  }
  return null;
}
const av = process.argv.slice(2), vb = av.includes('-v'), ri = av.indexOf('--rest'), rests = ri >= 0 ? av.splice(ri, 2)[1].split(',').map(Number) : [5, 15, 30], F = av.filter((a) => !a.includes('=') && a !== '-v')[0], OLD = fs.readFileSync(F, 'utf8');
const q = (L, p) => { const s = L.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }, av1 = (L) => L.reduce((a, b) => a + b, 0) / L.length, row = (a) => console.log('| ' + a.join(' | ') + ' |'), f1 = (x) => x.toFixed(1);
row(['철', '다른 짐 kg', '다 지은 마을', '나간 번 평균', '걸음 가운데', '걷는 분 가운데 / 90 %', '줄어든 분 가운데 / 최대 / 최소', '느려진 마을(0.1분 넘게)', '0.6배 밑 분 평균']); row(Array(9).fill('---'));
for (const a of av.filter((x) => x.includes('='))) { const [nm, f] = a.split('='), R = JSON.parse(fs.readFileSync(f)); for (const rest of rests) {
  const P = R.map((v) => [v, go(OLD, v, rest), go(X.LSRC, v, rest)]), Q = P.filter((p) => p[1] && p[2]), two = (g, h) => `${h(Q.map((p) => g(p[1])))} → ${h(Q.map((p) => g(p[2])))}`, g = Q.map((p) => (p[1].sec - p[2].sec) / 60);
  row([nm, rest, `${Q.length}(옛 ${P.filter((p) => p[1]).length} · 새 ${P.filter((p) => p[2]).length} ÷ ${P.length})`, two((x) => x.trips, (L) => f1(av1(L))), two((x) => x.steps, (L) => Math.round(q(L, .5))), two((x) => x.sec / 60, (L) => `${f1(q(L, .5))} / ${f1(q(L, .9))}`), `${f1(q(g, .5))} / ${f1(q(g, 1))} / ${f1(q(g, 0))}`, g.filter((x) => x < -0.1).length, two((x) => x.slow / 60, (L) => av1(L).toFixed(2))]);
  if (vb) for (const [v, x, y] of Q.filter((p) => /^(어촌1|광산4|임업1)$/.test(p[0].name) || p[1].sec - p[2].sec < -6)) console.log(`   ${v.name}: ${x.trips} → ${y.trips}번 · ${Math.round(x.steps)} → ${Math.round(y.steps)}걸음 · ${f1(x.sec / 60)} → ${f1(y.sec / 60)}분`); } }
