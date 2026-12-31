#!/usr/bin/env node
'use strict';
// @regress
// @bait 6
// === scripts/test-t1498-awake.js — 깬 몸 줄 바퀴 ① (방송 · 저장이 사람 줄만) · 손잡이 `T1498_AWAKE`(끔 = 종전 · 켬 = 같은 답) ===
//   존을 띄우지 않는다 — 자식 프로세스(손잡이 env 가 모듈을 읽을 때 정해지므로 팔마다 하나)가 `server/stand-skip.js`(PMap) · `server/awake-list.js` 를 싣고,
//   `server/zone.js` 글자에서 저장 두 함수(`_saveOne` · `_periodicSave`)와 틱 꼬리 방송 덩이(`const allPlayers` ~ 관측자 고리)를 떠서 vm 에 싣는다.
//   대본(씨앗 고정 · 틱 600): 마을 몸 · 사람 · 캐러밴이 들고 남 · 앞쪽 몸이 빠짐(저장 커서 번호 밀림) · 같은 열쇠 다른 몸(밀려난 세션) · 차례 되돌림(delete → set) ·
//     전쟁 판 되살림(빈 몸을 먼저 넣고 `isNpc` 를 뒤에 부음) · 사람 걸음 · 몸 상태 바뀜 · 넘김 중 · 비움(clear) · 사람 0 인 틱.
//   ① 사람 줄 — 쓰기마다 `list()` · `at()` 가 players 를 훑어 거른 것과 같다(차례 · 번호) · verify 어긋남 0
//   ② 저장 — 종전 판(origin 글자 — 이 파일에 박은 `_periodicSave`) ↔ 끈 판(지금 글자 · 손잡이 끔) ↔ 켠 판(손잡이 1): 틱마다 저장한 사람 · 커서 · 셈 · 난수 부른 차례가 같다
//   ③ 방송 — 끈 판 ↔ 켠 판: 틱마다 소켓별 보낸 글자(JSON) 바이트 같음 · 켠 판은 몸 전부 베낌을 안 했다(`Array.from` 부름 0)
//   ④ 어로(틱 꼬리 `_fishPoll`) — 끈 판 ↔ 켠 판: 입질 · 놓침 쪽지 · 셈 같음(찌는 사람만 — 마을 몸은 첫 줄에서 나간다)
//   ⑤ 밀기(`sepNpcs` 사람 고정체 등록 · 바퀴 ② 값 '2') — 끈 판 ↔ 켠 판('2'): 틱마다 마을 몸 자리(x · y 비트) 같음 · 사람이 마을 몸 둘레에 몰려 버킷 안 차례가 합에 닿는 대본
//   ★미끼 다섯 [T1356 규약 · 카드 할 일 4 — 바퀴 ① 몫]: ⓐ 빠짐 깨움을 빠뜨린 줄 사본(지운 사람이 줄에 남음) → ① 빨강 · ⓑ 번호 밀림 깨움을 빠뜨린 줄 사본(마을 몸이 빠져도 번호를 안 다시 셈) → ② 빨강 ·
//     ⓒ 같은 열쇠 다른 몸 깨움을 빠뜨린 줄 사본 → ① 빨강 · ⓓ 되살림 거름을 뗀 줄 사본(`isNpc` 를 뒤에 부은 전쟁 몸이 사람 줄에 남음) → ① 빨강 · ⓔ 끔에서 한 칸이라도 다른 존 사본(끔 고리가 마을 몸도 저장 판정) → ② 빨강 ·
//     ⓕ 사람 줄 차례를 뒤집은 줄 사본(players 차례가 아님) → ⑤ 빨강(버킷 안 차례 → 밀림 합 차례)
//   날짜 · 벽시계를 안 쓴다(틱 번호 · 고정 시각 대본만).
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), { spawnSync } = require('child_process');
if (require.main === module) require('./lib-port').noCentral();   // [T1288 ⑯d] 존을 띄우지 않는다(zone.js 글자만 뜬다) — 혹시 띄워도 남의 central 에 붙지 않게
const ROOT = path.join(__dirname, '..');

