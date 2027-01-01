#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2480-stall.js — 손님이 많을 때 존이 한 틱씩 멎던 셈 둘을 덜 한다 (T2480) ====
// ★왜 [지시 T2480] ⓐ 마을 창을 열면 100 ~ 377 ms 멎음: 부탁 줄 × 시세표 품목마다 규칙 품목 표를 다시 셈 → 한 호출 줄기 안에서 한 번만(`T2480_GI_TURN`)
//   ⓑ 붙든 먼 길 답이 최대 120 ms: 손님 자리에서 길 칸마다 선을 처음부터 다시 걸음 → 칸 · 금의 답을 그 부름 안에서 외움(`T2480_CLEAR_MEMO`)
// 존 아이 하나 · 새 세계 · 제품 술어 그대로:
//   ① 마을 창 하나를 짓는 동안 열량을 묻는 수가 끔의 1/3 아래  ② 그 창의 글자가 끔과 같다(마을마다)
//   ③ 다음 고리에서는 다시 센다(넣기 표가 늘면 새 품목이 표에 든다)  ④ 존이 실리는 동안(고리가 돌기 전)은 부를 때마다 다시 센다
//   ⑤ 마을 둘레 두 점 사이가 곧게 보이나 — 켬 답 = 끔 답(땅에 막힌 것 · 벽에 막힌 것 · 트인 것이 다 있다)  ⑥ 붙든 길 답 = 끔 답 · 땅을 묻는 수가 끔의 1/5 아래
// 미끼: ㉠ 셈한 표시를 안 함 → ① · ㉡ 표시를 안 지움 → ③ · ㉢ 고리 전에도 외움 → ④ · ㉣ 벽 답을 막힘 없음으로 외움 → ⑤ · ㉤ 땅 답을 안 외움 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const LB = require('./lib-bait'), ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), TFILE = path.join(ROOT, 'server', 'trade.js');
const BAITS = { b1: ['    _t2480Mark();', '    '], b2: ['setImmediate(() => { _t2480Same = false; })', 'setImmediate(() => {})'], b3: ['|| !_t2480Live ||', '||'], b4: ['WM.set(w, b = isBlockedByWall(nx, ny, px, py, 0))', 'WM.set(w, b = false)'], b5: ['TM.set(k, t = isTerrainBlockedLocal(nx, ny))', 't = isTerrainBlockedLocal(nx, ny)'] };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i < 0 || j < 0 ? '' : s.slice(i, j); };
const ST = setTimeout, SI = setInterval, ST0 = (ms) => new Promise((r) => ST(r, ms)), turn = () => ST0(5);

