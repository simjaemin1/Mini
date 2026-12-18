#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 2
// === scripts/test-t2255-death-keep.js — 죽은 자리의 짐 꾸러미는 서버를 껐다 켜도 남는다 (T2255 · 켬 기본 `T2255_DEATH_KEEP` · `=0` 끔) · 실제 존 ==========
//
// ★왜: 죽음 꾸러미(`gi.keep`)는 10분 쓸기에선 빠지지만(T43 "디스폰 금지") 저장이 없어 서버를 껐다 켜면 사라졌다(T2224 ⓒ).
//   PM 결정(T2255): 터 바닥 짐과 **같은 표 · 같은 길**(`lot_floor_items` · `_t2224Flush` · `_t2224Restore` · 곱게 내릴 때 한 번 더).
// ★이 하네스가 지키는 계약 — 꾸러미는 정본 죽음 길 `_deathDrop` 으로만 짓는다(groundItems 에 손으로 넣지 않는다):
//   ㉠ 껐다 켜기(SIGTERM → 같은 DB 로 새 존): 같은 자리 · 품목 · 개수 · kg · 낱개 장부 · 묶음 나이 · 도구 · 장비 개체 그대로(칸 다름 0)
//      + 주운 가방이 껐다 켜지 않은 쌍둥이 꾸러미를 주운 가방과 같다(인벤 · 낱개 kg · 묶음 · 도구 · 장비 — 새로 매긴 id 만 뺌)
//   ㉡ 주우면 가방에 들고 다음 쓸기에서 표 행 0
//   ㉢ 주운 뒤 곱게 내리고 다시 켜면 되살아나지 않는다(곱게 내린 길 복제 0)
//   ㉣ 10분 쓸기에도 남는다(앞 존 · 되살린 존 둘 다)
//   ㉤ `=0` — 종전 그대로(껐다 켜면 사라짐 · 꾸러미 행 0)
//   ㉥ 미끼 — 표에 실을 술어에서 꾸러미 몫을 걷으면 ㉠ 이 빨강
//   ㉦ kill -9 — 마지막 5초 쓸기까지 남는다 · 그 틈(쓸기 뒤 · 죽이기 전)에 주운 꾸러미는 다시 안 뜬다(T2260 덧 — 줍는 순간 행 지움 · 미끼 k9b)
//   덧 `T2224_LOT_FLOOR_KEEP=0` 이어도 ㉠ 이 선다(꾸러미 몫은 T2255 손잡이만 본다)
// 실행: node scripts/test-t2255-death-keep.js
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const ZP = path.join(ROOT, 'server', 'zone.js');
const ARM = process.argv[2] === '--arm' ? process.argv[3] : null;
const SAVES_LINE = 'function _t2224Saves(gi) { return !!(gi._t2224C || (T2255_DEATH_KEEP && gi.keep)); }';
const PICK_LINE = '  if (!_t2224Saved.has(gid)) return false;';   // [T2260 덧] 줍는 순간 행 지움의 첫 줄(미끼 k9b 가 걷는다)
const SPOT = { x: 41120, y: 42400 };   // 광산4 둘레 땅(T2224 하네스와 같은 자리 · 사유지 없음 = 꼬리표 0)
const TWIN = { x: SPOT.x + 600, y: SPOT.y };
const MIN = 60 * 1000;
const TAG = '@@T2255@@';

// 꾸러미 한 덩이를 견줄 꼴 — 매번 새로 매기는 것(gid · 놓은 때 · 터 꼬리표)만 뺀다
function giForm(gi) { const o = JSON.parse(JSON.stringify(gi)); delete o.id; delete o.droppedAt; delete o._t2224C; return o; }
// 가방을 견줄 꼴 — 주울 때 새로 매기는 개체 id 만 뺀다
function bagForm(p, Carry) {
  const ent = {};
  for (const it of Object.keys(p.inventory || {}).sort()) { let es = []; try { es = Carry.entries(p, it) || []; } catch (e) {} ent[it] = es.map((e) => +(+e.kg).toFixed(4)).sort((a, b) => a - b); }
  const strip = (a) => (a || []).map((x) => { const y = JSON.parse(JSON.stringify(x)); delete y.id; return y; }).sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
  // 묶음 — 날(d) · 개수 · 자리 배율 · 노출 e(±0.02 · 줍는 순간이 쌍둥이와 몇 초 달라 그만큼 더 쬔다 · 정산 시각 t 와 순간 k 는 줍는 때 · 죽은 손님 것이라 뺌)
  const lots = {}; for (const [it, arr] of Object.entries(p.lots || {})) lots[it] = (arr || []).map((l) => ({ d: l.d, n: l.n, m: l.m, w: l.w, e: +l.e || 0 }));
  return { inv: Object.fromEntries(Object.entries(p.inventory || {}).filter(([, v]) => v > 0).sort()), ent, lots, tools: strip(p.toolItems), equip: strip(p.equipment) };
}

