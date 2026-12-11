#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t1775-save-now.js — 한 덩이 저장 문: 하루 안에 바꾼 마을 곳간 + 캐러밴 장부가 SIGKILL 을 넘는다 (T1775 · T1773 회부 ⓐ · 2026-12-06) ==========
//
// ★왜 T1773: 마을 행은 하루 마감 뒤에만 · 메타 행(캐러밴 장부 · 번호 계수기)은 하루 안에도(T1034) 적힌다 — 하루 안에 곳간과 장부를 같이 바꾼 뒤 메타 행만 나가고
//   마감 전에 다시 뜨면 둘이 다른 때로 되살아난다(짐이 사라지고 둘로 는다). 문 `_t1775SaveNow(vils)` = 준 마을 행들 + 메타 행을 한 트랜잭션(`saveVillagesAndMeta`)으로 ·
//   마감 · 현지 자정 창 · 저장 큐 중이면 표만 세우고(그사이 메타 행만 먼저 나가지 않는다) 뒤 꼬리에서 한 덩이로. 부르는 곳 0(이 하네스만 부른다).
//
// ★판(존을 띄운다 · 훅은 이 파일이 TMP 에 쓴 `--require` 파일): 짧은 하루(3초)로 날 3 까지 → SIGTERM(종료 저장). 그 사본마다 6분 하루로 띄우고
//   훅이 하루 한가운데(마감 · 창 · 저장 큐 밖 · 하루 몫 0.05 ~ 0.6)에 마을 둘 A · B 의 곳간(A 먹을 것 −7 · B +7) · B 금고(+3) · 장부 칸(캐러밴 번호 계수기 +1000)을 같이 바꾸고
//   판마다 한 가지를 한 뒤 SIGKILL → 같은 하루로 다시 띄워 되살린 값(마을 행 · 메타 행)을 읽는다.
//
// 지키는 것:
//   ⓐ 문을 부르고 바로 SIGKILL — 되살린 A · B 곳간 · B 금고 · 계수기 = 바꾼 뒤 값(한 번에 돈 판 = 바꾼 그 순간 값)
//   ⓑ [상황 · 자명 통과 금지] 문 없이 메타 행만(`_t728SaveMeta` — T1034 꼬리가 하는 일) 나간 뒤 SIGKILL — 계수기는 바꾼 뒤 · 곳간은 바꾸기 전(이 고장이 실제로 선다)
//   ⓒ 저장 큐가 도는 동안 문 → 'held' · 그사이 메타 행만 나가는 길을 불러도 메타 행이 그대로(계수기 바꾸기 전) · 큐가 빈 틱에 한 덩이로 나가고(표 0) SIGKILL → ⓐ 와 같은 값
//   ⓓ 문을 안 부르는 판 = 종전 바이트 — 표가 늘 비어 새 갈래가 안 닿는다(글자: 두 머리 줄이 `_t1775Pend.size` 로 막힌다 · 값은 서버 기준선 1020:400 `--vclock` 같음으로 따로 · 보고/T1775)
//   옛 코드 빨강: `T1775_OLD=<트리>` 로 옛 villages.js(문 없음)를 띄우면 ⓐ 가 빨강(문이 없어 아무것도 안 적힌다 — 보고/T1775 에 한 줄).
//   미끼(이 파일 안 · 훅이 villages.js 글자 한 자리만 바꿔 싣는다): B1 문이 메타 행만 적음 ⇒ ⓐ 빨강 · B2 메타 행 길이 표를 무시 ⇒ ⓒ 빨강
//
// 실행: node scripts/test-t1775-save-now.js   (존 열네 번 띄움 · 몇 분)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const { spawn } = require('child_process');
const ROOT = process.env.T1775_OLD ? path.resolve(process.env.T1775_OLD) : path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const BAITS = [
  ['B1 문이 메타 행만 적음', 'try { state.db.saveVillagesAndMeta(rows, state.zoneId, _t728Meta(), day);', 'try { state.db.upsertWorldMeta(state.zoneId, _t728Meta(), day);'],   // ★[T2095] T1996 이 그 줄 끝에 일지 표지(`_t1996Mark`)를 붙여 `}` 까지 쥔 미끼 글자가 안 맞았다 — 문 부름까지만
  ['B2 메타 행 길이 표를 무시', "  if (_t1775Pend.size) { _t1775Flush('meta'); return; }", ''],
];

