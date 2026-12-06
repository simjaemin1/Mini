// (@regress 없음 — 계측 훅 · 러너 밖 · T1703 · 판정 0 · 제품 무접촉)
// === scripts/t1703-observe.cjs — 끔 세계에서 "믿은 값 → 닿은 값" 차를 가르는 랩 관찰기(T1695 계측기에 칸을 더한 것) ===
//   `T1703_OBS_OUT=<파일> node -r ./scripts/t1703-observe.cjs scripts/t17-metrics.js 400 1020`
//   세계에 쓰지 않는다. 값은 제품 함수(`_priceNowV2` · `_impactSellV2`)를 받는 마을의 **겉**(곳간 한 칸만 바꾼 `Object.create(v)`)에 불러 잰다.
//   캐러밴 한 대 = 한 줄(아래 COLS). 끝에 JSON { meta, cols, car, use }.
'use strict';
const OUT = process.env.T1703_OBS_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
  const R6 = (x) => +((+x || 0).toPrecision(6));
  const COLS = ['id', 'dd', 'res', 'amt', 'from', 'to', 'dist', 'tr', 'bel', 'S0', 'st0', 'pOwn', 'pOwnEnd', 'rOwnN', 'rOwnAmt', 'rAllN', 'rAllAmt', 'pROwn', 'pRAll', 'sameDayOwn',
    'kind', 'ad', 'pArr', 'stArr', 'pA0', 'pA1', 'pA2', 'inSame', 'inOther', 'nInSame', 'nInOther', 'pSale', 'pAfter', 'nSameDay', 'use30', 'inToday', 'tabLag'];
  const C = Object.fromEntries(COLS.map((k, i) => [k, i]));
  const car = [], pend = new Map(), meta = {}, P707 = new Map();
  const inflow = new Map();   // 마을|품목 → [[날, 양, 떠난 마을]]
  const arrN = new Map();     // 마을|품목|날 → 닿은 수
  const useH = new Map();     // 마을|품목 → { prev, hist[] } 하루 쓰는 양(곳간 어제 + 생산 + 들어온 것 − 오늘)
  const dayIn = new Map();    // 마을|품목 → 오늘 들어온 양
  let E = null, last = -1;
  // ★[T1705] `T1705_DIST=1` — 날마다 인구 · 굶어 죽음 합 · 짐으로 오간 품목의 마을-날 값 ÷ 기준값(`_targetV2` 의 base) 분포 · 바닥 재고(sEff ≤ 0.1) 몫(끔 = 이 칸 안 섬)
  const DIST = process.env.T1705_DIST === '1', seenRes = new Set(), daily = [], H = new Map();   // H: 갈래 → { bins: log10(adj) 0.02 칸, n, floor, max }
  const grpOf = (r) => (/rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/.test(r) ? '곡식' : /wood|timber|log|plank|charcoal|bark/.test(r) ? '나무' : /stone|flint|granite|slate|clay|salt/.test(r) ? '돌' : '그 밖');
  const hAdd = (g, adj, fl) => { for (const k of [g, '모두']) { let h = H.get(k); if (!h) H.set(k, h = { bins: {}, n: 0, floor: 0, max: 0 }); const b = Math.round(Math.log10(Math.max(1e-6, adj)) / 0.02); h.bins[b] = (h.bins[b] || 0) + 1; h.n++; if (fl) h.floor++; if (adj > h.max) h.max = adj; } };
  const view = (v, r, s) => { const o = Object.create(v); o.storage = Object.assign({}, v.storage, { [r]: s }); return o; };
  const pAt = (v, r, s) => { try { return E._priceNowV2(view(v, r, s), r); } catch (e) { return NaN; } };
  const sellAvg = (v, r, s, q) => { try { return q > 0 ? E._impactSellV2(view(v, r, s), r, q) / q : NaN; } catch (e) { return NaN; } };
  const enroute = (w, to, r, fromName, selfId) => { let oN = 0, oA = 0, aN = 0, aA = 0;
    for (const c of w.caravans || []) { if (!c || c.id === selfId || c.to !== to || c.giveRes !== r) continue; const going = c.state === 'outbound' || c._t707; if (!going) continue; const q = c._t707 ? c._t707.give : c.giveAmt; aN++; aA += q; if (c.from && c.from.name === fromName) { oN++; oA += q; } }
    return [oN, oA, aN, aA]; };
  const seen = (w) => {
    const d = w.day | 0;
    for (const c of (w.caravans || [])) {
      if (!c || c.state !== 'outbound' || !c.to || c.to._xz || !c.from || c.from._xz || c.basket || pend.has(c.id) || (c.departDay | 0) < d - 1) continue;
      const r = c.giveRes, to = c.to, st0 = (to.storage && to.storage[r]) || 0, amt = c.giveAmt;
      const S0 = pAt(to, r, st0), [oN, oA, aN, aA] = enroute(w, to, r, c.from.name, c.id);
      let sameDayOwn = 0; for (const x of w.caravans) if (x && x !== c && x.from === c.from && (x.departDay | 0) === d && x.giveRes === r) sameDayOwn++;
      const row = new Array(COLS.length).fill(null);
      Object.assign(row, { [C.id]: c.id, [C.dd]: d, [C.res]: r, [C.amt]: R6(amt), [C.from]: c.from.name, [C.to]: to.name, [C.dist]: Math.round(c.distance || 0), [C.tr]: R6(c.travelDays),
        [C.bel]: R6(c.pTo_at_depart / 0.95), [C.S0]: R6(S0), [C.st0]: R6(st0), [C.pOwn]: R6(sellAvg(to, r, st0, amt)), [C.pOwnEnd]: R6(pAt(to, r, st0 + amt)),
        [C.rOwnN]: oN, [C.rOwnAmt]: R6(oA), [C.rAllN]: aN, [C.rAllAmt]: R6(aA), [C.pROwn]: R6(sellAvg(to, r, st0 + oA, amt)), [C.pRAll]: R6(sellAvg(to, r, st0 + aA, amt)), [C.sameDayOwn]: sameDayOwn, [C.kind]: -1,
        [C.inToday]: R6((inflow.get(to.name + '|' + r) || []).filter((e) => e[0] === d).reduce((a, e) => a + e[1], 0)), [C.tabLag]: (to._priceCacheDay != null ? d - to._priceCacheDay : null) });
      row.__pFd = c.pFrom_at_depart; row.__toObj = to;
      pend.set(c.id, row);
      { const k = to.name + '|' + r; if (!useH.has(k)) useH.set(k, { prev: st0, hist: [] }); } seenRes.add(r);
    }
  };
  const inSum = (k, d0, d1) => { let s = 0, o = 0, ns = 0, no = 0; return (fromName) => { s = 0; o = 0; ns = 0; no = 0; for (const [d, q, f] of (inflow.get(k) || [])) if (d > d0 && d <= d1) { if (f === fromName) { s += q; ns++; } else { o += q; no++; } } return [s, o, ns, no]; }; };
  const post = (w) => {
    const d = w.day | 0, V = (w.villages || []).filter((v) => v && !v._xz);
    // ① 어제 찍힌 장이 오늘 머리에 정산됐나 → 들어온 짐
    for (const [id, x] of P707) { const c = x.c; if (c._t707 === x.P) continue; P707.delete(id); const k = c.to.name + '|' + c.giveRes; let L = inflow.get(k); if (!L) inflow.set(k, L = []); L.push([d, x.P.give, c.from.name]); dayIn.set(k, (dayIn.get(k) || 0) + x.P.give);
      if (c.giveRes2 && c.giveAmt2 > 0) { const k2 = c.to.name + '|' + c.giveRes2; let L2 = inflow.get(k2); if (!L2) inflow.set(k2, L2 = []); const q2 = c.giveAmt2 * (1 - (x.P.loss || 0)); L2.push([d, q2, c.from.name]); dayIn.set(k2, (dayIn.get(k2) || 0) + q2); } }
    // ② 오늘 닿은 짐
    for (const c of (w.caravans || [])) { if (!c || !pend.has(c.id)) continue; const row = pend.get(c.id);
      const P = c._t707 && c._t707.d === d ? c._t707 : null;
      let kind = -1; if (P) kind = 0; else if (c.to && c.to.name !== row[C.to]) kind = 2; else if (c.state === 'inbound') kind = 1;
      if (kind < 0) continue;
      pend.delete(c.id);
      const to = row.__toObj, r = row[C.res];
      const stArr = P ? (P.stockTo[r] || 0) : ((to.storage[r] || 0));
      const pArr = P ? P.pTo : pAt(to, r, stArr);
      if (P) P707.set(c.id, { c, P });
      const k = to.name + '|' + r; const [s, o, ns, no] = inSum(k, row[C.dd], d)(row[C.from]);
      const st0 = row[C.st0], give = P ? P.give : row[C.amt];
      Object.assign(row, { [C.kind]: kind, [C.ad]: d, [C.pArr]: R6(pArr), [C.stArr]: R6(stArr), [C.pA0]: R6(pAt(to, r, st0)), [C.pA1]: R6(pAt(to, r, st0 + s)), [C.pA2]: R6(pAt(to, r, st0 + s + o)),
        [C.inSame]: R6(s), [C.inOther]: R6(o), [C.nInSame]: ns, [C.nInOther]: no, [C.pSale]: R6(sellAvg(to, r, stArr, give)), [C.pAfter]: R6(pAt(to, r, stArr + give)) });
      const ak = k + '|' + d; arrN.set(ak, (arrN.get(ak) || 0) + 1); row.__ak = ak;
      const u = useH.get(k); row[C.use30] = u && u.hist.length ? R6(u.hist.reduce((a, b) => a + b, 0) / u.hist.length) : null;
      row.push(R6(row.__pFd)); car.push(row);
    }
    // ③ 하루 쓰는 양(짐이 닿는 마을 · 품목만)
    if (d !== last && DIST) { let pop = 0, fd = 0; for (const v of V) { pop += (v.npcs || []).length; fd += v._fdDeadTot || 0; } daily.push([d, pop, fd]);
      for (const v of V) { if (!(v.npcs && v.npcs.length)) continue; let ctx; try { ctx = E._targetCtxV2(v); } catch (e) { continue; }
        for (const r of seenRes) { let T; try { T = E._targetV2(v, r, ctx); } catch (e) { continue; } if (!T || !(T.base > 0)) continue; const p = E._priceNowV2(v, r); hAdd(grpOf(r), p / T.base, T.sEff <= 0.1 + 1e-9); } } }
    if (d !== last) { last = d;
      for (const [k, u] of useH) { const [vn, r] = k.split('|'); const v = V.find((x) => x.name === vn); if (!v) continue; const st = (v.storage && v.storage[r]) || 0; const prod = (v.dailyProductionBuf && v.dailyProductionBuf[r]) || 0; const use = Math.max(0, u.prev + prod + (dayIn.get(k) || 0) - st); u.hist.push(use); if (u.hist.length > 30) u.hist.shift(); u.prev = st; }
      dayIn.clear();
      if (d % 30 === 0) for (const [k, L] of inflow) { while (L.length && L[0][0] < d - 60) L.shift(); }
    }
  };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    const r = _p(m, filename);
    if (filename === V2F && typeof m.exports.tickWorldV2 === 'function' && !m.exports.__t1703obs) {
      E = m.exports; const t0 = E.tickWorldV2; E.__t1703obs = 1;
      E.tickWorldV2 = function (w) { const x = t0.apply(this, arguments); try { post(w); seen(w); } catch (e) { meta.err = String(e && e.stack || e).slice(0, 400); } return x; };
    }
    return r;
  };
  process.on('exit', () => { try { meta.useS = [...useH].slice(0, 5).map(([k, u]) => [k, u.prev, u.hist.slice(-5)]); for (const row of car) { row[C.nSameDay] = arrN.get(row.__ak) || 0; } meta.pend = pend.size; meta.cols = [...COLS, 'pFd']; fs.writeFileSync(OUT, JSON.stringify(DIST ? { meta, car, daily, hist: Object.fromEntries(H) } : { meta, car })); } catch (e) { fs.writeFileSync(OUT + '.err', String(e && e.stack || e)); } });
}
