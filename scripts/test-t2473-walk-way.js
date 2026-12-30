#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2473-walk-way.js — 강 건너에서 듣는 걸릴 분 · 310걸음 너머 제 집터까지 걷는 길 · 짐 덜기가 가리던 돌아오는 길 (T2473) ===
// ★왜 [지시 T2473 · 보고/T2471 5절] 「마을로 돌아가기」부터 하는 광석 부탁의 걸릴 분을 마을까지 곧은 거리로 세어 강 건너(걸어서 1,000걸음 남짓)에서 몇 분 거리로 적었다. 제 집터 길 물음은 310걸음에서 끊겨 강을 도는 손님은 곧은 쪽만 들었다.
// 존 아이(새 세계 · 마을 둘만 심어 부팅 3초 · 진짜 땅 · 서버 답 — 농촌1 의 강 건너 자리 838,2438):
//   ① 광석 답의 걸음 — 마을 길 지도가 없으면 종전 어림(`est`) · 마을 길을 들은 뒤에는 그 걸음(+ 마을에서 광맥까지) · 지도를 새로 안 만듦 · 먼 지도가 밀려나 650걸음 지도만 남았으면 풀린 데까지가 아래 끝(여전히 `est`) · 끔 = 종전 답 글자 그대로
//   ② 제 집터가 걸어서 310걸음 너머 — 걷는 길을 답함 · 걸음 = 상한 없이 찾은 진짜 길 · 다시 물으면 줄에 안 섬 · 그 길이 곧게 310걸음 밖으로 돌아 나가도 이어서 답함 · 남의 집터 · 빈 칸이면 종전 답 글자 그대로 · 끔 = 종전 「없음」
// 클라 칸(vm · 제품 글자):
//   ③ 집터 길 답을 기다리는 동안(또는 찾는 둘레 밖) 걷는 길을 아는 「마을로 돌아가기」를 「무거운 짐 내려놓기」가 가리지 않음 · 그 길을 모르면 종전(집터 쪽)
//   ④ 집터까지 도는 길이 길면 그 걸음으로 다시 견줌 — 세 걸음 앞이라도 걸어서 500걸음이면 재료부터 · 네 걸음이면 종전대로 덞
//   ⑤ 어림으로 센 광석 답을 쥔 채 그 마을 길 답이 오면 광석을 한 번 더 묻는다 · 어림이 아니거나 다른 마을이거나 물은 지 10초 안이면 그대로
// 미끼: ㉠ 마을 길 지도를 안 읽음 → ① · ㉡ 못 푼 칸의 아래 끝을 버림 → ① · ㉢ 제 집터인지 안 봄 → ② · ㉣ 물음표 단 칸만 걷는 길을 안다고 봄 → ③ · ㉤ 도는 길을 다시 안 견줌 → ④ · ㉥ 광석을 다시 안 물음 → ⑤ · ㉦ 도는 길이 곧게 310걸음 밖이면 끊김 → ②
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), J = JSON.stringify, C = (t) => t * 32 + 16;
const BAIT_Z = { a: ['_t2473Home', "const F = _t2424Fields.get('h' + q.home.id), tx", 'const F = null, tx'], b: ['_t2473Home', 'if (a === Infinity) d = Math.max(d, Math.min(M.reach, M.S.MAXS));', ''], c: ['_t2424Ask', 'if (T2473_SPOT_FAR && !F.own) F.own =', 'if (false && !F.own) F.own ='], d: ['_t2473On', '!!G && G.own', 'false'] };

