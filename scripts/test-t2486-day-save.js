#!/usr/bin/env node
'use strict';
// @regress
// @bait 6
// === scripts/test-t2486-day-save.js — 날이 바뀔 때 몰리던 셈 · 저장을 덜어도 답과 저장 글자가 같다 [T2486] ===
//   ① 메타 행 글(`T2486_META_TXT`) — 안 바뀌는 큰 조각을 쥔 글자로 이어 붙인 글 = 통째로 구운 글(바이트) · 값표가 나중에 붙은 스냅 · 길이 바뀐 몸은 다시 굽는다
//   ② 마을 줄 저장(`T2486_ROW_ONCE`) — 마감 끝 틱에 표한 마을을 몰아 적지 않고 저장 큐 앞머리에 세운다: 행은 마을마다 한 번 · 표한 마을 먼저 · 큐에서 이미 나간 마을은 바로
//      ★저장 도중 죽임(SIGKILL) — 행마다 앞날 것이거나 새 날 것 통째(반쯤 적힌 행 0) · 앞에서부터 새 날 · 뒤는 앞날
//   ③ 교역 셈(`T2486_ECON_ONCE`) — 아는 값표 · 아는 세계 합(칸 차례까지) · 시대 물음이 종전과 같다
//   ④ 사건 장부 값표(`T2486_PX_HOLD` 의 `pricesFresh`) — 한 덩이 안 같은 곳간이면 한 번만 매김 · 곳간이 바뀌면 다시 · 덩이 밖이면 늘 새로
//   ⑤ 땅 넓히기 미리 셈(`T2486_CLOSE_WARM`) — 넓힌 칸 = 종전 · 개간 앞에 청크 판이 하나씩 다 서 있다 · ⑥ 외곽선 = 종전(그사이 칸이 늘면 다시 낸다)
//   ★미끼 여섯(바꾼 자리 1곳): ㉠ 값표가 붙은 것을 안 봄 ㉡ 길 점 수를 안 봄 → ① · ㉢ 표한 마을을 큐 앞에 안 세움 → ② · ㉣ 생산 × 30 을 뺌 → ③ · ㉤ 곳간을 안 맞댐 → ④ · ㉥ 칸 수를 안 봄 → ⑥
//   존을 안 띄운다(모듈 글자를 읽어 세우고 가짜 세계를 꽂는다). 날짜 · 벽시계를 안 쓴다(지금 시각은 못 박는다).
const path = require('path'), fs = require('fs'), Module = require('module'), LB = require('./lib-bait'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), P = (f) => path.join(ROOT, f), VF = P('server/villages.js'), EF = P('sim/economy-sim-v2.js'), LF = P('server/events.js'), AF = P('server/era.js'), DF = P('server/zone-local-db.js');
const KN = ['T2486_META_TXT', 'T2486_ROW_ONCE', 'T2486_ECON_ONCE', 'T2486_PX_HOLD', 'T2486_CLOSE_WARM']; process.env.ZONE_ID = 'hanbando'; for (const k of KN) delete process.env[k];
const load = (F, s, off) => { for (const k of KN) if (off) process.env[k] = '0'; else delete process.env[k]; const m = new Module(F, module); m.filename = F; m.paths = Module._nodeModulePaths(path.dirname(F)); const l = console.log; console.log = () => {}; try { m._compile(s, F); } finally { console.log = l; for (const k of KN) delete process.env[k]; } return m.exports; };
const VS = fs.readFileSync(VF, 'utf8'), HK = '\n;module.exports.__H = { st: state, meta: _t728Meta, flush: t1005Flush, tick: onGameTick, mark: t1005Mark, ser: serializeEcon, terr: typeof _t2486Terr === "function" ? _t2486Terr : null, warm: typeof _t2486BndWarm === "function" ? _t2486BndWarm : null, bnd: _t1063DayBnd, grow: _terrGrow };';
const vil = (src, off) => load(VF, (src || VS) + HK, off).__H;
const rng = (sd) => () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);

