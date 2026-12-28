#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2426-home-way.js — 마을로 돌아갈 때 · 내려놓은 재료를 주우러 갈 때도 칸 말대로만 걸으면 닿는다 (T2426) ===
// ★왜 [지시 T2426 · 보고/T2423 3절] 가을 어촌1 손님이 부탁받은 구리를 들고 "마을은 해 뜨는 북쪽으로 85걸음"만 듣고 바위 앞에서 25분을 섰다. 칸은 마을까지 곧은 쪽만 말했다.
// 존 아이(새 세계 · 진짜 땅 · 서버 답) + 클라 칸(제품 글자) 을 이어, 말한 낱말 쪽으로 곧게만 걷고 막히면 서는 손:
//   ① 어촌1 남쪽 광맥 · 광산3 북쪽 — 마을 목소리(260 px)에 닿는다 · 곧은 쪽만 말하면(끔) 멈춘다 · 답 꼴 · 걸음 = 진짜 길
//   ② 어촌1 강 건너 더미(T2424 판의 두 자리) — 주울 자리(48 px)에 선다
//   ③ 조각내 만든 지도 = 한 번에 만든 지도(집터 · 마을 · 더미 · 존 가장자리 마을) · 한 조각은 줄 몇 개뿐 · 만드는 동안은 답을 안 보낸다
//   ④ 같이 물어도 지도 하나 · 풀린 뒤에는 줄에 안 섬 · 날이 바뀌면 새로 · 더미 지도 수 상한 · 집터 지도를 안 밀어냄
//   ⑤ 상한 밖 · 모르는 마을 = 「밖」(지도도 안 만듦) · 꼴이 아닌 물음은 버림 · 끔(`T2426_HOME_WAY=0`)은 「밖」(종전 글) · 집터 답은 그대로
// 클라 칸: ⑥ 답을 옮긴 글 · 길 없음 · 곧게 됨 / 밖 / 답 없음 / 다른 마을의 답 = 종전 글 · 이웃 마을 걸음에는 안 묻는다
// 미끼: ㉠ 마을 칸이 서버 답을 안 읽음 · ㉡ 더미 칸이 안 읽음 → 멈춤 · ㉢ 지도를 한 번에 채움 → 조각 수 · ㉣ 존 밖 칸 표시를 빠뜨림 → 지도가 갈림
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, LSRC = rd('public/client/70-lobby.js'), JO = /function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0];
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
const BAIT_L = { a: ['const w = hw || onbWordsWhere(I, noun, p.target);', 'const w = onbWordsWhere(I, noun, p.target);'], b: ['way = W && !W.none ? W : null, w = way ||', 'way = null, w = way ||'] };
const BAIT_Z = { rows: ['const T2426_ROWS = 32;', 'const T2426_ROWS = 1e9;'], edge: ['if (a0 > 0) S.blk.fill(2, r * N, r * N + a0);', ''] };
const OX = 3200, OY = 6400;   // 존 원점(화면 절대 = 존 로컬 + 이것)
function client(src) {
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, uiCfg: {}, primaryZoneId: 'z', CL_BUILDING_SIZE: 32, myPlayerId: 'me', myUsername: 'me', sendPrimary() {}, myAbsPredicted: { x: 0, y: 0 }, lotPreview: null, DW });
  X.conns = new Map([['z', { meta: { worldOffsetX: OX, worldOffsetY: OY }, claims: new Map(), buildings: new Map(), resources: new Map(), groundItems: new Map(), simVillages: [] }]]);
  vm.runInContext(JO, X); vm.runInContext(src, X);
  return (kind, p, t, A, plan) => {   // 칸 글 — kind = home(마을 칸 마무리 `onbWordsApply`) | pile(`onbLotBack`) · A = 서버 답(`reach`)
    Object.assign(X, { __me: { x: p.x + OX, y: p.y + OY }, __t: { x: t.x + OX, y: t.y + OY }, __A: A, __k: [], __K: kind, __p: plan || {} });
    return JSON.parse(vm.runInContext(`(() => { const off = { x: ${OX}, y: ${OY} }, I = { state: { vid: 7, lotOk: true }, me: __me, off, words: DW, wordsCell: 32, wordsNear: 3, anchor: (v) => (v === 7 ? { x: __t.x, y: __t.y, name: '어촌1' } : null), firstJoin: { cost: { wood: 12 } }, bag: {}, itemKo: () => '나무', reach: (k, i) => { __k.push([k, i]); return typeof __A === 'function' ? __A(k, i) : __A; } };
      if (__K === 'pile') onbLotPile = { x: __t.x, y: __t.y, t: Date.now(), n: { wood: 12 } };
      const p = __K === 'pile' ? onbLotBack(I) : onbWordsApply(I, Object.assign({ stage: 'quest', gate: 7, target: { x: __t.x, y: __t.y }, guide: ['가져다주십시오.'] }, __p), I.state, null, '어촌1', off);
      return JSON.stringify(p ? { g: p.guide.join(''), at: !!p.target, ask: __k } : { g: '', ask: __k }); })()`, X));
  };
}

