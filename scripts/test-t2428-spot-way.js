#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2428-spot-way.js — 제 집터 · 움집터 · 쉼터 · 이웃 마을로 갈 때도 칸 말대로만 걸으면 닿는다 (T2428) ===
// ★왜 [지시 T2428 · 보고/T2426 6절] 가을 어촌1 손님이 강 건너에서 "움집터는 해 뜨는 북쪽으로 164걸음"만 듣고 3.5분을 섰다. 칸은 집터 · 쉼터까지 곧은 쪽만 말했다.
// 존 아이(새 세계 · 진짜 땅 · 서버 답) + 클라 칸(제품 글자)을 이어, 말한 낱말 쪽으로 곧게만 걷고 막히면 서는 손:
//   ① 움집터(어촌1 강 건너 — 그 손님이 선 자리) · 내 집터(어촌13 · 광산2 · 짐 내려놓기 칸) · 쉼터(어촌1 · 광산2 · 쉬어 가기 · 추위 칸) — 그 곁에 선다 · 곧은 쪽만 말하면(끔) 멈춘다 · 걸음 = 진짜 길
//   ② 이웃 마을 — 나선 길에서 교역로 답이 「없음」이면 그 마을까지 걷는 길(지도는 마을 것 하나 그대로) · 아직 안 나섰거나 교역로 답이 있으면 안 묻는다
//   ③ 목표 칸은 두 칸 안의 이어진 칸까지(움집 벽이 아홉 칸을 둘러도 닿음) · 지도는 310걸음짜리 여덟까지 · 상한 밖 · 모르는 마을 = 「밖」 · 꼴이 아닌 물음은 버림
//   ④ 곧게 됨 / 밖 / 길 없음 / 답 없음 / 다른 칸의 답 = 종전 글 · 끔(`T2428_SPOT_WAY=0`)은 「밖」이고 마을 답은 그대로
// 미끼: ㉠ 집터 칸이 서버 답을 안 읽음 · ㉡ 이웃 마을 칸이 안 읽음 → 멈춤 · ㉢ 목표를 그 칸 하나로 → 벽 안에 갇힌 목표에 길이 없음 · ㉣ 지도를 안 버림 → 수가 넘침
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, LSRC = rd('public/client/70-lobby.js'), JO = /function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0];
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
const BAIT_L = { a: ['const w = hw || sw || onbWordsWhere(I, noun, p.target);', 'const w = hw || onbWordsWhere(I, noun, p.target);'], b: ['W = (none && I.trip) ?', 'W = (none && I.trip && false) ?'] };
const BAIT_Z = { ring: ['for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) {', 'for (let y = cy; y <= cy; y++) for (let x = cx; x <= cx; x++) {'], keep: ['pile: 16, spot: 8 }', 'pile: 16, spot: 800 }'] };
const OX = 3200, OY = 6400;   // 존 원점(화면 절대 = 존 로컬 + 이것)
function client(src) {
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, uiCfg: {}, primaryZoneId: 'z', CL_BUILDING_SIZE: 32, myPlayerId: 'me', myUsername: 'me', sendPrimary() {}, myAbsPredicted: { x: 0, y: 0 }, lotPreview: null, DW });
  X.conns = new Map([['z', { meta: { worldOffsetX: OX, worldOffsetY: OY }, claims: new Map(), buildings: new Map(), resources: new Map(), groundItems: new Map(), simVillages: [] }]]);
  vm.runInContext(JO, X); vm.runInContext(src, X);
  return (kind, p, t, A, more) => {   // 칸 글 — kind = site 움집터 · lot 내 집터 · rest 쉬어 가기(`onbWordsApply`) · cold 추위(`onbBodyPlan`) · pack 무거운 짐(`onbPayPack`) · trip 이웃 마을(`onbTripWay`) · stash 먼 곡식. A(갈래, item) = 서버 답
    Object.assign(X, { __me: { x: p.x + OX, y: p.y + OY }, __t: { x: t.x + OX, y: t.y + OY }, __A: A, __k: [], __K: kind, __m: more || {} });
    return JSON.parse(vm.runInContext(`(() => { const off = { x: ${OX}, y: ${OY} }, sh = { vid: 7, x: __t.x - off.x, y: __t.y - off.y };
      const I = Object.assign({ state: { vid: 7, shelter: sh }, greet: { vid: 7 }, me: __me, off, words: DW, wordsCell: 32, wordsNear: 3, anchor: (v) => (v === 8 ? { x: __t.x, y: __t.y, name: '어촌1' } : { x: 0, y: 0, name: '광산4' }), itemKo: (k) => (k === 'stone' ? '돌' : '곡식'), bag: {}, boards: () => null,
        reach: (k, i) => { __k.push([k, i]); return typeof __A === 'function' ? __A(k, i) : __A; } }, __m.I || {});
      const say = (p) => onbWordsApply(I, Object.assign({ target: { x: __t.x, y: __t.y } }, p), I.state, null, '광산4', off); let p = null;
      if (__K === 'site') p = say({ stage: 'build', homeStep: true, noun: '움집터', guide: ['올리십시오.'] });
      else if (__K === 'lot') p = say({ stage: 'quest', noun: '내 집터', guide: ['두고 오십시오.'] });
      else if (__K === 'rest') p = say({ stage: 'rest', target: null, guide: ['쉬십시오.'] });
      else if (__K === 'cold') p = onbBodyPlan(Object.assign(I, { bodyNeed: { cold: 2 } }), (k) => ({ k }));
      else if (__K === 'pack') p = onbPayPack(Object.assign(I, { carry: { kg: 900, cap: 40, mv: 0.4 }, weights: { stone: 4 }, bag: { stone: 225 }, lotFloor: { half: 1 }, packLot: { x: __t.x, y: __t.y, on: false } }), { stage: 'quest', item: '가', guide: ['가'], target: null });
      else if (__K === 'trip') { const w = onbTripWay(I, 7, 8, '어촌1'); p = say({ stage: 'quest', tripStep: true, gate: 8, target: w.target, guide: [w.txt, '가서 보십시오.'].filter(Boolean) }); p.none = w.none; }
      else if (__K === 'stash') p = { guide: [onbStashTxt(I, { item: 'food', n: 3, near: false, dir: '남쪽', steps: 170, around: false, A: { place: 'floor', far: true, gx: __t.x - off.x, gy: __t.y - off.y } })] };
      return JSON.stringify(p ? { g: p.guide.map((x) => (typeof x === 'string' ? x : x.k)).join(''), at: !!p.target, none: p.none, ask: __k } : { g: '', ask: __k }); })()`, X));
  };
}

