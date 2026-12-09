#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1979-req-qty.js — 받은 만큼으로 닫은 의뢰 양이 DB 에도 적힌다(T1979 덧 · T1965 회부 1 · 2026-12-09) ===================
//
// ★왜: 장부 `revalidate`(server/events.js)는 마을이 약속한 갚음을 더는 못 줄 때, 이미 일부를 받은 의뢰를 "받은 만큼으로" 닫는다(`req.qty = req.filled`).
//   종전엔 그 양이 메모리에만 있었다 — 그날 안에 서버가 죽었다 뜨면 DB 의 옛 양(qty)으로 의뢰가 다시 열렸다(T1965 회부 1).
//   고침(늘 켬 · 세계 값 무변): 장부가 호스트 훅에 새 갈래 'qty' 를 알리고, 호스트(villages.js onRequest)는 'open' 처럼 그 행을 덮어 쓴다.
// 지키는 것:
//   ① 글자 — 장부가 'qty' 를 알리는 줄 한 곳 · 호스트가 'open' · 'qty' 를 같은 upsert 로 받는 줄 한 곳(아래 ③ 의 호스트 흉내가 이 줄과 같은 뜻)
//   ② [상황 · 자명 통과 금지] 잔여 2 이상 의뢰가 서고 1 을 납품(낸 몫 DB 에 1) → 갚을 것을 비우면 revalidate 가 받은 만큼으로 닫는다(qty = 1)
//   ③ ★★ DB 의뢰 행 = (qty 1 · filled 1) · 새 장부(= 다시 뜬 서버)가 그 행을 되돌리면 다시 열리지 않는다(loadRequest 거짓 — 닫힌 양 그대로)
//   미끼(아이 프로세스가 events.js 의 그 한 줄을 뺀 사본을 싣는다): ③ 빨강 — 행이 옛 양 · 다시 열림
// 실행: node scripts/test-t1979-req-qty.js
'use strict';
if (process.env.T474_CARAVAN_WALK === undefined) process.env.T474_CARAVAN_WALK = '0';
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
const LINE = "        if (onRequest) { try { onRequest(req, 'qty'); } catch (e) {} }\n";
const HOST = "        if (kind === 'open' || kind === 'qty') state.db.upsertVillageRequest(zone, r);";
const CHILD = process.env.T1979_CHILD === '1', BAIT = process.env.T1979_BAIT === '1';
if (BAIT) { const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]events\.js$/.test(f)) return prev(m, f);
  const s = fs.readFileSync(f, 'utf8'); if (s.split(LINE).length !== 2) { console.log(JSON.stringify({ err: 'bait n' })); process.exit(3); } return m._compile(s.replace(LINE, ''), f); }; }