// ── 아이 판: 저장 도중 죽는다(부모가 DB 를 읽는다)
const NV = 12, DIRTY = [9, 3, 7];
const econOf = (i, d) => { const r = rng(i * 31 + d), st = {}; for (let k = 0; k < 40; k++) st['물건' + k] = +(r() * 500).toFixed(3); return { name: '마을' + i, storage: st, npcs: [{ id: i * 10 + 1 }, { id: i * 10 + 2 }], land: { size: 100 + d } }; };
function saveWorld(H, D, d) {
  const st = H.st; st.db = D; st.ready = true; st.zoneId = 'hanbando'; st.world = { day: d, villages: [], caravans: [] };
  st.villages = Array.from({ length: NV }, (_, i) => ({ dbId: st.villages[i] ? st.villages[i].dbId : null, name: '마을' + i, econ: econOf(i, d) })); st.world.villages = st.villages.map((v) => v.econ); return st;
}
if (process.argv[2] === '--child') {
  const [, , , dbf, killAt, srcF, off] = process.argv; process.env.DB_PATH = dbf;
  const D = load(DF, fs.readFileSync(DF, 'utf8')), H = vil(fs.readFileSync(srcF, 'utf8'), off === '1'), st = saveWorld(H, D, 1), W = [];
  st.villages.forEach((v, i) => { v.dbId = Number(D.insertVillage({ zone: 'hanbando', name: v.name, cx: i, cy: i, population: 2, econ_state: H.ser(v.econ), day: 1 })); });
  const ids = st.villages.map((v) => v.dbId); saveWorld(H, D, 2).villages.forEach((v, i) => { v.dbId = ids[i]; });
  const upd = D.updateVillageState; st.db = Object.assign({}, D, { upsertWorldMeta: () => W.push('meta'), updateVillageState: function (id) { if (W.length === +killAt) { fs.writeFileSync(dbf + '.json', JSON.stringify(W)); process.kill(process.pid, 'SIGKILL'); } const r = upd.apply(D, arguments); W.push(id); return r; } });
  st.tickJobs = [1]; for (const i of DIRTY) H.mark(st.villages[i], '하네스'); H.flush(); st.tickJobs = null; st.saveQueue = st.villages.slice();   // 마감 중 표 → 마감 끝
  const l = console.log, e = console.error; console.log = console.error = () => {}; const burst = [];
  for (let k = 0; k < NV + 3; k++) { let n = W.length; if (k) { try { H.tick(1e6 + k); } catch (x) {} } H.flush(); burst.push(W.filter((x) => x !== 'meta').length - W.slice(0, n).filter((x) => x !== 'meta').length); }
  console.log = l; console.error = e; fs.writeFileSync(dbf + '.json', JSON.stringify({ W, burst })); process.exit(0);
}