console.log('\n=== T1775 한 덩이 저장 문 — 하루 안 곳간 + 장부가 SIGKILL 을 넘는다 ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
const hasDoor = V.includes('function _t1775SaveNow(');
if (!process.env.T1775_OLD) {
  ok(hasDoor && V.includes('state.db.saveVillagesAndMeta(rows, state.zoneId, _t728Meta(), day)'), '문 = 마을 행들 + 메타 행 한 트랜잭션(`saveVillagesAndMeta` — T728 종료 저장과 같은 줄)');
  ok(V.includes("function _t1775Hold() { return !!(state.tickJobs || state._t731 || (state.saveQueue && state.saveQueue.length) || !state.ready); }"), '미루는 문 = 마감 · 현지 자정 창 · 저장 큐 · 준비 전(T1034 꼬리와 같은 셋 + 준비)');
  ok(V.includes("  if (_t1775Pend.size) { _t1775Flush('meta'); return; }") && V.includes("  if (_t1775Pend.size) { if (_t1775Flush('tail')) return 1; if (_t1775Hold()) return 0; }"), 'ⓓ 표가 빈 판 = 두 머리 줄이 무동작(메타 행 길 · T1034 꼬리) — 종전 바이트');
  const VC = V.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n'), nCall = (VC.match(/_t1775SaveNow\(/g) || []).length;
  //   ★[T1789] 부르는 곳 0 → 둘 — 장 손님 문(`_t1789Door`) · 켬 T983 머리, 둘 다 손잡이 `T1773_MARKET_LEAVE`(끔 기본) 안에만(끔 = 종전 · 기준선 같음).
  ok(nCall === 4 && /_t1775SaveNow\(\[a, b\]\.filter\(Boolean\), why\)/.test(VC) && /_t1789Stat\.lastId = vil\.dbId; return !!_t1775SaveNow\(\[vil\], 't983'\)/.test(VC), '부르는 곳 = 정의 + 하네스 문 + 켬 손잡이 안 둘(T1789 장 손님 문 · 켬 T983)(주석 뺌)', nCall);
}
const BASE = require('./lib-port').ports(16, 39400);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1775-'));
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1775_OUT, SCN = process.env.T1775_SCN || '', BAIT = process.env.T1775_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\\\/]server[\\\\/]villages\\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[0]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[0], B[1]); return m._compile(s, f); }; }
let V = null, done = false;
const vill = () => { if (V) return V; for (const k of Object.keys(require.cache)) if (/[\\\\/]server[\\\\/]villages\\.js$/.test(k)) return (V = require.cache[k].exports); return null; };
const snap = (st, ids) => { const by = new Map(st.villages.map((v) => [v.dbId, v])); const A = by.get(ids[0]), B = by.get(ids[1]);
  return { wood: A ? +(A.econ.storage.wood || 0) : null, a: A ? +(A.econ.storage.food || 0) : null, b: B ? +(B.econ.storage.food || 0) : null, cash: B ? +((B.econ.treasury && B.econ.treasury._cash) || 0) : null, ctr: st.world ? (st.world._caravanIdCounter | 0) : null, day: st.world ? st.world.day | 0 : null }; };
