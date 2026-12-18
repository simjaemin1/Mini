#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t2001-door-journal-boot.js — 다시 뜰 때 문 일지를 얹는다(T2001 · 곳간 거래 일지 셋째 걸음 · 2026-12-09) ======
//
// ★왜: 켬(`T1984_DOOR_JOURNAL=1`) · 원자 모드에서 플레이어 곳간 문은 온 세계 원자 저장 대신 일지 한 줄만 쓴다(T1996). 존이 그 뒤 죽으면 마을 행은 마지막
//   원자 저장 때 것이라, 다시 뜰 때 그 행 위에 일지를 seq 차례로 다시 밟아야 문 몫이 산다(`villages.js _t2001Replay` — `_t732Boot` 장부 붙이기 뒤).
//   마을마다 밟고 그 마을 행을 한 번 쓴다 — 행 쓰기와 그 마을 일지 지우기가 한 트랜잭션(T1996 `updateVillageState`)이라 얹다가 죽어도 두 번 얹히지 않는다.
// 지키는 것(존 하나 · 마을 6 · 하루 10분 · 훅이 도적 점검 문 `t1544NeedsCheckpoint` 를 참으로 세워 원자 모드 · T1996 하네스 꼴 · 판은 스스로 SIGKILL):
//   ① 글자 — 얹기 줄이 켬 갈래 · `_t732Boot` 장부 붙이기 뒤 · 훅 꽂기 앞 · 미끼 자리 둘이 한 곳씩
//   ② ㉠ 문(팔기 · 사기 · 납품 · 기부 · 위세품 + 둘째 마을 흉내 문) 뒤 SIGKILL → 다시 뜸: 얹은 곳간 = 마지막 행 + 문 몫(품목마다) · 일지 0줄 ·
//      문마다 가방 + 곳간 합 보존(품목마다 · 수수료 쌓임 몫 1 미만은 곳간 밖 칸이라 따로 적음)
//   ③ ㉡ 얹는 도중 죽음(첫 마을을 쓰고 둘째 마을을 밟다 던짐 → 존이 멈춤 70) → 다시 뜸: 남은 마을만 얹힘(첫 마을은 다시 안 밟힘 · 두 번 0)
//   ④ ㉢ 옛 길 표지 줄(`bad`) = 건너뜀 한 줄 로그 · 밟다 음수 = 0 에서 자름 한 줄 로그 · 존은 멈추지 않음
//   ⑤ ㉣ 부팅 뒤 첫 문 = 일지 길(원자 저장 0 · 일지 1 — 부팅 base)
//   ⑥ 얹기 ms(일지 0 · 27 · 300줄)
//   ⑦ 미끼(훅이 글자 한 자리만 바꿔 싣는다): M1 얹기 줄을 뺌 ⇒ ② ㉠ 빨강 · M2 지우기를 얹기와 다른 트랜잭션으로(행은 맨 UPDATE · 지우기는 다음 틱) ⇒ ③ ㉡ 빨강(두 번 얹힘)
//      · M3 얹기를 켬 갈래로만 ⇒ ⑧ 빨강
//   ⑧ ★[T2011 · T2001 회부 2] 켬으로 문 → SIGKILL → `T1984_DOOR_JOURNAL=0` 으로 다시 뜸: 손잡이와 상관없이 표가 있으면 얹는다(합 보존 · 일지 0) · 끔 부팅 뒤 첫 문 = 원자 저장(일지 길 아님)
// 실행: node scripts/test-t2001-door-journal-boot.js   (존 열넷 · 사슬 다섯 나란히 · 약 3 ~ 5분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const REPLAY_LINE = '  if (T1984_DOOR_JOURNAL || (state.db && state.db.doorJournalOn && state.db.doorJournalOn())) _t2001Replay(G);';   // ★[T2011] 손잡이와 상관없이 표가 있으면
const WRITE_LINE = '      db.updateVillageState(vil.dbId, serializeEcon(vil.econ), vil.econ.npcs.length, state.world.day);   // 행 쓰기 + 이 마을 일지 지움(한 트랜잭션)';
const BAITS = {
  m1: ['M1 얹기 줄을 뺌', 'villages', REPLAY_LINE, '  if (false) _t2001Replay(G);'],
  m3: ['M3 얹기를 켬 갈래로만(T2001 꼴 · `=0` 부팅은 안 얹음)', 'villages', REPLAY_LINE, '  if (T1984_DOOR_JOURNAL) _t2001Replay(G);'],
  m2: ['M2 지우기를 얹기와 다른 트랜잭션으로', 'villages', WRITE_LINE,
    "      db.db.prepare('UPDATE villages SET econ_state = ?, population = ?, day = ? WHERE id = ?').run(serializeEcon(vil.econ), vil.econ.npcs.length, state.world.day, vil.dbId); { const _v = vil.dbId; setImmediate(() => db.clearDoorJournal(state.zoneId, _v)); }"],
};