if (ARM) {
  require('./lib-port').noCentral();
  const LB = require('./lib-bait');
  let swapN = 0;
  const kind = ARM.replace(/^(save|load|load2)_/, '');   // on · off · bait · k9 · n24
  const step = ARM.split('_')[0];
  if (kind === 'bait' || kind === 'k9b') {
    const M = require('module');
    const orig = M.prototype._compile;
    const pair = kind === 'bait' ? [SAVES_LINE, 'function _t2224Saves(gi) { return !!gi._t2224C; }   // (T2255 뺌)'] : [PICK_LINE, '  return false;   // (T2260 덧 뺌)'];
    M.prototype._compile = function (content, filename) {
      if (filename === ZP) { const B = LB.chain(content, [pair]); swapN = B.one ? 1 : B.n * 10; content = B.src; }
      return orig.call(this, content, filename);
    };
  }
  process.env.T2255_DEATH_KEEP = kind === 'off' ? '0' : '1';
  process.env.T2224_LOT_FLOOR_KEEP = kind === 'n24' ? '0' : '1';
  process.env.DEATH_DROP_KG_FRAC = '1';   // 후보 전부가 떨어지는 판(고르기는 T83 몫 · 여기는 저장만 본다)
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(38490 + ({ on: 0, off: 1, bait: 2, k9: 3, n24: 4, k9b: 5 }[kind] | 0)));
  process.env.DB_PATH = path.join(process.env.T2255_DIR, kind + '.db');   // 한 팔의 save → load → load2 는 한 DB(부모가 지음 · 끝에 지움)
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  const _l = console.log, _w = console.warn, _e = console.error;
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZP);
  const H = Zone.__testBind();
  console.log = _l; console.warn = _w; console.error = _e;
  const ZDB = require(path.join(ROOT, 'server', 'zone-local-db.js'));
  const Carry = require(path.join(ROOT, 'server', 'carry.js'));
  const Lots = require(path.join(ROOT, 'server', 'lots.js'));
  const PI = require(path.join(ROOT, 'server', 'player-items.js'));
  const G = H.groundItems;
  let pid = 0;
  function mkPlayer(at) {
    const ws = { readyState: 1, send: () => {} };
    return { playerId: `t2255_${++pid}`, pid: `p2255_${pid}`, name: `손${pid}`, ws, x: at.x, y: at.y, floor: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {},
      equipped: null, hotkey1: null, tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, lots: {}, persistent: false,
      vp: 0, isDown: false, body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: 0, hunger: 0 } } };
  }
  // 죽는 손님 — 낱짐(돌) · 낱개 kg 장부(나무 셋 · 표준과 다른 무게) · 묶음 나이(고기 · 사흘 전 4 + 오늘 3) · 손 도구 · 가방 장비
  function victim(at, tag) {
    const p = mkPlayer(at);
    const day = H.gameDayNow ? H.gameDayNow() : 0;
    p.inventory = { stone: 12, wood: 3, meat: 7 };
    for (const kg of [2.4, 3.1, 1.7]) Carry.noteInstance(p, 'wood', kg);
    Lots.note(p, 'meat', 4, day - 3); Lots.note(p, 'meat', 3, day);
    p.toolItems = [{ id: 'tt' + tag, type: 'axe', d: 37, max: 60 }];
    p.equipped = 'tt' + tag; p.hotkey1 = 'tt' + tag;
    const w = PI.materializeFromVillage('weapon', 0.93, () => 0.71, { copper: 4 }); w.id = 'we' + tag;
    p.equipment = [w];
    return p;
  }
  const dieAt = (at, tag) => { const p = victim(at, tag); const before = new Set(G.keys()); const n = H._deathDrop(p); return { n, ids: [...G.keys()].filter((k) => !before.has(k)) }; };
  const deathIds = () => [...G.keys()].filter((k) => G.get(k).keep);
  const near = (at) => deathIds().filter((k) => Math.hypot(G.get(k).x - at.x, G.get(k).y - at.y) < 60);
  const rows = () => { try { return ZDB.db.prepare("SELECT name FROM sqlite_master WHERE name = 'lot_floor_items'").all().length ? ZDB.db.prepare('SELECT j FROM lot_floor_items').all().map((r) => JSON.parse(r.j)) : null; } catch (e) { return null; } };
  const keepRows = () => { const r = rows(); return r ? r.filter((o) => o.keep).length : -1; };
  const pickAll = (at, ids) => { const q = mkPlayer(at); for (const k of ids) { const g = G.get(k); if (!g) continue; q.x = g.x; q.y = g.y; H.tryPickupItem(q, k); } return q; };
  const _now = Date.now;
  const sweepAt = (t) => { Date.now = () => t; try { H._groundSweep(); } finally { Date.now = _now; } };
  const T0 = Date.now();
  const out = { arm: ARM, swapN, on: H.t2224().death, lot: H.t2224().on };
  const done = (sig) => { process.stdout.write(TAG + JSON.stringify(out) + '\n'); if (sig === 'KILL') process.kill(process.pid, 'SIGKILL'); else if (sig === 'TERM') process.kill(process.pid, 'SIGTERM'); else process.exit(0); };

  if (step === 'save') {
    const D = dieAt(SPOT, 'a');
    out.died = { n: D.n, bundles: D.ids.length, keep: D.ids.filter((k) => G.get(k).keep).length, items: D.ids.map((k) => G.get(k).item).sort() };
    out.forms = D.ids.map((k) => giForm(G.get(k))).sort((a, b) => a.item < b.item ? -1 : a.item > b.item ? 1 : (a.instKind || '') < (b.instKind || '') ? -1 : 1);
    // 쌍둥이 — 같은 짐으로 다른 자리에서 죽고 껐다 켜지 않은 채 바로 줍는다(가방 견줌 자)
    const T = dieAt(TWIN, 'b');
    const qT = pickAll(TWIN, T.ids);
    out.twinBag = bagForm(qT, Carry);
    sweepAt(T0 + 5000);
    out.rows5s = keepRows();
    sweepAt(T0 + 11 * MIN);
    out.left11 = D.ids.filter((k) => G.has(k)).length;   // ㉣ 앞 존
    out.rows11 = keepRows();
    if (kind === 'k9' || kind === 'k9b') {
      const stone = D.ids.find((k) => G.get(k).item === 'stone');
      pickAll(SPOT, [stone]);                    // 쓸기 뒤 · 죽이기 전 틈에 줍는다
      out.pickedInWindow = G.get(stone) ? 0 : 1;
      out.rowsBeforeKill = keepRows();
      return done('KILL');
    }
    return done('TERM');   // 정본 gracefulShutdown → _shutdownFlush
  }
  if (step === 'load') {
    const ids = deathIds();
    out.restored = { n: ids.length, stat: Object.assign({}, H.t2224().stat) };
    out.forms = ids.map((k) => giForm(G.get(k))).sort((a, b) => a.item < b.item ? -1 : a.item > b.item ? 1 : (a.instKind || '') < (b.instKind || '') ? -1 : 1);
    out.rows0 = keepRows();
    sweepAt(T0 + 11 * MIN);
    out.left11 = ids.filter((k) => G.has(k)).length;   // ㉣ 되살린 존
    if (kind === 'k9' || kind === 'k9b') return done();
    const q = pickAll(SPOT, near(SPOT));
    out.bag = bagForm(q, Carry);
    out.afterPick = deathIds().length;
    out.rowsBeforeSweep = keepRows();
    sweepAt(T0 + 11 * MIN + 5000);
    out.rowsAfterSweep = keepRows();
    return done('TERM');   // 주운 뒤 쓸기 없이 곱게 내려도 행이 맞춰져야 한다
  }
  if (step === 'load2') {
    out.restored = { n: deathIds().length };
    out.rows0 = keepRows();
    return done();
  }
}