const metaCtr = (st) => { try { const r = st.db.getWorldMeta(st.zoneId); return r ? (JSON.parse(r.data).caravanId | 0) : null; } catch (e) { return 'err'; } };
const t = setInterval(() => {
  if (done) return; const M = vill(); if (!M || !M.__t1551) return; const st = M.__t1551.st();
  if (SCN === 'day') { if (st.world) w({ day: st.world.day | 0 }); return; }
  if (SCN === 'read') { const R = M.t728Stat && M.t728Stat().restored; if (!st.world || !st.villages || !R) return;
    done = true; clearInterval(t); const ids = JSON.parse(process.env.T1775_IDS); w({ phase: 'read', v: snap(st, ids), meta: R.meta, rday: R.day, tj: !!st.tickJobs }); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); return; }
  if (!st.ready || !st.world || !st.villages || !st.dayMs || (st.world.day | 0) < 2 || st.tickJobs || st._t731 || (st.saveQueue && st.saveQueue.length)) return;
  const P = M.__labProbe && M.__labProbe._caravanBodyProbe; if (!P || !P.econNow) return;
  const fr = (P.econNow() % st.dayMs) / st.dayMs; if (!(fr > 0.05 && fr < 0.6)) return;
  const vs = st.villages.filter((v) => v.econ && v.econ.storage && Number.isFinite(v.dbId) && (v.econ.storage.food || 0) > 10); if (vs.length < 2) return;
  done = true; clearInterval(t);
  const A = vs[0], B = vs[1], ids = [A.dbId, B.dbId], pre = snap(st, ids), m0 = metaCtr(st);
  if (SCN === 'p') {   // 덧붙임(재기만): 플레이어 곳간 넣기(zone 문 \`tryVillageDeposit\` 의 econ 몫 그대로 — 실물 이동 + T983 곳간 행) → SIGKILL
    const ids = [A.dbId, B.dbId], pre = snap(st, ids), inv = { wood: 5 }, r = M.playerVillageDeposit(A, inv, { wood: 5 });
    const t983 = M.t983On && M.t983On() ? M.t983Save(A) : 'off';
    w({ phase: 'act', scn: SCN, ids, pre, post: snap(st, ids), inv, ok: !!(r && r.ok), t983, fr: +fr.toFixed(3) }); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 20); return;
  }
  A.econ.storage.food -= 7; B.econ.storage.food += 7; if (!B.econ.treasury) B.econ.treasury = {}; B.econ.treasury._cash = (B.econ.treasury._cash || 0) + 3; st.world._caravanIdCounter = (st.world._caravanIdCounter | 0) + 1000;
  const post = snap(st, ids), D = M.__t1775, o = { phase: 'act', scn: SCN, ids, pre, post, fr: +fr.toFixed(3), m0, door: !!D };
  const fin = () => { o.m1 = metaCtr(st); o.st = D ? D.stat() : null; w(o); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 20); };
  if (SCN === 'a') { o.r = D ? D.saveNow([A, B], 'test') : 'nodoor'; return fin(); }
  if (SCN === 'b') { if (D) D.metaSave(); return fin(); }
  if (SCN === 'c') { if (!st.saveQueue) st.saveQueue = []; st.saveQueue.push(A); o.r = D ? D.saveNow([A, B], 'test') : 'nodoor'; if (D) D.metaSave(); o.mHold = metaCtr(st); o.pendHold = D ? D.pend() : null;
    const t0 = Date.now(); const q = setInterval(() => { if ((D && D.pend() === 0 && !(st.saveQueue && st.saveQueue.length)) || Date.now() - t0 > 20000) { clearInterval(q); o.pendEnd = D ? D.pend() : null; o.waitMs = Date.now() - t0; fin(); } }, 20); return; }
  fin();
}, 20);
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1775', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0' }, extra || {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code) => { clearTimeout(k); res(code); }); });
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 1000); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
//   ★[T899 · 하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/health`) — 부팅 길이를 가정하지 않는다(상한 300초 · 정본 존 기동 상한)
const up = async (db, port, extra, hook) => {
  const env = zoneEnv(db, port, extra); if (hook) env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: 'ignore' }); const x = exitOf(c, 900000);
  await Promise.race([until(() => health(port), 300000, 500), x]); return { c, x }; };
const copy = (tag, src) => { const db = path.join(TMP, tag + '.db'); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + s, db + s); } catch (e) {} } return db; };
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };

