#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t1996-door-journal-write.js — 켬이면 플레이어 곳간 문이 온 세계 저장 대신 일지 한 줄(T1996 · 곳간 거래 일지 둘째 걸음 · 2026-12-09) ======
//
// ★왜: 원자 모드(전쟁 · 도적 점검)에서 플레이어 곳간 문마다 온 세계 원자 저장(1.3 ~ 1.6초 · 존 모두가 멈춤 · T1979)이 돈다. 켬(`T1984_DOOR_JOURNAL=1`)이면
//   그 문은 곳간에 한 일(`granary-lots.journalEnd`)만 일지 표에 한 줄 쓰고, 마을 행이 쓰이면 DB 가 같은 트랜잭션에서 그 마을 일지를 지운다.
//   (다시 뜰 때 얹기는 다음 카드 — 이 하네스는 쓰는 쪽만 본다.)
// 지키는 것(존 하나 · 마을 6 · 하루 10분 · 훅이 도적 점검 문 `t1544NeedsCheckpoint` 를 참으로 세워 원자 모드 · T1942 하네스 꼴):
//   ① 글자 — 손잡이 '1' 만 켬 · 문 여섯 자리가 들머리 토큰을 넘김(T2001 위세품 더함) · 집터 자재 · 구제 한 끼 · 집터 의뢰는 토큰 없음(옛 길)
//   ② ㉠ 끔(미설정): 문마다 원자 저장 1번 · 일지 표가 안 생김
//   ③ ㉡ 켬: 첫 문(부팅 뒤 base 없음)은 옛 길 원자 저장 → 그 뒤 문 여섯 꼴(팔기 · 사기 · 납품 · 회관 넣기 · 기부 · 꺼내기)마다 원자 저장 0 + 일지 1줄
//   ④ ㉢ 옛 길 조건: ① 일지 표지(되돌린 문) ② base + 앞 일지 + 이 문 차 < 0 ③ 마감 중(`_t731`) ⑤ T732 끔(다른 존 · 토큰 null) — 각각 원자 저장 1 · 일지 0 · 셈 칸
//      (④ 곳간 밖 칸을 바꾸는 문은 ① 의 글자 — 토큰을 안 받는다)
//   ⑤ ㉣ 마을 행이 쓰이면 그 마을 일지 0줄 — 원자 저장(`saveVillagesAndMeta` · 온 세계) · `updateVillageState`(그 마을만 · 다른 마을 일지는 남음) ·
//      한 트랜잭션: 일지 지우기에서 던지면(트리거 미끼) 행 쓰기도 되돌아간다
//   ⑥ 미끼(훅이 글자 한 자리만 바꿔 싣는다): B1 `saveVillagesAndMeta` 의 일지 지우기를 뺌 ⇒ ⑤ 빨강 · B2 ② 문턱을 뺌 ⇒ ④ ② 빨강 ·
//      B3 `updateVillageState` 를 트랜잭션 없이 ⇒ ⑤ 한 트랜잭션 빨강
// 실행: node scripts/test-t1996-door-journal-write.js   (존 다섯 나란히 · 약 2 ~ 4분)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const DEL_LINE = "    for (const r of rows) { stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); if (_djOn) _djDel.run(r.id | 0); }";
const BASE_LINE = "if ((B[k] || 0) + (S[k] || 0) + d < -1e-9) { _t1996Stat.old.base++; return false; }";
const TX_LINE = "  try { stmtUpdateVillageState.run(econState, population | 0, day | 0, id); _djDel.run(id | 0); db.exec('COMMIT'); }";
const BAITS = [
  ['B1 원자 저장의 일지 지우기를 뺌', 'zone-local-db', DEL_LINE, '    for (const r of rows) { stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); }'],
  ['B2 base 문턱을 뺌', 'villages', BASE_LINE, 'if (false) { _t1996Stat.old.base++; return false; }'],
  ['B3 updateVillageState 를 트랜잭션 없이', 'zone-local-db', TX_LINE, "  db.exec('COMMIT'); try { stmtUpdateVillageState.run(econState, population | 0, day | 0, id); _djDel.run(id | 0); }"],
];