if (process.env.T2473_CHILD) {
  const arm = process.env.T2473_CHILD, TMP = path.join(require('./lib-tmp').dir('t2473'), `w-${arm}-${process.pid}.db`), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46473)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
  for (const k of ['T2473_ORE_WALK', 'T2473_SPOT_FAR']) { if (arm === 'off') process.env[k] = '0'; else delete process.env[k]; }
  const M = require('module'), c0 = M.prototype._compile;
  M.prototype._compile = function (src, f) { if (f === ZFILE) src += '\nmodule.exports.__h73 = { fields: _t2424Fields, claims, ev: (q) => eval(q) };'; return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  const Z = require(ZFILE), H = Z.__testBind(), X = Z.__h73, a1 = H.SimVillages.clientVillages().find((q) => q.name === '농촌1');
  const body = (id) => { const g = { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(m); } } }; H.players.set(id, g); return g; };
  const ask = (g, c, o) => { g.x = C(c[0]); g.y = C(c[1]); H._t2262Last.clear(); got.length = 0; H._t2262Ask(g, o); const q = H._t2262Q.length; for (let n = 0; n < 4e5 && H._t2262Q.length; n++) H._t2262Tick(50); const m = got.pop() || {}; delete m.gap; return { q, m }; };
  const real = (from, near) => { const S = H._t2262Open(C(from[0]), C(from[1]), true, 1500, (x, y) => (near(x, y) ? [x, y] : null)); H._t2262Run(S); return S.res ? S.res.d : null; };
  const P = [838, 2438], home = { kind: 'home', item: String(a1.id) }, ores = { kind: 'ores', item: 'ore_copper', vid: a1.id, n: { ore_copper: 5 } }, ore = (r) => r.m.list && r.m.list.ore_copper;
  const bait = (k, fn) => { const [name, from, to] = BAIT_Z[k]; if (X.ev('typeof ' + name) !== 'function') { out[k] = { n: 0 }; return; } const was = X.ev(name + '.toString()'), r = LB.swap(was, from, to); X.ev(`${name} = ${r.src}`); try { out[k] = { n: r.n, m: fn() }; } finally { X.ev(`${name} = ${was}`); } };   // 존 하나 안에서 그 함수만 갈아 끼운다(존 부팅을 아낌)
  try {
    {
      const g = body('o'); X.fields.clear(); out.before = ore(ask(g, P, ores)); out.maps0 = X.fields.size;
      out.home = ask(g, P, home).m.steps; const n1 = X.fields.size; out.after = ore(ask(g, P, ores)); out.grow = X.fields.size - n1; X.fields.delete('fh' + a1.id); out.low = ore(ask(g, P, ores));
      if (arm === 'on') { bait('b', () => ore(ask(g, P, ores))); bait('a', () => ore(ask(g, P, ores))); out.line = Math.hypot(P[0] - a1.cx, P[1] - a1.cy); out.real = real(P, (x, y) => Math.abs(x - a1.cx) <= 1 && Math.abs(y - a1.cy) <= 1); }
    }
    {
      const L = [820, 2420], it = { kind: 'spot', item: L.join('_') }, lot = (id) => X.claims.set('c73', { id: 'c73', kind: 'personal', ownerPid: id, x: (L[0] - 1) * 32, y: (L[1] - 1) * 32, w: 96, h: 96, state: 'active' });
      const g = body('s'), at = [[670, 2420]]; out.spot = [];
      for (const p of at) { X.fields.clear(); lot('s'); const r = ask(g, p, it), again = ask(g, p, it); X.fields.clear(); lot('남'); const other = ask(g, p, it).m; X.claims.delete('c73'); const bare = ask(g, p, it).m; out.spot.push({ r: r.m, again: [again.q, again.m.steps], other, bare, real: arm === 'on' ? real(p, (x, y) => x === L[0] && y === L[1]) : null }); if (arm === 'on') { X.fields.clear(); lot('s'); ask(g, p, it); const at = X.ev('_t2424At'), G = X.fields.get('fs' + it.item); let c = p, far = null; for (let n = 0; G && n < 2000 && !far; n++) { let b = c; for (let i = 0; i < 9; i++) { const q = [c[0] + i % 3 - 1, c[1] + (i / 3 | 0) - 1]; if (at(G, q[0], q[1]) < at(G, b[0], b[1])) b = q; } if (b === c) break; c = b; if (Math.hypot(c[0] - L[0], c[1] - L[1]) > 315) far = c; } const n0 = X.fields.size; out.bend = far && { at: far, left: at(G, far[0], far[1]), m: ask(g, far, it).m, grow: X.fields.size - n0 }; if (far) bait('d', () => ask(g, far, it).m); }
      if (arm === 'on') bait('c', () => { X.fields.clear(); lot('s'); return ask(g, p, it).m; }); }
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2473_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) || '답 없음' }); });
});
// 클라 — 「무거운 짐 내려놓기」 손님은 T2465 하네스의 것을 그대로 쓴다(서버 표의 kg · 값 · 걸음 곡선)
const T65 = fs.readFileSync(path.join(__dirname, 'test-t2465-step-use.js'), 'utf8').replace(/^#!.*/, ''), M65 = { exports: {} };
new Function('require', '__dirname', 'module', 'process', T65.slice(0, T65.indexOf('const A = table(LSRC)')) + '\nmodule.exports = { client, P, SITE, S, LSRC };')((p) => require(p.startsWith('./') ? path.join(__dirname, p) : p), __dirname, M65, { argv: [] });
const { client, P, SITE, S, LSRC } = M65.exports, KEY = `${SITE.x / S}_${SITE.y / S}`, VIL = { x: SITE.x, y: SITE.y - 30 * S, name: '광산4' };
const BACK = { stage: 'quest', item: '마을로 돌아가기', backVid: 4, target: { x: VIL.x, y: VIL.y }, guide: ['먼저 그 마을로 돌아가십시오.'] };
const shut = (src, spot, home) => { const Z = client(src), i = Z.I({ me: P(-84, 0), lot: true, rest: 5, bag: { wood: 14 } }, { anchor: (v) => (v === 4 ? VIL : null), reach: (k, it) => (k === 'spot' ? spot : k === 'home' && it === '4' ? home : null) }); return Z.call('onbPayPack', i, Object.assign({}, BACK)).payPack ? '덜기' : '그대로'; };
const WAY = { ok: true, item: '4', dir: '북쪽', n: 9, steps: 522, x: 0, y: 0 }, OUT = { ok: false, out: true, item: KEY }, c3 = (s) => [shut(s, null, WAY), shut(s, OUT, WAY), shut(s, null, null), shut(s, OUT, null)];
const c4 = (s) => [500, 4].map((steps) => { const Z = client(s), i = Z.I({ me: P(-3, 0), lot: true, fix: 3, rest: 2, held: 'p', at: { rock: P(-100, 0) }, bag: { wood: 20, stone: 1 } }, { reach: (k) => (k === 'spot' ? { ok: true, item: KEY, dir: '북쪽', n: 9, steps, around: true, x: 0, y: 0 } : null) }); return Z.shown(i, Z.call('onbNextPlan', i)).payPack ? '덜기' : '그대로'; });
const c5 = (s) => { const Z = client(s), one = (est, vid, ago) => { Z.X.__a = { est, vid, ago }; return vm.runInContext(`onbReach.ores = { ok: true, vid: 4, item: 'ore_gold', cell: '1,1', list: { ore_gold: Object.assign({ steps: 256 }, __a.est ? { est: true } : {}) } }; onbReachAsk.ores = { t: Date.now() - __a.ago, wait: false }; onbReachTake({ kind: 'home', ok: true, item: String(__a.vid), dir: '북쪽', n: 5, steps: 900, x: 0, y: 0 }); onbReach.ores.cell === null ? '다시' : '그대로'`, Z.X); }; return [one(true, 4, 20000), one(false, 4, 20000), one(true, 7, 20000), one(true, 4, 3000)]; };
(async () => {
  const [N, O] = await Promise.all(['on', 'off'].map(run));   // 존 하나 1 GB 안팎 · 부팅은 이 땅의 거리 셈 탓에 느린 상자에서 40초
  console.log('존');
  if (N.err || O.err) ok(false, '존 아이', N.err || O.err); else {
    const leg = N.before.steps - N.line, near = (a, b) => Math.abs(a - b) <= b * 0.03 + 6;
    ok(N.before.est === true && N.before.home > 0 && N.maps0 === 0 && leg >= 0, '① 마을 길 지도가 없으면 곧은 거리 어림(`est`) · 지도를 안 만듦', J(N.before));
    ok(!N.after.est && near(N.after.steps, N.real + leg) && N.after.steps > N.before.steps * 2 && N.grow === 0, '★① 마을 길을 들은 뒤 = 걷는 걸음 + 마을에서 광맥까지 · 새 지도 0', `${N.before.steps} → ${N.after.steps} · 참 ${Math.round(N.real + leg)}`);
    ok(N.low.est === true && N.low.steps >= 650 && N.low.steps <= N.after.steps, '① 먼 지도가 밀려나 650걸음 지도만 남으면 풀린 데까지가 아래 끝', J(N.low));
    ok(J(O.before) === J(O.after) && J(O.low) === J(O.after) && !('est' in O.after) && O.after.steps === N.before.steps, '① 끔 = 종전 답 글자 그대로', J(O.after));
    for (const q of N.spot) ok(q.r.ok && q.r.dir && q.real > 310 && near(q.r.steps, q.real) && q.again[0] === 0 && q.again[1] === q.r.steps, '★② 제 집터가 걸어서 310걸음 너머 — 걷는 길 · 다시 물으면 줄에 안 섬', `답 ${q.r.steps} · 진짜 ${q.real && Math.round(q.real)}`);
    ok(N.bend && N.bend.m.ok && near(N.bend.m.steps, N.bend.left) && N.bend.grow === 0, '★② 그 길이 곧게 310걸음 밖으로 돌아 나가도 이어서 답함(새 지도 0)', J(N.bend));
    ok(O.spot.every((q) => !q.r.ok && !q.r.line) && N.spot.every((q, i) => J(q.other) === J(O.spot[i].r) && J(q.bare) === J(O.spot[i].r)), '② 끔 · 남의 집터 · 빈 칸 = 종전 「없음」 글자 그대로', J(O.spot[0].r));
  }
  console.log('칸');
  ok(J(c3(LSRC)) === J(['그대로', '그대로', '덜기', '덜기']), '★③ 걷는 길을 아는 「마을로 돌아가기」는 남김(답 전 · 둘레 밖) · 모르면 종전', J(c3(LSRC)));
  ok(J(c4(LSRC)) === J(['그대로', '덜기']), '★④ 집터까지 돌아 500걸음이면 재료부터 · 네 걸음이면 덞', J(c4(LSRC)));
  ok(J(c5(LSRC)) === J(['다시', '그대로', '그대로', '그대로']), '★⑤ 어림이던 광석 답은 마을 길 답이 오면 다시 묻는다', J(c5(LSRC)));
  console.log('미끼');
  const z = (k, c) => { const r = N[k] || {}; return { n: r.n, m: J(r.m), red: r.n === 1 && !!r.m && c(r.m) }; }, cl = (from, to, c) => { const r = LB.swap(LSRC, from, to); return { n: r.n, red: r.n === 1 && c(r.src) }; };
  { const r = z('a', (m) => m.est === true && m.steps === N.before.steps); ok(r.red, '미끼 ㉠ 마을 길 지도를 안 읽음 → ① 빨강', `바꾼 자리 ${r.n} · ${r.m}`); }
  { const r = z('b', (m) => m.steps === N.before.steps); ok(r.red, '미끼 ㉡ 못 푼 칸의 아래 끝을 버림 → ① 빨강', `바꾼 자리 ${r.n} · ${r.m}`); }
  { const r = z('c', (m) => !m.ok); ok(r.red, '미끼 ㉢ 제 집터인지 안 봄 → ② 빨강', `바꾼 자리 ${r.n} · ${r.m}`); }
  { const r = z('d', (m) => !m.ok && m.out); ok(r.red, '미끼 ㉦ 310걸음 밖에서 끊김 → ② 빨강', `바꾼 자리 ${r.n} · ${r.m}`); }
  { const r = cl("return !!(A && A.item === String(g) && A.ok && !A.out);", 'return false;', (s) => c3(s)[0] === '덜기' && c3(s)[1] === '덜기'); ok(r.red, '미끼 ㉣ 물음표 단 칸만 걷는 길을 안다고 봄 → ③ 빨강', `바꾼 자리 ${r.n}`); }
  { const r = cl('return !!(H && A.around && +A.steps > 0 && !onbPackGo(I, p, H, +A.steps));', 'return false;', (s) => c4(s)[0] === '덜기'); ok(r.red, '미끼 ㉤ 도는 길을 다시 안 견줌 → ④ 빨강', `바꾼 자리 ${r.n}`); }
  { const r = cl('if (msg.kind === ONB_REACH_HOME && msg.ok) onbOreAgain(msg.item);', '', (s) => c5(s)[0] === '그대로'); ok(r.red, '미끼 ㉥ 광석을 다시 안 물음 → ⑤ 빨강', `바꾼 자리 ${r.n}`); }
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
