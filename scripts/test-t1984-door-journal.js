#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1984-door-journal.js — 문 하나가 곳간에 한 일을 적고 다시 밟는다(T1984 · 곳간 거래 일지 첫 걸음 · 2026-12-09) ===========
//
// ★왜: 플레이어 곳간 문(팔기 · 사기 · 납품 · 위세품 팔기)마다 원자 모드에선 온 세계 원자 저장(1.3 ~ 1.6초 · 존 모두가 멈춤 · T1979)이 돈다.
//   고침 후보 B(곳간 거래 일지) = 문은 그 마을 곳간의 "넣고 빼기 차례"만 작게 적고, 다시 뜰 때 마지막 원자 행 위에 그 차례를 다시 밟는다.
//   이 카드는 그 바탕만 — `server/granary-lots.js` 의 `journalBegin` · `journalEnd` · `journalReplay`(제품 길은 아직 안 부른다).
// 지키는 것:
//   ① 글자 — 세 함수가 내보내지고 · 제품 파일(server/*.js)에서 부르는 곳 0 · 평소 순간 함수(`_kNow` · `_nowFrac`)는 다시 밟는 순간이 null 이면 종전 식
//   ② [상황 · 자명 통과 금지] 진짜 존 문 넷(거래소 팔기 · 사기 · 게시판 납품 · 위세품 팔기)이 다 돌고(ok) 일지에 로트 차례가 1 줄 이상
//   ③ ㉠ 문 들머리 사본(곳간 값 · 국고 · 로트 장부 · 빚)에 그 일지를 다시 밟으면 = 문 뒤 실제(바이트 같음) — 문 넷 다
//   ③′ 곳간 시계를 닷새 옮긴 뒤 밟아도 같다(다시 밟기는 적은 순간만 읽는다 · 벽시계 · 난수 0)
//   ④ ㉡ 문 셋을 이어서 한 뒤, 첫 들머리 사본에 일지 셋을 차례로 밟아도 = 실제
//   ⑤ ㉢ 들머리가 달라진 사본(그 사이 NPC 가 그 칸에 넣음 / 그 칸에서 먹음)에 밟으면 — 재고 합 · 음수 · 로트 줄 차를 값으로 적는다(단언 아님 · 보고 ③ 읽음의 답)
//      단언은 둘: 넣은 사본의 재고 = 실제 + NPC 몫(차만큼 얹힘) · 빠듯한 사본(NPC 가 들머리 재고 − 뺀 몫 절반을 먹음)은 음수 · 빚 = 모자란 몫으로 드러난다
//   ⑥ 미끼(일지에서 로트 차례 한 줄을 뺌 · 바꾼 자리 = 일지 사본만): ③ 이 빨강이어야 한다(다시 밟기가 그 줄을 실제로 쓴다)
//   ⑦ 되돌린 문(교환 실패 · tx) 일지는 `bad` 표지 — 다시 밟기가 거절(옛 길)
// 실행: node scripts/test-t1984-door-journal.js
'use strict';
if (require.main === module && process.env.T1984_SUB !== 'zone') require('./lib-port').noCentral();
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SV = (p) => path.join(ROOT, 'server', p);