if (process.env.T2428_CHILD) {
  const arm = process.env.T2428_CHILD, TMP = path.join(require('./lib-tmp').dir('t2428'), `w-${arm}-${process.pid}.db`), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46428)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm === 'off') process.env.T2428_SPOT_WAY = '0'; else delete process.env.T2428_SPOT_WAY;
  delete process.env.T2424_LOT_WAY; delete process.env.T2426_HOME_WAY;
  if (BAIT_Z[arm]) { const M = require('module'), c0 = M.prototype._compile; M.prototype._compile = function (src, f) { if (f === ZFILE) { const r = LB.swap(src, BAIT_Z[arm][0], BAIT_Z[arm][1]); out.baitN = r.n; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), V = H.SimVillages.clientVillages(), vil = (n) => V.find((q) => q.name === n), wet = (x, y) => H.isTerrainBlockedLocal(x, y);
  const body = (id) => { const g = { playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(Object.assign(m, { who: id })); } } }; H.players.set(id, g); return g; };
  const drain = () => { for (let n = 0; n < 4e5 && H._t2262Q.length; n++) H._t2262Tick(50); };
  const ask = (g, x, y, kind, item) => { g.x = x; g.y = y; H._t2262Last.clear(); const n = got.length; H._t2262Ask(g, { type: 'reach_ask', kind, item }); const q = H._t2262Q.length; drain(); return Object.assign({ q, sent: got.length - n }, got.slice(n).pop()); };
  const walk = (say, kind, tc, c0, vid) => {   // 칸 말만 따르는 손(네 걸음마다 새 말)
    const g = body('w' + kind + c0), t = { x: C(tc[0]), y: C(tc[1]) }, near = kind === 'trip' ? 260 : 96, on = (q) => Math.hypot(q.x - t.x, q.y - t.y) < near; let p = { x: C(c0[0]), y: C(c0[1]) }, still = 0, i = 0, first = null, len = 0;
    const A = (k, it) => { if (k === 'trip') return { ok: false, item: it }; const v = it === 'v8' ? 'v' + vid : it, m = ask(g, p.x, p.y, k, v); return m.item === v ? Object.assign(m, { item: it }) : m; };
    for (; i < 900 && !on(p) && still < 4; i++) {
      const m = say(kind, p, t, A, kind === 'trip' ? { I: { trip: { vid: 8 } } } : null); if (!first) first = m.g;
      const e = /— (.+?)으로 (\d+)걸음 옮기십시오/.exec(m.g), o = e || /(?:마을은|집터는|움집터는|쉼터는) (.+?)으로 (\d+)걸음입니다/.exec(m.g), dw = o && o[1], a = dw ? Math.atan2(ANG[dw].y, ANG[dw].x) : Math.atan2(t.y - p.y, t.x - p.x), n = Math.min(o ? +o[2] : 2, 4); let mv = 0;
      for (let d = 0; d < n * 32 && !on(p); d += 8) { const q = { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 }; if (wet(q.x, q.y)) break; p = q; mv += 8; }
      still = mv ? 0 : still + 1; len += mv / 32;
    }
    return { ok: on(p), n: i, len: Math.round(len), end: [F(p.x / 32), F(p.y / 32)], first };
  };
  try {
    const say = client(LSRC), E1 = vil('어촌1'), M4 = vil('광산4'), P1 = [1401, 2493], L1 = [1320, 2351], id = L1.join('_'), g = body('a'), g2 = body('b');
    const all = (sy) => [walk(sy, 'site', L1, P1), walk(sy, 'lot', [365, 3301], [461, 3358]), walk(sy, 'pack', [1992, 242], [2072, 277]), walk(sy, 'rest', [1371, 2369], [1363, 2541]), walk(sy, 'cold', [1975, 227], [1986, 338]), walk(sy, 'trip', [E1.cx, E1.cy], [1304, 2540], E1.id)];
    if (arm === 'on') {
      g.x = C(P1[0]); g.y = C(P1[1]); g2.x = g.x + 32; g2.y = g.y; H._t2262Last.clear(); H._t2262Ask(g, { kind: 'spot', item: id }); H._t2262Ask(g2, { kind: 'spot', item: id });
      const ql = H._t2262Q.length; H._t2262Tick(0); const early = got.length; drain(); const a = got.filter((m) => m.who === 'a').pop(), f0 = H._t2424Fields.get('s' + id);
      const S = H._t2262Open(C(P1[0]), C(P1[1]), true, 650, (x, y) => (f0.site.has(x * 131072 + y) ? [x, y] : null)); H._t2262Run(S, Infinity);
      out.first = { a, real: S.res.d, straight: Math.hypot(P1[0] - L1[0], P1[1] - L1[1]), ql, early, site: f0.site.size, bytes: ['dist', 'prev', 'blk', 'fresh'].reduce((n, k) => n + f0.S[k].byteLength, 0) };
      const n0 = H._t2424Fields.size; out.outw = [ask(g, C(P1[0]), C(P1[1]), 'spot', `${P1[0] + 320}_${P1[1]}`), ask(g, C(P1[0]), C(P1[1]), 'spot', 'v99999'), ask(g, C(E1.cx), C(E1.cy + 900), 'spot', 'v' + E1.id)].map((m) => [m.ok, m.out]); out.outN = H._t2424Fields.size - n0;
      out.junk = ['x', '', '3', 'v', '-1_2', 'v1_2', '1_2_3'].map((i) => ask(g, C(P1[0]), C(P1[1]), 'spot', i).sent);
      const h = ask(g, C(1304), C(2540), 'home', String(E1.id)), hf = H._t2424Fields.get('h' + E1.id), v = ask(g, C(1304), C(2540), 'spot', 'v' + E1.id); out.vil = [v.kind, v.item === 'v' + E1.id, v.steps === h.steps, v.q, H._t2424Fields.get('h' + E1.id) === hf];
      out.walk = all(say);
      const mk = (b) => { const r = LB.swap(LSRC, b[0], b[1]); return { n: r.n, say: client(r.src) }; }, A = mk(BAIT_L.a), B = mk(BAIT_L.b);
      out.ba = [A.n, walk(A.say, 'site', L1, P1)]; out.bb = [B.n, walk(B.say, 'trip', [E1.cx, E1.cy], [1304, 2540], E1.id)];
    } else if (arm === 'off') { out.off = [id, 'v' + E1.id].map((i) => ask(g, C(P1[0]), C(P1[1]), 'spot', i)).map((m) => [m.ok, m.out]); out.fields = H._t2424Fields.size; out.home = ask(g, C(P1[0]), C(P1[1]), 'home', String(E1.id)).ok; out.walk = all(say); }
    if (arm !== 'off') {
      const keepHome = H._t2426Home(E1.id); for (let k = 0; k < 12; k++) ask(g, C(L1[0]), C(L1[1] - 6), 'spot', `${L1[0] + k % 4}_${L1[1] - F(k / 4)}`); const ks = [...H._t2424Fields.values()]; out.keep = [ks.filter((x) => x.kind === 'spot').length, H._t2424Fields.get('h' + E1.id) === keepHome];
      //   다 지은 움집처럼 아홉 칸을 벽으로 두른 지도 — 둘레 칸을 막아 두고 푼다
      H._t2424Fields.clear(); const W = H._t2428Spot(L1[0], L1[1]); while (W.mk) H._t2426Step(W, 1e9); const b = W.S; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) b.blk[(L1[1] + y - b.oy) * b.N + L1[0] + x - b.ox] = 2;
      const to = P1[0] * 131072 + P1[1]; b.goal = (x, y) => (x * 131072 + y === to ? [x, y] : null); if (!b.done) H._t2262Run(b, Infinity); out.ring = b.res ? Math.round(b.res.d) : null; H._t2424Fields.clear();
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2428_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
(async () => {
  const [A, OFF, BR, BK] = await Promise.all(['on', 'off', 'ring', 'keep'].map(run)), NM = ['움집터', '내 집터', '짐 내려놓기', '쉬어 가기', '추위', '이웃 마을'];
  console.log('존 + 칸'); if (A.err) ok(false, '존 아이', A.err);
  else {
    const f = A.first, a = f.a, w = A.walk;
    ok(w.slice(0, 5).every((x) => x.ok), '★① 움집터 · 내 집터 · 쉼터 — 말대로만 걸어 그 곁에 선다', J(w.slice(0, 5).map((x, i) => [NM[i], x.ok, x.len, x.end])));
    ok(/^움집터는 걸어서 모두 \d+걸음쯤입니다 — .+으로 \d+걸음 옮기십시오\. 올리십시오\.$/.test(w[0].first) && /^내 집터는 걸어서 모두 \d+걸음쯤입니다 — .+ 짐이 무거워 .*집터에 내려놓으십시오\./.test(w[2].first) && /^쉼터는 걸어서 모두 /.test(w[3].first) && /^몸이 춥습니다\. 쉼터는 걸어서 모두 \d+걸음쯤입니다 — .+ 쉼터 안으로 들어가/.test(w[4].first), '① 첫 말', J([w[0].first, w[2].first, w[3].first, w[4].first]));
    ok(a.ok && !a.line && a.n >= 1 && a.n <= 40 && a.steps >= Math.round(f.real) - 1 && a.steps <= f.real * 1.1, '① 걸음 = 진짜 길', `답 ${a.steps} · 진짜 ${f.real.toFixed(1)} · 곧게 ${f.straight.toFixed(1)}`);
    ok(w[5].ok && /^어촌1 마을은 걸어서 모두 \d+걸음쯤입니다 — .+으로 \d+걸음 옮기십시오\. 가서 보십시오\.$/.test(w[5].first), '★② 교역로 답이 없는 이웃 마을 — 말대로만 걸어 마을 목소리에 닿는다', J([w[5].len, w[5].first]));
    ok(J(A.vil) === '["spot",true,true,0,true]', '② 이웃 마을 답 = 마을 지도 그대로(새 지도 0 · 줄에 안 섬)', J(A.vil));
    ok(f.site > 9 && f.site <= 25 && A.ring > 0, '③ 목표 = 두 칸 안의 이어진 칸 — 아홉 칸이 막혀도 그 곁까지 길이 있다', J([f.site, A.ring]));
    ok(f.ql === 1 && f.early === 0, '③ 같이 물어도 지도 하나 · 물은 틱에는 답을 안 보낸다', J([f.ql, f.early]));
    ok(f.bytes < 6e6 && A.keep[0] === 8 && A.keep[1], '③ 지도 하나 6 MB 밑 · 여덟까지 · 마을 지도를 안 밀어냄', J([f.bytes, A.keep]));
    ok(A.outw.every((m) => m[0] === false && m[1] === true) && A.outN === 0, '③ 상한 밖 · 모르는 마을 = 「밖」 · 지도 0', J([A.outw, A.outN]));
    ok(A.junk.every((n) => n === 0), '③ 꼴이 아닌 물음은 버린다', J(A.junk));
  }
  ok(!OFF.err && OFF.off.every((m) => m[0] === false && m[1] === true) && OFF.fields === 0 && OFF.home === true, '④ 끔 = 「밖」 · 지도 0 · 마을 답은 그대로', OFF.err || J([OFF.off, OFF.fields, OFF.home]));
  ok(!OFF.err && OFF.walk.every((w) => !w.ok), '★① 끔(종전 글)으로 같은 여섯 자리 — 막힌 앞에서 멈춘다', OFF.err || J(OFF.walk.map((w, i) => [NM[i], w.end])));
  console.log('칸 글');
  const say = client(LSRC), t = { x: 50000, y: 50000 }, p = { x: 50000, y: 53200 }, it = `${F(t.x / 32)}_${F(t.y / 32)}`, W = (k, o, m) => say(k, p, t, Object.assign({ type: 'reach_hint', kind: 'spot', item: it, x: p.x, y: p.y, ok: true }, o), m), D = { dir: '해 지는 쪽', n: 12, steps: 300 }, N = DW(0, -1), old = `움집터는 ${N}으로 100걸음입니다. 올리십시오.`;
  { const a = W('site', D), b = W('site', Object.assign({ x: p.x + 160 }, D)); ok(a.g === '움집터는 걸어서 모두 300걸음쯤입니다 — 해 지는 쪽으로 12걸음 옮기십시오. 올리십시오.' && !a.at && J(a.ask) === J([['spot', it]]) && /모두 295걸음쯤입니다 — 해 지는 쪽으로 7걸음/.test(b.g), '④ 답 그대로 · 새 답 전에 다섯 걸음 걸었으면 다섯을 뺀다', b.g); }
  ok([W('site', { line: true, steps: 100 }), W('site', { ok: false, out: true }), W('site', { ok: false }), say('site', p, t, null), W('site', Object.assign({}, D, { item: '1_2' }))].every((m) => m.g === old && m.at), '④ 곧게 됨 · 밖 · 길 없음 · 답 없음 · 다른 칸의 답 = 종전 글', old);
  { const a = W('stash', D), b = W('stash', { ok: false, out: true }); ok(/^집터에 둔 곡식 3개를 가져와 드십시오\. 내 집터는 걸어서 모두 300걸음쯤입니다 — 해 지는 쪽으로 12걸음 옮기십시오\./.test(a.g) && /걸어서 닿는 내 집터는 남쪽으로 170걸음입니다/.test(b.g), '④ 먼 들판에서 집터에 둔 곡식도 같은 길 · 밖이면 종전 글', a.g); }
  { const T = { I: { trip: { vid: 8 } } }, no = (k, i) => (k === 'trip' ? { ok: false, item: i } : null), yes = (k, i) => (k === 'trip' ? { ok: true, item: i, dir: '남쪽', steps: 400 } : null), kinds = (m) => m.ask.map((q) => q[0]).join();
    const a = say('trip', p, t, no, T), b = say('trip', p, t, no), c = say('trip', p, t, yes, T), d = say('trip', p, t, () => null, T);
    ok(kinds(a) === 'trip,spot' && a.g === `어촌1 마을은 ${N}으로 100걸음입니다. 가서 보십시오.` && a.none === true && kinds(b) === 'trip' && b.none === true && kinds(c) === 'trip' && /길을 따라 남쪽으로 400걸음/.test(c.g) && kinds(d) === 'trip', '② 나선 길 + 교역로 「없음」일 때만 묻는다 · 답 전에는 종전 글', J([kinds(a), kinds(b), kinds(c), kinds(d)])); }
  console.log('미끼');
  ok(!A.err && A.ba[0] === 1 && !A.ba[1].ok, '★미끼 ㉠ 집터 칸이 서버 답을 안 읽음 → 강가에서 멈춤', A.err ? '' : `바꾼 자리 ${A.ba[0]} · 멈춘 칸 ${A.ba[1].end}`);
  ok(!A.err && A.bb[0] === 1 && !A.bb[1].ok, '★미끼 ㉡ 이웃 마을 칸이 서버 답을 안 읽음 → 바위 앞에서 멈춤', A.err ? '' : `바꾼 자리 ${A.bb[0]} · 멈춘 칸 ${A.bb[1].end}`);
  ok(BR.baitN === 1 && !BR.err && BR.ring === null, '★미끼 ㉢ 목표를 그 칸 하나로 → 벽에 둘린 집터까지 길이 없음', BR.err || `바꾼 자리 ${BR.baitN} · ${J(BR.ring)}`);
  ok(BK.baitN === 1 && !BK.err && BK.keep[0] > 8, '★미끼 ㉣ 지도를 안 버림 → 여덟을 넘음', BK.err || `바꾼 자리 ${BK.baitN} · ${J(BK.keep)}`);
  console.log(`\n통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