(async () => {
  const S = path.join(TMP, 'save.db');
  { const od = path.join(TMP, 'day.json'), z = await up(S, BASE, { VILLAGE_DAY_MS: '3000', T1775_OUT: od, T1775_SCN: 'day' }, true);
    const d = await until(async () => { const v = readJ(od); return v && v.day >= 3 ? v.day : null; }, 600000, 500);
    ok(d != null, '[상황] 짧은 하루로 날 3 까지(마감 · 마을 행 · 메타 행이 섰다)', d);
    try { z.c.kill('SIGTERM'); } catch (e) {} await Promise.race([z.x, sleep(30000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; }
  //   한 판 = 사본 → 6분 하루 · 훅이 하루 한가운데 바꾸고 한 가지 하고 SIGKILL → 같은 하루로 다시 띄워 읽고 SIGKILL
  let k = 0;
  const run = async (tag, scn, bait) => {
    const db = copy(tag, S), port = BASE + 2 + 2 * (k++), out = path.join(TMP, tag + '.act.json'), out2 = path.join(TMP, tag + '.read.json');
    const ex = { VILLAGE_DAY_MS: '360000', T1775_OUT: out, T1775_SCN: scn }; if (bait) ex.T1775_BAIT = JSON.stringify([bait[1], bait[2]]);
    let z = await up(db, port, ex, true); await until(async () => (readJ(out) ? 1 : null), 600000, 250); await z.x;
    const A = readJ(out); if (!A || A.err || !A.ids) return { tag, A, R: null };
    z = await up(db, port + 1, { VILLAGE_DAY_MS: '360000', T1775_OUT: out2, T1775_SCN: 'read', T1775_IDS: JSON.stringify(A.ids) }, true); await until(async () => (readJ(out2) ? 1 : null), 300000, 250); await z.x;
    return { tag, A, R: readJ(out2) };
  };
  const same = (x, y) => !!(x && y) && Math.abs(x.a - y.a) < 1e-6 && Math.abs(x.b - y.b) < 1e-6 && Math.abs(x.cash - y.cash) < 1e-6 && x.ctr === y.ctr;
  const show = (r) => r && r.A ? J({ r: r.A.r, fr: r.A.fr, pre: r.A.pre, post: r.A.post, got: r.R && r.R.v, meta: r.R && r.R.meta, m0: r.A.m0, m1: r.A.m1, mHold: r.A.mHold, pendEnd: r.A.pendEnd }) : J(r && r.A);

  const DEP = process.env.T1775_DEPOSIT === '1';   // 덧붙임만 재는 판(②③ 건너뜀)
  if (!DEP) console.log('\n② 하루 한가운데 바꾸고 SIGKILL');
  const ra = DEP ? null : await run('a', 'a');
  if (DEP) { /* 덧붙임만 */ }
  else if (process.env.T1775_OLD) { ok(!!(ra.A && ra.R) && same(ra.A.post, ra.R.v), '[옛 코드] ⓐ 문을 부른 판 = 바꾼 뒤 값', show(ra)); }
  else {
    ok(!!(ra.A && ra.R) && ra.A.r === 'now' && ra.R.meta === true && ra.R.v.day === ra.A.post.day, '[상황] ⓐ 문이 지금 적었고(\'now\') · 다시 뜬 판이 같은 날 메타 행을 받았다', show(ra));
    ok(!!(ra.A && ra.R) && same(ra.A.post, ra.R.v), '★★ⓐ 문 → SIGKILL → 되살린 곳간 둘 · 금고 · 장부 계수기 = 바꾼 뒤 값(한 번에 돈 판)', show(ra));
    const rb = await run('b', 'b');
    ok(!!(rb.A && rb.R) && rb.R.v.ctr === rb.A.post.ctr && Math.abs(rb.R.v.a - rb.A.pre.a) < 1e-6 && Math.abs(rb.R.v.b - rb.A.pre.b) < 1e-6, '★[상황 · 자명 통과 금지] ⓑ 문 없이 메타 행만 → SIGKILL — 장부는 바꾼 뒤 · 곳간은 바꾸기 전(고장이 선다)', show(rb));
    const rc = await run('c', 'c');
    ok(!!(rc.A && rc.R) && rc.A.r === 'held' && rc.A.mHold === rc.A.m0 && rc.A.pendHold === 2, '★ⓒ 저장 큐 중 문 = \'held\' · 표 둘 · 그사이 메타 행 길을 불러도 메타 행 그대로', show(rc));
    ok(!!(rc.A && rc.R) && rc.A.pendEnd === 0 && same(rc.A.post, rc.R.v), '★ⓒ 큐가 빈 틱에 한 덩이로 나갔고(표 0) → SIGKILL → 바꾼 뒤 값', show(rc));
    console.log('\n③ 미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다)');
    const b1 = await run('b1', 'a', BAITS[0]);
    ok(!!(b1.A && b1.R) && !same(b1.A.post, b1.R.v), '미끼 B1 ' + BAITS[0][0] + ' ⇒ ⓐ 빨강(바꾼 자리 villages.js `_t1775Flush` 한 곳)', show(b1));
    const b2 = await run('b2', 'c', BAITS[1]);
    ok(!!(b2.A) && b2.A.mHold !== b2.A.m0, '미끼 B2 ' + BAITS[1][0] + ' ⇒ ⓒ 빨강(바꾼 자리 villages.js `_t728SaveMeta` 머리 한 곳)', show(b2));
  }
  if (DEP) {   // 덧붙임 — 재기만(판정 아님 · 러너 기본 판엔 안 돈다)
    console.log('\n④ 덧붙임 — 플레이어 곳간 넣기 뒤 마감 전 SIGKILL(재기만)');
    for (const [tag, ex] of [['p', {}], ['p0', { T983_GRANARY_SAVE: '0' }]]) {
      Object.assign(process.env, ex); const r = await run(tag, 'p'); for (const k of Object.keys(ex)) delete process.env[k];
      console.log(`    ${tag}${ex.T983_GRANARY_SAVE ? '(T983 끔)' : '(기본)'}: 넣기 ${r.A && r.A.ok} · T983 ${r.A && r.A.t983} · 가방 wood ${r.A && J(r.A.inv)} · 곳간 wood 앞 ${r.A && r.A.pre.wood} → 넣은 뒤 ${r.A && r.A.post.wood} → 되살림 ${r.R && r.R.v.wood}`);
    }
  }
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  console.log(`\n=== T1775: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