// ── 부모 ─────────────────────────────────────────────────────────────────────────────────────────
const { execFile } = require('child_process');
const LB = require('./lib-bait');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const DIR = require('./lib-tmp').dir('t2255');
function run(arm) {   // 팔 하나 = 아이 존 하나(SIGKILL 팔은 0 아닌 끝이라 stdout 만 읽는다)
  const env = Object.assign({}, process.env, { T2255_DIR: DIR }); delete env.T2255_DEATH_KEEP; delete env.T2224_LOT_FLOOR_KEEP; delete env.DEATH_DROP_KG_FRAC;
  return new Promise((res, rej) => execFile(process.execPath, [__filename, '--arm', arm], { maxBuffer: 64 << 20, timeout: 600000, env }, (err, stdout) => {
    const o = String(stdout || ''); const i = o.lastIndexOf(TAG);
    if (i < 0) return rej(new Error(`팔 ${arm} 결과 없음`));
    res(JSON.parse(o.slice(i + TAG.length).split('\n')[0]));
  }));
}
function diffForms(a, b) {
  const out = [];
  if (a.length !== b.length) out.push(`덩이 수 ${a.length} ↔ ${b.length}`);
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const ks = new Set([...Object.keys(a[i]), ...Object.keys(b[i])]);
    for (const k of ks) if (JSON.stringify(a[i][k]) !== JSON.stringify(b[i][k])) out.push(`${a[i].item}.${k}`);
  }
  return out;
}
function lotsEq(a, b) {   // 노출 e 만 ±0.02(줍는 순간 차) · 나머지 칸은 같아야
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
  if (JSON.stringify(ka) !== JSON.stringify(kb)) return false;
  for (const k of ka) {
    if (a[k].length !== b[k].length) return false;
    for (let i = 0; i < a[k].length; i++) { const x = a[k][i], y = b[k][i]; if (x.d !== y.d || x.n !== y.n || x.m !== y.m || x.w !== y.w || Math.abs(x.e - y.e) > 0.02) return false; }
  }
  return true;
}
function diffBag(a, b) { return ['inv', 'ent', 'lots', 'tools', 'equip'].filter((k) => k === 'lots' ? !lotsEq(a.lots, b.lots) : JSON.stringify(a[k]) !== JSON.stringify(b[k])); }
(async () => {
// 팔 다섯은 DB · 포트가 따로라 나란히(한 팔 안의 save → load → load2 는 차례로) — CI 서버 잡 시간(T2255 · 차례로 18초 → 나란히 약 6초)
const arms = {};
await Promise.all(['on', 'n24', 'off', 'bait', 'k9', 'k9b'].map(async (k) => {
  const A = { s: await run('save_' + k) }; A.l = await run('load_' + k); if (k === 'on') A.l2 = await run('load2_' + k); arms[k] = A;
}));
const SRC = fs.readFileSync(ZP, 'utf8');
const { on: ON, n24: N24, off: OFF, bait: BA, k9: K9, k9b: K9B } = arms;
console.log('\n=== T2255 죽음 꾸러미 껐다 켬 ===');
console.log('\n켬(`T2255_DEATH_KEEP` 기본)');
const kinds = ON.s.died.items.join(',');
ok(ON.s.on && ON.s.died.bundles >= 5 && ON.s.died.keep === ON.s.died.bundles && /axe/.test(kinds) && /meat/.test(kinds) && /stone/.test(kinds) && /wood/.test(kinds) && /weapon/.test(kinds),
  '정본 `_deathDrop` — 돌 · 나무(낱개 kg) · 고기(묶음 둘) · 도끼 · 가방 무기가 꾸러미(keep)로', `꾸러미 ${ON.s.died.bundles} · ${kinds}`);
ok(ON.s.rows5s === ON.s.died.bundles, '5초 쓸기 — 꾸러미가 표에 실림', `행 ${ON.s.rows5s}`);
ok(ON.s.left11 === ON.s.died.bundles && ON.s.rows11 === ON.s.died.bundles, '★㉣ 앞 존 — 11분 쓸기에도 남고 행 그대로', `남음 ${ON.s.left11} · 행 ${ON.s.rows11}`);
const dON = diffForms(ON.s.forms, ON.l.forms);
ok(ON.l.restored.n === ON.s.died.bundles && dON.length === 0, '★㉠ 곱게 내림 → 새 존 — 꾸러미가 같은 자리 · 품목 · 개수 · kg · 낱개 장부 · 묶음 나이 · 개체 그대로(칸 다름 0)', `되살림 ${ON.l.restored.n}/${ON.s.died.bundles} · 다른 칸 ${dON.length ? dON.join(' · ') : 0}`);
ok(ON.l.left11 === ON.l.restored.n, '★㉣ 되살린 존 — 11분 쓸기에도 남음', `남음 ${ON.l.left11}`);
const bON = diffBag(ON.s.twinBag, ON.l.bag);
ok(ON.l.afterPick === 0 && bON.length === 0 && ON.l.bag.inv.stone === 12 && ON.l.bag.tools.length === 1 && ON.l.bag.equip.length === 1,
  '★㉠㉡ 주운 가방 = 껐다 켜지 않은 쌍둥이 꾸러미를 주운 가방(인벤 · 낱개 kg · 묶음 · 도구 · 장비)', `다른 칸 ${bON.length ? bON.join(' · ') : 0} · 인벤 ${JSON.stringify(ON.l.bag.inv)} · 도끼 ${JSON.stringify(ON.l.bag.tools[0])}`);
ok(ON.l.rowsAfterSweep === 0, '★㉡ 주운 뒤 다음 쓸기 — 꾸러미 행 0', `주운 직후 ${ON.l.rowsBeforeSweep} → 쓸기 뒤 ${ON.l.rowsAfterSweep}`);
ok(ON.l2.restored.n === 0 && ON.l2.rows0 === 0, '★㉢ 주운 뒤 곱게 내리고 다시 켬 — 되살아나는 꾸러미 0(곱게 내린 길 복제 0)', `되살림 ${ON.l2.restored.n} · 행 ${ON.l2.rows0}`);
console.log('\n`T2224_LOT_FLOOR_KEEP=0` 이어도');
const dN = diffForms(N24.s.forms, N24.l.forms);
ok(!N24.s.lot && N24.s.on && N24.l.restored.n === N24.s.died.bundles && dN.length === 0 && diffBag(N24.s.twinBag, N24.l.bag).length === 0 && N24.l.rowsAfterSweep === 0,
  '★덧 터 바닥 짐 끔에서도 꾸러미 껐다 켬 · 칸 다름 0 · 주운 뒤 행 0', `되살림 ${N24.l.restored.n}/${N24.s.died.bundles} · 다른 칸 ${dN.length}`);
console.log('\n끔(`T2255_DEATH_KEEP=0`)');
ok(!OFF.s.on && OFF.s.rows5s === 0 && OFF.l.restored.n === 0 && OFF.s.left11 === OFF.s.died.bundles, '★㉤ 끔 — 종전 그대로(10분 쓸기에는 남고 · 표에 안 실리고 · 껐다 켜면 사라짐)', `행 ${OFF.s.rows5s} · 되살림 ${OFF.l.restored.n} · 11분 남음 ${OFF.s.left11}`);
console.log('\n미끼');
ok(BA.s.swapN === 1 && BA.s.on && BA.l.restored.n === 0, '★㉥ 미끼 — 표에 실을 술어의 꾸러미 몫을 걷으면(바꾼 자리 1) ㉠ 이 빨강(되살림 0)', `바꾼 자리 ${LB.count(SRC, SAVES_LINE)} · 되살림 ${BA.l.restored.n}`);
console.log('\nkill -9(T2260 덧 — 줍는 순간 행 지움)');
const dupOf = (K) => (K.s.pickedInWindow && K.l.forms.some((f) => f.item === 'stone') ? 1 : 0);
const dup = dupOf(K9), dupB = dupOf(K9B);
ok(K9.s.pickedInWindow === 1 && K9.s.rowsBeforeKill === K9.s.died.bundles - 1 && K9.l.restored.n === K9.s.died.bundles - 1 && dup === 0,
  '★㉦ kill -9 — 마지막 쓸기까지 남고 · 쓸기 뒤 틈에 주운 꾸러미는 줍는 순간 행이 지워져 다시 안 뜸(틈 복제 0)', `틈에 주움 ${K9.s.pickedInWindow} · 죽이기 전 행 ${K9.s.rowsBeforeKill}/${K9.s.died.bundles} · 되살림 ${K9.l.restored.n} · 다시 뜸 ${dup}`);
ok(K9B.s.swapN === 1 && dupB === 1, '★㉦ 미끼 — 줍는 순간 지움을 걷으면(바꾼 자리 1) 틈 복제 1(T2255 때 꼴)로 빨강', `바꾼 자리 ${LB.count(SRC, PICK_LINE)} · 다시 뜸 ${dupB}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  ✗ 판 실패 ' + (e && e.message)); process.exit(1); });
