#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2471-stand-still.js — 안내가 서는 자리 셋: 강 건너 부탁 마을 · 묻는 둘레의 금에서 뒤집히는 광맥 · 물 건너 덤불 (T2471) ===
// ★왜 [지시 T2471 · 보고/T2471] 온 마을 셈에서 광맥 안내를 따라가다 못 닿는 자리: ㉮ 어촌3 강 건너(곧게 42 · 걸어서 1,310걸음) — 마을 길 물음이 650걸음에서 끊겨 "먼저 그 마을로 돌아가십시오"만 듣고 물 앞에 선다
//   ㉯ 여름 농촌15 — 묻는 둘레(마을 반경 + 155걸음)의 금 밖 칸은 부탁 마을 쪽 어림, 금 안 칸은 45걸음 앞 광맥을 답해 두 칸 사이를 530번 오간다. 움집 셈에서는 ㉰ 보이는 덤불이 다 물 건너면 쪽 없이 "조금 걸어 보십시오".
// 존 아이(새 세계 · 마을 둘만 심어 부팅 3초 · 진짜 땅 · 서버 답 — 농촌1 이 같은 꼴 둘을 다 가짐):
//   ① 650걸음 너머에서 마을을 물어도 걷는 길을 답한다 · 걸음 = 상한 없이 찾은 진짜 길 · 다시 물으면 줄에 안 섬 · 끔(`T2471_HOME_FAR=0`) = 종전 「없음」
//   ② 1,300걸음 밖 마을 = 종전 답 글자 그대로
//   ③ 금 안에서 제 둘레 광맥을 들은 손님은 금 밖 칸에서도 그 말 · 말대로 걸어 닿음 · 끔(`T2471_VEIN_KEEP=0`)은 뒤집힌다
//   ④ 그 말을 들은 적 없거나 · 열두 칸 넘게 떠났거나 · 다른 마을 부탁이면 종전(부탁 마을로)
// 클라 칸(vm · 제품 글자):
//   ⑤ 「그 마을로 돌아가기」 칸은 돌아갈 마을(`backVid`)을 단다 — 화면이 그 마을 이름과 걷는 길을 말한다
//   ⑥ 덤불이 벽 너머면 돌아가는 쪽 · 걸음을 말하고, 그 말대로만 걸어 닿는다 · 이어진 길이 없으면 종전 글 · 곧게 닿으면 종전
// 미끼: ㉠ 먼 지도를 마을 물음에 안 씀 → ① · ㉡ 제 광맥 기억을 안 읽음 → ③ · ㉢ `backVid` 를 안 담 → ⑤ · ㉣ 덤불 칸이 돌아가는 길을 안 물음 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, LSRC = rd('public/client/70-lobby.js'), JO = /function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0];
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
for (const w in ANG) { const h = Math.hypot(ANG[w].x, ANG[w].y); ANG[w].x /= h; ANG[w].y /= h; }
const BAIT_Z = { a: ["(kind === 'home' && T2471_HOME_FAR)", 'false'], b: ['return !!(T2471_VEIN_KEEP && h && h.k ===', 'return !!(false && h && h.k ==='] };
const BAIT_L = { c: ["veinStep: 'back', backVid: A.back,", "veinStep: 'back',"], d: ['(!best.reed && I.resRound && I.resRound([best.res])) || true', 'true'] };