console.log('\n=== T2001 다시 뜰 때 문 일지를 얹는다(`T1984_DOOR_JOURNAL`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'), Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
{
  const boot = V.slice(V.indexOf('function _t732Boot()'), V.indexOf('function _t728Restore()'));
  const iA = boot.indexOf('G.attach(v, sv, null)'), iR = boot.indexOf(REPLAY_LINE), iH = boot.indexOf('setLotHook(G.hooks)');
  ok(iA > 0 && iR > iA && iH > iR, '얹기 줄 = `_t732Boot` 장부 붙이기 고리 뒤 · 훅 꽂기 앞 · 켬 또는 일지 표가 있을 때', J({ iA, iR, iH }));
  ok(V.split(REPLAY_LINE).length === 2 && V.split(WRITE_LINE).length === 2, '미끼 자리 둘이 한 곳씩');
  const relic = Z.slice(Z.indexOf('function doSellIronRelic'), Z.indexOf('function doCraft(player'));
  ok(/t1996RelicBegin\(player\.x, player\.y, SHOP_RANGE_PX\)/.test(relic) && relic.indexOf('t1996RelicBegin') < relic.indexOf('_t732DoorBegin(player') && /t983Save\(r\.village, _tj\)/.test(relic) && /const \{ best, bestD \} = _relicPick\(px, py, maxDistPx\);/.test(V), '위세품 문 들머리(장부 문 앞 · 같은 마을 고르기 함수)');
}
const TMP = require('./lib-tmp').dir('t2001');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2001_OUT, BAIT = process.env.T2001_BAIT || '', MODE = process.env.T2001_MODE || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!new RegExp('[\\\\\\\\/]server[\\\\\\\\/]' + B[0] + '\\\\.js$').test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[1], B[2]); return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const nums = (o) => { const r = {}; for (const [k, x] of Object.entries(o || {})) if (typeof x === 'number') r[k] = x; return r; };
// 얹기가 쓰는 행을 잡는다(그 행의 곳간 = 얹은 뒤 값) · 죽음 모드면 둘째 마을을 밟을 때 던진다
const cap = {}, capOrder = []; let wrapped = false, wrappedG = false, seenE = new Set();
const early = setInterval(() => {
  if (!wrapped) { const D = find(/[\\\\/]server[\\\\/]zone-local-db\\.js$/); if (D && D.updateVillageState) { const real = D.updateVillageState;
    D.updateVillageState = function (id, econ, pop, day) { const r = real.apply(this, arguments); if (/_t2001Replay/.test(new Error().stack || '')) { try { cap[id] = nums(JSON.parse(econ).storage); capOrder.push(id); } catch (e) {} } return r; }; wrapped = true; } }
  if (!wrappedG && MODE === 'die') { const G = find(/[\\\\/]server[\\\\/]granary-lots\\.js$/); if (G && G.journalReplay) { const real = G.journalReplay;
    G.journalReplay = function (v) { seenE.add(v); if (seenE.size >= 2) throw new Error('t2001 die — 둘째 마을을 밟다 죽음'); return real.apply(this, arguments); }; wrappedG = true; } }
  if (wrapped && (wrappedG || MODE !== 'die')) clearInterval(early);
}, 2);
let Vv = null, Bd = null, forced = false, done = false;
// ★[T2286] 걸음 증인 — 훅이 무엇을 기다리나가 바뀔 때마다 한 줄(존 로그 · 훅 실린 때부터 초) · 부모가 판마다 부팅 · 기다림 · 닫힘 초를 화면에 싣는다. 조건 · 단언은 그대로.
const T0 = Date.now(); let why = '', whyN = 0; const W8 = (r) => { whyN++; if (r !== why) { why = r; console.log('T2001W wait ' + r + ' @' + whyN + ' +' + ((Date.now() - T0) / 1000).toFixed(1)); } return false; };
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551) return W8('villages-module'); const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta || st.tickJobs || st._t731) return W8(['ready', 'world', 'db', 'tickJobs', '_t731'].filter((k) => k === 'tickJobs' || k === '_t731' ? !!st[k] : !st[k]).join('+') || 'saveVillagesAndMeta');
  const Zm = find(/[\\\\/]server[\\\\/]zone\\.js$/); if (!Zm || !Zm.__testBind) return W8('zone-testBind');
  const H = Zm.__testBind();
  if (H.GL && !st.villages.every((v) => !v.econ || (() => { const r = H.GL.journalBegin(v.econ); if (r) H.GL.journalEnd(); return r; })())) return W8('journalBegin');   // 곳간 장부가 첫 틱에 붙은 뒤
  done = true; clearInterval(t); console.log('T2001W go @' + whyN + ' +' + ((Date.now() - T0) / 1000).toFixed(1));
  try { go(st, H); } catch (e) { w({ err: String(e && e.stack || e).slice(0, 800) }); }
  setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
}, 50);
function go(st, H) {
  const out = { mode: MODE, rep: Vv.__t1996.replay(), cap, capOrder, doors: [], errs: [] };
  const realS = st.db.saveVillagesAndMeta.bind(st.db); let nAtomic = 0;
  const VS = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId));
  st.db.saveVillagesAndMeta = function (rows) { if (rows.length >= VS.length) nAtomic++; return realS.apply(this, arguments); };
  const nJ = () => (st.db.doorJournalOn && st.db.doorJournalOn() ? st.db.getDoorJournal(st.zoneId).length : 0);
  out.nJ0 = nJ();
  const sorted = VS.slice().sort((a, b) => (b.econ.npcs.length - a.econ.npcs.length) || (a.dbId - b.dbId));
  const vil = sorted[0], W = sorted[1], VID = vil.dbId, AT = Vv.__labProbe._memberProbe.anchorPx(vil), E = vil.econ;
  out.vid = VID; out.wid = W.dbId; out.xid = sorted[2].dbId;
  let nP = 0;
  const mkP = () => { const p = { pid: 'p_t2001_' + (++nP), playerId: 'anon_t2001_' + nP, name: '얹기', persistent: false, x: AT.x, y: AT.y, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100,
    inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: false, vx: 0, vy: 0, notes: [] };
    p.ws = { readyState: 1, send: (s) => { try { const o = JSON.parse(s); if (o.type === 'notice') p.notes.push(o.text); } catch (e) {} } }; H.players.set(p.pid, p); return p; };
  const today = H.zoneGameDay();
  const give = (p, item, n) => { p.inventory[item] = (p.inventory[item] || 0) + n; if (H.Lots.isLot(item)) H.Lots.moveIn(p, item, [{ d: today - 1, n, e: 0, t: today }], today, 0, 'carry'); };
  const bag = (p) => { const b = nums(p.inventory); const r = p.equipment.filter((e) => e && e.t2001).length; if (r) b.iron_relic = (b.iron_relic || 0) + r; return b; };
  const sub = (a, b) => { const d = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = (a[k] || 0) - (b[k] || 0); if (Math.abs(x) > 1e-9) d[k] = x; } return d; };
  const door = (name, p, v, fn) => { const a0 = nAtomic, j0 = nJ(), b0 = p ? bag(p) : {}, g0 = nums(v.econ.storage); let r = null; try { r = fn(); } catch (e) { out.errs.push(name + ':' + String(e && e.message || e).slice(0, 200)); }
    const o = { name, vid: v.dbId, atomic: nAtomic - a0, journal: nJ() - j0, bagD: p ? sub(bag(p), b0) : {}, granD: sub(nums(v.econ.storage), g0), note: String(r || (p && p.notes.slice(-1)[0]) || '').slice(0, 90) };
    out.doors.push(o); return o; };
  if (MODE === 'boot') {   // ㉣ 부팅 뒤 첫 문 = 일지 길
    const P = mkP(); give(P, 'food', 100);
    door('boot-first-sell', P, vil, () => { H.tryVillageTradeExec(P, VID, 'food', 'wood', 21, 0, 'food'); });
    out.after = nJ(); w(out); return;
  }
  // ── doors: base 를 세우고(옛 길 원자 저장 · 손으로 채운 곳간을 행에) 문을 돈다 ──
  for (const r of ['food', 'wood']) if (E.storage[r] != null) E.storage[r] = (+E.storage[r] || 0) + 400;
  out.seedAtomic = (() => { const a0 = nAtomic; Vv.t983Save(vil); return nAtomic - a0; })();
  const P = mkP(); give(P, 'food', 300); give(P, 'wood', 300); E.founder = P.playerId;
  const L = st.ledger, DEP = new Set(Object.values(Vv.playerVillageDepositMap() || {}));
  let req = null;
  for (const r of ['wood', 'food', 'stone', 'hide']) { if (!DEP.has(r)) continue; const q = { vid: VID, item: r, qty: 30, filled: 0, rewItem: null, rewQty: 0, day: st.world.day | 0 }; try { if (L.loadRequest(VID, q)) { const d = L.detOf(VID, r); if (d) d.short = true; req = r; break; } } catch (e) {} }
  const delivItem = req ? ((L.deliverable.items.get(req) || [req])[0]) : null; if (delivItem) give(P, delivItem, 20);
  door('sell', P, vil, () => { H.tryVillageTradeExec(P, VID, 'food', 'wood', 21, 0, 'food'); });
  door('buy', P, vil, () => { H.tryVillageTradeExec(P, VID, 'wood', 'food', 31, 0, 'food'); });
  if (req) door('deliver', P, vil, () => { H.tryVillageDeliver(P, VID, req, 2); });
  door('donate', P, vil, () => { H.tryVillageDonate(P, VID, { food: 5 }); });
  { P.equipment.push({ id: 'eq_t2001', type: 'sword', mat: 'iron', q: 100, t2001: 1 }); door('relic', P, vil, () => { H.doSellIronRelic(P, 'eq_t2001'); }); }
  door('w-synth', null, W, () => { const tok = Vv.t1996Begin(W, 'synth'); H.GL.doorBegin(); W.econ.storage.wood = (+W.econ.storage.wood || 0) + 3; W.econ.storage.food = (+W.econ.storage.food || 0) + 2; H.GL.doorEnd(true); Vv.t983Save(W, tok); });
  out.nJ1 = nJ(); out.stat = Vv.__t1996.stat();
  w(out);
}
`);
const DAY0 = 6 * 3600000;   // 하루 6시간 — 사슬(죽음 → 다시 뜸)이 날 경계를 건너면 원자 모드 부팅이 `WAR_SNAP_INVALID`(T1806 회부 1 · 끔도 같음)로 멈춘다(하루 10분이면 여덟 판에 두 번)
//   ★[T2286] 하루 6시간만으로는 날 경계를 못 피한다 — 세계 시계 원점(`worldEpoch`)이 0 이라 경계가 벽시계 고정 시각(UTC 0 · 6 · 12 · 18시)에 서고,
//     동쪽 마을의 현지 자정 창(T731 · 하루의 17 ~ 28 % 먼저)이 UTC 04:18 ~ 05:00 · 10:18 ~ 11:00 · 16:18 ~ 17:00 · 22:18 ~ 23:00 에 열린다(6시간 하루면 창이 한 시간 남짓).
//     그 사이에 뜬 판은 훅이 창이 닫히기(`_t731` 빔)를 기다리다 판 상한에 닿았다(CI 빨강 시각이 다 이 띠 — 보고/T2286).
//     ⇒ 하루 길이를 6시간 곁에서 잡아 "지금"이 세계 하루의 T2001_PHASE(기본 0.35) 자리에 오게 한다(현지 몫 0.35 ~ 0.63 · 판 20분 = 하루 0.06 — 자정 창에서 멀다).
//     오늘을 박지 않고 판 머리의 시각에서 셈한다(하네스 규약 ② — 주입). `T2001_PHASE=0.8` 처럼 주면 창 안에서 뜬다(옛 꼴 재현).
const PHASE = Number.isFinite(+process.env.T2001_PHASE) && process.env.T2001_PHASE !== '' && process.env.T2001_PHASE != null ? +process.env.T2001_PHASE : 0.35;
const DAY = Math.round(Date.now() / (Math.floor(Date.now() / DAY0) + PHASE));
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2001', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), T1984_DOOR_JOURNAL: '1' }, extra || {});
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code, sig) => { clearTimeout(k); res(code == null ? sig : code); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
let PORT = require('./lib-port').ports(18, 40200), nRun = 0;
const run = async (tag, db, extra) => {
  const out = path.join(TMP, tag + '.json'), port = PORT + (nRun++);
  const env = zoneEnv(db, port, Object.assign({ T2001_OUT: out }, extra)); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, tag + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  //   ★[하네스 린트 ⑬a] 준비 증인 = 훅이 쓴 결과 파일 · 또는 존 종료 코드(죽음 모드 = 70) · 상한 600초
  const t0 = Date.now(); const code = await exitOf(c, 600000); const r = readJ(out) || {}; r.code = code; r.log = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
  const x = stepOf(tag, (Date.now() - t0) / 1000, code, r.log); STEPS.push(x); console.log(stepLine(x)); return r;
};
//   ★[T2286] 판마다 걸음 초 — 부팅(훅 실림 → ready 첫 참) · 기다림(→ 고요 · go) · 닫힘(go → 존 끝) · 마지막 기다린 까닭. 판이 끝날 때마다 한 줄(✓ ✗ 줄 아님 · 사슬이 던져도 앞 판 줄은 남음).
const STEPS = [];
const stepOf = (tag, sec, code, L) => { const ws = [...String(L).matchAll(/T2001W (wait (\S+)|go) @\d+ \+([\d.]+)/g)].map((m) => ({ r: m[2] || 'go', s: +m[3] }));
  const rd = ws.find((w) => w.r !== 'villages-module' && !/ready|world|db/.test(w.r)), go = ws.find((w) => w.r === 'go');
  return { tag, sec: +sec.toFixed(1), code, boot: rd ? rd.s : null, go: go ? go.s : null, last: ws.length ? ws[ws.length - 1].r : '줄 0', n: ws.length }; };
const stepLine = (x) => `  [걸음] ${x.tag} ${x.sec}초 · 끝 ${x.code} · 부팅 ${x.boot == null ? '-' : x.boot + '초'} · 기다림 ${x.go != null && x.boot != null ? (x.go - x.boot).toFixed(1) + '초' : '-'} · 닫힘 ${x.go != null ? (x.sec - x.go).toFixed(1) + '초' : '-'} · 마지막 까닭 ${x.last}(바뀜 ${x.n})`;
const { DatabaseSync } = require('node:sqlite');
const dbRead = (db) => { const d = new DatabaseSync(db); try {
  const rows = {}; for (const r of d.prepare('SELECT id, econ_state FROM villages').all()) { try { const s = JSON.parse(r.econ_state).storage || {}; const o = {}; for (const [k, x] of Object.entries(s)) if (typeof x === 'number') o[k] = x; rows[r.id] = o; } catch (e) {} }
  const has = !!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='village_door_journal'").get();
  const jr = has ? d.prepare('SELECT vid, seq, door, data FROM village_door_journal ORDER BY vid, seq').all().map((r) => Object.assign({}, r)) : [];
  return { rows, jr };
} finally { d.close(); } };
const copyDb = (a, b) => { for (const s of ['', '-wal', '-shm']) if (fs.existsSync(a + s)) fs.copyFileSync(a + s, b + s); };
const addD = (a, d) => { const o = Object.assign({}, a); for (const [k, x] of Object.entries(d || {})) o[k] = (o[k] || 0) + x; return o; };
const sameS = (a, b) => { const bad = []; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) { const x = (a || {})[k] || 0, y = (b || {})[k] || 0; if (Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(x), Math.abs(y))) bad.push([k, +x.toFixed(4), +y.toFixed(4)]); } return bad; };
const doorSum = (r, vid) => { let d = {}; for (const x of (r.doors || [])) if (x.vid === vid && x.journal === 1) d = addD(d, x.granD); return d; };
//   doors 판 → 기대(얹은 뒤 곳간 = 마지막 행 + 문 몫)
const expectOf = (d1, R1) => { const E = {}; for (const vid of new Set(R1.jr.map((r) => r.vid))) E[vid] = addD(R1.rows[vid], doorSum(d1, vid)); return E; };

(async () => {
  const chain = async (tag, steps) => { const db = path.join(TMP, tag + '.db'); const R = {}; for (const [k, extra, pre] of steps) { if (pre) pre(db, R); R[k] = await run(tag + '-' + k, db, extra); R[k + 'Db'] = dbRead(db); } return R; };
  const DIE = { T2001_MODE: 'die' }, BOOT = { T2001_MODE: 'boot' }, DOORS = { T2001_MODE: 'doors' };
  //   ㉢ 셋째 마을에 옛 길 표지 줄 · 음수 줄을 넣는다(부팅은 못 고른다 — 멈추지 않는지)
  const plant = (db, R) => { const xid = R.d1.xid, rows = R.d1Db.rows; if (xid == null || !R.d1Db.jr.length) { console.log('  [T2286] b 사슬 d1 판이 결과를 못 냄 — 표지 줄 심기를 건너뜀(아래 ③ ④ 가 빨강 · [걸음] 줄의 마지막 까닭을 보라)'); return; } const d = new DatabaseSync(db); try {
    const m = (d.prepare('SELECT MAX(seq) m FROM village_door_journal').get().m | 0);
    const ins = d.prepare('INSERT INTO village_door_journal (zone, vid, seq, day, at, door, data) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const f0 = (rows[xid] && rows[xid].food) || 0;
    ins.run('hanbando', xid, m + 1, 0, Date.now(), 'plant-bad', J({ s: { food: [f0, f0 + 7] }, t: {}, ops: [], bad: ['tx'] }));
    ins.run('hanbando', xid, m + 2, 0, Date.now(), 'plant-neg', J({ s: { food: [f0, f0 - 1e6] }, t: {}, ops: [], bad: [] }));
  } finally { d.close(); } };
  const [A, B, C, E, M, F, Gc] = await Promise.all([
    chain('a', [['d1', DOORS], ['b2', BOOT]]),
    chain('b', [['d1', DOORS], ['die', DIE], ['b3', BOOT, plant]]),
    chain('c', [['d1', DOORS], ['b2', Object.assign({ T2001_BAIT: J(BAITS.m1.slice(1)) }, BOOT)]]),
    chain('e', [['d1', DOORS], ['die', Object.assign({ T2001_BAIT: J(BAITS.m2.slice(1)) }, DIE)], ['b3', Object.assign({ T2001_BAIT: J(BAITS.m2.slice(1)) }, BOOT)]]),
    chain('m', [['d1', DOORS]]),
    chain('f', [['d1', DOORS], ['b2', Object.assign({ T1984_DOOR_JOURNAL: '0' }, BOOT)]]),
    chain('g', [['d1', DOORS], ['b2', Object.assign({ T1984_DOOR_JOURNAL: '0', T2001_BAIT: J(BAITS.m3.slice(1)) }, BOOT)]]),
  ]);
  //   ⑥ 얹기 ms — 일지 0 · 27 · 300줄(같은 마을 · 같은 줄을 seq 만 늘려 복제)
  const mk = (n) => { const db = path.join(TMP, 'm' + n + '.db'); copyDb(path.join(TMP, 'm.db'), db); const d = new DatabaseSync(db); try {
    const rows = d.prepare('SELECT vid, data, door FROM village_door_journal ORDER BY vid, seq').all(); d.exec('DELETE FROM village_door_journal');
    const ins = d.prepare('INSERT INTO village_door_journal (zone, vid, seq, day, at, door, data) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (let i = 0; i < n; i++) { const r = rows[i % rows.length]; ins.run('hanbando', r.vid, i + 1, 0, Date.now(), r.door, r.data); }
  } finally { d.close(); } return db; };
  const [m0, m27, m300] = await Promise.all([0, 27, 300].map((n) => run('m' + n, mk(n), BOOT)));
  if (process.env.T2001_DUMP) console.log(J({ A, B }).slice(0, 20000));
  const brief = (r) => r && (r.err ? r.err : J({ code: r.code, rep: r.rep && { lines: r.rep.lines, vils: r.rep.vils, skip: r.rep.skip, neg: r.rep.neg, ms: +(r.rep.ms || 0).toFixed(1) }, capOrder: r.capOrder, errs: r.errs }));

  console.log('\n② ㉠ 문 뒤 SIGKILL → 다시 뜸');
  const D1 = A.d1 || {}, by = (n) => (D1.doors || []).find((d) => d.name === n) || {};
  const jDoors = (D1.doors || []).filter((d) => d.journal === 1).map((d) => d.name);
  ok(!D1.err && D1.seedAtomic === 1 && ['sell', 'buy', 'donate', 'w-synth'].every((n) => by(n).atomic === 0 && by(n).journal === 1), '[상황 · 자명 통과 금지] 켬 문이 일지로 갔다(원자 저장 0 · 일지 1)', J((D1.doors || []).map((d) => [d.name, d.atomic, d.journal, d.note])));
  ok(by('relic').journal === 1 && by('relic').atomic === 0, '위세품 문도 일지 한 줄(T2001 들머리)', J(by('relic')));
  const R1 = A.d1Db, EXP = expectOf(D1, R1), vids = Object.keys(EXP).map(Number);
  ok(vids.length === 2 && R1.jr.length === jDoors.length, '죽기 전 일지 = 문 몫 줄(두 마을)', J({ vids, lines: R1.jr.length, jDoors }));
  const capA = (A.b2 && A.b2.cap) || {}, misA = vids.map((v) => [v, sameS(capA[v], EXP[v])]).filter((x) => x[1].length || !capA[x[0]]);
  ok(vids.length === 2 && misA.length === 0, '★★얹은 곳간 = 마지막 행 + 문 몫(품목마다 · 두 마을)', J({ mis: misA, rep: A.b2 && A.b2.rep }));
  ok(A.b2 && A.b2.nJ0 === 0 && A.b2Db && A.b2Db.jr.filter((r) => r.door !== 'trade').length === 0, '얹은 뒤 일지 0줄(행 쓰기와 함께 지워짐)', J({ nJ0: A.b2 && A.b2.nJ0 }));
  {
    const rows = []; for (const d of (D1.doors || [])) { if (!d.bagD || d.name === 'w-synth') continue; const s = {}; for (const k of new Set([...Object.keys(d.bagD), ...Object.keys(d.granD)])) { const x = (d.bagD[k] || 0) + (d.granD[k] || 0); if (Math.abs(x) > 1e-6) s[k] = +x.toFixed(4); } rows.push([d.name, s]); }
    ok(rows.length >= 4 && rows.every(([, s]) => Object.values(s).every((x) => Math.abs(x) < 1)), '문마다 가방 + 곳간 합 보존(품목마다 · 1 미만 차 = 수수료 쌓임 칸 · 곳간 밖)', J(rows));
  }
  console.log('\n③ ㉡ 얹는 도중 죽음');
  const RB1 = B.d1Db, EXPB = expectOf(B.d1, RB1), vb = Object.keys(EXPB).map(Number).sort((a, b) => a - b), first = vb[0], second = vb[1];
  ok(B.die && B.die.code === 70 && /T2001\] 일지 얹기 실패/.test(B.die.log), '[상황] 둘째 마을을 밟다 던짐 → 존이 멈춤(70 · 한 줄 로그)', J({ code: B.die && B.die.code }));
  const left = (B.dieDb.jr || []).map((r) => r.vid);
  ok(!left.includes(first) && left.includes(second) && sameS(B.dieDb.rows[first], EXPB[first]).length === 0, '죽은 뒤 = 첫 마을은 얹고 써짐(일지 0) · 둘째 마을 일지는 남음', J({ left, first, second, mis: sameS(B.dieDb.rows[first], EXPB[first]) }));
  const capB = (B.b3 && B.b3.cap) || {};
  const vidsB = (B.b3 && B.b3.rep && B.b3.rep.vids) || [];
  ok(B.b3 && B.b3.rep && !vidsB.includes(first) && vidsB.includes(second) && !(first in capB) && sameS(capB[second], EXPB[second]).length === 0, '★★다시 뜨면 남은 마을만 얹힘(첫 마을 두 번 0 · 둘째 = 기대)', J({ code: B.b3 && B.b3.code, err: B.b3 && B.b3.err, tail: B.b3 && !B.b3.rep ? String(B.b3.log || '').slice(-900) : undefined, vids: vidsB, mis2: sameS(capB[second], EXPB[second]) }));
  console.log('\n④ ㉢ 옛 길 표지 줄 · 음수 줄');
  const xr = B.b3 && B.b3.rep, xid = B.d1 && B.d1.xid;
  ok(!!xr && xr.skip === 1 && xr.neg >= 1 && capB[xid] && capB[xid].food === 0 && /T2001\] 일지 줄 건너뜀/.test(B.b3.log) && /T2001\] 얹은 곳간 음수 → 0/.test(B.b3.log), '표지 줄 = 건너뜀 1 · 음수 = 0 에서 자름 · 각 한 줄 로그 · 존은 계속', J({ rep: xr && { skip: xr.skip, neg: xr.neg, negKeys: xr.negKeys }, food: capB[xid] && capB[xid].food }));
  console.log('\n⑤ ㉣ 부팅 뒤 첫 문');
  const bf = ((A.b2 && A.b2.doors) || []).find((d) => d.name === 'boot-first-sell') || {};
  ok(bf.atomic === 0 && bf.journal === 1, '부팅 뒤 첫 문 = 일지 길(원자 저장 0 · 일지 1 · 부팅 base)', J(bf));
  ok([A.d1, A.b2, B.d1, B.b3].every((r) => r && !r.err && !(r.errs || []).length), '켬 판 오류 0', J([A.d1, A.b2, B.d1, B.b3].map((r) => r && (r.err || r.errs))));
  console.log('\n⑥ 얹기 ms');
  const ms = (r) => r && r.rep ? +(+r.rep.ms).toFixed(2) : null;
  ok([m0, m27, m300].every((r) => r && r.rep && r.rep.runs === 1) && m27.rep.lines === 27 && m300.rep.lines === 300, '일지 0 · 27 · 300줄 얹기(ms)', J({ l0: ms(m0), l27: ms(m27), l300: ms(m300), neg300: m300.rep && m300.rep.neg }));
  console.log('\n⑧ 켬으로 죽은 세계를 `=0` 으로 다시 띄움(T2011)');
  {
    const EXPF = expectOf(F.d1, F.d1Db), vf = Object.keys(EXPF).map(Number), capF = (F.b2 && F.b2.cap) || {};
    const misF = vf.map((v) => [v, sameS(capF[v], EXPF[v])]).filter((x) => x[1].length || !capF[x[0]]);
    ok(!!(F.b2 && F.b2.rep) && F.b2.rep.runs === 1 && vf.length === 2 && misF.length === 0, '★★`=0` 부팅도 얹는다 — 얹은 곳간 = 마지막 행 + 문 몫(두 마을 · 합 보존)', J({ vids: vf, mis: misF, rep: F.b2 && F.b2.rep && { lines: F.b2.rep.lines, vils: F.b2.rep.vils }, err: F.b2 && F.b2.err }));
    const bfF = ((F.b2 && F.b2.doors) || []).find((d) => d.name === 'boot-first-sell') || {};
    ok(F.b2 && F.b2.nJ0 === 0 && bfF.atomic === 1 && bfF.journal === 0 && F.b2Db.jr.length === 0, '`=0` 얹은 뒤 일지 0 · 끔 부팅 뒤 첫 문 = 원자 저장(일지 길 아님)', J({ nJ0: F.b2 && F.b2.nJ0, bf: bfF, left: F.b2Db.jr.length }));
  }
  console.log('\n⑦ 미끼');
  const capC = (C.b2 && C.b2.cap) || {}, EXPC = expectOf(C.d1, C.d1Db);
  ok(!Object.keys(EXPC).every((v) => capC[v] && sameS(capC[v], EXPC[v]).length === 0), `미끼 ${BAITS.m1[0]} ⇒ ② ★★ 빨강(바꾼 자리 villages.js _t732Boot 한 곳)`, J({ cap: Object.keys(capC), err: C.b2 && C.b2.err }));
  const EXPE = expectOf(E.d1, E.d1Db), fe = Object.keys(EXPE).map(Number).sort((a, b) => a - b)[0], vidsE = (E.b3 && E.b3.rep && E.b3.rep.vids) || [];
  ok(!!(E.b3 && E.b3.rep) && vidsE.includes(fe), `미끼 ${BAITS.m2[0]} ⇒ ③ ★★ 빨강(첫 마을이 다시 얹힘 · 바꾼 자리 villages.js _t2001Replay 한 곳)`, J({ first: fe, vids: vidsE, code: E.b3 && E.b3.code }));
  {
    const EXPG = expectOf(Gc.d1, Gc.d1Db), capG = (Gc.b2 && Gc.b2.cap) || {};
    ok(!Object.keys(EXPG).every((v) => capG[v] && sameS(capG[v], EXPG[v]).length === 0), `미끼 ${BAITS.m3[0]} ⇒ ⑧ ★★ 빨강(바꾼 자리 villages.js _t732Boot 한 곳)`, J({ cap: Object.keys(capG), runs: Gc.b2 && Gc.b2.rep && Gc.b2.rep.runs }));
  }
  console.log(`\n=== T2001: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
