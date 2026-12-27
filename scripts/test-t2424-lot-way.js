#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2424-lot-way.js — 먼 들판에서도 칸 말대로만 걸으면 빈터의 터 자리에 선다 (T2424) ===
// ★왜 [지시 T2424 · 보고/T2421 3절] 겨울 임업1 손님이 터 재료를 지고 강 북쪽 기슭에서 "빈터는 남쪽으로 242걸음"만 듣고 두 판 다 60분 끝까지 거기 섰다. 빈터 둘레 90칸 밖은 화면이 땅을 모른다.
// 존 아이(새 세계 · 진짜 땅 · 서버 답) + 클라 칸(제품 글자) 을 이어, 말한 낱말 쪽으로 곧게만 걷고 물에 막히면 서는 손:
//   ① 그 강가 · 마을 동쪽 들판 · 곧은 줄은 뚫렸지만 낱말대로 걸으면 물가인 농촌19 — 끝내 터 자리에 선다 · 먼 말 → 가까운 말로 넘어간 뒤 되돌아가지 않는다
//   ② 처음 물음의 걸음 = 손님 자리에서 바로 찾은 진짜 길 · 답 꼴
//   ③ 지도가 풀린 뒤에는 줄에 안 서고 바로 답 · 같은 마을 손님이 같이 물어도 지도 하나 · 날이 바뀌면 새로
//   ④ 이어진 길이 없으면 ok false · 상한 밖 · 빈터 권리 없음 · 끔(`T2424_LOT_WAY=0`)은 「밖」(종전 글)
//   ⑤ 존 사각 밖으로 도는 길은 없다
// 클라 칸: ⑥ 답을 옮긴 글 · 새 답 전에 걸은 만큼 빼기 · 길 없음 · 답 없음(종전 글)
// 미끼: ㉠ 칸이 서버 답을 안 읽음 → 강가에서 멈춤 · ㉡ 곧은 줄만 보고 종전 글 → 농촌19 물가 · ㉢ 가까운 둘레에서 길을 못 찾았을 때 서버 답으로 안 넘어감 → 임업1 동쪽 들판
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, LSRC = rd('public/client/70-lobby.js'), JO = /function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0];
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
const BAIT_L = { a: ['const lw = (!inLot && lot && (!so || so.cut)) ? onbLotWay(I) : null;', 'const lw = null;'], c: ['(!so || so.cut)', '!so'] }, BAIT_Z = ['    if (by) for (let i = 1; i <= n; i++)', '    for (let i = 1; i <= n; i++)'];
const OX = 3200, OY = 6400;   // 존 원점(화면 절대 = 존 로컬 + 이것)
function client(src, wet) {
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, uiCfg: {}, primaryZoneId: 'z', CL_BUILDING_SIZE: 32,
    myPlayerId: 'me', myUsername: 'me', sendPrimary() {}, myAbsPredicted: { x: 0, y: 0 }, lotPreview: null, isTerrainBlockedAtAbs: (x, y) => wet(x - OX, y - OY), DW });
  X.conns = new Map([['z', { meta: { worldOffsetX: OX, worldOffsetY: OY }, claims: new Map(), buildings: new Map(), resources: new Map(), simVillages: [] }]]);
  vm.runInContext(JO, X); vm.runInContext(src, X);
  return (p, lot, A) => {   // 칸 글 — A = 서버 답(`reach`)
    X.myAbsPredicted = { x: p.x + OX, y: p.y + OY }; X.__L = { x: lot.x + OX, y: lot.y + OY, r: lot.r }; X.__A = A; X.__k = [];
    const t = vm.runInContext(`(() => { const c = conns.get('z'), me = myAbsPredicted, I = { state: { vid: 1, lotOk: true }, me, off: { x: ${OX}, y: ${OY} }, words: DW, wordsCell: 32, anchor: () => null, join: { member: true }, firstJoin: { cost: { wood: 12, stone: 8 } }, inv: { wood: 16, stone: 9 }, bag: { wood: 16, stone: 9 }, lotSpot: (l) => onbLotSpot(c, l, DW), reach: (k) => { __k.push(k); return typeof __A === 'function' ? __A(k) : __A; } };
      const p = onbJoinPlan(I, I.state, __L, Math.hypot(me.x - __L.x, me.y - __L.y) <= __L.r, (k) => ({ k })); return JSON.stringify({ g: p.guide.map((x) => x && x.k ? '[' + x.k + ']' : x).join(''), at: !!p.target, ask: __k.length }); })()`, X);
    return JSON.parse(t);
  };
}