if (process.env.T2471_CHILD) {
  const arm = process.env.T2471_CHILD, TMP = path.join(require('./lib-tmp').dir('t2471'), `w-${arm}-${process.pid}.db`), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46471)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
  for (const k of ['T2471_HOME_FAR', 'T2471_VEIN_KEEP']) { if (arm === 'off') process.env[k] = '0'; else delete process.env[k]; }
  if (BAIT_Z[arm]) { const M = require('module'), c0 = M.prototype._compile; M.prototype._compile = function (src, f) { if (f === ZFILE) { const r = LB.swap(src, ...BAIT_Z[arm]); out.baitN = r.n; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), V = H.SimVillages.clientVillages(), vil = (n) => V.find((q) => q.name === n), wet = (x, y) => H.isTerrainBlockedLocal(x, y);
  const body = (id) => { const g = { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(m); } } }; H.players.set(id, g); return g; };
  const askAt = (g, x, y, o) => { g.x = x; g.y = y; H._t2262Last.clear(); got.length = 0; H._t2262Ask(g, o); const q = H._t2262Q.length; for (let n = 0; n < 4e5 && H._t2262Q.length; n++) H._t2262Tick(50); return Object.assign({ q }, got.pop()); };
  const ask = (g, c, o) => askAt(g, C(c[0]), C(c[1]), o), pick = (m) => [m.ok, m.back == null ? null : m.back, m.steps];
  try {
    const a3 = vil('농촌1'), f15 = a3, other = vil('어촌2'), home = { kind: 'home', item: String(a3.id) }, vo = (v) => ({ kind: 'vein', item: 'ore_copper', vid: v.id, n: 1 });
    if (arm !== 'b') {
      const g = body('h'), m = ask(g, [838, 2438], home), again = ask(g, [838, 2438], home); out.home = { m, again: [again.q, again.ok, again.steps] };
      if (arm === 'on') {
        const goal = (x, y) => (Math.abs(x - a3.cx) <= 3 && Math.abs(y - a3.cy) <= 3 ? [x, y] : null), S = H._t2262Open(C(838), C(2438), true, 1500, goal); H._t2262Run(S); out.home.real = S.res ? S.res.d : null;
      }
      if (arm !== 'a') { out.home.beyond = ask(g, [975, 2975], home); delete out.home.beyond.q; }
    }
    if (arm !== 'a') {   // 금 = 묻는 둘레가 갈리는 이웃한 두 칸(안 · 밖)
      let E = null; for (let k = -8; k <= 8 && !E; k++) if (H._t2262Known(C(595 + k), C(2559 + k)) != null && H._t2262Known(C(596 + k), C(2560 + k)) == null && !wet(C(595 + k), C(2559 + k)) && !wet(C(596 + k), C(2560 + k))) E = [595 + k, 2559 + k];
      const [x, y] = E, Q = [x + 1, y + 1], g = body('v'); out.edge = E; out.flip = [ask(g, E, vo(f15)), ask(g, Q, vo(f15)), ask(g, E, vo(f15)), ask(g, Q, vo(f15))].map(pick);
      const w = body('w'); let p = { x: C(x), y: C(y) }, was = null, turn = 0, i = 0, m = null;
      for (; i < 160; i++) { m = askAt(w, p.x, p.y, vo(f15)); const b = m.back != null; if (was !== null && b !== was) turn++; was = b; if (!m.ok || m.here || (!b && m.steps <= 1)) break; const h = Math.hypot(C(f15.cx) - p.x, C(f15.cy) - p.y), u = b ? { x: (C(f15.cx) - p.x) / h, y: (C(f15.cy) - p.y) / h } : ANG[m.dir]; for (let d = 0; d < 32; d += 8) { const q = { x: p.x + u.x * 8, y: p.y + u.y * 8 }; if (wet(q.x, q.y)) break; p = q; } }
      out.walk = { i, turn, ok: !!(m && m.ok && m.back == null && (m.here || m.steps <= 1)) };
      if (arm === 'on') { out.fresh = pick(ask(body('n'), Q, vo(f15))); const k = body('k'); ask(k, E, vo(f15)); let z = 14; while (wet(C(x + z), C(y + z))) z++; out.gone = pick(ask(k, [x + z, y + z], vo(f15))); const o = body('o'); ask(o, E, vo(f15)); out.other = pick(ask(o, Q, vo(other))); out.ids = [f15.id, other.id]; }
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2471_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) || '답 없음' }); });
});
function client(src, wall) {
  const c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, resources: new Map(), claims: new Map(), buildings: new Map(), simVillages: [], groundItems: new Map() };
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, localStorage: { getItem: () => null, setItem() {} }, uiCfg: {}, primaryZoneId: 'z', sendPrimary() {},
    CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: (x, y) => wall(F(x / 32), F(y / 32)), isWaterAtAbs: () => false, myAbsPredicted: { x: 0, y: 0 }, DW, __c: c });
  vm.runInContext(JO, X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const run1 = (code) => vm.runInContext(code, X);
  run1("var __I = () => ({ me: myAbsPredicted, words: DW, wordsCell: 32, itemKo: (k) => ({ berry_bush: '산딸기 덤불', fiber: '풀' }[k] || k), toolCfg: { bare: { fiber: ['berry_bush'] } }, nearRes: (t, o) => onbNearRes(__c, t, o), ...(typeof onbResRound === 'function' ? { resRound: (t) => onbResRound(__c, t, DW) } : {}) })");
  return { c, X, say: (me) => { X.myAbsPredicted = me; const s = run1("onbGetStep(__I(), (k) => ({ k }), 'fiber', 1, '', [], {})"); return { t: s.guide.map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), at: s.target }; }, run: run1 };
}
function bush(src, wall, spots) {   // 말대로만 걷는 손님
  const K = client(src, wall); spots.forEach(([x, y], i) => K.c.resources.set('b' + i, { id: 'b' + i, type: 'berry_bush', hp: 10, x: C(x), y: C(y), r: 12 }));
  let me = { x: C(0), y: C(0) }, len = 0, first = null, q = null, i = 0;
  for (; i < 80; i++) { q = K.say(me); if (!first) first = q; if (q.at) break; const m = /걸어서 닿는 산딸기 덤불은 (.+?)으로 돌아 (\d+)걸음입니다/.exec(q.t); if (!m) break; for (let d = 0; d < 64; d += 8) { const p = { x: me.x + ANG[m[1]].x * 8, y: me.y + ANG[m[1]].y * 8 }; if (wall(F(p.x / 32), F(p.y / 32))) break; me = p; len += 0.25; } }
  return { ok: !!(q && q.at), first: first.t, i, len, said: +(/돌아 (\d+)걸음/.exec(first.t) || [])[1] || null };
}
function back(src) {   // 시작 마을 3 · 이웃 마을 7 의 부탁 — 칸 + 화면이 단 말(걷는 길 답도 7 것만 있음)
  const K = client(src, () => false);
  return JSON.parse(K.run(`JSON.stringify((() => { const I = { me: { x: 0, y: 0 }, words: DW, wordsCell: 32, wordsNear: 2, tools: [{ id: 1, type: 'pickaxe', d: 90 }], held: 1, bag: {}, itemKo: (k) => k, toolCfg: {}, anchor: (v) => ({ x: v === 7 ? 9000 : -9000, y: 0, name: '마을' + v }), reach: (k, it) => (k === 'home' ? (it === '7' ? { ok: true, kind: 'home', item: '7', dir: '북쪽', n: 5, steps: 77, x: 0, y: 0 } : null) : { ok: true, item: 'ore_copper', back: 7, dir: '북쪽', steps: 99 }) };
    const p = onbVeinStep(I, (k) => ({ k }), 'ore_copper', '', { stage: 'quest', qVid: 7 }, null), v = p.backVid, at = !!p.target; onbWordsApply(I, p, { vid: 3 }, false, '마을3', { x: 0, y: 0 }); return { step: p.veinStep, v, at, t: p.guide.map((x) => x.k || x).join('') }; })())`));
}
(async () => {
  const W = (x, y) => x === 5 && y > -20 && y < 12, SEAL = (x, y) => Math.max(Math.abs(x - 10), Math.abs(y)) === 4;
  const [N, O] = await Promise.all(['on', 'off'].map(run)), [A, B] = await Promise.all(['a', 'b'].map(run));   // 존 하나 1 GB 안팎 — 둘씩
  console.log('존');
  if (N.err || O.err) ok(false, '존 아이', N.err || O.err); else {
    const h = N.home; ok(h.m.ok && h.m.dir && h.real > 650 && Math.abs(h.m.steps - h.real) <= h.real * 0.02 + 4, '★① 곧게 400 · 걸어서 1,000걸음 남짓한 자리에서 마을까지 걷는 길 · 걸음 = 진짜 길', `답 ${h.m.steps} · 진짜 ${h.real && h.real.toFixed(1)}`);
    ok(h.again[0] === 0 && h.again[1] && h.again[2] === h.m.steps, '① 다시 물으면 줄에 안 섬', J(h.again));
    ok(!O.home.m.ok && !O.home.m.out && !O.home.m.shut, '① 끔 = 종전 「없음」', J(O.home.m));
    ok(!h.beyond.ok && J(h.beyond) === J(O.home.beyond), '② 1,300걸음 밖 = 종전 답 글자 그대로', J(h.beyond));
    ok(N.flip.every((q) => q[0] && q[1] === null), '★③ 금을 넘나들어도 제 둘레 광맥', J([N.edge, N.flip]));
    ok(N.walk.ok && N.walk.turn === 0, '★③ 말대로만 걸어 광맥에 닿는다', J(N.walk));
    ok(O.flip[0][1] === null && O.flip[1][1] !== null && O.flip[2][1] === null && O.walk.turn >= 3, '③ 끔 = 금을 넘을 때마다 뒤집힌다', J([O.flip, O.walk]));
    ok(N.fresh[1] === N.ids[0] && N.gone[1] === N.ids[0] && !(N.other[0] && N.other[1] === null), '④ 처음 묻는 손님 · 멀리 떠난 손님 · 다른 마을 부탁은 종전 답(제 둘레를 안 찾음)', J([N.fresh, N.gone, N.other]));
  }
  console.log('칸 글');
  { const p = back(LSRC); ok(p.step === 'back' && p.v === 7 && p.at && /마을7 마을은 걸어서 모두 77걸음쯤입니다 — 북쪽으로 5걸음/.test(p.t), '⑤ 이웃 부탁이면 그 마을 이름과 걷는 길을 말한다', p.t); }
  const b1 = bush(LSRC, W, [[10, 0]]); ok(b1.ok && b1.said > 20 && b1.len <= b1.said * 1.4 + 4, '★⑥ 벽 너머 덤불 — 말대로만 걸어 닿는다', J(b1));
  { const s = bush(LSRC, SEAL, [[10, 0]]); ok(!s.ok && /물이나 바위 건너에 있어 곧게 걸어 닿지 않습니다\. 조금 걸어 보십시오\.$/.test(s.first), '⑥ 이어진 길이 없으면 종전 글', s.first); }
  { const s = bush(LSRC, () => false, [[10, 0]]); ok(s.ok && s.i === 0 && /곁에서 \[E\] 키로 얻습니다\.$/.test(s.first), '⑥ 곧게 닿으면 종전', s.first); }
  console.log('미끼');
  ok(A.baitN === 1 && !A.err && !A.home.m.ok, '★미끼 ㉠ 먼 지도를 마을 물음에 안 씀 → 길을 못 들음', A.err || `바꾼 자리 ${A.baitN} · ${J(A.home.m)}`);
  ok(B.baitN === 1 && !B.err && B.walk.turn >= 3 && B.flip[1][1] !== null, '★미끼 ㉡ 제 광맥 기억을 안 읽음 → 뒤집힌다', B.err || `바꾼 자리 ${B.baitN} · ${J(B.walk)}`);
  { const r = LB.swap(LSRC, ...BAIT_L.c), p = back(r.src); ok(r.n === 1 && p.step === 'back' && !/마을7 마을은 걸어서/.test(p.t), '★미끼 ㉢ 돌아갈 마을을 안 담 → 시작 마을 이름과 쪽', `바꾼 자리 ${r.n} · ${p.t}`); }
  { const r = LB.swap(LSRC, ...BAIT_L.d), s = bush(r.src, W, [[10, 0]]); ok(r.n === 1 && !s.ok, '★미끼 ㉣ 돌아가는 길을 안 물음 → 그 자리에 선다', `바꾼 자리 ${r.n} · ${s.first}`); }
  console.log(`\n통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
