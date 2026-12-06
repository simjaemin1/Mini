// (@regress 없음 — 계측 훅 · 러너 밖 · T1695 · 판정 0 · 제품 무접촉)
// === scripts/t1695-observe.cjs — 떠난 캐러밴마다 "믿은 받는 값 · 그 소식의 나이 · 길 날 · 닿은 값" 을 적는 랩 관찰기 ===
//   `T1695_OBS_OUT=<파일> node -r ./scripts/t1695-observe.cjs scripts/t17-metrics.js 400 1020`
//   세계에 아무것도 안 쓴다(읽기만). 끝에 JSON 한 덩이: { meta, car: [...], pop: [날마다 인구] }
//   car 한 줄 = [id, 떠난 날, 품목, 양, 믿은 값 pTd(=받는 값표 × 0.95), 제 마을 값 pFd, 소식 나이, 길 날, 거리, 떠난 마을, 받는 마을,
//                닿은 날, 닿은 값 pa, 갈래(0 팜 · 1 손절 · 2 재경로 · -1 못 짝지음), 받는 마을 그 품목 긴 평균(60날), 세계 가운데(그날), pa 가 감사 비에서 왔나(1)]
//   ⚠ 닿은 값: 교역 기록의 `sent.pAtTo` 는 소수 둘째에서 반올림돼(0.0125 → 0.01) 작은 값을 잃는다 → 제품 도착 감사 `_tradeAudit.rs` 의 비(소수 셋째)를 받아 pTo_at_depart 에 곱한다.
//     감사 배열은 제품이 8000 에서 안 넣으니 이 관찰기가 7000 을 넘으면 앞 1000 을 버린다(관찰 판의 `_pop-curve` 감사 분위만 바뀐다 · 세계 무접촉).
'use strict';
const OUT = process.env.T1695_OBS_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
  const R4 = (x) => +((+x || 0).toPrecision(6));
  const car = [], pend = new Map(), pop = [], meta = { arm: process.env.T1625_KNOWN_WORLD || '0' };
  const hist = new Map();   // 마을|품목 → 최근 60날 값(고리)
  let newRows = [], last = -1; const Q = [];   // Q = 제품 도착 감사(`_tradeAudit.rs`)가 넣은 닿은 값 ÷ pTo_at_depart(소수 셋째) 줄 — 제품은 도착 셈을 먼저 다 하고(손절 · 재경로 줄은 그 자리에서) 팜 줄을 뒤에 같은 차례로 낸다 → 손절 줄은 Q 끝 · 팜 줄은 Q 앞
  const priceOf = (v, r) => { const pc = v && v._priceCache; return pc && typeof pc[r] === 'number' ? pc[r] : null; };
  const longMean = (vn, r) => { const h = hist.get(vn + '|' + r); if (!h || !h.length) return null; let s = 0; for (const x of h) s += x; return s / h.length; };
  const worldMed = (V, r) => { const a = []; for (const v of V) { const p = priceOf(v, r); if (p > 0) a.push(p); } if (!a.length) return null; a.sort((x, y) => x - y); return a[a.length >> 1]; };
  const daily = (w) => {
    const d = w.day | 0; if (d === last) return; last = d;
    const V = (w.villages || []).filter((v) => v && !v._xz);
    let n = 0; for (const v of V) n += (v.npcs || []).length; pop.push(n);
    for (const v of V) { const pc = v._priceCache; if (!pc) continue; for (const r of Object.keys(pc)) { const p = pc[r]; if (!(p > 0)) continue; const k = v.name + '|' + r; let h = hist.get(k); if (!h) hist.set(k, h = []); h.push(p); if (h.length > 60) h.shift(); } }
  };
  const seen = (w) => {
    const d = w.day | 0;
    for (const c of (w.caravans || [])) {
      if (!c || c.state !== 'outbound' || !c.to || c.to._xz || c.from._xz || pend.has(c.id) || c.basket) continue;
      let age = 0; const K = c._t1625K; if (K) { const s = K.get(c.to.name); age = s ? Math.max(0, (c.departDay | 0) - (s.day | 0)) : -1; }
      pend.set(c.id, [c.id, c.departDay | 0, c.giveRes, R4(c.giveAmt), R4(c.pTo_at_depart), R4(c.pFrom_at_depart), age, R4(c.travelDays), Math.round(c.distance || 0), c.from.name, c.to.name, -1, 0, -1, null, null, 0]);
    }
    if (d % 50 === 0) for (const [id, row] of pend) if (row[1] < d - 60) pend.delete(id);
  };
  const match = (w) => {
    const V = (w.villages || []).filter((v) => v && !v._xz);
    for (const r of newRows) { if (!r || !r.sent || r.basket) continue;
      let best = null;
      for (const row of pend.values()) { if (row[9] !== r.from || row[2] !== r.sent.res) continue; if (row[10] !== r.to && !r.rerouted) continue; if (!best || row[1] < best[1]) best = row; }
      if (!best) { meta.unm = (meta.unm || 0) + 1; continue; }
      pend.delete(best[0]);
      best[11] = (r.day | 0) - 1; best[12] = r.__r != null ? R4(r.__r * best[4]) : R4(r.sent.pAtTo); best[16] = r.__r != null ? 1 : 0; best[17] = +r.sent.pAtTo || 0; best[13] = r.rerouted ? 2 : (r.abandoned ? 1 : 0);
      const lm = longMean(best[10], best[2]); best[14] = lm == null ? null : R4(lm); const wm = worldMed(V, best[2]); best[15] = wm == null ? null : R4(wm);
      car.push(best);
    }
    newRows = [];
  };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    const r = _p(m, filename);
    if (filename === V2F && typeof m.exports.tickWorldV2 === 'function' && !m.exports.__t1695obs) {
      const t0 = m.exports.tickWorldV2; m.exports.__t1695obs = 1;
      m.exports.tickWorldV2 = function (w) {
        try { if (w.tradeLog && !w.tradeLog.__h1695) { const o = w.tradeLog.push; Object.defineProperty(w.tradeLog, '__h1695', { value: 1 }); w.tradeLog.push = function () { for (const x of arguments) { if (x && x.sent && Q.length) { const v = (x.abandoned || x.rerouted) ? Q.pop() : Q.shift(); Object.defineProperty(x, '__r', { value: v, enumerable: false }); } newRows.push(x); } return o.apply(this, arguments); }; }
          const A = w._tradeAudit || (w._tradeAudit = { n: 0, rs: [], bail: 0, reroute: 0 }); if (!A.rs.__h1695) { Object.defineProperty(A.rs, '__h1695', { value: 1 }); A.rs.push = function (v) { Q.push(v); const k = Array.prototype.push.call(this, v); if (this.length > 7000) this.splice(0, 1000); return k; }; }
          match(w); seen(w); } catch (e) { meta.preErr = String(e).slice(0, 200); }
        const x = t0.apply(this, arguments); if (Q.length > 5000) Q.splice(0, Q.length - 5000);
        try { match(w); seen(w); daily(w); } catch (e) { meta.postErr = String(e && e.stack || e).slice(0, 300); }
        return x;
      };
    }
    return r;
  };
  process.on('exit', () => { try { meta.pend = pend.size; fs.writeFileSync(OUT, JSON.stringify({ meta, car, pop })); } catch (e) {} });
}