// 종전 글자(origin/main `a4ba77d0d` 의 `_periodicSave` — T1498 앞) — 끈 판 · 켠 판이 이것과 같은 일을 하나
const OLD_SAVE = `function _periodicSave(now) {
  if (!players.size) return;
  const arr = players; let n = 0;
  for (const _e of (T689_GC ? arr.values() : arr)) {
    const p = T689_GC ? _e : _e[1];
    if (n++ < _saveCursor) continue;
    _saveCursor = n;
    if (p.isNpc) continue;
    if (p._supersededBy) { _saveStats.skippedSuperseded++; continue; }
    if (!p._nextSaveAt) {
      p._nextSaveAt = now + Math.floor(Math.random() * SAVE_INTERVAL_MS);
      p._savedX = p.x; p._savedY = p.y; p._savedBody = Body.snapshot(p);
      continue;
    }
    const _t989 = T989_CHUNK_SAVE && p._savedX !== undefined && _t989Chunk(p.x, p.y) !== _t989Chunk(p._savedX, p._savedY);
    if (!_t989 && now < p._nextSaveAt) continue;
    p._nextSaveAt = now + SAVE_INTERVAL_MS;
    if (_t989) _saveStats.chunk = (_saveStats.chunk || 0) + 1;
    const _moved = !(Math.abs(p.x - (p._savedX || 0)) < SAVE_MOVE_EPS && Math.abs(p.y - (p._savedY || 0)) < SAVE_MOVE_EPS);
    const _bodyDirty = Body.dirtySince(p, p._savedBody);
    if (!_moved && !_bodyDirty) {
      _saveStats.skippedClean++; return;
    }
    const t0 = Date.now();
    savePlayer(p, { last_zone: ZONE_ID, last_x: p.x, last_y: p.y });
    p._savedX = p.x; p._savedY = p.y; p._savedBody = Body.snapshot(p);
    _saveStats.saved++; _saveStats.ms += Date.now() - t0;
    return;
  }
  _saveCursor = 0;
}`;

