#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2433-far-way.js — 빈터에서 650걸음 너머 손님도 걷는 길을 듣는다 (T2433) ===
// ★왜 [지시 T2433 · 보고/T2432 4절] 이웃 마을에서 문이 열린 여름 농촌22 손님이 (392, 2024) 물가에서 "길을 찾지 못했습니다"만 듣고 30분을 섰다. 걷는 길은 718걸음 — 서버가 찾기 상한(650)에 걸린 것과 정말 없는 것을 같은 답으로 냈다.
// 존 아이(새 세계 · 진짜 땅 · 서버 답) + 클라 칸(제품 글자):
//   ① 그 물가 · 문이 열린 어촌5(곧게 820 — 앞 지도의 창 밖)에서 말대로만 걸어 터 자리에 선다
//   ② 답의 걸음 = 손님 자리에서 상한 없이 바로 찾은 진짜 길(네 마을)
//   ③ 풀린 뒤에는 줄에 안 섬 · 같이 물어도 찾기 하나 · 찾는 동안 걸으면 지금 선 칸으로 답
//   ④ 정말 갇힌 칸 = 「없음」(shut) · 다시 물어도 다시 안 찾음 · 1,300걸음 밖 = 「밖」(종전 글)
//   ⑤ 끔(`T2433_FAR_WAY=0`) = 종전 답 글자 그대로
//   ⑥ 칸 글: 갇힌 자리에서는 돌아갈 마을을 말한다(빈터 쪽 화살 없음)
// 미끼: ㉠ 이은 지도로 안 넘어감 → 물가에서 못 닿음 · ㉡ 앞 지도의 가장자리를 안 옮김 → 못 이음 · ㉢ 칸이 `shut` 을 안 읽음 → 빈터 쪽만 말함
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, LSRC = rd('public/client/70-lobby.js'), JO = /function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0];
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
const BAIT_Z = { a: ["if (!T2433_FAR_WAY || q.kind !== 'lot') return false;", 'if (true) return false;'], b: ['if (d > B.MAXS - 1.5) L.push(', 'if (d > B.MAXS - 1.5 && !L.length) L.push('] }, BAIT_L = ['if (lw && lw.shut) return onbLotShut(I);', ''];
const SHORE = [392, 2024], DOOR = [198, 2125], FAR = [['어촌3', [198, 2125]], ['광산2', [1425, 794]], ['임업5', [854, 899]], ['농촌5', [2120, 2117]]];   // 뒤 넷 = 보고/T2433 표의 "너머지만 이어짐" 자리