if (process.env.T1984_SUB === 'zone') {
  const TMP = require('./lib-tmp').dir('t1984') + `/z-${process.pid}.db`;
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '0', DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const out = { errs: [], doors: {}, chain: null, div: {}, bait: null, tx: null };
  const done = () => { _log(JSON.stringify(out)); process.exit(0); };
  try {
    const Zone = require(SV('zone.js'));
    const H = Zone.__testBind();
    const econV2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
    const Events = require(SV('events.js'));
    const V = H.SimVillages, GL = H.GL;
    out.gl = !!GL;
    if (!GL) done();
    const world = econV2.createWorldV2({ seed: 7, villageCount: 5, picker: 'rational', infoRange: 5000, raidPer100: 0.005 });
    for (let d = 0; d < 200; d++) econV2.tickWorldV2(world);
    const L = Events.createLedger({ econV2, vidOf: (v, i) => i, depositMap: V.playerVillageDepositMap() });
    L.prime(world);
    const P = V.__labProbe._memberProbe;
    const vils = world.villages.map((e, i) => ({ name: `랩마을${i}`, ccx: 100 + i * 40, ccy: 100, dbId: i, econ: e }));
    P.setup(L, vils, econV2);
    V.__labProbe._distProbe.setup(null, null, null, require(path.join(ROOT, 'sim', 'economy-sim')));
    H.__e2eFreezeZoneDay(true);
    for (const v of vils) GL.attach(v.econ, null, null);
    const VID = 0, VIL = vils[VID], E = VIL.econ, AT = P.anchorPx(VIL);
    E.founder = 'anon_t1984_chief';
    const today = H.zoneGameDay();
    let nP = 0;
    const mkP = () => {
      const p = { pid: `p_t1984_${++nP}`, playerId: `anon_t1984_${nP}`, name: '일지', persistent: false, x: AT.x, y: AT.y, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100,
        inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: false, vx: 0, vy: 0, notes: [] };
      p.ws = { readyState: 1, send: (s) => { try { const o = JSON.parse(s); if (o.type === 'notice') p.notes.push(o.text); } catch (e) {} } };
      H.players.set(p.pid, p);
      return p;
    };
    const give = (p, item, n, back) => {
      p.inventory[item] = (p.inventory[item] || 0) + n;
      if (H.Lots.isLot(item)) H.Lots.moveIn(p, item, [{ d: today - (back || 1), n, e: 0, t: today }], today, 0, 'carry');
    };
    // 곳간 상태 — 바이트로 견줄 꼴(곳간 값은 접근자를 거쳐 읽힌다 · 로트 장부는 전 칸 · 빚 · 저장 줄)
    const snap = (e) => ({ s: JSON.stringify(e.storage), t: JSON.stringify(e.treasury || null), L: JSON.stringify(GL.ledger(e)), dump: JSON.stringify(GL.dump(e)) });
    const same = (a, b) => a.s === b.s && a.t === b.t && a.L === b.L && a.dump === b.dump;
    const why = (a, b) => ['s', 't', 'L', 'dump'].filter((k) => a[k] !== b[k]).join(',');
    // 들머리 사본 — 곳간 값 · 국고 · 장부(빚째)를 새 econ 꼴에 붙인다(다시 뜬 세계의 마지막 원자 행과 같은 뜻)
    const cloneAt = (e) => {
      const c = { storage: {}, treasury: e.treasury == null ? e.treasury : JSON.parse(JSON.stringify(e.treasury)) };
      if (e._t1438GranF != null) c._t1438GranF = e._t1438GranF;
      for (const k of Object.keys(e.storage)) c.storage[k] = e.storage[k];
      const d = GL.dump(e) || {};
      GL.attach(c, { L: JSON.parse(JSON.stringify(GL.ledger(e) || {})), D: d.D || {} }, 0);
      return c;
    };
    const lotsOf = (e) => { const o = {}; for (const [res, recs] of Object.entries(GL.ledger(e) || {})) o[res] = recs.map((r) => [r.k, +r.u.toFixed(6), r.it || null]); return o; };
    const lotRes = (J) => { const s = new Set(); for (const op of J.ops) s.add(op.res); return [...s]; };

    // 곳간을 넉넉히(문이 칸을 비우지 않게) — 같은 값을 두 번 쓰면 장부가 그 순간 새 로트 하나
    for (const r of ['food', 'wood', 'meat_game', 'fish']) if (E.storage[r] != null) E.storage[r] = (+E.storage[r] || 0) + 300;
    const board = () => { try { const b = V.villageBoard(VID, AT.x, AT.y); return b && b.ok ? (b.rows || b.requests || b.board || []) : []; } catch (e) { return []; } };

    const KEEP = {};
    // 문이 곳간 · 국고 밖에서 바꾸는 econ 칸(설계 한 장의 "옛 길 / 잃어도 되는 칸" 표 바탕 · 단언 아님)
    const keysOf = (e) => { const o = {}; for (const k of Object.keys(e)) { if (k === 'storage' || k === 'treasury' || k === '_world' || k === 'npcs') continue; const x = e[k]; if (typeof x === 'function') continue; try { o[k] = JSON.stringify(x); } catch (er) { o[k] = '?'; } } return o; };
    const runDoor = (name, fn) => {
      const k0 = keysOf(E);
      const pre = snap(E), c0 = cloneAt(E), cBait = cloneAt(E), cPut = cloneAt(E), cEat = cloneAt(E), cTight = cloneAt(E), cClock = cloneAt(E);
      GL.journalBegin(E);
      let r = null; try { r = fn(); } catch (e) { out.errs.push(name + ':' + String(e && e.stack || e).slice(0, 300)); }
      const J = GL.journalEnd();
      const post = snap(E);
      const rep = GL.journalReplay(c0, J), got = snap(c0);
      const o = { r, ops: J.ops.map((op) => op.o + ':' + op.res + ':' + (+op.du || 0).toFixed(4)), s: Object.keys(J.s), t: Object.keys(J.t), bad: J.bad, changed: pre.s !== post.s || pre.L !== post.L || pre.t !== post.t,
        rep, same: same(got, post), why: why(got, post) };
      // ㉢ 들머리가 달라진 사본 — 일지가 만진 로트 칸 첫 것에 NPC 가 넣음(+5) / 먹음(−5 · 오래된 것부터)
      const res = lotRes(J)[0];
      if (res) {
        const n = 5, baseS = JSON.parse(post.s);
        cPut.storage[res] = (+cPut.storage[res] || 0) + n;
        const rp = GL.journalReplay(cPut, J);
        cEat.storage[res] = (+cEat.storage[res] || 0) - n;
        const re = GL.journalReplay(cEat, J);
        const linesDiff = (c) => { const a = lotsOf(c)[res] || [], b = (JSON.parse(post.L)[res] || []).map((r) => [r.k, +r.u.toFixed(6), r.it || null]);
          const ka = new Map(), kb = new Map(); for (const x of a) ka.set(x[0] + '|' + x[2], (ka.get(x[0] + '|' + x[2]) || 0) + x[1]); for (const x of b) kb.set(x[0] + '|' + x[2], (kb.get(x[0] + '|' + x[2]) || 0) + x[1]);
          let lines = 0, du = 0; for (const k of new Set([...ka.keys(), ...kb.keys()])) { const d = (ka.get(k) || 0) - (kb.get(k) || 0); if (Math.abs(d) > 1e-6) { lines++; du += Math.abs(d); } } return { lines, du: +du.toFixed(6), recs: a.length, recsReal: b.length }; };
        // 빠듯한 사본 — 문이 그 칸에서 뺀 몫이 있으면, 그 사이 NPC 가 "들머리 재고 − 뺀 몫의 절반"을 먹은 사본(내줄 몫이 모자람)
        const outU = J.ops.filter((op) => op.o === 'o' && op.res === res).reduce((a, op) => a + op.du, 0);
        if (outU > 0) {
          const s0 = +cTight.storage[res] || 0, eatN = +(s0 - outU / 2).toFixed(6);
          cTight.storage[res] = s0 - eatN;
          const rt = GL.journalReplay(cTight, J);
          o.tight = { res, outU: +outU.toFixed(6), eat: eatN, ok: rt.ok, stock: +(+cTight.storage[res]).toFixed(6), neg: rt.neg, debt: rt.debt, led: +((GL.ledger(cTight)[res] || []).reduce((a, r) => a + r.u, 0)).toFixed(6) };
        }
        o.div = { res, n,
          put: { ok: rp.ok, why: rp.why, stock: +(+cPut.storage[res]).toFixed(6), real: +(+baseS[res]).toFixed(6), neg: rp.neg, debt: rp.debt, lines: linesDiff(cPut) },
          eat: { ok: re.ok, why: re.why, stock: +(+cEat.storage[res]).toFixed(6), real: +(+baseS[res]).toFixed(6), neg: re.neg, debt: re.debt, lines: linesDiff(cEat) } };
      }
      // 미끼 — 로트 차례 한 줄을 뺀 일지 사본(바꾼 자리 = 일지 사본만)
      if (J.ops.length) { const JB = Object.assign({}, J, { ops: J.ops.slice(1) }); GL.journalReplay(cBait, JB); o.baitSame = same(snap(cBait), post); o.baitWhy = why(snap(cBait), post); }
      { const k1 = keysOf(E); o.otherKeys = [...new Set([...Object.keys(k0), ...Object.keys(k1)])].filter((k) => k0[k] !== k1[k]); }
      out.doors[name] = o; KEEP[name] = { J, post, cClock };
      return J;
    };

    // ── 문 1 팔기: 곡식을 내고 나무를 받는다(곡식 칸 넣음 · 넘겨받은 레코드) ──
    const pA = mkP(); give(pA, 'food', 40, 3);
    runDoor('sell', () => { H.tryVillageTradeExec(pA, VID, 'food', 'wood', 20, 0, 'food'); return pA.notes.slice(-1)[0] || ''; });
    // ── 문 2 사기: 나무를 내고 곡식을 받는다(곡식 칸 뺌 · 오래된 것부터) ──
    const pB = mkP(); give(pB, 'wood', 60, 1);
    runDoor('buy', () => { H.tryVillageTradeExec(pB, VID, 'wood', 'food', 30, 0, 'food'); return pB.notes.slice(-1)[0] || ''; });
    // ── ㉡ 이어 밟기: 문 셋(팔기 · 사기 · 팔기)을 이어서 하고 첫 들머리 사본에 차례로 ──
    {
      const c = cloneAt(E), Js = [];
      const q = mkP(); give(q, 'food', 60, 2); give(q, 'wood', 60, 1);
      for (const [g, t, n] of [['food', 'wood', 21], ['wood', 'food', 31], ['food', 'wood', 22]]) { GL.journalBegin(E); try { H.tryVillageTradeExec(q, VID, g, t, n, 0, 'food'); } catch (e) { out.errs.push('chain:' + e.message); } Js.push(GL.journalEnd()); }
      const post = snap(E); const reps = Js.map((J) => GL.journalReplay(c, J));
      out.chain = { n: Js.length, ops: Js.map((J) => J.ops.length), oks: reps.map((r) => r.ok), same: same(snap(c), post), why: why(snap(c), post), notes: q.notes.slice(-3) };
    }
    // ── 문 3 납품: 그 마을에 의뢰 하나를 세우고(곳간이 모자란 재화 · 장부 `scanDay` — T1979 덧 하네스 그 꼴) 그 품목을 낸다 ──
    {
      const DEP = new Set(Object.values(V.playerVillageDepositMap() || {}));
      let req = null;
      for (const [r, e] of Object.entries(E._consEMA || {})) {
        if (r.charCodeAt(0) === 95 || !(e > 0.3) || !DEP.has(r)) continue;
        const d = L.detOf(VID, r); if (d && d.short) continue;
        const keep = E.storage[r];
        E.storage[r] = e * L.cfg.SHORT_DAYS * 0.1; L.scanDay(world, world.day + 1, {});
        const q = L.board(VID).find((x) => x.item === r);
        if (q && q.remain >= 2) { req = q; break; }
        E.storage[r] = keep;
      }
      out.req = req && { item: req.item, qty: req.qty, remain: req.remain };
      if (req) {
        const it = (L.deliverable.items.get(req.item) || [req.item])[0], n = Math.min(3, req.remain | 0);
        const pC = mkP(); give(pC, it, n + 2, 1); out.deliverItem = it;
        runDoor('deliver', () => {
          //   랩 마을엔 세계(`state.world`)가 없어 문 끝의 게시판 다시 보내기(`villageBoard` → `_newsRows`)가 던진다 — 곳간 · 사람 저장 줄은 그 앞에서 다 돈다(그 오류만 따로 적는다)
          try { H.tryVillageDeliver(pC, VID, req.item, n); } catch (e) { if (/_newsRows|villageBoard/.test(String(e && e.stack))) out.boardThrow = (out.boardThrow | 0) + 1; else throw e; }
          return pC.notes.slice(-1)[0] || ''; });
      } else out.doors.deliver = { skip: '의뢰를 못 세움' };
    }
    // ── 문 4 위세품 팔기: 존 문 감싸개(`_t732DoorBegin` · `_t732DoorEnd` — doSellIronRelic 이 쓰는 그 둘) 안에서 lifeSellIronRelic 의 쓰기 두 줄 그대로
    //    (랩 마을은 `state.ready` · 값 표가 안 서서 lifeSellIronRelic 이 "마을이 돌지 않고 있습니다"로 멈춘다 — 그 함수의 쓰기는 곳간 두 줄뿐 · test-relic ⑤)
    {
      const pD = mkP();
      runDoor('relic', () => {
        const ctx = H._t732DoorBegin(pD, []);
        const pay = { food: 12.5 };
        for (const r in pay) E.storage[r] = Math.max(0, (E.storage[r] || 0) - pay[r]);   // lifeSellIronRelic ③ 쓰기 그 줄
        E.storage.iron_relic = (E.storage.iron_relic || 0) + 1;                            // 그 둘째 줄
        try { for (const k in pay) pD.inventory[k] = +((pD.inventory[k] || 0) + pay[k]).toFixed(3); } finally { H._t732DoorEnd(ctx, pD, true, null, null); }
        return pay;
      });
    }
    // ── 다시 밟기는 벽시계를 안 읽는다: 곳간 시계를 닷새 뒤로 옮기고 팔기 · 납품 일지를 그 들머리 사본에 밟는다(맨 끝 — 시계를 되돌리지 않는다) ──
    {
      const t0 = H.Lots.nowMs(), dm = H.Lots.dayMs();
      H.Lots.setClock(() => t0 + 5 * dm, dm);
      out.clock = { moved: H.Lots.nowMs() - t0 };
      for (const k of ['sell', 'deliver']) { const K = KEEP[k]; if (!K) continue; const r = GL.journalReplay(K.cClock, K.J); out.clock[k] = { ok: r.ok, same: same(snap(K.cClock), K.post), why: why(snap(K.cClock), K.post) }; }
    }
    // ── 되돌린 문(tx) — 일지 표지 ──
    {
      GL.journalBegin(E); GL.doorBegin(); E.storage.food = (+E.storage.food || 0) - 3; GL.doorEnd(false); E.storage.food; const J = GL.journalEnd();
      const c = cloneAt(E); const rp = GL.journalReplay(c, J);
      out.tx = { bad: J.bad, ok: rp.ok, why: rp.why };
    }
  } catch (e) { out.errs.push('top:' + String(e && e.stack || e).slice(0, 400)); }
  done();
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
console.log('\n=== T1984 문 일지 — 적고 다시 밟기 ===');
const G = fs.readFileSync(SV('granary-lots.js'), 'utf8');
ok(/journalBegin, journalEnd, journalReplay,/.test(G), '① 세 함수를 내보낸다(granary-lots)');
{
  // ★[T1996] 쓰는 쪽 배선이 들어왔다 — journalBegin · journalEnd 는 villages.js 의 T1996 문(t1996Begin · _t1996Write · 끔 기본 `T1984_DOOR_JOURNAL`)에서만 · ★[T2001] journalReplay 는 부팅 얹기 `_t2001Replay` 하나
  const VS = fs.readFileSync(SV('villages.js'), 'utf8');
  const callers = fs.readdirSync(path.join(ROOT, 'server')).filter((f) => f.endsWith('.js') && f !== 'granary-lots.js' && f !== 'villages.js').filter((f) => /journal(Begin|End|Replay)\s*\(/.test(fs.readFileSync(SV(f), 'utf8')));
  const a = VS.indexOf('function t1996Begin('), b = VS.indexOf('function t983Save(');
  const at = []; { const re = /journal(Begin|End|Replay)\s*\(/g; let m; while ((m = re.exec(VS))) at.push(m.index); }
  const vLines = at;
  // ★[T2001] journalReplay 는 부팅 얹기 `_t2001Replay`(끔 기본 · _t732Boot 에서만) 안에서만
  const ra = VS.indexOf('function _t2001Replay('), rb = ra > 0 ? VS.indexOf('\n}', ra) : -1;
  const rp = []; { const re = /journalReplay\s*\(/g; let m; while ((m = re.exec(VS))) rp.push(m.index); }
  const vOk = a > 0 && b > a && at.length > 0 && at.every((i) => (i > a && i < b) || (ra > 0 && i > ra && i < rb)) && rp.length === 1 && rp[0] > ra && rp[0] < rb;   // 쓰기 = t1996Begin ~ _t1996Write 안 · 얹기 = _t2001Replay 안 하나
  ok(callers.length === 0 && vOk, '① 제품 파일에서 부르는 곳 = villages.js T1996 문 · T2001 부팅 얹기(끔 기본)뿐', (callers.join(',') || '없음') + ` · villages 줄 ${vLines.length} · 얹기 ${rp.length}`);
  ok(/function _kNow\(\) \{ return _rpK != null \? _rpK : _tickK != null \? _tickK : _now\(\); \}/.test(G) && /function _nowFrac\(\) \{ if \(_rpNf != null\) return _rpNf; return \(T789 && _tickK != null \? _tickK : _now\(\)\) \/ _day\(\); \}/.test(G),
    '① 평소 순간 함수 = 종전 식(다시 밟는 순간 null 이면 그대로)');
}
let R = null;
try { R = JSON.parse(execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T1984_SUB: 'zone' }), encoding: 'utf8', maxBuffer: 64 << 20, timeout: 600000 }).trim().split('\n').pop()); }
catch (e) { ok(false, '아이 존이 돈다', String(e && e.message || e).slice(0, 300)); }
if (R) {
  if (process.env.T1984_DUMP) console.log(JSON.stringify(R, null, 1).slice(0, 20000));
  ok(R.gl && !R.errs.length, '아이 존 — 곳간 장부 켬 · 오류 0', R.errs.join(' | ').slice(0, 400));
  const D = R.doors;
  for (const k of ['sell', 'buy', 'deliver', 'relic']) {
    const o = D[k] || {};
    ok(!o.skip && o.changed && o.ops && o.ops.length >= 1 && !(o.bad || []).length, `② ${k} — 문이 곳간을 바꿨고 일지에 로트 차례 ${o.ops ? o.ops.length : 0}줄 · 옛 길 표지 0`, (o.skip || '') + ' ' + JSON.stringify(o.r || '').slice(0, 120) + ' ops=' + (o.ops || []).join(' '));
    ok(o.rep && o.rep.ok && o.same, `③ ㉠ ${k} — 들머리 사본에 다시 밟음 = 문 뒤 실제(곳간 · 국고 · 장부 · 저장 줄 바이트)`, o.why ? '다름 ' + o.why : '');
    if (o.div) {
      const p = o.div.put, e = o.div.eat;
      ok(p.ok && Math.abs(p.stock - (p.real + o.div.n)) < 1e-9, `⑤ ㉢ ${k} 넣음 — 재고 = 실제 + NPC ${o.div.n}(${o.div.res})`, `재고 ${p.stock} · 실제 ${p.real} · 음수 ${p.neg.join(',') || 0} · 빚 ${JSON.stringify(p.debt)} · 로트 줄 차 ${p.lines.lines}(${p.lines.du})`);
      console.log(`    ㉢ ${k} 먹음 — 재고 ${e.stock} · 실제 ${e.real} · 음수 ${e.neg.join(',') || 0} · 빚 ${JSON.stringify(e.debt)} · 로트 줄 차 ${e.lines.lines}(${e.lines.du}) · 줄 ${e.lines.recs}/${e.lines.recsReal}`);
    }
    console.log(`    ${k} 곳간 · 국고 밖에서 바뀐 econ 칸: ${(o.otherKeys || []).join(' · ') || '없음'}`);
    if (o.tight) ok(o.tight.ok && o.tight.neg.includes(o.tight.res) && Math.abs((o.tight.debt[o.tight.res] || 0) - o.tight.outU / 2) < 1e-5,
      `⑤ ㉢ ${k} 빠듯 — 내줄 몫이 모자란 사본에 밟으면 음수 · 빚 = 모자란 몫(옛 길로 떨어질 문턱의 바탕)`, `뺀 몫 ${o.tight.outU} · NPC 먹음 ${o.tight.eat} ⇒ 재고 ${o.tight.stock} · 음수 ${o.tight.neg.join(',') || 0} · 빚 ${JSON.stringify(o.tight.debt)} · 장부 합 ${o.tight.led}`);
    ok(o.baitSame === false, `⑥ 미끼 ${k} — 일지에서 차례 한 줄을 뺌 ⇒ ③ 빨강(바꾼 자리 = 일지 사본만)`, o.baitWhy ? '다름 ' + o.baitWhy : '');
  }
  ok(R.clock && R.clock.moved > 0 && ['sell', 'deliver'].every((k) => R.clock[k] && R.clock[k].ok && R.clock[k].same), '③′ 곳간 시계를 닷새 옮긴 뒤 밟아도 = 실제(다시 밟기는 적은 순간만 읽는다 · 벽시계 0)', JSON.stringify(R.clock));
  const C = R.chain || {};
  ok(C.n === 3 && C.ops.every((n) => n >= 1) && C.oks.every(Boolean) && C.same, '④ ㉡ 문 셋을 이어 밟음 = 실제', JSON.stringify({ ops: C.ops, why: C.why }));
  ok(R.tx && R.tx.bad.includes('tx') && !R.tx.ok, '⑦ 되돌린 문 — 일지 표지 tx · 다시 밟기 거절(옛 길)', JSON.stringify(R.tx));
}
console.log(`\n=== T1984: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