console.log('\n=== T1996 켬이면 플레이어 곳간 문이 일지 한 줄(`T1984_DOOR_JOURNAL`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'), Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), D = fs.readFileSync(path.join(ROOT, 'server', 'zone-local-db.js'), 'utf8');
ok(V.includes("const T1984_DOOR_JOURNAL = process.env.T1984_DOOR_JOURNAL !== '0';"), "손잡이 켬 기본 · '0' 만 끔(T2011)");
{
  const doors = ["t1996Begin(vil, _donVil ? 'donate' : 'hall')", "t1996Begin(vid | 0, 'withdraw')", "t1996Begin(vid | 0, 'trade')", "t1996Begin(vid | 0, 'deliver')"];
  const toks = (Z.match(/SimVillages\.t983Save\([^)]*, _tj\)/g) || []).length;
  ok(doors.every((d) => Z.split(d).length === 2) && toks === 5, '문 자리 다섯(회관 넣기 · 기부 한 본문 · 꺼내기 · 거래소 · 납품 · T2001 위세품)이 들머리 토큰을 넘긴다', 'toks=' + toks);
  const relic = Z.slice(Z.indexOf('function doSellIronRelic'), Z.indexOf('function doCraft(player'));
  const site = Z.slice(Z.indexOf('function tryVillageSiteGive'), Z.indexOf('function tryVillageSiteGive') + 2500);
  ok(/t1996RelicBegin\(player\.x, player\.y, SHOP_RANGE_PX\)/.test(relic) && /t983Save\(r\.village, _tj\)/.test(relic) && /t983Save\(g\.vil\)/.test(site) && !/t1005Save\([^)]*_tj/.test(Z), '④ 집터 자재 · 구제 한 끼 · 집터 의뢰는 토큰 없음(옛 길) · 위세품은 T2001 부터 들머리(같은 마을 고르기)');
  ok(D.split(DEL_LINE).length === 2 && D.split(TX_LINE).length === 2 && V.split(BASE_LINE).length === 2, '미끼 자리 셋이 한 곳씩');
}
const TMP = require('./lib-tmp').dir('t1996');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1996_OUT, BAIT = process.env.T1996_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!new RegExp('[\\\\\\\\/]server[\\\\\\\\/]' + B[0] + '\\\\.js$').test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[1], B[2]); return m._compile(s, f); }; }
let Vv = null, Bd = null, forced = false, done = false;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta || st.tickJobs || st._t731) return;
  const Zm = find(/[\\\\/]server[\\\\/]zone\\.js$/); if (!Zm || !Zm.__testBind) return;
  const Hb = Zm.__testBind();
  if (Hb.GL && !st.villages.every((v) => !v.econ || (() => { const r = Hb.GL.journalBegin(v.econ); if (r) Hb.GL.journalEnd(); return r; })())) return;   // 곳간 장부가 첫 틱에 붙은 뒤(실제 판과 같은 때)
  done = true; clearInterval(t);
  try { go(st, Hb); } catch (e) { w({ err: String(e && e.stack || e).slice(0, 600) }); }
  setTimeout(() => process.kill(process.pid, 'SIGKILL'), 300);
}, 50);
function go(st, H) {
  const out = { on: Vv.__t1996 ? Vv.__t1996.on() : null, doors: [], cond: {}, clear: {}, errs: [] };
  const realS = st.db.saveVillagesAndMeta.bind(st.db); let nAtomic = 0;
  const nV = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)).length;
  st.db.saveVillagesAndMeta = function (rows) { if (rows.length >= nV) nAtomic++; return realS.apply(this, arguments); };
  const nJ = () => (st.db.doorJournalOn && st.db.doorJournalOn() ? st.db.getDoorJournal(st.zoneId).length : 0);
  const tbl = () => !!(st.db.doorJournalOn && st.db.doorJournalOn());
  const stat = () => (Vv.__t1996 ? Vv.__t1996.stat() : null);
  const vil = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)).sort((a, b) => (b.econ.npcs.length - a.econ.npcs.length))[0];
  const VID = vil.dbId, AT = Vv.__labProbe._memberProbe.anchorPx(vil), E = vil.econ;
  const GL = H.GL;
  let nP = 0;
  const mkP = () => { const p = { pid: 'p_t1996_' + (++nP), playerId: 'anon_t1996_' + nP, name: '일지', persistent: false, x: AT.x, y: AT.y, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100,
    inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: false, vx: 0, vy: 0, notes: [] };
    p.ws = { readyState: 1, send: (s) => { try { const o = JSON.parse(s); if (o.type === 'notice') p.notes.push(o.text); } catch (e) {} } }; H.players.set(p.pid, p); return p; };
  const today = H.zoneGameDay();
  const give = (p, item, n) => { p.inventory[item] = (p.inventory[item] || 0) + n; if (H.Lots.isLot(item)) H.Lots.moveIn(p, item, [{ d: today - 1, n, e: 0, t: today }], today, 0, 'carry'); };
  // ★[T2244] 나무는 넉넉히(+3000) — 팔기 문(곡식 21 → 나무)이 받는 나무가 곡식 한 개에 10 개 꼴(값비 · 그 판 마을 살림에 달림)이라
  //   +400 이면 거래 상한(곳간 몫 takeCap)에 걸려 "마을 재고가 모자라 21개 가운데 10개만" 이 거절 글로 읽혔다(main · 착지 나무 · CI 빨강 · land1156 나무 20/0 = 값비가 달랐음).
  //   단언 무변 — 픽스처의 곳간 채우기만.
  for (const [r, add] of [['food', 400], ['wood', 3000]]) if (E.storage[r] != null) E.storage[r] = (+E.storage[r] || 0) + add;
  out.seedAtomic = (() => { const a0 = nAtomic; Vv.t983Save(vil); return nAtomic - a0; })();   // 손으로 채운 곳간을 행에 싣는다(옛 길 원자 저장 = base 가 선다)
  const door = (name, fn) => { const a0 = nAtomic, j0 = nJ(), s0 = stat(); let r = null; try { r = fn(); } catch (e) { out.errs.push(name + ':' + String(e && e.message || e).slice(0, 200)); }
    const o = { name, atomic: nAtomic - a0, journal: nJ() - j0, old: s0 && stat() ? Object.fromEntries(Object.entries(stat().old).filter(([k, v]) => v !== s0.old[k]).map(([k, v]) => [k, v - s0.old[k]])) : null, note: String(r || '').slice(0, 90) };
    out.doors.push(o); return o; };
  { let tk = null, e1 = null; try { tk = Vv.t1996Begin(vil, 'dbg'); } catch (e) { e1 = e.message; } out.dbg = { tk: !!tk, e1, ready: st.ready, app: !!st.db.appendDoorJournal, gl: !!GL, jb: !!(GL && GL.journalBegin), econ: !!vil.econ, dbId: vil.dbId }; if (tk && GL) { GL.journalEnd(); tk.live = false; } }
  const P = mkP(); give(P, 'food', 300); give(P, 'wood', 300);
  E.founder = P.playerId;
  // 의뢰 하나(장부에 픽스처 · 래치 — T1979 탐침 꼴)
  const L = st.ledger, DEP = new Set(Object.values(Vv.playerVillageDepositMap() || {}));
  let req = null;
  for (const r of ['wood', 'food', 'stone', 'hide']) { if (!DEP.has(r)) continue; const q = { vid: VID, item: r, qty: 30, filled: 0, rewItem: null, rewQty: 0, day: st.world.day | 0 }; try { if (L.loadRequest(VID, q)) { const d = L.detOf(VID, r); if (d) d.short = true; req = r; break; } } catch (e) {} }
  out.req = req;
  const delivItem = req ? ((L.deliverable.items.get(req) || [req])[0]) : null; if (delivItem) give(P, delivItem, 20);
  // ── 첫 문: 부팅 뒤 base 없음 → 옛 길 ──
  door('first-trade', () => { H.tryVillageTradeExec(P, VID, 'food', 'wood', 21, 0, 'food'); return P.notes.slice(-1)[0]; });
  // ── 문 여섯 꼴 ──
  door('sell', () => { H.tryVillageTradeExec(P, VID, 'food', 'wood', 21, 0, 'food'); return P.notes.slice(-1)[0]; });
  door('buy', () => { H.tryVillageTradeExec(P, VID, 'wood', 'food', 31, 0, 'food'); return P.notes.slice(-1)[0]; });
  if (req) door('deliver', () => { H.tryVillageDeliver(P, VID, req, 2); return P.notes.slice(-1)[0]; });
  door('donate', () => { H.tryVillageDonate(P, VID, { food: 5 }); return P.notes.slice(-1)[0]; });
  { const hid = 'b_t1996_hall'; H.buildings.set(hid, { id: hid, type: 'village_hall', x: AT.x, y: AT.y, data: { x0: vil.ccx, y0: vil.ccy, villageDbId: VID, owner: P.playerId } });
    door('hall', () => { H.tryVillageDeposit(P, hid, { food: 4 }); return P.notes.slice(-1)[0]; }); }
  door('withdraw', () => { const r = H.tryVillageWithdraw(P, VID, 'food', 3); return (r && r.then ? '(기다림)' : '') + (P.notes.slice(-1)[0] || ''); });
  out.stat1 = stat(); out.nJ1 = nJ(); out.tbl = tbl();
  if (!GL || !out.on) { out.stat = stat(); w(out); return; }
  // ── 옛 길 조건(같은 동기 턴의 흉내 문 — 들머리 토큰 · 곳간 문 · t983Save) ──
  const synth = (tag, body, pre, post) => { if (pre) pre(); const a0 = nAtomic, j0 = nJ(), s0 = stat(); const tok = Vv.t1996Begin(vil, 'synth');
    try { body(tok); } catch (e) { out.errs.push(tag + ':' + e.message); } Vv.t983Save(vil, tok); if (post) post();
    out.cond[tag] = { tok: !!tok, atomic: nAtomic - a0, journal: nJ() - j0, old: s0 && stat() ? Object.fromEntries(Object.entries(stat().old).filter(([k, v]) => v !== s0.old[k]).map(([k, v]) => [k, v - s0.old[k]])) : null }; };
  synth('c1-tx', () => { GL.doorBegin(); E.storage.food = (+E.storage.food || 0) - 2; GL.doorEnd(false); E.storage.food = (+E.storage.food || 0) + 0; });
  //   ② 그 사이 NPC 가 곳간을 채운 뒤(행 밖) 사람이 그 새 몫까지 받아 간다 — base 의 곡식보다 많이
  { let have = 0; synth('c2-base', () => { GL.doorBegin(); E.storage.food = (+E.storage.food || 0) - (have + 20); GL.doorEnd(true); },
    () => { const B = Vv.__t1996.base(VID); have = B && B.B ? (B.B.food || 0) + (B.S && B.S.food || 0) : 0; out.cond.c2have = have; E.storage.food = (+E.storage.food || 0) + have + 50; }); }
  { let keep = null; synth('c0-nobase', () => { GL.doorBegin(); E.storage.food = (+E.storage.food || 0) - 1; GL.doorEnd(true); }, () => { keep = Vv.__t1996.baseRaw(vil.dbId, null); }, () => { if (keep && !Vv.__t1996.baseRaw(vil.dbId)) Vv.__t1996.baseRaw(vil.dbId, keep); }); }   // ★[T2011] base 는 마을 밖 WeakMap
  synth('c3-close', () => { st._t731 = true; GL.doorBegin(); E.storage.food = (+E.storage.food || 0) - 1; GL.doorEnd(true); });
  st._t731 = false;
  // ── ㉣ 행이 쓰이면 그 마을 일지 0 ──
  door('pre-clear-1', () => { H.tryVillageTradeExec(P, VID, 'food', 'wood', 21, 0, 'food'); return P.notes.slice(-1)[0]; });
  const other = st.villages.find((v) => v.econ && Number.isFinite(v.dbId) && v.dbId !== VID);
  //   다른 마을 일지 한 줄(흉내 문 — base 가 서 있는 마을)
  { const tok = Vv.t1996Begin(other, 'synth'); GL.doorBegin(); other.econ.storage.wood = (+other.econ.storage.wood || 0) + 1; GL.doorEnd(true); Vv.t983Save(other, tok); }
  const byVid = () => { const m = {}; for (const r of (st.db.getDoorJournal(st.zoneId) || [])) m[r.vid] = (m[r.vid] || 0) + 1; return m; };
  out.clear.before = byVid();
  const row = (st.db.getVillagesByZone(st.zoneId) || []).find((r) => r.id === VID);
  st.db.updateVillageState(VID, row.econ_state, row.population, row.day);
  out.clear.afterUpd = byVid();
  //   한 트랜잭션: 일지 지우기에서 던지게(트리거) — 행 쓰기도 되돌아가야
  if (tbl()) { const raw = st.db.db;
    door('pre-tx', () => { H.tryVillageTradeExec(P, VID, 'wood', 'food', 31, 0, 'food'); return P.notes.slice(-1)[0]; });
    raw.exec("CREATE TRIGGER t1996_bait BEFORE DELETE ON village_door_journal BEGIN SELECT RAISE(ABORT, 't1996 bait'); END;");
    const r0 = (st.db.getVillagesByZone(st.zoneId) || []).find((r) => r.id === VID); const j0 = byVid()[VID] | 0;
    let threw = null; try { st.db.updateVillageState(VID, '{"t1996":"bait"}', r0.population, r0.day); } catch (e) { threw = e.message; }
    const r1 = (st.db.getVillagesByZone(st.zoneId) || []).find((r) => r.id === VID);
    out.clear.tx = { threw, rowSame: r1.econ_state === r0.econ_state, j0, j1: byVid()[VID] | 0 };
    raw.exec('DROP TRIGGER t1996_bait');
    if (!out.clear.tx.rowSame) st.db.updateVillageState(VID, r0.econ_state, r0.population, r0.day); }
  //   원자 저장(옛 길 문 하나 — ③ 마감 흉내) → 온 세계 일지 0
  door('pre-clear-2', () => { H.tryVillageTradeExec(P, VID, 'food', 'wood', 21, 0, 'food'); return P.notes.slice(-1)[0]; });
  { const tok = Vv.t1996Begin(other, 'synth'); GL.doorBegin(); other.econ.storage.wood = (+other.econ.storage.wood || 0) + 1; GL.doorEnd(true); Vv.t983Save(other, tok); }
  out.clear.beforeAtomic = byVid();
  const a0 = nAtomic; Vv.t983Save(vil);   // 토큰 없는 옛 길 문(위세품 꼴) = 원자 저장
  out.clear.atomicRan = nAtomic - a0; out.clear.afterAtomic = byVid();
  out.stat = stat();
  w(out);
}
`);
const DAY = 600000;
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1996', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code) => { clearTimeout(k); res(code); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const run = async (tag, port, extra) => {
  const db = path.join(TMP, tag + '.db'), out = path.join(TMP, tag + '.json');
  const env = zoneEnv(db, port, Object.assign({ T1996_OUT: out }, extra)); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, tag + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  //   ★[하네스 린트 ⑬a] 준비 증인 = 훅이 쓴 결과 파일(부팅 길이를 가정하지 않는다 · 상한 600초)
  const code = await exitOf(c, 600000); const r = readJ(out); return r || { err: 'no out · code ' + code + ' · ' + (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').slice(-600) : '') };
};
const BASE = require('./lib-port').ports(6, 40160);
const brief = (r) => r && (r.err ? r.err : J({ doors: (r.doors || []).map((d) => [d.name, d.atomic, d.journal, d.old && Object.keys(d.old).join('+')]), errs: r.errs }));

(async () => {
  const ON = { T1984_DOOR_JOURNAL: '1' };
  const [off, on, n732, b1, b2, b3] = await Promise.all([run('off', BASE, { T1984_DOOR_JOURNAL: '0' }),   // ★[T2011] 켬 기본 — 끔 판은 '0'
    run('on', BASE + 1, ON), run('n732', BASE + 2, Object.assign({ T732_MOMENT_LOT: '0' }, ON)),
    run('b1', BASE + 3, Object.assign({ T1996_BAIT: J(BAITS[0].slice(1)) }, ON)), run('b2', BASE + 4, Object.assign({ T1996_BAIT: J(BAITS[1].slice(1)) }, ON)), run('b3', BASE + 5, Object.assign({ T1996_BAIT: J(BAITS[2].slice(1)) }, ON))]);
  if (process.env.T1996_DUMP) console.log(JSON.stringify({ off, on, n732 }, null, 1).slice(0, 30000));
  const D6 = ['sell', 'buy', 'deliver', 'donate', 'hall', 'withdraw'];
  const by = (r, n) => (r && r.doors || []).find((d) => d.name === n) || {};
  const moved = (r, n) => !/못|않|너무|모자/.test(by(r, n).note || '');
  console.log('\n② ㉠ 끔(미설정)');
  ok(!!off && !off.err && off.on === false && D6.every((n) => by(off, n).atomic === 1 && by(off, n).journal === 0) && off.tbl === false, '[상황 · 자명 통과 금지] 끔 — 문 여섯 꼴마다 원자 저장 1번 · 일지 표 안 생김', brief(off));
  ok(!!off && D6.every((n) => moved(off, n)), '문 여섯 꼴이 다 곳간을 움직였다(거절 글 0)', J((off && off.doors || []).map((d) => [d.name, d.note])));
  console.log('\n③ ㉡ 켬');
  ok(!!on && !on.err && on.on === true && (C0 => C0 && C0.tok && C0.atomic === 1 && C0.journal <= 0 && (C0.old || {}).noBase === 1)((on.cond || {})['c0-nobase']), '그 마을 base 없음(행을 쓴 적 없음) = 옛 길 원자 저장 1', J((on && on.cond || {})['c0-nobase']));
  ok(!!on && D6.every((n) => by(on, n).atomic === 0 && by(on, n).journal === 1), '★★문 여섯 꼴마다 원자 저장 0 · 일지 1줄', brief(on));
  ok(!!on && on.stat && on.stat.maxBytes > 0 && on.stat.maxBytes < 4096, '일지 한 줄 크기(바이트)', J(on && on.stat && { n: on.stat.journal, max: on.stat.maxBytes, avg: Math.round(on.stat.bytes / Math.max(1, on.stat.journal)), maxMs: +(on.stat.maxMs || 0).toFixed(2) }));
  console.log('\n④ ㉢ 옛 길 조건');
  const C = (on && on.cond) || {};
  const oldOf = (c, k) => !!c && c.tok && c.atomic === 1 && c.journal <= 0 && c.old && c.old[k] === 1;
  ok(oldOf(C['c1-tx'], 'bad'), '① 되돌린 문(tx 표지) ⇒ 옛 길', J(C['c1-tx']));
  ok(oldOf(C['c2-base'], 'base'), '② base + 앞 일지 + 이 문 차 < 0(행 뒤 NPC 가 채운 몫까지 받아 감) ⇒ 옛 길', J(Object.assign({ have: C.c2have }, C['c2-base'])));
  ok(!!C['c3-close'] && C['c3-close'].tok && C['c3-close'].journal === 0 && C['c3-close'].old && C['c3-close'].old.close === 1, '③ 마감 중(`_t731`) ⇒ 옛 길(일지 0 · 저장은 종전처럼 미룸)', J(C['c3-close']));
  ok(!!n732 && !n732.err && D6.every((n) => by(n732, n).atomic === 1 && by(n732, n).journal === 0) && n732.stat && n732.stat.begin === 0, '⑤ T732 끔(장부 없음) ⇒ 토큰 0 · 문마다 원자 저장', brief(n732));
  console.log('\n⑤ ㉣ 행이 쓰이면 그 마을 일지 0');
  const K = (on && on.clear) || {}, vidOf = (m) => Object.keys(m || {});
  ok(!!K.before && vidOf(K.before).length === 2 && vidOf(K.afterUpd).length === 1 && !K.afterUpd[Object.keys(K.before).find((v) => !(v in K.afterUpd))], '`updateVillageState` — 그 마을 일지만 0(다른 마을 일지는 남음)', J({ before: K.before, after: K.afterUpd }));
  ok(!!K.tx && !!K.tx.threw && K.tx.rowSame && K.tx.j1 === K.tx.j0 && K.tx.j0 >= 1, '한 트랜잭션 — 일지 지우기에서 던지면 행 쓰기도 되돌아감', J(K.tx));
  ok(K.atomicRan === 1 && vidOf(K.beforeAtomic).length >= 2 && vidOf(K.afterAtomic).length === 0, '원자 저장(`saveVillagesAndMeta`) — 온 세계 일지 0', J({ before: K.beforeAtomic, after: K.afterAtomic, ran: K.atomicRan }));
  ok(!!on && !(on.errs || []).length, '켬 판 오류 0', J(on && on.errs));
  console.log('\n⑥ 미끼');
  const KB1 = (b1 && b1.clear) || {};
  ok(!(KB1.atomicRan === 1 && vidOf(KB1.afterAtomic).length === 0), `미끼 ${BAITS[0][0]} ⇒ ⑤ 원자 줄 빨강(바꾼 자리 zone-local-db saveVillagesAndMeta 한 곳)`, J({ after: KB1.afterAtomic, err: b1 && b1.err }));
  ok(!oldOf((b2 && b2.cond || {})['c2-base'], 'base'), `미끼 ${BAITS[1][0]} ⇒ ④ ② 빨강(바꾼 자리 villages.js _t1996Write 한 곳)`, J(b2 && b2.cond && b2.cond['c2-base']));
  const KB3 = (b3 && b3.clear && b3.clear.tx) || {};
  ok(!(KB3.threw && KB3.rowSame), `미끼 ${BAITS[2][0]} ⇒ ⑤ 한 트랜잭션 빨강(바꾼 자리 zone-local-db updateVillageState 한 곳)`, J(KB3));
  console.log(`\n=== T1996: 통과 ${pass} · 실패 ${fail} ===`);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  process.exit(fail ? 1 : 0);
})();
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
