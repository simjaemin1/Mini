// @harness-only
// (@regress 없음 — 계측 훅 · 러너 밖 · T1696 판정 0 · 제품 무접촉 · 세계에 아무것도 안 쓴다 — 단 `world.onCast` 읽기 훅을 꽂는다: econ 이 "관찰기가 줄 때만" 부르는 칸(sim/economy-sim.js 대장장이 주조 줄))
// === scripts/t1696-bronze-observe.cjs — 청동 사슬 고리마다 계측: 원석 → 제련 → 구리 · 주석 → 주조(청동 근접검) ==========
//   랩: `T1696_OUT=<파일> node -r ./scripts/t1696-bronze-observe.cjs scripts/t17-metrics.js 800 1020`
//   날마다(마을 51 합): 원석 · 구리 · 주석 곳간 · 광부 · 대장장이 · 석공 수 · 그날 부은 청동(onCast amt × bronzeness) · 구리만 부은 것(bronzeness 0) ·
//     대장장이가 있는 마을-날의 "청동을 안 부은 까닭"(그날 아침 상태로 주조 문을 그대로 셈 — 아래 why()) · 캐러밴에 실린 원석 · 구리 · 주석(받은 마을).
//   날 100마다 마을별 칸(원석 · 구리 · 주석 · 땅 주석 · 땅 구리 · 광부 · 대장장이 · 누적 청동 · 석검 · 병기고 칼 · 한도).
'use strict';
const OUT = process.env.T1696_OUT;
const argv1 = process.argv[1] || '';
const MODE = /t17-metrics\.js$/.test(argv1) ? 'lab' : (/zone\.js$/.test(argv1) ? 'srv' : null);   // [T1718] 서버: 존 아이에서 `server/events` `scanDay`(econ 하루 끝)를 감싼다 — 그날 끝에 셈 · 다음 날 주조 훅 · 까닭을 건다
if (OUT && MODE) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd();
  const R2 = (x) => Math.round((+x || 0) * 100) / 100;
  let E = null, names = null, meta = { mode: MODE }, last = -1;
  const days = [], snaps = [], ship = { n: {}, amt: {}, to: {}, from: {} }, seen = new WeakSet();
  const cum = { why: {}, cast: 0, cuOnly: 0, smithDays: 0, vDays: 0 };
  // 마을별 누계(이름 → [캔 주석 원석 · 캔 구리 원석 · 제련 구리 · 제련 주석 · 청동 부음 · 순동 부음 · 대장장이 마을-날 · 광부 마을-날 · 까닭 {}])
  const per = {}; const prevSm = new Map(), prevStone = new Map();
  const shipIn = new WeakSet(), shipRet = new WeakSet();
  const SHIP_RX = /^(ore_|copper$|tin$|ore$)/;
  // [T1708] 굶어 죽음(어제 빚 > 14날 · 또는 몸 HP ≤ 0 이던 사람이 오늘 어느 마을에도 없음) · 금속 땅 마을의 값 ÷ 기준값 · 원석 포만 배수
  let prevFd = new Map(); ship.log = [];
  const satOf = (r) => Math.max(0, Math.min(1, (r - 0.04) / 0.21));
  const med = (a) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[(b.length - 1) >> 1]; };
  let today = null;
  const LEDGER = MODE === 'srv' || process.env.T1731_LEDGER === '1';   // [T1731] 마을 장부
  const ledger = {}, npcHome = new WeakMap(), seenRow = new WeakSet(), tlog = [], minedToday = new Map(); let npcInit = false;
  const jobOf = (v, j) => { let n = 0; for (const p of (v.npcs || [])) if (p && p.currentJob === j) n++; return n; };
  // 주조 문(sim/economy-sim.js 대장장이 갈래 · 끔 기본 손잡이 그대로) — 그날 아침 상태로:
  //   _melt = _alloyMelt(v)(구리 없으면 null) · 청동 = _melt.bronzeness > 0 ·
  //   swordStock = weapon × _swordFrac(석검 · 청동검 · 근접검 전부) · cap = secF > 0.45 ? N × 0.72 × 0.45 : max(2, 전사 × 1.2)
  const why = (v) => {
    const st = v.storage || {};
    const melt = E._alloyMelt(v);
    if (!melt) return { k: ((st.ore_copper || 0) + (st.ore || 0)) >= 0.5 ? '구리 없음(구리 원석은 있음 · 제련 전)' : '구리 없음(구리 원석도 없음)' };
    if (!(melt.bronzeness > 0)) return { k: '주석 없음(구리만 · 순동 배합)', melt };
    const secF = E._foodSecF(v), N = (v.npcs || []).length;
    const swordStock = (st.weapon || 0) * (v._swordFrac != null ? v._swordFrac : 0.5);
    const cap = secF > 0.45 ? N * 0.72 * 0.45 : Math.max(2, ((v.counts && v.counts.warrior) || 0) * 1.2);
    if (swordStock >= cap) return { k: secF > 0.45 ? '병기고 청동 몫 참(칼 곳간 ≥ N×0.72×0.45 · 석검 포함)' : '굶는 마을 칼 한도 참(칼 ≥ max(2, 전사×1.2))', melt, swordStock, cap };
    return { k: '문은 열림(제련에 하루 · 그 밖)', melt, swordStock, cap };
  };
  const preTick = (world) => {
    const V = (world.villages || []).filter((v) => v && !v._xz);
    if (!names) {
      names = V.map((v) => v.name);
      meta.landTin = V.map((v) => R2(v.land && v.land.tin)); meta.landCopper = V.map((v) => R2(v.land && v.land.copper));
      meta.landOre = V.map((v) => (v.land && (v.land.ore || v.land.oreRich || v.land.mine)) || 0);
      meta.coord = V.map((v) => v.coord ? [Math.round(v.coord.x), Math.round(v.coord.y)] : null);
      try { meta.oreMix = V.map((v) => { const m = E.oreMixOf ? E.oreMixOf(v) : null; return m ? Object.fromEntries(Object.entries(m).map(([k, q]) => [k, R2(q)])) : null; }); } catch (e) { meta.oreMixErr = String(e).slice(0, 120); }
      try { meta.dist = V.map((a) => V.map((b) => a === b ? 0 : Math.round(E.villageDist(a, b)))); } catch (e) {}
    }
    today = { cast: new Map(), why: new Map() };
    world.onCast = (v, melt, amt) => { const r = today.cast.get(v) || { bz: 0, cu: 0 }; if (melt && melt.bronzeness > 0) r.bz += amt * melt.bronzeness; else r.cu += amt; today.cast.set(v, r); };
    for (const v of V) { if (!v._world) meta.noWorld = (meta.noWorld || 0) + 1; if (jobOf(v, "smith") > 0) today.why.set(v, why(v)); }
  };
  const postTick = (world) => {
    const d = world.day | 0; if (d === last) return; last = d;
    const V = (world.villages || []).filter((v) => v && !v._xz);
    let ore = 0, cu = 0, tin = 0, miner = 0, smith = 0, mason = 0, bz = 0, cuOnly = 0, bzV = 0;
    let mTin = 0, mCu = 0, sCu = 0, sTin = 0, stoneSw = 0, oTin = 0, oCu = 0, bTool = 0, charc = 0;
    const w = {};
    for (const v of V) {
      const s = v.storage || {}; ore += s.ore || 0; cu += s.copper || 0; tin += s.tin || 0;
      oTin += s.ore_tin || 0; oCu += s.ore_copper || 0; bTool += s.bronze_tool || 0; charc += s.charcoal || 0;
      for (const k in s) if (/^ore_/.test(k)) ore += s[k] || 0;
      const P = per[v.name] || (per[v.name] = { mTin: 0, mCu: 0, sCu: 0, sTin: 0, bz: 0, cu: 0, smD: 0, miD: 0, why: {} });
      const dp = v.dailyProductionBuf || {}; const a = +dp.ore_tin || 0, b = +dp.ore_copper || 0; mTin += a; mCu += b; P.mTin += a; P.mCu += b;
      const fl = v._t1188Smelt || {}, pr = prevSm.get(v) || { copper: 0, tin: 0 };
      const dc = Math.max(0, (fl.copper || 0) - pr.copper), dt = Math.max(0, (fl.tin || 0) - pr.tin);
      prevSm.set(v, { copper: fl.copper || 0, tin: fl.tin || 0 }); sCu += dc; sTin += dt; P.sCu += dc; P.sTin += dt;
      const st0 = prevStone.get(v) || 0, st1 = v._stoneWeaponMade || 0; stoneSw += Math.max(0, st1 - st0); prevStone.set(v, st1);
      const sm = jobOf(v, 'smith'); smith += sm; const mi = jobOf(v, 'miner'); miner += mi; mason += jobOf(v, 'mason');
      if (sm) P.smD++; if (mi) P.miD++;
      const c = today && today.cast.get(v);
      if (c) { bz += c.bz; cuOnly += c.cu; if (c.bz > 0) bzV++; P.bz += c.bz; P.cu += c.cu; }
      cum.vDays++;
      let k;
      if (!sm) k = '대장장이 없음';
      else { cum.smithDays++; if (c && c.bz > 0) k = '청동 부음'; else k = ((today && today.why.get(v)) || { k: '(아침에 대장장이 없음)' }).k; }
      w[k] = (w[k] || 0) + 1; P.why[k] = (P.why[k] || 0) + 1;
    }
    for (const k in w) cum.why[k] = (cum.why[k] || 0) + w[k];
    cum.cast += bz; cum.cuOnly += cuOnly;
    // 캐러밴 — 가는 짐(바구니 · giveRes · giveRes2)은 떠난 것 한 번 · 오는 짐(되사 온 바구니 `_retBasket` · `retBasket`)은 생긴 때 한 번
    const nm = (x) => (x && typeof x === 'object') ? x.name : (typeof x === 'number' ? (V[x] && V[x].name) : x);
    const note = (res, amt, to, fr) => {
      const k = String(res || '').replace(/:.*/, ''); if (!SHIP_RX.test(k) || !(amt > 0)) return;
      ship.n[k] = (ship.n[k] || 0) + 1; ship.amt[k] = (ship.amt[k] || 0) + amt;
      ship.log.push([d, k, R2(amt), to || null, fr || null]);
      if (to) { ship.to[k] = ship.to[k] || {}; ship.to[k][to] = (ship.to[k][to] || 0) + amt; }
      if (fr) { ship.from[k] = ship.from[k] || {}; ship.from[k][fr] = (ship.from[k][fr] || 0) + amt; }
    };
    for (const c of (world.caravans || [])) {
      if (!c) continue;
      const A = nm(c.from), B = nm(c.to);
      if (!shipIn.has(c)) { shipIn.add(c);
        if (Array.isArray(c.basket) && c.basket.length) for (const it of c.basket) note(it.res, +it.amt || 0, B, A);
        else { note(c.giveRes, +c.giveAmt || 0, B, A); note(c.giveRes2, +c.giveAmt2 || 0, B, A); }
      }
      const rb = c._retBasket || c.retBasket;
      if (Array.isArray(rb) && !shipRet.has(c)) { shipRet.add(c); for (const it of rb) if (!it.back) note(it.res, +it.amt || 0, A, B); }
    }
    // [T1731] 마을 장부(서버 꼴 · 또는 T1731_LEDGER=1) — 50날 덩이 × 마을: 사람-날 · 출생(처음 본 몸) · 옮겨 옴 · 사라짐 · 굶는 사람-날 · 굶는 날 ·
    //   곳간 날치(totalFoodEquivalent ÷ 사람) 합 · 직업-날 · 캔 원석(몸 → 곳간 `mineToGranary` 를 감싸 셈 — 서버에선 원석이 `dailyProductionBuf` 를 안 거친다) ·
    //   누계 칸(_fdDeadTot · _natDeadTot · _deadTot · _emigTot) 덩이 끝 값 · 날마다 사람 · 굶어 죽음 누계 · 교역 장부 새 줄(world.tradeLog)
    if (LEDGER) {
      const b = Math.floor((d - 1) / 50);
      for (const v of V) {
        const L = ledger[v.name] || (ledger[v.name] = { blk: [], pop: [], fd: [] });
        const X = L.blk[b] || (L.blk[b] = { pd: 0, born: 0, moveIn: 0, starvePD: 0, starveD: 0, foodDaySum: 0, jobs: {}, mTin: 0, mCu: 0, mOre: {}, cum: null, cum0: null });
        const N = (v.npcs || []).length; X.pd += N; let sp = 0;
        for (const q of (v.npcs || [])) {
          if (!q) continue;
          const was = npcHome.get(q);
          if (was === undefined) { if (npcInit) X.born++; } else if (was !== v.name) X.moveIn++;
          npcHome.set(q, v.name);
          if ((q._fd || 0) > 0) sp++;
          const j = q.currentJob || '?'; X.jobs[j] = (X.jobs[j] || 0) + 1;
        }
        X.starvePD += sp; if (sp > 0) X.starveD++;
        if ((v._t724Walk | 0) > 0) X.walk = (X.walk || 0) + 1; try { if (E.mineActOn && E.mineActOn(v)) X.mineAct = (X.mineAct || 0) + 1; } catch (e) {} X.oreOut = (X.oreOut || 0) + (+v._oreOutLast || 0);   // 원석이 몸 문으로만 드는 날 · 식이 낼 몫(_oreOutLast)
        let fe = 0; try { fe = E.totalFoodEquivalent(v) / (N || 1); } catch (e) { fe = 0; } X.foodDaySum += fe;
        { const dp = v.dailyProductionBuf || {}; const P = X.prod || (X.prod = {}); for (const k in dp) { const q = +dp[k] || 0; if (q > 0) P[k] = (P[k] || 0) + q; } }   // [T1743] 그날 생산 버퍼(econ 날 끝 · 직업별 낸 양을 읽는 칸)
        const mt = minedToday.get(v); if (mt) { for (const k in mt) { X.mOre[k] = (X.mOre[k] || 0) + mt[k]; if (k === 'ore_tin') X.mTin += mt[k]; if (k === 'ore_copper') X.mCu += mt[k]; } }
        const cu = [v._fdDeadTot || 0, v._natDeadTot || 0, v._deadTot || 0, v._emigTot || 0];
        if (!X.cum0) X.cum0 = L.lastCum || [0, 0, 0, 0]; X.cum = cu; L.lastCum = cu;
        L.pop[d] = N; L.fd[d] = cu[0];
      }
      npcInit = true; minedToday.clear();
      const TL = world.tradeLog || [];
      for (let i = TL.length - 1; i >= 0; i--) { const r = TL[i]; if (!r || typeof r !== 'object' || seenRow.has(r)) break; seenRow.add(r);
        const it = (a) => Array.isArray(a) ? a.map((x) => [x.res, R2(x.amt)]) : null;
        tlog.push([d, r.from || null, r.to || null, r.sent ? r.sent.res : null, r.sent ? R2(r.sent.amt) : 0, r.sent ? R2(r.sent.pAtFrom) : 0, it(r.basket), it(r.retBasket), r.bought ? [r.bought.res, R2(r.bought.amt)] : null, r.raided ? 1 : 0, r.abandoned ? 1 : 0, r.note || null]); }
    }
    // [T1708] 굶어 죽음 · 값
    let starve = 0; const nowFd = new Map(), alive = new Set();
    for (const v of V) for (const q of (v.npcs || [])) { alive.add(q); nowFd.set(q, ((q._fd || 0) > 14 || (q._mhp != null && q._mhp <= 0)) ? 1 : 0); }
    for (const [q, f] of prevFd) if (f && !alive.has(q)) starve++;
    prevFd = nowFd;
    const B = world.priceBase || {};
    const sT = [], sC = [], pr = { ore_tin: [], ore_copper: [], copper: [], tin: [] };
    V.forEach((v, i) => { const m = (meta.oreMix && meta.oreMix[i]) || {}; if (!((m.tin || 0) > 0 || (m.copper || 0) > 0)) return;
      const t = typeof world.priceFn === 'function' ? world.priceFn(v) : null; if (!t) return;
      for (const k in pr) if (B[k] > 0 && t[k] > 0) pr[k].push(t[k] / B[k]);
      if (jobOf(v, 'miner') > 0) { if ((m.tin || 0) > 0 && B.ore_tin > 0) sT.push(satOf((t.ore_tin || 0) / B.ore_tin)); if ((m.copper || 0) > 0 && B.ore_copper > 0) sC.push(satOf((t.ore_copper || 0) / B.ore_copper)); } });
    const avg = (a) => a.length ? R2(a.reduce((x, y) => x + y, 0) / a.length * 100) / 100 : null;
    const xtra = [starve, sT.length ? R2(med(sT)) : null, sC.length ? R2(med(sC)) : null, sT.length, sT.filter((x) => x < 0.05).length, avg(pr.ore_tin), avg(pr.ore_copper), avg(pr.copper), avg(pr.tin)];
    days.push([d, R2(ore), R2(cu), R2(tin), miner, smith, mason, R2(bz), R2(cuOnly), bzV, w, R2(mTin), R2(mCu), R2(sCu), R2(sTin), R2(stoneSw), R2(oTin), R2(oCu), R2(bTool), R2(charc), ...xtra]);
    if (MODE === 'srv' && d % 50 === 0) { try { fs.writeFileSync(OUT, JSON.stringify({ meta, names, days, snaps, ship, cum, per, ledger, tlog })); } catch (e) {} }   // [T1718] 서버 아이는 신호로 끝날 수 있어 50날마다 중간 저장
    if (d % 100 === 0) snaps.push([d, V.map((v) => { const s = v.storage || {}; const y = why(v);
      return [R2(s.ore), R2(s.copper), R2(s.tin), jobOf(v, 'miner'), jobOf(v, 'smith'), jobOf(v, 'mason'), R2(v._bronzeWeaponMade), R2(v._stoneWeaponMade), R2(y.swordStock), R2(y.cap), y.k, (v.npcs || []).length, R2(E._foodSecF(v))]; })]);
  };
  if (MODE === 'srv') {
    E = require(path.join(ROOT, 'sim', 'economy-sim'));
    const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
    if (typeof E.mineToGranary === 'function' && !E.__t1731mine) { const m0 = E.mineToGranary; E.__t1731mine = 1;   // [T1731] 서버 원석은 몸 → 곳간 이 문 하나로 든다(sim/economy-sim.js mineToGranary)
      E.mineToGranary = function (v, units, mineral) { const g = m0.apply(this, arguments); try { if (g > 0 && v) { const k = E.T1188_ORE_SPLIT && E.OreGoods ? (E.OreGoods.idOf(mineral) || String(mineral)) : 'ore'; const o = minedToday.get(v) || {}; o[k] = (o[k] || 0) + g; minedToday.set(v, o); } } catch (e) {} return g; }; }
    Ev.createLedger = function () {
      const L = mk.apply(this, arguments), sd = L.scanDay;
      L.scanDay = function (world, day) {
        try { if (names) postTick(world); preTick(world); } catch (e) { meta.srvErr = String(e && e.stack || e).slice(0, 300); }
        try { const VM = require(path.join(ROOT, 'server', 'villages')); const pr = VM.tickPerf && VM.tickPerf().probe; const t = pr && pr.t724;   // [T1737] 광부 몸 문 셈(서버 `_t724P()` 누계 · 계측 칸 그대로)
          if (t) { const o = { d: world.day | 0 }; for (const k in t) if (typeof t[k] === 'number') o[k] = +(+t[k]).toFixed(3); o.vsN = t.vs ? Object.keys(t.vs).length : 0; if (VM.t1743Stat) o.t1743 = VM.t1743Stat(); o.oreCold = pr.oreCold; (meta.t724 || (meta.t724 = [])).push(o); if (t.dv && t.dv.length) meta.t724dv = t.dv.slice(0, 60); if (t.vs) meta.t724vs = t.vs; } else (meta.t724 || (meta.t724 = [])).push({ d: world.day | 0, none: 'no-probe' }); } catch (e) { meta.t724Err = String(e && e.message || e).slice(0, 200); }
        return sd.apply(this, arguments);
      };
      return L;
    };
  }
  const V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js'), _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    const r = _p(m, filename);
    if (filename === V2F && typeof m.exports.tickWorldV2 === 'function' && !m.exports.__t1696obs) {
      E = require(path.join(ROOT, 'sim', 'economy-sim'));
      const t0 = m.exports.tickWorldV2; m.exports.__t1696obs = 1;
      m.exports.tickWorldV2 = function (w) { try { preTick(w); } catch (e) { meta.preErr = String(e && e.stack || e).slice(0, 300); } const x = t0.apply(this, arguments); try { postTick(w); } catch (e) { meta.postErr = String(e && e.stack || e).slice(0, 300); } return x; };
    }
    return r;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ meta, names, days, snaps, ship, cum, per, ledger, tlog, cols: ['날', '원석 곳간(전부)', '구리 곳간', '주석 곳간', '광부', '대장장이', '석공', '청동 부음', '순동 부음', '청동 부은 마을', '까닭', '캔 주석 원석', '캔 구리 원석', '제련 구리', '제련 주석', '석검', '주석 원석 곳간', '구리 원석 곳간', '청동 도구 곳간', '숯 곳간', '굶어 죽음', '주석 원석 배수 가운데(주석 땅 · 광부 있는 마을)', '구리 원석 배수 가운데', '주석 땅 광부 마을 수', '그 가운데 배수 0.05 밑', '값÷기준 주석 원석(금속 땅 마을 평균)', '구리 원석', '구리', '주석'] })); } catch (e) {} });
}