async function child() {
  const PORT = require('./lib-port').port(39480), TMP = path.join(require('./lib-tmp').dir('t2480'), `w-${process.pid}.db`), out = {};
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(PORT), DB_PATH: TMP, ENABLE_VILLAGES: '1', VILLAGE_MAX: '2', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  delete process.env.T2480_GI_TURN; delete process.env.T2480_CLEAR_MEMO;
  const Module = require('module'), c0 = Module.prototype._compile;
  Module.prototype._compile = function (s, f) { if (f === ZFILE || f === TFILE) s += '\nmodule.exports.__e80 = (q) => eval(q);'; return c0.call(this, s, f); };
  console.log = console.warn = console.error = () => {};
  const fin = () => { for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} } process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0); };
  //   ★[T2501] 창 글자를 견주는 동안은 존의 타이머를 세운다 — 마을 사람이 하는 일(`_lifeAct`)이 창에 실려, 세 번 짓는 사이 한 사람이 「귀가」에서 「취침」으로 바뀌면 글자가 달랐다(해 질 녘에만 · CI 8571).
  //   뒤척임 `stir` = 존의 고리처럼 걸린 1 ms 타이머가 한 사람의 일을 늘 바꾼다 — 안 세우면(옛 꼴 `T2501_OLD=1`) 어느 시각이든 ② 빨강. 세운 사이 온 한 번짜리 일은 미뤘다 푼다.
  const late = []; let held = false, stir = null, stirN = 0;
  global.setInterval = (f, ms, ...a) => SI(() => { if (!held) f(...a); }, ms); global.setTimeout = (f, ms, ...a) => ST(() => { if (held) late.push(() => f(...a)); else f(...a); }, ms);
  setInterval(() => { if (stir) { stirN++; stir(); } }, 1); const still = (v) => { held = v && process.env.T2501_OLD !== '1'; if (!held) for (const f of late.splice(0)) f(); };
  process.on('uncaughtException', (e) => { out.err = String(e && e.stack || e).slice(0, 600); fin(); });
  try {
    const K = require(path.join(ROOT, 'server', 'kcal.js')); let kc = 0; const k0 = K.kcalOf; K.kcalOf = function () { kc++; return k0.apply(this, arguments); };
    const Z = require(ZFILE), T = require(TFILE).__e80, E = Z.__e80, V = require(path.join(ROOT, 'server', 'village-view.js'));
    //   ④ 는 고리가 돌기 전(이 줄까지 한 줄기)
    const perCall = (f) => { f(); const a = kc; f(); return kc - a; }; out.load = perCall(() => T('t2276GameItems()'));
    await ST0(4000); E('SimVillages.onGameTick = () => {}');
    // ── ⓐ 마을 창
    const L = E('SimVillages.clientVillages()'), blkT = cut(fs.readFileSync(TFILE, 'utf8'), 'const T2480_GI_TURN =', 'function _t2276Meat('), items = (env, bait) => { let b = blkT.replace("process.env.T2480_GI_TURN !== '0'", env ? 'true' : 'false'); if (bait) b = b.split(bait[0]).join(bait[1]); return T(`(() => { ${b}; return t2276GameItems; })()`); };
    const orig = T('t2276GameItems'), use = (f) => { T('(f) => { t2276GameItems = f; module.exports.t2276GameItems = f; }')(f); };
    //   새 마을 첫날에는 걸린 부탁이 없다 — 마을마다 장부 문(`loadRequest`)으로 심는다
    const LG = E('SimVillages.eventLedger'); for (const v of L) for (const it of ['wood', 'stone', 'food', 'hide', 'berry']) LG.loadRequest(v.id, { item: it, qty: 5, filled: 0, rewItem: 'food', rewQty: 4, day: 0 }); out.reqs = L.reduce((a, v) => a + LG.board(v.id).length, 0);
    const view = (v) => JSON.stringify(V.build({ pid: 'x', playerId: 'x', name: 'x', x: v.cx * 32 + 16, y: v.cy * 32 + 16, inventory: { wood: 5, stone: 3, crucian: 4, berry: 6 }, hp: 100 }, v.id, 'wood', {}));
    const arm = async (f) => { use(f); await turn(); const r = { n: 0, txt: [] }; for (const v of L) { const a = kc; r.txt.push(view(v)); r.n += kc - a; await turn(); } return r; };
    const off = blkT ? items(false) : orig; await turn();
    const PL = E('players'), who = (E('SimVillages.villageByDbId')(L[0].id).npcPids || []).map((p) => PL.get(p)).find(Boolean), act0 = who && who._lifeAct; stir = who ? () => { who._lifeAct = `뒤척임 ${stirN}`; } : null;
    await ST0(20); const s0 = stirN; still(true); await ST0(20); const s1 = stirN; const A = await arm(orig), B = await arm(off), A2 = await arm(orig); const s2 = stirN; still(false); stir = null; if (who) who._lifeAct = act0; out.stir = { before: s0, during: s2 - s1 }; out.view = { on: A.n, on2: A2.n, off: B.n, same: A.txt.join() === B.txt.join() && A2.txt.join() === B.txt.join(), len: A.txt[0].length, vil: L.length };
    if (blkT) { const f = items(true, BAITS.b1); await turn(); out.view.b1 = (await arm(f)).n; }
    //   ③ 넣기 표에 새 품목(열량이 붙은 것) — 앞 줄기에서 센 뒤 다음 고리에 늘린다
    const map0 = T('_t2311Map'), fresh = async (f) => { use(f); let X = Object.assign({}, map0()); T('(m) => t2311FoodHost(m)')(() => X); await turn(); f(); await turn(); const q = Object.keys(X).find((i) => X[i] !== 'food' && k0.call(K, i) > 0); X = Object.assign({}, X, { t2480_new: X[q] }); const kk = K.kcalOf; K.kcalOf = (i) => i === 't2480_new' ? 100 : k0.call(K, i); const r = f().has('t2480_new'); K.kcalOf = kk; T('(m) => t2311FoodHost(m)')(map0); await turn(); return r; };
    out.fresh = { on: await fresh(orig) }; if (blkT) { const f = items(true, BAITS.b2); await turn(); out.fresh.b2 = await fresh(f); out.loadB3 = perCall(items(true, BAITS.b3)); await turn(); }
    use(orig);
    // ── ⓑ 곧게 보이나 · 붙든 길 답
    const blkZ = cut(fs.readFileSync(ZFILE, 'utf8'), 'const T2480_CLEAR_MEMO =', '// ══ ★★[T2315'), mk = (env, bait) => { let b = blkZ.replace("process.env.T2480_CLEAR_MEMO !== '0'", env ? 'true' : 'false'); if (bait) b = b.split(bait[0]).join(bait[1]); return E(`(() => { ${b}; return _t2480ClearFrom; })()`); };
    const clr = E('_t2262Clear'), hold = E('_t2315FromHold'), H = E('_t2315Hold'), W = E('isBlockedByWall'), TB = E('isTerrainBlockedLocal'); E('_t2315GoalOf = () => () => true');
    let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    //   벽 — 마을 가운데에 진짜 벽 술어가 막는 금(세계에 선 집의 벽). 새 세계에 집이 모자라면 술어 위에 칸 금을 하나 더 얹는다(칸과 넘은 금만 보는 꼴은 같다)
    const v = L[0]; E('(f) => { isBlockedByWall = f; }')((nx, ny, ox, oy, fl) => { const a = Math.floor(ox / 32), b = Math.floor(nx / 32), y = Math.floor(oy / 32); return (a !== b && Math.min(a, b) === v.cx + 6 && y >= v.cy - 6 && y < v.cy + 6) || W(nx, ny, ox, oy, fl); });
    const from = []; for (let i = 0; i < 40; i++) { const ax = (v.cx + (rnd() - .5) * 60) * 32, ay = (v.cy + (rnd() - .5) * 60) * 32, to = []; for (let k = 0; k < 150; k++) to.push([ax + (rnd() - .5) * 1600, ay + (rnd() - .5) * 1600]); from.push([ax, ay, to]); }
    const diff = (F) => { let d = 0; for (const [ax, ay, to] of from) { const g = F(ax, ay); for (const [bx, by] of to) if (g(bx, by) !== clr(ax, ay, bx, by)) d++; } return d; };
    let open = 0, terr = 0, wall = 0; for (const [ax, ay, to] of from) for (const [bx, by] of to) { if (clr(ax, ay, bx, by)) open++; else { const w = E('isBlockedByWall'); E('(f) => { isBlockedByWall = f; }')(() => false); if (clr(ax, ay, bx, by)) wall++; else terr++; E('(f) => { isBlockedByWall = f; }')(w); } }
    out.clear = { open, terr, wall }; const on = E('typeof _t2480ClearFrom === "function" ? _t2480ClearFrom : null'); if (on) { out.clear.on = diff(on); out.clear.b4 = diff(mk(true, BAITS.b4)); }
    //   붙든 길 — 트인 곧은 줄 가운데 가장 긴 것(동서 · 남북 · 90칸까지) 에 한 칸 꺾인 끝을 달고, 줄 위 여러 자리에서 묻는다
    E('(f) => { isBlockedByWall = f; }')(W); let best = []; for (let r = -60; r <= 60; r += 3) for (const [dx, dy] of [[1, 0], [0, 1]]) { let P = []; for (let k = -90; k <= 90; k++) { const x = v.cx + (dx ? k : r), y = v.cy + (dy ? k : r); if (TB(x * 32 + 16, y * 32 + 16)) P = []; else P.push([x, y]); if (P.length > best.length && P.length <= 90) best = P.slice(); } }
    out.path = best.length; let tq = 0; E('(f) => { isTerrainBlockedLocal = f; }')((x, y) => { tq++; return TB(x, y); });
    const ask = () => { tq = 0; const R = []; for (const [i, ox, oy] of [[0, 0, 0], [5, 5, -7], [20, 40, 30], [Math.floor(best.length / 2), -60, 80], [best.length - 2, 0, 0], [3, 150, 150]]) { const c = best.map((_, k) => k); H.set('t|twig', { path: best, cum: c, ex: best[best.length - 1][0], ey: best[best.length - 1][1] }); R.push(hold({ pid: 't', kind: 'twig', p: {}, x: best[i][0] * 32 + 16 + ox, y: best[i][1] * 32 + 16 + oy })); } return { n: tq, ans: JSON.stringify(R) }; };
    const setC = (f) => E('(f) => { _t2480ClearFrom = f; }')(f), h1 = ask(); let h0 = h1; if (on) { setC(mk(false)); h0 = ask(); setC(mk(true, BAITS.b5)); out.holdB5 = ask().n; setC(on); } out.hold = { on: h1.n, off: h0.n, same: h1.ans === h0.ans, far: (h0.ans.match(/"far":true/g) || []).length };
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  fin();
}
if (process.argv[2] === '--child') { child(); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
(async () => {
  console.log('\n=== 존이 멎던 셈 둘 — 마을 창 · 붙든 길 답 (T2480) ===');
  const O = await new Promise((res) => { const p = spawn(process.execPath, ['--experimental-sqlite', __filename, '--child'], { cwd: ROOT }); let o = '', e = ''; p.stdout.on('data', (b) => { o += b; }); p.stderr.on('data', (b) => { e += b; }); const t = setTimeout(() => p.kill('SIGKILL'), 200000); p.on('close', (rc) => { clearTimeout(t); try { res(JSON.parse(o.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2))); } catch (x) { res({ err: `rc=${rc} ${e.slice(-300)}` }); } }); });
  if (process.env.T2480_DUMP) console.log(JSON.stringify(O));
  const w = O.view || {}, c = O.clear || {}, h = O.hold || {}, fr = O.fresh || {}, src = fs.readFileSync(TFILE, 'utf8') + fs.readFileSync(ZFILE, 'utf8'), n = (k) => LB.count(src, BAITS[k][0]);
  ok(!O.err && w.vil >= 1 && w.len > 1000 && w.off > 0 && O.reqs >= 4, '[전제] 존이 떴고 부탁이 걸린 마을 창을 지었다', O.err || `마을 ${w.vil} · 부탁 ${O.reqs} · 글자 ${w.len} · 끔이 물은 열량 ${w.off}`);
  ok(w.on * 3 < w.off && w.on2 * 3 < w.off, '① 창 하나에 열량을 묻는 수가 끔의 1/3 아래', `${w.on} ↔ ${w.off}`);
  ok(!!O.stir && O.stir.before > 0 && O.stir.during === 0, '[전제] 창을 견주는 동안 존의 타이머가 선다(뒤척이는 사람이 한 명 있다)', O.stir ? `앞 ${O.stir.before} · 사이 ${O.stir.during}` : '');
  ok(w.same === true, '② 창의 글자가 끔과 같다');
  ok(fr.on === true, '③ 다음 고리에서는 다시 센다(새 품목이 든다)');
  ok(O.load > 0, '④ 존이 실리는 동안은 부를 때마다 다시 센다', `둘째 부름이 물은 열량 ${O.load}`);
  ok(c.on === 0 && c.open > 100 && c.terr > 100 && c.wall > 20, '⑤ 곧게 보이나 — 켬 답 = 끔 답', `다름 ${c.on} · 트임 ${c.open} · 땅에 막힘 ${c.terr} · 벽에 막힘 ${c.wall}`);
  ok(h.same && h.far >= 4 && O.path >= 30 && h.on * 5 < h.off, '⑥ 붙든 길 답 = 끔 답 · 땅을 묻는 수가 끔의 1/5 아래', `길 ${O.path}칸 · ${h.on} ↔ ${h.off} · 답 ${h.far}`);
  console.log('\n미끼');
  ok(n('b1') === 1 && !(w.b1 * 3 < w.off), '미끼 ㉠ 셈한 표시를 안 함 → ① 빨강 — 바꾼 자리 1곳', `${n('b1')} · ${w.b1}`);
  ok(n('b2') === 1 && fr.b2 === false, '미끼 ㉡ 표시를 안 지움 → ③ 빨강 — 바꾼 자리 1곳', `${n('b2')} · ${fr.b2}`);
  ok(n('b3') === 1 && O.loadB3 === 0, '미끼 ㉢ 고리 전에도 외움 → ④ 빨강 — 바꾼 자리 1곳', `${n('b3')} · ${O.loadB3}`);
  ok(n('b4') === 1 && c.b4 > 0, '미끼 ㉣ 벽 답을 막힘 없음으로 외움 → ⑤ 빨강 — 바꾼 자리 1곳', `${n('b4')} · ${c.b4}`);
  ok(n('b5') === 1 && !(O.holdB5 * 5 < h.off), '미끼 ㉤ 땅 답을 안 외움 → ⑥ 빨강 — 바꾼 자리 1곳', `${n('b5')} · ${O.holdB5}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