// ── 자식: 한 팔(env 가 손잡이) ─────────────────────────────────────────────────
if (process.argv[2] === '--child') {
  const zoneFile = process.argv[3], awFile = process.argv[4], mode = process.argv[5];   // mode: old | new
  const Z = fs.readFileSync(zoneFile, 'utf8');
  // stand-skip 이 `./awake-list` 를 부르므로 사본 줄(미끼)은 임시 폴더에 stand-skip 과 같이 둔다
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 't1498c-'));
  fs.writeFileSync(path.join(D, 'stand-skip.js'), fs.readFileSync(path.join(ROOT, 'server', 'stand-skip.js'), 'utf8'));
  fs.writeFileSync(path.join(D, 'awake-list.js'), fs.readFileSync(awFile, 'utf8'));
  { const RW = path.join(ROOT, 'server', 'awake-raw.js'); if (fs.existsSync(RW)) fs.writeFileSync(path.join(D, 'awake-raw.js'), fs.readFileSync(RW, 'utf8')); }   // ★[T1603] 손잡이 읽는 자리(켬 기본 3) — 옛 트리엔 없다
  const SS = require(path.join(D, 'stand-skip.js')), AW = require(path.join(D, 'awake-list.js'));
  const players = SS.newPlayers(), mobs = new Map();
  const cut = (a, b) => { const i = Z.indexOf(a), j = Z.indexOf(b, i); if (i < 0 || j < 0) throw new Error('자를 자리 없음: ' + a.slice(0, 40)); return Z.slice(i, j); };
  let saveSrc;
  if (mode === 'old') saveSrc = OLD_SAVE;
  else saveSrc = cut('function _periodicSave(now) {', '\n// Phase 5-I:');
  const tailSrc = cut('  const allPlayers = ', '  // ★★[2026-08-26] 주기 저장');
  const fishSrc = cut('const _fishStats2 = ', '\n// 주기 저장 — 틱당');
  const sepSrc = cut('const SEP_SOFT_PX = ', '\n// ★[T316] 이 NPC 가');
  let seed = 1498; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  let rcalls = 0; const R = Object.create(Math); R.random = () => { rcalls++; return rnd(); };
  const saved = [], sent = [];
  let froms = 0; const A0 = Array.from; const Arr = Object.create(Array); Arr.from = function () { froms++; return A0.apply(Array, arguments); };
  let fakeNow = 0;
  const ctx = {
    players, mobs, observers: new Map(), AW, T1498_AW1: SS.AW_ON && AW.LEVEL >= 1, T1498_AWV: SS.AW_ON && AW.VERIFY, T689_GC: process.env.T689_GC === '1', T989_CHUNK_SAVE: false,
    SAVE_INTERVAL_MS: 50, SAVE_MOVE_EPS: 1, ZONE_ID: 'hanbando', _saveCursor: 0, _saveStats: { saved: 0, skippedClean: 0, skippedSuperseded: 0, ms: 0 },
    _t989Chunk: () => '0,0', Math: R, Array: Arr, Date: { now: () => fakeNow },
    Body: { snapshot: (p) => ({ hp: p.hp }), dirtySince: (p, s) => !s || s.hp !== p.hp },
    savePlayer: (p) => saved.push(p.pid),
    send: (ws, m) => { if (ws) sent.push(ws.id + ' ' + JSON.stringify(m)); },
    qtPlayers: { queryCircle: (x, y, r) => { const o = []; for (const p of players.values()) if (!(p.isNpc && p._off) && Math.abs(p.x - x) <= r && Math.abs(p.y - y) <= r) o.push(p); return o; } },
    qtMobs: { queryCircle: () => [] }, AOI_RADIUS: 300, MOVE_PARAMS: { model: 'accel' }, T1453_VIEW_SEND: false, T1493_ROAD_BOX: false, _t1453ViewTick: () => {},
    Friends: { isFriend: () => false }, Membership: { memberOf: () => false }, _t787Label: () => '', getEquippedEquipment: () => null, getEquippedTool: () => null, Carry: { carrierOf: () => false },
    out: { saved, sent }, console,
    npcs: new Set(), isPositionActive: (x, y) => x < 520, isTerrainBlockedLocal: () => false, isBlockedByWall: () => false, T676_STAMP: true, T1322_PF: false, T1554_W: false, BC: null, _t1322Touch: () => {},
    T1498_AW2: SS.AW_ON && AW.LEVEL >= 2, T1554_Z: false, T1599_Q: false, T1599_QV: false, T823_FREEZE_SHELL: true, Fishing: { CFG: { WIN_LAT_MS: 40, BIG_KG: 3 } }, _fishLand: (p, f) => { p._fish = null; sent.push('land ' + p.pid); },
    _fishStats: (p) => (p._fst || (p._fst = { missed: 0, maxMissedKg: 0 })),
  };
  vm.createContext(ctx);
  vm.runInContext(saveSrc + '\nthis._periodicSave = _periodicSave;', ctx);
  vm.runInContext('this._tail = function (now) {\n' + tailSrc + '\n};', ctx);
  vm.runInContext(fishSrc + '\nthis._fishPoll = _fishPoll;', ctx);
  vm.runInContext(sepSrc + '\nthis.sepNpcs = sepNpcs;', ctx);
  // 대본 — 같은 씨앗이면 세 판이 같은 쓰기를 한다
  let sd = 7; const r2 = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  let pidN = 0; const np = () => 'n' + (pidN++);
  const human = (pid) => { const c = r2() < 0.7; return { pid, x: c ? 293 + r2() * 14 : 100 + r2() * 400, y: c ? 293 + r2() * 14 : 100 + r2() * 400, /* 칠 할은 한 점 둘레에 몰림(버킷 안 차례가 합에 닿게) */ hp: 10, vx: 0, vy: 0, name: pid, color: '#fff', maxHp: 10, playerId: 'acct_' + pid, ws: { id: pid }, lastInputSeq: 0 }; };
  const npc = (pid) => { ctx.npcs.add(pid); const c = r2() < 0.4; return { pid, x: c ? 290 + r2() * 20 : 150 + r2() * 300, y: c ? 290 + r2() * 20 : 150 + r2() * 300, hp: 10, vx: 0, vy: 0, isNpc: true, name: pid, maxHp: 10 }; };
  const trace = [], chk = { listBad: 0, atBad: 0, n: 0 };
  const scan = () => { const P = [], I = []; let i = 0; for (const v of players.values()) { if (!v.isNpc) { P.push(v); I.push(i); } i++; } return { P, I }; };
  const check = () => {
    if (!(SS.AW_ON && AW.LEVEL >= 1)) return;
    const s = scan(), l = AW.list(), a = AW.at(); chk.n++;
    if (l.length !== s.P.length || l.some((v, j) => v !== s.P[j])) chk.listBad++;
    if (a.P.length !== s.P.length || a.P.some((v, j) => v !== s.P[j] || a.I[j] !== s.I[j])) chk.atBad++;
  };
  for (let i = 0; i < 60; i++) { const k = np(); players.set(k, npc(k)); check(); }
  const war = [];
  for (let t = 0; t < 600; t++) {
    fakeNow = 1000 + t * 33;
    const u = r2(), keys = [...players.keys()];
    if (u < 0.08) { const k = np(); players.set(k, human(k)); }                                            // 접속 · 존 넘어옴
    else if (u < 0.16) { const k = np(); players.set(k, npc(k)); }                                          // 마을 몸 · 캐러밴 듦
    else if (u < 0.26 && keys.length) { players.delete(keys[Math.floor(r2() * Math.min(keys.length, 12))]); }   // 앞쪽 몸이 빠짐(커서 번호 밀림)
    else if (u < 0.31 && keys.length) { players.delete(keys[Math.floor(r2() * keys.length)]); }             // 아무 몸이나 빠짐(끊김 · 거둠)
    else if (u < 0.35 && keys.length) { const k = keys[Math.floor(r2() * keys.length)], v = players.get(k); if (!v.isNpc) { const w = human(k); v._supersededBy = 'x'; players.set(k, w); } }   // 같은 열쇠 다른 몸(밀려난 세션)
    else if (u < 0.38 && keys.length) { const k = keys[Math.floor(r2() * keys.length)], v = players.get(k); players.delete(k); players.set(k, v); }   // 차례 되돌림(T1382 꼴)
    else if (u < 0.41) { const k = np(), p = { pid: k, _t1145S: -1 }; players.set(k, p); war.push(p); }      // 전쟁 판 되살림 — 빈 몸 먼저
    else if (u < 0.43 && keys.length) { const k = keys[Math.floor(r2() * keys.length)], v = players.get(k); if (!v.isNpc) players.set(k, npc(k)); }   // 있던 사람 열쇠에 마을 몸(드묾 · 줄에서 빠져야)
    else if (u < 0.45 && keys.length) { const k = keys[Math.floor(r2() * keys.length)], v = players.get(k); if (v.isNpc && !v._t1145S) players.set(k, human(k)); }   // 마을 몸 자리에 사람(줄이 차례를 모름 → 다시 지음)
    else if (u < 0.452) { players.clear(); }                                                                   // 비움
    for (const p of war.splice(0)) Object.assign(p, npc(p.pid));                                              // 되살림 — 칸을 뒤에 부음(같은 틱 · 틱 앞)
    for (const p of players.values()) if (!p.isNpc) { if (r2() < 0.3) { p.x += 3 * (r2() - 0.5); p.y += 3 * (r2() - 0.5); } if (r2() < 0.05) p.hp = (p.hp + 1) % 12; p.handingOff = r2() < 0.03;
      if (!p._fish && r2() < 0.05) p._fish = { state: r2() < 0.2 ? 'fight' : 'wait', landAt: fakeNow + 200, biteAt: fakeNow + 100 + r2() * 300, windowMs: 120, kg: r2() * 5, bit: false, x: p.x, y: p.y }; }
    check();
    const s0 = saved.length, m0 = sent.length;
    ctx.sepNpcs(1 / 30);
    let fp = ''; for (const p of players.values()) if (p.isNpc) fp += p.x + ',' + p.y + ';';
    ctx._tail(fakeNow);
    const f0 = sent.length;
    ctx._fishPoll(fakeNow);
    const fish = sent.slice(f0).join('|');
    ctx._periodicSave(fakeNow);
    trace.push([t, saved.slice(s0).join(','), ctx._saveCursor, rcalls, JSON.stringify(ctx._saveStats), sent.length - m0, fish, fp]);
  }
  try { fs.rmSync(D, { recursive: true, force: true }); } catch (e) {}
  const movers = ctx._sepMovers ? 0 : 0;
  fs.writeFileSync(process.argv[6], JSON.stringify({ on: SS.AW_ON && AW.LEVEL >= 1, on2: SS.AW_ON && AW.LEVEL >= 2, trace, sent, saved, chk, froms, st: AW.st, fishN: sent.filter((x) => / \{"type":"fish_state"/.test(x) || /^land /.test(x)).length }));   // 파일로(관 너머 stdout 은 끝에서 잘릴 수 있다)
  return;
}