if (process.env.T2426_CHILD) {
  const arm = process.env.T2426_CHILD, TMP = path.join(require('./lib-tmp').dir('t2426'), `w-${arm}-${process.pid}.db`), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46426)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') process.env.T2426_HOME_WAY = '0'; else delete process.env.T2426_HOME_WAY;
  delete process.env.T2424_LOT_WAY;
  if (BAIT_Z[arm]) { const M = require('module'), c0 = M.prototype._compile; M.prototype._compile = function (src, f) { if (f === ZFILE) { const r = LB.swap(src, BAIT_Z[arm][0], BAIT_Z[arm][1]); out.baitN = r.n; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), V = H.SimVillages.clientVillages(), vil = (n) => V.find((q) => q.name === n), wet = (x, y) => H.isTerrainBlockedLocal(x, y);
  const body = (id, vid) => { const g = { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(Object.assign(m, { who: id })); } } }; H.players.set(id, g); const s = H.Onboarding.stateOf(id); s.start_vid = vid; s.lot_ok = vid != null ? 1 : 0; return g; };
  const drain = () => { let n = 0; for (; n < 4e5 && H._t2262Q.length; n++) H._t2262Tick(50); return n; };
  const ask = (g, x, y, kind, item) => { g.x = x; g.y = y; H._t2262Last.clear(); const n = got.length; H._t2262Ask(g, { type: 'reach_ask', kind, item }); const q = H._t2262Q.length; drain(); return Object.assign({ q, sent: got.length - n }, got.slice(n).pop()); };
  const walk = (say, kind, t, c0, g) => {   // 칸 말만 따르는 손(네 걸음마다 새 말)
    const near = kind === 'pile' ? 48 : 260, on = (q) => Math.hypot(q.x - t.x, q.y - t.y) < near; let p = { x: C(c0[0]), y: C(c0[1]) }, still = 0, i = 0, first = null, len = 0;
    for (; i < 900 && !on(p) && still < 4; i++) {
      const m = say(kind, p, t, (k, it) => ask(g, p.x, p.y, k, it)); if (!first) first = m.g;
      const e = /— (.+?)으로 (\d+)걸음 옮기십시오/.exec(m.g), o = e || /(?:마을은|재료는) (.+?)으로 (\d+)걸음입니다/.exec(m.g), dw = o && o[1], a = dw ? Math.atan2(ANG[dw].y, ANG[dw].x) : Math.atan2(t.y - p.y, t.x - p.x), n = Math.min(o ? +o[2] : 2, 4); let mv = 0;
      for (let d = 0; d < n * 32 && !on(p); d += 8) { const q = { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 }; if (wet(q.x, q.y)) break; p = q; mv += 8; }
      still = mv ? 0 : still + 1; len += mv / 32;
    }
    return { ok: on(p), n: i, len: Math.round(len), end: [F(p.x / 32), F(p.y / 32)], first };
  };
  // 한 번에 만든 지도(옛 `_t2424Field` 꼴) — 서버의 찾기 틀을 새로 열어 씨 칸 · 존 밖 막힘을 손으로 적는다
  const whole = (Fd) => {
    const S0 = Fd.S, S = H._t2262Open(Fd.z.x, Fd.z.y, true, S0.MAXS, null), zw = F(H.ZONE.zoneWidth / 32), zh = F(H.ZONE.zoneHeight / 32), cx = F(Fd.z.x / 32), cy = F(Fd.z.y / 32), site = [];
    S.dist[S.W * S.N + S.W] = Infinity; S.hd = []; S.hx = []; S.hy = [];
    if (Fd.kind === 'lot') site.push(...[...Fd.site].map((k) => [F(k / 131072), k % 131072]));   // 집터 자리는 제품 셈(`test-t2424` 가 잰다) — 여기서는 나머지만
    else { const R = Fd.kind === 'home' ? 8 : 1; for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) if ((Fd.kind === 'pile' || Math.hypot(x - cx, y - cy) * 32 <= 236) && !wet(C(x), C(y))) site.push([x, y]); }
    for (const [x, y] of site) { S.dist[(y - S.oy) * S.N + (x - S.ox)] = 0; S.hd.push(0); S.hx.push(x); S.hy.push(y); }
    for (let b = 0; b < S.N; b++) for (let a = 0; a < S.N; a++) if (S.ox + a < 0 || S.oy + b < 0 || S.ox + a >= zw || S.oy + b >= zh) S.blk[b * S.N + a] = 2;
    return S;
  };
  const same = (Fd) => {   // 만들기를 한 조각씩 끝까지 → 조각 수 · 갓 만든 판 · 끝까지 푼 판이 한 번에 만든 것과 같은가
    let steps = 0; while (Fd.mk) { H._t2426Step(Fd, 0); steps++; }
    const S = whole(Fd), A = Fd.S, eq = () => { for (const k of ['dist', 'prev', 'blk']) if (Buffer.compare(Buffer.from(S[k].buffer), Buffer.from(A[k].buffer))) return k; return A.hd.length === S.hd.length ? '' : 'heap'; };
    const r = { N: S.N, steps, site: Fd.site.size, made: eq(), outside: S.ox < 0 || S.oy < 0 || S.ox + S.N > F(H.ZONE.zoneWidth / 32) || S.oy + S.N > F(H.ZONE.zoneHeight / 32) };
    S.goal = A.goal = () => null; H._t2262Run(S, Infinity); H._t2262Run(A, Infinity); r.solved = eq(); return r;
  };
  try {
    const say = client(LSRC), E1 = vil('어촌1'), M3 = vil('광산3'), cen = (v) => ({ x: C(v.cx), y: C(v.cy) }), P1 = [1304, 2540], P3 = [1520, 656], D1 = [[1267, 2369], [1347, 2444]], D2 = [[1306, 2377], [1347, 2444]];
    const hs = (sy, v, c0) => walk((k, p, t, A) => sy(k, p, t, (kd, it) => { const a = A(kd, String(v.id)); return Object.assign(a, { item: it }); }), 'home', cen(v), c0, body('w' + v.id + c0, v.id));   // 화면 쪽 번호(7) ↔ 존 마을 번호만 이어 줌
    const ps = (sy, [a, b]) => walk(sy, 'pile', { x: C(b[0]), y: C(b[1]) }, a, body('p' + a, E1.id));
    if (arm === 'on') {
      const g = body('a', E1.id), g2 = body('b', E1.id), id = String(E1.id);
      g.x = C(P1[0]); g.y = C(P1[1]); g2.x = g.x + 32; g2.y = g.y; H._t2262Last.clear(); H._t2262Ask(g, { kind: 'home', item: id }); H._t2262Ask(g2, { kind: 'home', item: id });
      const ql = H._t2262Q.length, mk0 = !!H._t2424Fields.get('h' + id).mk; H._t2262Tick(0); const early = got.length; drain(); const a = got.filter((m) => m.who === 'a').pop(), f0 = H._t2424Fields.get('h' + id);
      const S = H._t2262Open(C(P1[0]), C(P1[1]), true, 650, (x, y) => (f0.site.has(x * 131072 + y) ? [x, y] : null)); H._t2262Run(S, Infinity);
      out.first = { a, real: S.res.d, straight: Math.hypot(P1[0] - E1.cx, P1[1] - E1.cy), ql, mk0, early, b: got.filter((m) => m.who === 'b').length };
      const c = ask(g2, C(P1[0]), C(P1[1]), 'home', id); out.again = [c.q, c.steps === a.steps, H._t2424Fields.get('h' + id) === f0];
      f0.day -= 1; const d = ask(g, C(P1[0]), C(P1[1]), 'home', id); out.day = [H._t2424Fields.get('h' + id) !== f0, d.steps === a.steps];
      const n0 = H._t2424Fields.size; out.outw = [ask(g, C(E1.cx), C(E1.cy + 900), 'home', id), ask(g, C(P1[0]), C(P1[1]), 'home', '99999'), ask(g, C(D1[0][0]), C(D1[0][1]), 'pile', `${D1[0][0] + 200}_${D1[0][1]}`)].map((m) => [m.ok, m.out]); out.outN = H._t2424Fields.size - n0;
      out.junk = [['home', 'x'], ['home', ''], ['pile', '3'], ['pile', '-1_2'], ['pile', '1_2_3']].map(([k, i]) => ask(g, C(P1[0]), C(P1[1]), k, i).sent);
      ask(g, C(P1[0]), C(P1[1]), 'lot'); const lotF = H._t2424Fields.get(E1.id); for (let k = 0; k < 24; k++) ask(g, C(D1[0][0]), C(D1[0][1]), 'pile', `${D1[0][0] + k}_${D1[0][1]}`); const ks = [...H._t2424Fields.values()]; out.keep = [ks.filter((x) => x.kind === 'pile').length, H._t2424Fields.get(E1.id) === lotF && !!lotF, ks.some((x) => x.kind === 'home')];
      H._t2424Fields.clear(); const N4 = vil('농촌4'); out.same = { home: same(H._t2426Home(E1.id)), edge: same(H._t2426Home(N4.id)), lot: same(H._t2424Field(N4.id)), pile: same(H._t2426Pile(D1[1][0], D1[1][1])) }; H._t2424Fields.clear();   // 끝까지 푼 판은 버린다
      out.walk = [hs(say, E1, P1), hs(say, M3, P3), ps(say, D1), ps(say, D2)];
      const mk = (b) => { const r = LB.swap(LSRC, b[0], b[1]); return { n: r.n, say: client(r.src) }; }, A = mk(BAIT_L.a), B = mk(BAIT_L.b);
      out.ba = [A.n, hs(A.say, E1, P1)]; out.bb = [B.n, ps(B.say, D1)];
    } else if (arm === 'off') { const g = body('a', E1.id); out.off = [ask(g, C(P1[0]), C(P1[1]), 'home', String(E1.id)), ask(g, C(D1[0][0]), C(D1[0][1]), 'pile', D1[1].join('_'))].map((m) => [m.ok, m.out]); out.fields = H._t2424Fields.size; out.lot = ask(g, C(P1[0]), C(P1[1]), 'lot').ok; out.walk = [hs(say, E1, P1), hs(say, M3, P3), ps(say, D1)]; }
    else out.same = same(H._t2426Home((arm === 'edge' ? vil('농촌4') : E1).id));
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2426_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
const clean = (r) => r.made === '' && r.solved === '' && r.site > 0, cut = (r) => r.steps >= r.N / 32;
(async () => {
  const [A, OFF, BR, BE] = await Promise.all(['on', 'off', 'rows', 'edge'].map(run));
  console.log('존 + 칸'); if (A.err) ok(false, '존 아이', A.err);
  else {
    const f = A.first, a = f.a, w = A.walk, s = A.same;
    ok(w[0].ok && w[1].ok, '★① 어촌1 남쪽 광맥 · 광산3 북쪽 — 말대로만 걸어 마을 목소리에 닿는다', J(w.slice(0, 2).map((x) => [x.ok, x.len, x.end])));
    ok(/^어촌1 마을은 걸어서 모두 \d+걸음쯤입니다 — .+으로 \d+걸음 옮기십시오\. 가져다주십시오\.$/.test(w[0].first), '① 첫 말', w[0].first);
    ok(a.ok && !a.line && a.dir && a.n >= 1 && a.n <= 40 && a.steps >= Math.round(f.real) - 1 && a.steps <= f.real * 1.1 && f.real > f.straight * 1.1, '① 걸음 = 진짜 길', `답 ${a.steps} · 진짜 ${f.real.toFixed(1)} · 한복판까지 곧게 ${f.straight.toFixed(1)}`);
    ok(w[2].ok && w[3].ok, '★② 강 건너 더미 두 자리 — 말대로만 걸어 주울 자리에 선다', J(w.slice(2).map((x) => [x.ok, x.len, x.end])));
    ok(/^내려놓은 재료는 걸어서 모두 \d+걸음쯤입니다 — .+으로 \d+걸음 옮기십시오\. 아까 내려놓은 나무 12개를 도로 주우십시오\./.test(w[2].first), '② 첫 말', w[2].first);
    ok(Object.values(s).every(clean) && s.edge.outside, '③ 조각내 만든 지도 = 한 번에 만든 지도(갓 만든 것 · 끝까지 푼 것)', J(s));
    ok(Object.values(s).every(cut), '③ 한 조각은 서른두 줄까지만', J(Object.values(s).map((r) => [r.N, r.steps])));
    ok(f.mk0 && f.early === 0, '③ 물은 그 틱에는 판만 세우고 답은 다 된 뒤에', J([f.mk0, f.early]));
    ok(f.ql === 1 && f.b === 0 && A.again.join() === '0,true,true', '④ 같이 물어도 지도 하나 · 풀린 뒤에는 줄에 안 섬', J([f.ql, f.b, A.again]));
    ok(A.day.every(Boolean), '④ 날이 바뀌면 지도를 새로 뜬다', J(A.day));
    ok(A.keep[0] === 16 && A.keep[1] && A.keep[2], '④ 더미 지도는 열여섯까지 · 집터 · 마을 지도를 안 밀어냄', J(A.keep));
    ok(A.outw.every((m) => m[0] === false && m[1] === true) && A.outN === 0, '⑤ 상한 밖 · 모르는 마을 · 먼 더미 = 「밖」 · 지도 0', J([A.outw, A.outN]));
    ok(A.junk.every((n) => n === 0), '⑤ 꼴이 아닌 물음은 버린다', J(A.junk));
  }
  ok(!OFF.err && OFF.off.every((m) => m[0] === false && m[1] === true) && OFF.fields === 0 && OFF.lot === true, '⑤ 끔 = 「밖」 · 지도 0 · 집터 답은 그대로', OFF.err || J([OFF.off, OFF.fields, OFF.lot]));
  ok(!OFF.err && OFF.walk.every((w) => !w.ok), '★① 끔(종전 글)으로 같은 세 자리 — 막힌 앞에서 멈춘다', OFF.err || J(OFF.walk.map((w) => w.end)));
  console.log('칸 글');
  const say = client(LSRC), t = { x: 50000, y: 50000 }, p = { x: 50000, y: 53200 }, W = (o, pl) => say('home', p, t, Object.assign({ type: 'reach_hint', kind: 'home', item: '7', x: p.x, y: p.y, ok: true }, o), pl), old = `어촌1 마을은 ${DW(0, -1)}으로 100걸음입니다. 가져다주십시오.`;
  const t1 = W({ dir: '해 지는 쪽', n: 12, steps: 300 }), t2 = W({ dir: '해 지는 쪽', n: 12, steps: 300, x: p.x + 160 }), t3 = W({ ok: false });
  ok(t1.g === '어촌1 마을은 걸어서 모두 300걸음쯤입니다 — 해 지는 쪽으로 12걸음 옮기십시오. 가져다주십시오.' && !t1.at && J(t1.ask) === '[["home","7"]]' && /모두 295걸음쯤입니다 — 해 지는 쪽으로 7걸음/.test(t2.g), '⑥ 답 그대로 · 새 답 전에 다섯 걸음 걸었으면 다섯을 뺀다', t2.g);
  ok(t3.g === `지금 선 곳에서 어촌1 마을까지 걸어서 닿는 길을 찾지 못했습니다. ${old}` && t3.at, '⑥ 길이 없으면 없다고 말하고 마을 쪽을 남긴다', t3.g);
  ok([W({ line: true, steps: 100 }), W({ ok: false, out: true }), say('home', p, t, null), W({ dir: '해 지는 쪽', n: 12, steps: 300, item: '8' })].every((m) => m.g === old && m.at), '⑥ 곧게 됨 · 밖 · 답 없음 · 다른 마을의 답 = 종전 글', old);
  { const m = W({ dir: '해 지는 쪽', n: 12, steps: 300 }, { tripStep: true }), q = W({ dir: '해 지는 쪽', n: 12, steps: 300 }, { target: { x: t.x + OX + 640, y: t.y + OY } }); ok(!m.ask.length && m.g === old && !q.ask.length, '⑥ 이웃 마을 걸음 · 목표가 한복판이 아닌 칸에는 안 묻는다', J([m.ask, q.ask])); }
  { const m = say('pile', p, t, { ok: false, item: `${F(t.x / 32)}_${F(t.y / 32)}`, x: p.x, y: p.y }); ok(new RegExp(`^내려놓은 재료는 ${DW(0, -1)}으로 100걸음입니다\\. 아까`).test(m.g) && m.at, '⑥ 더미까지 길을 못 찾으면 종전 글', m.g); }
  console.log('미끼');
  ok(!A.err && A.ba[0] === 1 && !A.ba[1].ok, '★미끼 ㉠ 마을 칸이 서버 답을 안 읽음 → 바위 앞에서 멈춤', A.err ? '' : `바꾼 자리 ${A.ba[0]} · 멈춘 칸 ${A.ba[1].end}`);
  ok(!A.err && A.bb[0] === 1 && !A.bb[1].ok, '★미끼 ㉡ 더미 칸이 서버 답을 안 읽음 → 강가에서 멈춤', A.err ? '' : `바꾼 자리 ${A.bb[0]} · 멈춘 칸 ${A.bb[1].end}`);
  ok(BR.baitN === 1 && !BR.err && clean(BR.same) && !cut(BR.same), '★미끼 ㉢ 지도를 한 번에 채움 → 조각 수가 모자람', BR.err || `바꾼 자리 ${BR.baitN} · ${J(BR.same)}`);
  ok(BE.baitN === 1 && !BE.err && !clean(BE.same), '★미끼 ㉣ 존 밖 칸을 안 막음 → 한 번에 만든 지도와 갈림', BE.err || `바꾼 자리 ${BE.baitN} · ${J(BE.same)}`);
  console.log(`\n통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