if (process.env.T2424_CHILD) {
  const arm = process.env.T2424_CHILD, TMP = path.join(require('./lib-tmp').dir('t2424'), `w-${arm}-${process.pid}.db`), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46424)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') process.env.T2424_LOT_WAY = '0'; else delete process.env.T2424_LOT_WAY;
  if (arm === 'bait') { const M = require('module'), c0 = M.prototype._compile; M.prototype._compile = function (src, f) { if (f === ZFILE) { const r = LB.swap(src, BAIT_Z[0], BAIT_Z[1]); out.baitN = r.n; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), V = H.SimVillages.clientVillages(), vil = (n) => V.find((q) => q.name === n), wet = (x, y) => H.isTerrainBlockedLocal(x, y);
  const body = (id, vid) => { const g = { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(Object.assign(m, { who: id })); } } }; H.players.set(id, g); const s = H.Onboarding.stateOf(id); s.start_vid = vid; s.lot_ok = vid != null ? 1 : 0; return g; };
  const drain = () => { let n = 0; for (; n < 4e5 && H._t2262Q.length; n++) H._t2262Tick(50); return n; };
  const ask = (g, x, y) => { g.x = x; g.y = y; H._t2262Last.clear(); const n = got.length, o = { type: 'reach_ask', kind: 'lot' }; H._t2262Ask(g, o); const q = H._t2262Q.length; drain(); return Object.assign({ q }, got.slice(n).pop()); };
  const sitesOf = (vid) => H._t2424Field(vid).site;
  const walk = (say, nm, c0) => {   // 칸 말만 따르는 손 → { ok, say 바뀜(먼 ↔ 가까운), n }
    const v = vil(nm), z = H.Onboarding.vacantZoneOf(v.id), lot = { x: z.x, y: z.y, r: z.rPx }, g = body('w-' + nm + c0, v.id), site = sitesOf(v.id), on = (q) => site.has(F(q.x / 32) * 131072 + F(q.y / 32));
    let p = { x: C(c0[0]), y: C(c0[1]) }, back = 0, near = false, i = 0, first = null, still = 0;
    for (; i < 600 && !on(p) && still < 4; i++) {
      const m = say(p, lot, () => ask(g, p.x, p.y)); if (!first) first = m.g;
      const e = /— (.+?)으로 (\d+)걸음 옮기십시오/.exec(m.g), far = Math.hypot(p.x - lot.x, p.y - lot.y) > lot.r * 9, cl = /곧게 갈 수 없습니다/.test(m.g);
      if (near && !cl && far) back++; if (cl) near = true;
      const dw = e ? e[1] : DW(lot.x - p.x, lot.y - p.y), a = !e && !far ? Math.atan2(lot.y - p.y, lot.x - p.x) : Math.atan2(ANG[dw].y, ANG[dw].x), n = Math.min(e ? +e[2] : 6, far ? 4 : 1e9), at = p;
      for (let d = 0; d < n * 32; d += 8) { const q = { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 }; if (wet(q.x, q.y)) break; p = q; if (!e && on(p)) break; }
      still = Math.hypot(p.x - at.x, p.y - at.y) < 8 ? still + 1 : 0;
    }
    return { ok: on(p), back, n: i, end: [F(p.x / 32), F(p.y / 32)], first };
  };
  try {
    const say = client(LSRC, wet), P1 = [707, 3313], P2 = [1078, 3528], P3 = [454, 3393];
    if (arm === 'on') {
      const v = vil('임업1'), g = body('a', v.id), g2 = body('b', v.id), t0 = process.hrtime(); H._t2424Field(v.id); const h = process.hrtime(t0); const s0 = sitesOf(v.id); out.fieldMs = Math.round(h[0] * 1e3 + h[1] / 1e6);
      g2.x = C(P1[0]) + 64; g2.y = C(P1[1]); g.x = C(P1[0]); g.y = C(P1[1]); H._t2262Ask(g, { kind: 'lot' }); H._t2262Ask(g2, { kind: 'lot' }); const ql = H._t2262Q.length; drain(); const a = got.filter((m) => m.who === 'a').pop();
      const S = H._t2262Open(C(P1[0]), C(P1[1]), true, 650, (x, y) => (s0.has(x * 131072 + y) ? [x, y] : null)); H._t2262Run(S);
      out.first = { a, real: S.res.d, ql, none2: got.filter((m) => m.who === 'b').length, straight: Math.hypot(P1[0] - 855, P1[1] - 3505) };
      const f0 = H._t2424Fields.get(v.id), c = ask(g, C(P1[0]) + 32, C(P1[1])), c2 = ask(g2, C(P1[0]), C(P1[1])); out.again = [c.q, c.ok, H._t2424Fields.get(v.id) === f0, c2.ok];
      f0.day -= 1; const d = ask(g, C(P1[0]), C(P1[1])); out.day = [H._t2424Fields.get(v.id) !== f0, d.steps === a.steps];
      out.outw = ask(g, C(855), C(3505 - 900)); out.noRight = ask(body('c', null), C(P1[0]), C(P1[1]));
      { const u = vil('어촌3'), z = H.Onboarding.vacantZoneOf(u.id), q = body('d', u.id), cx = F(z.x / 32), cy = F(z.y / 32); let S3 = null; ask(q, C(cx), C(cy)); const FD = H._t2424Field(u.id); FD.S.goal = () => null; for (let r = 100, hit = null; r < 200 && !hit; r += 10) for (let k = 0; k < 24 && !hit; k++) { const x = cx + F(Math.cos(k) * r), y = cy + F(Math.sin(k) * r); if (x < 0 || y < 0 || wet(C(x), C(y))) continue; const w = ask(q, C(x), C(y)); if (w.ok === false && !w.out) { hit = [x, y]; S3 = w; const w2 = ask(q, C(x), C(y)); out.none = [w.ok, !!w.out, w.q, w2.q]; } } }
      { const u = vil('농촌4'), z = H.Onboarding.vacantZoneOf(u.id), q = body('e', u.id); ask(q, z.x, z.y); const FD = H._t2424Field(u.id), S4 = FD.S; if (S4.res) { S4.res = null; S4.done = false; } S4.goal = null; S4.goal = () => null; H._t2262Run(S4, Infinity); let bad = 0, n = 0, wild = 0; for (let b = 0; b < S4.N; b++) for (let c4 = 0; c4 < S4.N; c4++) if (S4.ox + c4 < 0 || S4.oy + b < 0) { n++; if (S4.dist[b * S4.N + c4] < Infinity) bad++; if (!wet(C(S4.ox + c4), C(S4.oy + b))) wild++; } out.edge = [n > 0, bad, wild > 0]; }
      out.walk = [walk(say, '임업1', P1), walk(say, '임업1', P2), walk(say, '농촌19', P3)];
      const mk = (b) => { const r = LB.swap(LSRC, b[0], b[1]); return { n: r.n, say: client(r.src, wet) }; }, A = mk(BAIT_L.a), B = mk(BAIT_L.c);
      out.ba = [A.n, walk(A.say, '임업1', P1)]; out.bc = [B.n, walk(B.say, '임업1', P2)];
    } else if (arm === 'off') { const v = vil('임업1'); out.off = ask(body('a', v.id), C(P1[0]), C(P1[1])); out.fields = H._t2424Fields.size; }
    else out.walk = [walk(say, '농촌19', P3)];
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2424_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
(async () => {
  const [A, OFF, B] = await Promise.all(['on', 'off', 'bait'].map(run));
  console.log('존 + 칸'); if (A.err) ok(false, '존 아이', A.err);
  else {
    const f = A.first, a = f.a;
    ok(A.walk[0].ok && A.walk[1].ok && A.walk[2].ok, '★① 강가 · 동쪽 들판 · 농촌19 — 말대로만 걸어 터 자리에 선다', J(A.walk.map((w) => [w.ok, w.n, w.end])));
    ok(A.walk.every((w) => w.back === 0), '① 가까운 말로 넘어간 뒤 먼 말로 안 되돌아간다', J(A.walk.map((w) => w.back)));
    ok(/^빈터는 걸어서 모두 \d+걸음쯤입니다 — .+으로 \d+걸음 옮기십시오\.$/.test(A.walk[0].first), '① 강가의 첫 말', A.walk[0].first);
    ok(a.ok && !a.line && a.dir && a.n >= 1 && a.n <= 40 && a.steps >= Math.round(f.real) - 1 && a.steps <= f.real * 1.1 && f.real > f.straight * 1.2, '② 걸음 = 진짜 길(곧은 걸음보다 한참 멂)', `답 ${a.steps} · 진짜 ${f.real.toFixed(1)} · 곧게 ${f.straight.toFixed(1)}`);
    ok(f.ql === 1 && f.none2 === 0 && A.again[0] === 0 && A.again[1] && A.again[2] && A.again[3], '③ 같이 물어도 찾기 하나 · 풀린 뒤에는 줄에 안 섬', J([f.ql, f.none2, A.again]));
    ok(A.day[0] && A.day[1], '③ 날이 바뀌면 지도를 새로 뜬다', J(A.day));
    ok(A.none && A.none[0] === false && !A.none[1] && A.none[3] === 0, '④ 이어진 길이 없으면 없음 · 다시 물어도 다시 안 찾음', J(A.none));
    ok(!A.outw.ok && A.outw.out && !A.noRight.ok && A.noRight.out, '④ 상한 밖 · 빈터 권리 없음 = 「밖」');
    ok(A.edge && A.edge[0] && A.edge[1] === 0 && A.edge[2], '⑤ 존 사각 밖 칸에는 길이 안 선다(땅 술어는 거기를 열렸다고 읽는다)', J(A.edge));
  }
  ok(!OFF.err && OFF.off.ok === false && OFF.off.out && OFF.fields === 0, '④ 끔 = 「밖」 · 찾기 0', OFF.err || J(OFF.off));
  console.log('칸 글');
  const say = client(LSRC, () => false), lot = { x: 50000, y: 50000, r: 320 }, p = { x: 50000, y: 40000 }, W = (o) => say(p, lot, Object.assign({ type: 'reach_hint', kind: 'lot', x: p.x, y: p.y, ok: true }, o)), old = /^촌장이 어귀 빈터를 내어 주었습니다\. 화살표 쪽으로 가면 빈터입니다\.$/;
  const t1 = W({ dir: '해 지는 쪽', n: 12, steps: 300 }), t2 = W({ dir: '해 지는 쪽', n: 12, steps: 300, x: p.x + 160 }), t3 = W({ ok: false });
  ok(t1.g === '빈터는 걸어서 모두 300걸음쯤입니다 — 해 지는 쪽으로 12걸음 옮기십시오.' && !t1.at && /모두 295걸음쯤입니다 — 해 지는 쪽으로 7걸음/.test(t2.g), '⑥ 답 그대로 · 새 답 전에 다섯 걸음 걸었으면 다섯을 뺀다', t2.g);
  ok(/걸어서 닿는 길을 찾지 못했습니다/.test(t3.g) && t3.at, '⑥ 길이 없으면 없다고 말하고 빈터 쪽을 남긴다', t3.g);
  ok([W({ line: true, steps: 310 }), W({ ok: false, out: true }), say(p, lot, null)].every((m) => old.test(m.g) && m.at), '⑥ 곧게 됨 · 밖 · 답 없음 = 종전 글');
  { const m = say({ x: lot.x, y: lot.y - 2000 }, lot, null); ok(m.ask === 0 && old.test(m.g), '⑥ 가까운 둘레에서 길이 서면 서버에 안 묻는다', `물음 ${m.ask}`); }
  console.log('미끼');
  ok(!A.err && A.ba[0] === 1 && !A.ba[1].ok, '★미끼 ㉠ 칸이 서버 답을 안 읽음 → 강가에서 멈춤', A.err ? '' : `바꾼 자리 ${A.ba[0]} · 멈춘 칸 ${A.ba[1].end}`);
  ok(B.baitN === 1 && !B.err && !B.walk[0].ok, '★미끼 ㉡ 곧은 줄만 봄 → 낱말대로 걷다 물가에 섬', B.err || `바꾼 자리 ${B.baitN} · ${J(B.walk[0].end)}`);
  ok(!A.err && A.bc[0] === 1 && !(A.bc[1].ok && A.bc[1].back === 0), '★미끼 ㉢ 가까운 둘레에서 길이 끊긴 자리를 서버에 안 물음 → 못 닿음', A.err ? '' : `바꾼 자리 ${A.bc[0]} · ${J(A.bc[1])}`);
  console.log(`\n통과 ${pass} · 실패 ${fail}${A.err ? '' : ` · 터 자리 셈 ${A.fieldMs} ms`}`); process.exit(fail ? 1 : 0);
})();