if (process.env.T2433_CHILD) {
  const arm = process.env.T2433_CHILD, TMP = path.join(require('./lib-tmp').dir('t2433'), `w-${arm}-${process.pid}.db`), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46433)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') process.env.T2433_FAR_WAY = '0'; else delete process.env.T2433_FAR_WAY;
  if (BAIT_Z[arm]) { const M = require('module'), c0 = M.prototype._compile; M.prototype._compile = function (src, f) { if (f === ZFILE) { const r = LB.swap(src, ...BAIT_Z[arm]); out.baitN = r.n; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), V = H.SimVillages.clientVillages(), vil = (n) => V.find((q) => q.name === n), wet = (x, y) => H.isTerrainBlockedLocal(x, y);
  const body = (id, vid) => { const g = { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(Object.assign(m, { who: id })); } } }; H.players.set(id, g); const s = H.Onboarding.stateOf(id); s.start_vid = vid; s.lot_ok = 1; return g; };
  const drain = () => { let n = 0; for (; n < 4e5 && H._t2262Q.length; n++) H._t2262Tick(50); return n; };
  const askAt = (g, x, y) => { g.x = x; g.y = y; H._t2262Last.clear(); const n = got.length; H._t2262Ask(g, { kind: 'lot' }); const q = H._t2262Q.length; drain(); return Object.assign({ q }, got.slice(n).pop()); };
  const ask = (g, t) => askAt(g, C(t[0]), C(t[1]));
  const walk = (nm, c0) => {   // 말한 낱말 쪽으로 곧게만 · 막히면 선다 · 네 걸음마다 새 답
    const v = vil(nm), z = H.Onboarding.vacantZoneOf(v.id), g = body('w' + nm + c0, v.id); let p = { x: C(c0[0]), y: C(c0[1]) }, i = 0, still = 0, first = null, bad = null, len = 0; const site = H._t2424Field(v.id).site, on = () => site.has(F(p.x / 32) * 131072 + F(p.y / 32));
    for (; i < 900 && !on() && still < 4; i++) {
      const m = askAt(g, p.x, p.y); if (!first) first = m; if (!m.ok) { bad = m; break; }
      const a = m.line ? Math.atan2(z.y - p.y, z.x - p.x) : Math.atan2(ANG[m.dir].y, ANG[m.dir].x), n = m.line ? 6 : Math.min(m.n, 4), at = p;
      for (let d = 0; d < n * 32; d += 8) { const q = { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 }; if (wet(q.x, q.y)) break; p = q; if (m.line && on()) break; }
      const mv = Math.hypot(p.x - at.x, p.y - at.y); len += mv / 32; still = mv < 8 ? still + 1 : 0;
    }
    return { ok: on(), n: i, len: Math.round(len), end: [F(p.x / 32), F(p.y / 32)], first, bad };
  };
  const real = (nm, c) => { const v = vil(nm), site = H._t2424Field(v.id).site, S = H._t2262Open(C(c[0]), C(c[1]), true, 1300, (x, y) => (site.has(x * 131072 + y) ? [x, y] : null)); H._t2262Run(S); return S.res ? S.res.d : null; };
  try {
    const v = vil('농촌22');
    if (arm === 'walk') out.walk = [walk('농촌22', SHORE), walk('농촌22', DOOR)];
    else if (arm === 'on') {
      const g = body('a', v.id), g2 = body('b', v.id); g.x = C(SHORE[0]); g.y = C(SHORE[1]); g2.x = g.x; g2.y = g.y;
      H._t2262Ask(g, { kind: 'lot' }); H._t2262Ask(g2, { kind: 'lot' }); const ql = H._t2262Q.length;
      let moved = false; for (let n = 0; n < 4e5 && H._t2262Q.length; n++) { H._t2262Tick(2); if (!moved && H._t2262Q[0] && H._t2262Q[0].lot.kind === 'far' && !H._t2262Q[0].lot.mk) { moved = true; for (let k = 1; k < 30 && g.x === C(SHORE[0]); k++) for (const [a, b] of [[-10 - k, 0], [-10 - k, 10], [-10, 10 + k]]) if (!wet(C(SHORE[0] + a), C(SHORE[1] + b))) { g.x = C(SHORE[0] + a); g.y = C(SHORE[1] + b); break; } } }
      const m = got.filter((q) => q.who === 'a').pop(), again = ask(g2, SHORE);
      out.move = { ql, moved, n: got.filter((q) => q.who === 'a').length, at: m && [m.x === Math.round(g.x), m.y === Math.round(g.y)], ok: m && m.ok, again: [again.q, again.ok, again.steps], real: real('농촌22', SHORE) };
    } else if (arm === 'far') {
      out.far = FAR.map(([nm, c]) => { const a = ask(body('f' + nm, vil(nm).id), c), b = ask(H.players.get('f' + nm), c); return [nm, a.ok, a.steps, real(nm, c), b.q]; });
      { const u = vil('임업6'), g = body('s', u.id); for (let y = 390; y <= 451 && !out.shut; y += 3) for (let x = 1448; x <= 1478 && !out.shut; x += 3) { if (wet(C(x), C(y))) continue; const w = ask(g, [x, y]); if (w.shut) out.shut = [w.ok, !!w.out, ask(g, [x, y]).q, x, y]; } }
      { const u = vil('광산1'); out.beyond = ask(body('o', u.id), [1188, 3098]); out.maps = [...H._t2424Fields.values()].filter((f) => f.kind === 'far').length; }
    } else if (arm === 'off') {
      const g = body('a', v.id); out.off = [ask(g, SHORE), ask(g, DOOR)].map((m) => { delete m.q; delete m.who; return m; }); out.maps = [...H._t2424Fields.values()].filter((f) => f.kind === 'far').length;
    } else out.shore = ask(body('a', v.id), SHORE);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2433_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
function card(src, A, home) {   // 칸 글 — 원점 0 · 빈터는 동쪽 · 제 마을은 남쪽
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, uiCfg: {}, primaryZoneId: 'z', CL_BUILDING_SIZE: 32, sendPrimary() {}, DW, __A: A, __H: home });
  vm.runInContext(JO, X); vm.runInContext(src, X);
  return JSON.parse(vm.runInContext(`(() => { const lot = { x: 60000, y: 9000, r: 320 }, me = { x: 9000, y: 9000 }, I = { state: { vid: 1, lotOk: true }, me, off: { x: 0, y: 0 }, words: DW, wordsCell: 32, wordsNear: 2, anchor: (v) => (v === 1 ? { x: 9000, y: 9000 + 3200, name: '농촌22' } : null), join: { member: true }, firstJoin: { cost: { wood: 12, stone: 8 } }, inv: { wood: 16, stone: 9 }, bag: { wood: 16, stone: 9 }, lotSpot: () => null, reach: (k, it) => (k === 'lot' ? __A : k === 'home' ? __H : null) };
    const p = onbJoinPlan(I, I.state, lot, false, (k) => ({ k })); return JSON.stringify({ g: p.guide.join(''), at: p.target }); })()`, X));
}
(async () => {
  const [W, O, R] = await Promise.all(['walk', 'on', 'far'].map(run)), [A, B, D] = await Promise.all(['a', 'b', 'off'].map(run));   // 존 하나 1 GB 안팎 — 셋씩
  console.log('존');
  ok(!W.err && W.walk.every((w) => w.ok), '★① 물가(곧게 603) · 문이 열린 어촌5(곧게 820)에서 말대로만 걸어 터 자리에 선다', W.err || J(W.walk.map((w) => [w.ok, w.len, w.end, w.first.dir, w.first.n, w.first.steps, w.bad])));
  if (O.err) ok(false, '존 아이', O.err); else {
    const m = O.move; ok(m.ql === 1 && m.n === 1 && m.again[0] === 0 && m.again[1], '③ 같이 물어도 찾기 하나 · 풀린 뒤에는 줄에 안 섬', J([m.ql, m.n, m.again]));
    ok(m.moved && m.at[0] && m.at[1] && m.ok, '③ 찾는 동안 걸었으면 지금 선 칸으로 답한다', J([m.moved, m.at, m.ok]));
    ok(m.real > 650 && Math.abs(m.again[2] - m.real) <= Math.max(4, m.real * 0.02), '★② 물가의 걸음 = 진짜 길', `답 ${m.again[2]} · 진짜 ${m.real && m.real.toFixed(1)}`);
  }
  if (R.err) ok(false, '존 아이', R.err); else {
    ok(R.far.every(([, o, s, d, q]) => o && d > 650 && s >= Math.round(d) - 1 && s <= d * 1.05 + 1 && q === 0), '② 네 마을도 걸음 = 진짜 길', J(R.far.map(([n, , s, d]) => [n, s, d && +d.toFixed(1)])));
    ok(R.shut && R.shut[0] === false && !R.shut[1] && R.shut[2] === 0, '④ 정말 갇힌 칸 = 「없음」 · 다시 물어도 다시 안 찾음', J(R.shut));
    ok(!R.beyond.ok && R.beyond.out && !R.beyond.shut && R.maps <= 3, '④ 1,300걸음 밖 = 「밖」 · 이은 지도는 몇 벌만', J([R.beyond, R.maps]));
  }
  const old = (c, o) => J(Object.assign({ type: 'reach_hint', kind: 'lot', x: C(c[0]), y: C(c[1]), gap: 1000, ok: false }, o));
  ok(!D.err && J(D.off[0]) === old(SHORE) && J(D.off[1]) === old(DOOR, { out: true }) && D.maps === 0, '⑤ 끔 = 종전 답 글자 그대로', D.err || J(D.off));
  console.log('칸 글');
  const S0 = { type: 'reach_hint', kind: 'lot', x: 9000, y: 9000, ok: false, shut: true }, H1 = { kind: 'home', item: '1', ok: true, dir: '해 지는 쪽', n: 7, steps: 130, x: 9000, y: 9000 };
  const t1 = card(LSRC, S0, null), t2 = card(LSRC, S0, H1), t3 = card(LSRC, { ok: false, x: 9000, y: 9000 }, null);
  ok(/걸어갈 길이 없습니다\. 먼저 농촌22 마을로 돌아가십시오\. 농촌22 마을은 .+으로 100걸음입니다\.$/.test(t1.g) && !t1.at, '⑥ 갇힌 자리 — 돌아갈 마을 · 빈터 화살 없음', t1.g);
  ok(/농촌22 마을은 걸어서 모두 130걸음쯤입니다 — 해 지는 쪽으로 7걸음 옮기십시오\.$/.test(t2.g), '⑥ 그 마을까지 걷는 길을 알면 그 길', t2.g);
  ok(t3.g === '지금 선 곳에서 걸어서 닿는 길을 찾지 못했습니다. 화살표 쪽으로 가면 빈터입니다.' && t3.at, '⑥ 끔(표시 없는 「없음」) = 종전 글');
  console.log('미끼');
  ok(A.baitN === 1 && !A.err && !A.shore.ok, '★미끼 ㉠ 이은 지도로 안 넘어감 → 물가에서 길을 못 들음', A.err || `바꾼 자리 ${A.baitN} · ${J(A.shore)}`);
  ok(B.baitN === 1 && !B.err && !(B.shore.ok && Math.abs(B.shore.steps - 718) < 15), '★미끼 ㉡ 가장자리 한 칸에서만 이음 → 걸음이 틀리거나 못 닿음', B.err || `바꾼 자리 ${B.baitN} · ${J(B.shore)}`);
  { const r = LB.swap(LSRC, BAIT_L[0], BAIT_L[1]), t = card(r.src, S0, null); ok(r.n === 1 && !/돌아가십시오/.test(t.g) && !!t.at, '★미끼 ㉢ 칸이 갇힘 표시를 안 읽음 → 빈터 쪽만 말함', `바꾼 자리 ${r.n} · ${t.g}`); }
  console.log(`\n통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