// ── 어미 ───────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓ ' + m + (d !== undefined ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + m + (d !== undefined ? '  ' + d : '')); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1498-'));
const ZF = path.join(ROOT, 'server', 'zone.js'), AF = path.join(ROOT, 'server', 'awake-list.js');
const ZS = fs.readFileSync(ZF, 'utf8'), AS = fs.existsSync(AF) ? fs.readFileSync(AF, 'utf8') : '';
ok(!!AS && /T1498_AW1/.test(ZS), '[전제] 깬 몸 줄 모듈(`server/awake-list.js`)과 존 손잡이 글자가 있다(옛 코드면 여기서 빨강)');
if (!AS || !/T1498_AW1/.test(ZS)) { console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
let runN = 0;
function run(env, zf, af, mode) {
  const e = Object.assign({}, process.env); delete e.T1498_AWAKE; delete e.T1348_LOOP; delete e.T1322_PREFILTER; Object.assign(e, env);
  const of = path.join(TMP, 'out-' + (++runN) + '.json');
  const r = spawnSync(process.execPath, [__filename, '--child', zf, af, mode, of], { env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  try { return JSON.parse(fs.readFileSync(of, 'utf8')); } catch (x) { return { err: 'no-output ' + (r.stderr || '').slice(0, 600) }; }
}
const put = (name, src) => { const f = path.join(TMP, name); fs.writeFileSync(f, src); return f; };
const bait = (src, a, b) => { const n = src.split(a).length - 1; return { src: n === 1 ? src.replace(a, () => b) : null, n }; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sameSave = (a, b) => !!a && !!b && !a.err && !b.err && same(a.trace.map((x) => x.slice(0, 5)), b.trace.map((x) => x.slice(0, 5)));
const sameSend = (a, b) => !!a && !!b && !a.err && !b.err && same(a.sent, b.sent);
// 사람 줄 판정(①) — 켠 판의 셈
const listOk = (R) => !!R && !R.err && R.chk.n > 500 && R.chk.listBad === 0 && R.chk.atBad === 0;

console.log('\n① 사람 줄 — players 쓰기마다 줄 · 번호가 훑어 거른 것과 같다');
const OLD = run({ T1498_AWAKE: '0' }, ZF, AF, 'old'), OFF = run({ T1498_AWAKE: '0' }, ZF, AF, 'new'),   // ★[T1603] 켬 기본 3 — 끔은 '0' 으로 적어 준다(이름 없음 = 3)
      ON = run({ T1498_AWAKE: '1' }, ZF, AF, 'new'), ONV = run({ T1498_AWAKE: '1v' }, ZF, AF, 'new');
ok(!OLD.err && !OFF.err && !ON.err && !ONV.err, '[전제] 네 판이 돌았다(종전 · 끔 · 켬 · verify)', [OLD, OFF, ON, ONV].map((x) => x.err || 'ok').join(' · '));
ok(ON.on === true && OFF.on === false && OLD.on === false, '[전제] 손잡이 — 켬 판만 줄이 섰다(끔 = 줄 0)', `${OLD.on}/${OFF.on}/${ON.on}`);
ok(listOk(ON), '① 켬 — 줄 · 번호 어긋남 0(쓰기마다 견줌)', ON.chk && JSON.stringify(ON.chk));
const tr = ON.trace || [], saves = (ON.saved || []).length, humTicks = tr.filter((x) => x[5] > 0).length;
ok(saves > 20 && humTicks > 300 && ON.st && ON.st.rebuild >= 1 && ON.st.del > 50 && ON.st.at > 50, '[전제] 대본이 갈래를 다 밟았다 — 저장 · 사람 든 틱 · 줄 다시 지음 · 빠짐 · 번호 다시 셈', `저장 ${saves} · 사람 든 틱 ${humTicks} · 셈 ${JSON.stringify(ON.st)}`);
ok(ONV.st && ONV.st.vchk > 500 && ONV.st.vbad === 0, '① verify — 방송 머리마다 종전 훑기와 견줌 어긋남 0', ONV.st && `${ONV.st.vchk} 견줌 · 어긋남 ${ONV.st.vbad}`);

console.log('\n② 저장 — 종전 글자 ↔ 끔 ↔ 켬: 틱마다 저장한 사람 · 커서 · 셈 · 난수 부른 차례');
ok(sameSave(OLD, OFF), '② 끔 = 종전(틱 600 · 한 칸도 다르지 않다)');
ok(sameSave(OLD, ON), '② 켬 = 종전(커서 번호 밀림까지 같다 · `T689_GC` 끔 = 제품 기본 — [열쇠, 몸] 고리)');
{ const OLDG = run({ T689_GC: '1', T1498_AWAKE: '0' }, ZF, AF, 'old'), ONG = run({ T689_GC: '1', T1498_AWAKE: '1' }, ZF, AF, 'new');
  ok(sameSave(OLDG, ONG) && sameSave(OLD, OLDG), '② `T689_GC` 켬(값만 도는 고리)에서도 켬 = 종전', ONG.err || ''); }
const curMoves = tr.filter((x, i) => i && x[2] !== tr[i - 1][2]).length;
ok(curMoves > 100, '[전제] 커서가 움직였다(대본이 저장 고리를 실제로 돌렸다)', curMoves);

console.log('\n③ 방송 — 끔 ↔ 켬: 소켓별 보낸 글자 바이트 같음');
ok(sameSend(OFF, ON) && (ON.sent || []).length > 1000, '③ 켬 = 끔(보낸 글자 전부)', `${(ON.sent || []).length} 쪽지`);
ok(ON.froms === 0 && OFF.froms === 1200, '③ 켬은 몸 전부 베낌을 안 한다(`Array.from` 0 · 끔 = 틱마다 둘)', `켬 ${ON.froms} · 끔 ${OFF.froms}`);
ok(/T1498_AW1 \? AW\.list\(\) : allPlayers/.test(ZS) && /const _A = T1498_AW1 \? AW\.at\(\) : null;/.test(ZS), '[전제] 하네스가 뜬 글자가 제품 글자다(방송 고리 머리 · 저장 켬 갈래)');

console.log('\n④ 어로 — 끔 ↔ 켬: 틱마다 입질 · 놓침 · 손에 듦 쪽지');
const sameFish = (a, b) => !!a && !!b && !a.err && !b.err && same(a.trace.map((x) => x[6]), b.trace.map((x) => x[6]));
ok(sameFish(OFF, ON) && ON.fishN > 30, '④ 켬 = 끔(어로 쪽지 전부 · 차례까지)', `${ON.fishN} 쪽지`);

console.log('\n⑤ 밀기 사람 고정체(바퀴 ② 값 2) — 끔 ↔ 켬: 틱마다 마을 몸 자리 비트');
const ON2 = run({ T1498_AWAKE: '2' }, ZF, AF, 'new');
const samePush = (a, b) => !!a && !!b && !a.err && !b.err && same(a.trace.map((x) => x[7]), b.trace.map((x) => x[7]));
const moved = (OFF.trace || []).filter((x, i) => i && x[7] !== OFF.trace[i - 1][7]).length;
ok(ON2.on2 === true && ON.on2 === false, '[전제] 값 2 에서만 밀기 갈래가 선다', `${ON.on2}/${ON2.on2}`);
ok(samePush(OFF, ON2) && moved > 100, '⑤ 켬(2) = 끔(마을 몸 자리 비트 · 600 틱)', `자리가 바뀐 틱 ${moved}`);
ok(sameSave(OLD, ON2) && sameSend(OFF, ON2) && sameFish(OFF, ON2) && listOk(ON2), '⑤ 값 2 도 ① ~ ④ 같음');
// ★[T1603 · T2483] 켬 기본 4 — 환경에 이름이 없으면 바퀴 4(줄 · 자리 쓰기 문 · 잠든 몸 거름 · 건물 훑기 건넘이 함께 선다) · '0' 과 빈 글자는 끔(종전 바이트) · 읽는 자리는 `awake-raw.js` 하나
{ const lv = (v) => { const e = Object.assign({}, process.env); delete e.T1498_AWAKE; if (v !== null) e.T1498_AWAKE = v;
    try { return require('child_process').execFileSync(process.execPath, ['-e', `const A=require(${JSON.stringify(path.join(ROOT, 'server', 'awake-list.js'))}),B=require(${JSON.stringify(path.join(ROOT, 'server', 'body-cols.js'))});console.log(A.LEVEL+'/'+(B.DOOR?1:0))`], { env: e, encoding: 'utf8' }).trim(); } catch (x) { return 'err'; } };
  const d = lv(null), z = lv('0'), em = lv(''), f = lv('3');
  ok(d === '4/1' && z === '0/0' && em === '0/0' && f === '3/1', '⑥ [T1603 · T2483] 켬 기본 — 이름 없음 = 4(자리 쓰기 문 섬) · \'0\' · 빈 글자 = 끔 · 값 3 은 그대로', `없음 ${d} · '0' ${z} · '' ${em} · '3' ${f}`);
  const RW = fs.existsSync(path.join(ROOT, 'server', 'awake-raw.js')) ? 1 : 0; let n = 0;
  for (const f2 of ['awake-list.js', 'stand-skip.js', 'body-cols.js', 'chunk.js']) { const t = fs.readFileSync(path.join(ROOT, 'server', f2), 'utf8'); if (/process\.env\.T1498_AWAKE/.test(t)) n++; }
  ok(RW && n === 0, '⑥ [T1603] 손잡이를 읽는 자리는 `awake-raw.js` 하나 — 넷(awake-list · stand-skip · body-cols · chunk)이 env 를 직접 안 읽는다', `직접 읽는 곳 ${n}`); }

console.log('\n★ 미끼 — 바꾼 자리 1곳 · 그 판정 줄이 빨강');
{ const b = bait(AS, 'if (H.delete(k)) hv++;', 'if (H.has(k)) hv++;'); const R = b.src && run({ T1498_AWAKE: '1' }, ZF, put('aw-a.js', b.src), 'new');
  ok(b.n === 1 && R && !R.err && !listOk(R), '미끼 ⓐ 빠짐 깨움 빠뜨린 줄 — 바꾼 자리 1곳 · ① 빨강', R && (R.err || JSON.stringify(R.chk))); }
{ const b = bait(AS, 'function onDel(k, r) { if (!r) return; st.del++; pv++;', 'function onDel(k, r) { if (!r) return; st.del++;'); const R = b.src && run({ T1498_AWAKE: '1' }, ZF, put('aw-b.js', b.src), 'new');
  ok(b.n === 1 && R && !R.err && !sameSave(OLD, R), '미끼 ⓑ 번호 밀림 깨움 빠뜨린 줄 — 바꾼 자리 1곳 · ② 빨강', R && (R.err || `저장 ${R.saved.length}`)); }
{ const b = bait(AS, 'if (H.has(k)) { if (may) H.set(k, v); else H.delete(k); hv++; pv++; return; }', 'if (H.has(k)) { return; }'); const R = b.src && run({ T1498_AWAKE: '1' }, ZF, put('aw-c.js', b.src), 'new');
  ok(b.n === 1 && R && !R.err && !listOk(R), '미끼 ⓒ 같은 열쇠 다른 몸 깨움 빠뜨린 줄 — 바꾼 자리 1곳 · ① 빨강', R && (R.err || JSON.stringify(R.chk))); }
{ const b = bait(AS, 'for (const v of H.values()) if (!v.isNpc) L.push(v);', 'for (const v of H.values()) L.push(v);'); const R = b.src && run({ T1498_AWAKE: '1' }, ZF, put('aw-d.js', b.src), 'new');
  ok(b.n === 1 && R && !R.err && !listOk(R), '미끼 ⓓ 되살림 거름 뗀 줄(뒤에 부은 전쟁 몸이 사람 줄에 남음) — 바꾼 자리 1곳 · ① 빨강', R && (R.err || JSON.stringify(R.chk))); }
{ const b = bait(ZS, '    _saveCursor = n;\n    if (p.isNpc) continue;\n', '    _saveCursor = n;\n'); const R = b.src && run({ T1498_AWAKE: '0' }, put('zone-e.js', b.src), AF, 'new');   // ★[T1603] 끔 = '0'(이름 없음은 이제 3)
  ok(b.n === 1 && R && !R.err && !sameSave(OLD, R), '미끼 ⓔ 끔에서 한 칸 다른 존(끔 고리가 마을 몸도 저장 판정) — 바꾼 자리 1곳 · ② 빨강', R && (R.err || `저장 ${R.saved.length}`)); }

{ const b = bait(AS, 'for (const v of H.values()) if (!v.isNpc) L.push(v);', 'for (const v of H.values()) if (!v.isNpc) L.unshift(v);'); const R = b.src && run({ T1498_AWAKE: '2' }, ZF, put('aw-f.js', b.src), 'new');
  ok(b.n === 1 && R && !R.err && !samePush(OFF, R), '미끼 ⓕ 사람 줄 차례를 뒤집은 줄(players 차례 아님) — 바꾼 자리 1곳 · ⑤ 빨강', R && (R.err || '마을 몸 자리 다름')); }

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