if (!CHILD) {
  let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
  console.log('\n=== T1979 받은 만큼으로 닫은 의뢰 양이 DB 에도 ===');
  const E = fs.readFileSync(path.join(ROOT, 'server', 'events.js'), 'utf8'), V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  ok(E.split(LINE).length === 2 && E.indexOf(LINE) > E.indexOf('function revalidate('), "① 장부 — revalidate 가 'qty' 를 알리는 줄 한 곳");
  ok(V.split(HOST).length === 2, "① 호스트 — 'open' · 'qty' 를 같은 upsert 로 받는 줄 한 곳");
  const TMP = require('./lib-tmp').dir('t1979');
  const run = (bait) => { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T1979_CHILD: '1', T1979_BAIT: bait ? '1' : '', DB_PATH: path.join(TMP, (bait ? 'b' : 'a') + '.db') }), encoding: 'utf8', timeout: 600000 });
    const m = String(r.stdout || '').trim().split('\n').pop(); try { return JSON.parse(m); } catch (e) { return { err: (r.stderr || '').slice(-300) }; } };
  const A = run(false), B = run(true);
  ok(!!A.ready && A.qty0 >= 2 && A.filled1 === 1 && A.closedQty === 1 && A.events.includes('qty'), '② [상황] 잔여 2 이상 의뢰 · 1 납품 · 갚을 것 비움 → 받은 만큼으로 닫음(qty 1)', JSON.stringify(A));
  ok(!!A.row && A.row.qty === 1 && A.row.filled === 1 && A.reopen === false, '★★③ DB 행 = qty 1 · filled 1 · 다시 뜬 장부가 다시 열지 않음(닫힌 양 그대로)', JSON.stringify(A.row) + ' reopen=' + A.reopen);
  ok(!!B.ready && !(B.row && B.row.qty === 1 && B.reopen === false), "미끼 B1 장부의 'qty' 줄을 뺌 ⇒ ③ 빨강(바꾼 자리 events.js revalidate 한 곳)", JSON.stringify(B.row) + ' reopen=' + B.reopen);
  console.log(`\n=== T1979: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
}
// ── 아이: 장부 하나 · 의뢰 · 납품 · 닫음 · DB 행 · 새 장부 되돌림 ──
const econV2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
const Events = require(path.join(ROOT, 'server', 'events'));
const Villages = require(path.join(ROOT, 'server', 'villages'));
const DB = require(path.join(ROOT, 'server', 'zone-local-db'));
const Z = 't1979';
const world = econV2.createWorldV2({ seed: 9, villageCount: 5, picker: 'rational', infoRange: 5000, raidPer100: 0.005 });
{ const _l = console.log; console.log = () => {}; try { for (let d = 0; d < 150; d++) econV2.tickWorldV2(world); } finally { console.log = _l; } }
const events = [];
//   호스트 흉내 = villages.js onRequest 와 같은 뜻(① 이 그 줄을 글자로 본다): 'open' · 'qty' = upsert · 그 밖 = delete
const onRequest = (r, kind) => { events.push(kind); if (kind === 'open' || kind === 'qty') DB.upsertVillageRequest(Z, r); else DB.deleteVillageRequest(Z, r.vid, r.item); };
const mk = () => { const L = Events.createLedger({ econV2, vidOf: (v, i) => i, depositMap: Villages.playerVillageDepositMap(), cfg: { REQ_DAYS: 8 }, onRequest }); L.prime(world); return L; };
const L = mk(); const DEP = new Set(Object.values(Villages.playerVillageDepositMap()));
let tgt = null, req = null;
outer: for (const v of world.villages) { const vid = world.villages.indexOf(v); if (!v.npcs.length) continue;
  for (const [r, e] of Object.entries(v._consEMA || {})) { if (r.charCodeAt(0) === 95 || !(e > 0.3) || !DEP.has(r)) continue;
    const d = L.detOf(vid, r); if (d && d.short) continue; if (!(+(v.storage[r] || 0) > e * L.cfg.SHORT_DAYS * L.cfg.HYST * 1.2)) continue;
    for (const r2 of DEP) if (r2 !== r) { v.storage[r2] = 100000; }
    v.storage[r] = e * L.cfg.SHORT_DAYS * 0.1; L.scanDay(world, world.day + 1, {});
    const q = L.board(vid).find((x) => x.item === r); if (q && q.qty >= 2) { tgt = { v, r, vid }; req = q; break outer; } } }
const out = { ready: !!tgt };
if (tgt) { const { v, r, vid } = tgt; out.qty0 = req.qty;
  const it = (L.deliverable.items.get(r) || [])[0]; const inv = { [it]: 1000 };
  const d = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid, inventory: inv, item: r, want: 1, deposit: Villages.playerVillageDeposit });
  //   villageDeliver(villages.js) 와 같은 영속 — 남았으면 갱신
  if (d.ok && d.req && d.req.filled < d.req.qty) DB.upsertVillageRequest(Z, d.req);
  out.filled1 = d.req ? d.req.filled : null;
  const live = L.board(vid).find((x) => x.item === r); out.rewItem = live && live.rewItem;
  for (const k of Object.keys(v.storage)) if (k !== r) v.storage[k] = 0;   // 갚을 것을 비움 → revalidate
  v.storage[r] = (+v._consEMA[r]) * L.cfg.SHORT_DAYS * 0.1;           // 부족 래치는 그대로(①철회 안 탐)
  L.scanDay(world, world.day + 2, {});
  const q2 = [...(L.board(vid) || [])].find((x) => x.item === r); out.closedQty = q2 ? q2.qty : null;
  out.row = (DB.getVillageRequests(Z) || []).find((x) => x.vid === vid && x.item === r) || null;
  if (out.row) out.row = { qty: out.row.qty, filled: out.row.filled };
  const L2 = mk(); out.reopen = out.row ? L2.loadRequest(vid, { vid, item: r, qty: out.row.qty, filled: out.row.filled, rewItem: null, rewQty: 0, day: 0 }) : null; }
out.events = [...new Set(events)];
console.log(JSON.stringify(out));