let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${x ? '  ' + x : ''}`); };
const ES = fs.readFileSync(EF, 'utf8'), LS = fs.readFileSync(LF, 'utf8'), AS = fs.readFileSync(AF, 'utf8');
ok(['META_TXT', 'ROW_ONCE', 'CLOSE_WARM', 'PX_HOLD'].every((k) => VS.includes('process.env.T2486_' + k)) && /T2486_ECON_ONCE/.test(ES) && /T2486_ECON_ONCE/.test(AS), '[전제] 손잡이 다섯이 있다(옛 코드면 여기서 빨강)');
if (fail) { console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
const TMP = require('./lib-tmp').dir('t2486');

// ① 아는 것 장부(마을 9 · 캐러밴 넷) + 걷는 몸 둘(호위 하나씩) — 네 순간의 메타 글을 끔 판과 맞댄다
function metaRun(src) {
  const now = Date.now; Date.now = () => 1700000000000;
  try {
    const A = vil(src, false), B = vil(VS, true), r = rng(86), snap = (i, d) => ({ name: '마을 "' + i + '"', day: d, storage: { salt: +(r() * 99).toFixed(4), 나무: i }, prod: { wood: r() }, pop: 3 + i, prices: null });
    const today = new Map(), know = new Map(); for (let i = 0; i < 9; i++) today.set('마을 "' + i + '"', snap(i, 7)); for (const a of today.keys()) know.set(a, new Map([...today].filter(([b]) => b !== a && r() < 0.7)));
    const L = { arm: 2, day0: 0, snap0: new Map([...today.keys()].map((k, i) => [k, snap(i, 0)])), today, know, stat: { arrive: 3 }, R: 5.5 }, line = (n) => Array.from({ length: n }, () => ({ x: r() * 9e4, y: +(r() * 9e4).toFixed(2) }));
    const car = [1, 2, 3, 4].map((id) => ({ id, state: 'outbound', from: { name: 'a' }, to: { name: 'b' }, _t1625S: today.get('마을 "1"'), _t1625K: new Map([...today].slice(id)), _t1625B: null }));
    const body = (id) => { const pts = line(40); return { id, pid: 'c' + id, phase: 'outbound', _t1182: 1, pts, prog: 3, escorts: [{ pid: 'e' + id, _actPath: { pts: line(20), prog: 1 } }], _t661: { L: 1, D0: 2, leg: 'outbound', ppd: 9, day: 7, path: { len: 50, pts } } }; };
    const bodies = new Map([[1, body(1)], [2, body(2)]]);
    for (const H of [A, B]) { H.st.world = { day: 7, villages: [], caravans: car, _t1625: L }; H.st.villages = []; H.st.caravanBodies = bodies; H.st.deps = { players: new Map([['c1', { x: 1, y: 2, hp: 3 }]]) }; }
    const o = { bad: 0, n: 0, len: 0 }, cmp = () => { const a = A.meta(), b = B.meta(); o.n++; o.len = b.length; if (a !== b) o.bad++; if (/T2486/.test(a)) o.bad++; };
    cmp(); cmp();                                                                            // 처음 굽기 · 쥔 글자
    for (const s of today.values()) s.prices = { salt: r(), food: 1 }; cmp();                  // 그날 값표가 붙는다
    bodies.get(1).pts.push({ x: 5, y: 6 }); bodies.get(2).pts = line(33); cmp();               // 길이 늘고 · 갈리고
    L.know.get('마을 "0"').delete('마을 "3"'); L.today = new Map([...today.keys()].map((k, i) => [k, snap(i, 8)])); cmp();   // 새 날 스냅
    return o;
  } finally { Date.now = now; }
}
const M0 = metaRun(VS); ok(M0.bad === 0 && M0.n === 5 && M0.len > 8000, '① 켬 = 끔 — 다섯 순간의 메타 글이 바이트까지 같다', `글 ${M0.len}자`);
const B1 = LB.swap(VS, ' || c.prices !== x.prices', ''), R1 = metaRun(B1.src); ok(B1.n === 1 && R1.bad > 0, '미끼 ㉠ 나중에 붙은 값표를 안 봄 → ① 갈림', `바꾼 자리 ${B1.n} · 어긋남 ${R1.bad}/${R1.n}`);
const B2 = LB.swap(VS, '!c || c.n !== pts.length', '!c'), R2 = metaRun(B2.src); ok(B2.n === 1 && R2.bad > 0, '미끼 ㉡ 길 점 수를 안 봄 → ① 갈림', `바꾼 자리 ${B2.n} · 어긋남 ${R2.bad}/${R2.n}`);

// ② 저장 차례 · 저장 도중 죽임
let nDb = 0; const { DatabaseSync } = require('node:sqlite');
function rows(src, kill, off) {
  const f = path.join(TMP, `s${nDb++}.db`), sf = f + '.js'; fs.writeFileSync(sf, src);
  const c = spawnSync(process.execPath, [__filename, '--child', f, String(kill), sf, off ? '1' : '0'], { encoding: 'utf8' }), J = fs.existsSync(f + '.json') ? JSON.parse(fs.readFileSync(f + '.json', 'utf8')) : null;
  if (!J) return { err: (c.stderr || '').slice(-300) }; const D = new DatabaseSync(f), R = D.prepare('SELECT id, day, econ_state AS e FROM villages ORDER BY id').all(); D.close();
  const H = vil(src), txt = (i, d) => H.ser(econOf(i, d)), o = { sig: c.signal, J, old: [], neu: [], torn: 0 };
  for (const x of R) { if (x.day === 2 && x.e === txt(x.id - 1, 2)) o.neu.push(x.id); else if (x.day === 1 && x.e === txt(x.id - 1, 1)) o.old.push(x.id); else o.torn++; } return o;
}
const dirty = DIRTY.map((i) => i + 1), F = rows(VS, 999), FO = rows(VS, 999, true), W = (o) => (o.J && o.J.W || []).filter((x) => x !== 'meta');
ok(!F.err && F.neu.length === NV && W(F).length === NV && Math.max(...F.J.burst) === 1 && String(W(F).slice(0, 3)) === String(dirty) && F.J.W[F.J.W.length - 1] === 'meta', '② 행은 마을마다 한 번 · 한 틱에 하나 · 표한 마을 먼저 · 메타는 맨 끝', F.err || `쓴 행 ${W(F).length} · 차례 ${W(F)}`);
ok(!FO.err && FO.neu.length === NV && W(FO).length === NV + 3 && Math.max(...FO.J.burst) >= 3, '② 끔 = 종전(표한 마을을 한 틱에 몰아 적고 큐가 또 적음)', FO.err || `쓴 행 ${W(FO).length} · 한 틱 최대 ${Math.max(...FO.J.burst)}`);
const K = [0, 2, 5, 11].map((k) => [k, rows(VS, k)]);
ok(K.every(([k, o]) => !o.err && o.sig === 'SIGKILL' && o.torn === 0 && o.neu.length === k && o.old.length === NV - k), '② 저장 도중 죽임 — 행마다 앞날 통째 아니면 새 날 통째(반쯤 적힌 행 0)', K.map(([k, o]) => o.err || `${k}째: 새 ${o.neu.length} · 옛 ${o.old.length} · 깨짐 ${o.torn}`).join(' / '));
const lost = (o) => dirty.filter((d) => !o.neu.includes(d)).length; const K3 = rows(VS, 3); ok(!K3.err && lost(K3) === 0, '② 세 줄만 적고 죽어도 사람 행동이 묻은 마을 셋은 다 남는다', `잃음 ${lost(K3)}`);
const B3 = LB.swap(VS, 'state.saveQueue = [...D, ...state.saveQueue.filter((v) => !M.has(v))];', ''), R3 = rows(B3.src, 3); ok(B3.n === 1 && !R3.err && lost(R3) > 0, '미끼 ㉢ 표한 마을을 큐 앞에 안 세움 → ② 잃음', `바꾼 자리 ${B3.n} · 잃음 ${lost(R3)}`);

// ③ 아는 값표 · 세계 합 · 시대
const EK = '\n;module.exports.__E = { sum: _t1625Sum, tab: _t1625PriceTable };';
function econRun(src) {
  const on = load(EF, src + EK).__E, off = load(EF, ES + EK, true).__E, r = rng(5), T = ['food', 'wood', 'salt', 'stone', 'hide', 'fish'], bag = () => { const o = {}; for (const t of T.slice().sort(() => r() - 0.5)) if (r() < 0.8) o[t] = [0, -1, r() * 90][Math.floor(r() * 3)]; return o; };
  const vs = Array.from({ length: 8 }, (_, i) => ({ name: 'v' + i, coord: { x: i, y: 0 } })), today = new Map(vs.map((v) => [v.name, { name: v.name, day: 3, storage: bag(), prod: bag(), pop: 5, prices: r() < 0.8 ? bag() : null }]));
  const mk = () => ({ day: 3, villages: vs, _t1625: { today, know: new Map(vs.map((v) => [v.name, new Map([...today].filter(([k]) => k !== v.name && k !== 'v7'))])) } }), w1 = mk(), w2 = mk(), o = { q: 0, bad: 0 }, same = (a, b) => { o.q++; if (JSON.stringify(a) !== JSON.stringify(b)) o.bad++; };
  for (const v of vs) for (const p of [true, false]) same(on.sum(w1, v, p), off.sum(w2, v, p)); for (const s of today.values()) same(on.tab({ s0: s, s1: null, f: 0 }), off.tab({ s0: s, s1: null, f: 0 })); return o;
}
const X = econRun(ES); ok(X.bad === 0 && X.q === 24, '③ 아는 값표 · 세계 합 = 종전(칸 차례까지)', `물음 ${X.q}`);
const B4 = LB.swap(ES, 'const x = pr[k] || 0; if (x > 0) K[k] = (K[k] || 0) + x * 30;', 'const x = pr[k] || 0; if (x > 0) K[k] = (K[k] || 0) + x;'), R4 = econRun(B4.src); ok(B4.n === 1 && R4.bad > 0, '미끼 ㉣ 생산 버퍼 × 30 을 뺌 → ③ 갈림', `바꾼 자리 ${B4.n} · 어긋남 ${R4.bad}/${R4.q}`);
{ const a = load(AF, AS), b = load(AF, AS, true); for (const E of [a, b]) E.SCHEDULE.push({ at: '2030-01-01T00:00:00Z', era: 'early_iron' }, { at: '2040-06-01T00:00:00Z', era: 'industrial' }); const T = ['1969-01-01', '2029-12-31', '2030-01-02', '2041-01-01'].map((s) => Date.parse(s)), g = (E) => [...T, ...T].map((t) => E.currentEra(t)).join(); ok(g(a) === g(b) && new Set(g(a).split(',')).size === 3, '③ 시대 물음 = 종전', g(a)); }

// ④ 사건 장부의 값표
function pxRun(src) {
  const L = load(LF, src), E = { n: 0, computeShadowPrices(v) { E.n++; return { salt: 1 / (1 + (v.storage.salt || 0)), n: Object.keys(v.storage).length }; } }, v = { storage: { salt: 3, food: 1 } }, o = { bad: 0 }, ask = () => { const p = L.pricesFresh(E, v); if (JSON.stringify(p) !== JSON.stringify({ salt: 1 / (1 + (v.storage.salt || 0)), n: Object.keys(v.storage).length })) o.bad++; };
  ask(); ask(); o.out = E.n; E.n = 0; L.t2486Hold(true); ask(); ask(); ask(); o.held = E.n; v.storage.salt = 9; ask(); v.storage.wood = 1; ask(); delete v.storage.food; ask(); o.chg = E.n; L.t2486Hold(false); E.n = 0; ask(); o.after = E.n; return o;
}
const Q = pxRun(LS); ok(Q.bad === 0 && Q.out === 2 && Q.held === 1 && Q.chg === 4 && Q.after === 1, '④ 같은 곳간이면 한 번 · 바뀌면 다시 · 덩이 밖은 늘 새로', JSON.stringify(Q));
const B5 = LB.swap(LS, 'if (h && _t2486Same(h.st, st))', 'if (h)'), R5 = pxRun(B5.src); ok(B5.n === 1 && R5.bad > 0, '미끼 ㉤ 곳간을 안 맞댐 → ④ 갈림', `바꾼 자리 ${B5.n} · 어긋남 ${R5.bad}`);

// ⑤ 땅 넓히기 · ⑥ 외곽선 — 가짜 땅(막힌 줄 하나 · 비옥 얼룩) · 청크 = 8칸
function terrRun(src, off) {
  const H = vil(src, off), st = H.st, o = { cold: 0, rings: 0, calls: 0, cut: [] }, S = new Set(), warm = new Set(), ck = (x, y) => (x >> 3) + ',' + (y >> 3); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) S.add(x + ',' + y);
  st.zoneId = 'hanbando'; st.db = null; st.world = { day: 3, villages: [], caravans: [] }; st.ta = { isBlocked: (x, y) => x === 9 || y < -8, isWater: () => false, isRock: () => false, forestMult: () => 1, fert: (x, y) => ((x * 7 + y * 13) % 5 + 5) % 5 / 5 };
  const V = { dbId: 1, name: '마', ccx: 0, ccy: 0, _terrSet: S, econ: { npcs: Array.from({ length: 90 }, (_, i) => ({ id: i })), storage: {}, land: { size: 400, arable: 0.5 } } }; st.villages = [V]; st.clientPayload = [{ id: 1 }];
  st.deps = { t2486Ring: (x, y) => { const k = ck(x, y); if (warm.has(k)) return false; warm.add(k); o.rings++; return true; }, clearTreesInCells: (own, add) => { for (const k of add) { const [x, y] = k.split(',').map(Number); if (!warm.has(ck(x, y))) o.cold++; } o.cut.push([...add].join('|')); return 0; } };
  const n0 = S.size, f = H.terr(V); let r; do { r = f(); o.calls++; } while (r === 'retry' && o.calls < 999); o.add = S.size - n0; o.own = [...S].join('|');
  H.warm(V); o.b1 = JSON.stringify(H.bnd([V])); S.add('7,0'); S.add('8,0'); H.warm(V); S.add('30,30'); o.b2 = JSON.stringify(H.bnd([V])); return o;
}
{ const l = console.log, e = console.error; console.log = console.error = () => {}; var T1 = terrRun(VS, false), T0 = terrRun(VS, true), B6 = LB.swap(VS, '(_wb && _wb.sz === sz) ? _wb.b', '_wb ? _wb.b'), R6 = terrRun(B6.src, false); console.log = l; console.error = e; }
ok(T1.add > 0 && T1.own === T0.own && String(T1.cut) === String(T0.cut), '⑤ 넓힌 칸 · 개간한 칸 = 종전', `더한 칸 ${T1.add}`);
ok(T1.rings > 1 && T1.cold === 0 && T1.calls === T1.rings + 2 && T0.calls === 1 && T0.cold > 0, '⑤ 청크 판이 조각마다 하나씩 먼저 선다', `판 ${T1.rings} · 조각 ${T1.calls} · 개간 때 식은 판 ${T1.cold}(종전 ${T0.cold}칸)`);
ok(T1.b1 === T0.b1 && T1.b2 === T0.b2 && T1.b1 !== T1.b2, '⑥ 외곽선 = 종전(그사이 칸이 늘면 다시 낸다)');
ok(B6.n === 1 && R6.b2 !== T0.b2, '미끼 ㉥ 칸 수를 안 봄 → ⑥ 갈림', `바꾼 자리 ${B6.n}`);
console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
