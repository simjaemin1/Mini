// (@regress 없음 — 계측 훅 · 러너 밖 · T1620 · 판정 0 · 제품 무접촉)
// === scripts/t1620-probe.cjs — 이탈 문(T1075 · T1205 · `sim/economy-sim.js` `tickVillage` 의 "이탈" 블록) 속 값 탐침 — 읽기만 ===
//   쓰는 법: 서버 판(`t577-server-run.js`)의 존 아이에 `--require` 로 싣는다(`scripts/t1620-run.sh` 가 한다). 제품 파일은 한 글자도 안 바뀐다 —
//   존 아이가 `sim/economy-sim.js` 를 읽어 들이는 순간 **그 글자(메모리 안)** 에 호출 세 줄을 끼운다(디스크 무변 · 앵커가 글자 그대로 한 번씩 없으면 던진다).
//     ① 이탈 블록이 압력을 쌓은 직후(`let _t1205Out = 0;` 자리) → begin: 그 마을 그날의 속 값(사람 · 곳간 · 행복 S · E · 부담 · 떠나려는 수 raw · 쌓기 앞 뒤)
//     ② 한 사람 떠나보내는 호스트 문 호출(`_go(v, p, day)`) → go: 호출 앞에 받는 마을 후보표(길 · 행복 · 침상 · 곳간 — `_t1147Pick` 의 종전 줄을 **읽기만** 되짚는다) · 부른 결과
//     ③ 블록 끝(`if (T1205_HAPPY && _t1205Out >= …`) → end: 쌓기 뒤 · 떠난 수
//   후보표는 `server/villages.js` `_t1147Pick` 의 끔 세계 길(T1306 · T1312 · T1324 · T1405 손잡이 꺼짐 — T1586 판이 그렇다)과 같은 술어다:
//     죽은 마을 · 해체 마을 건너뜀 → 길(거리 유한? · 교역로 4일 안?) → 행복(받는 쪽 > 떠나는 쪽) → 침상(> 인구) → 곳간(≥ (인구 + 1) × 3).
//   되짚은 답이 실제 호출 결과와 어긋난 횟수는 `mismatch` 에 센다.
//   T1620_OUT=<파일.json[.gz]> — 판 끝에 { names, cols, rows, stat } 를 쓴다. T1620_WIN=<날 a>-<날 b> 면 그 날 밖 줄은 안 싣는다(기본 전부).
'use strict';
const OUT = process.env.T1620_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const ROOT = process.cwd();
  const EF = path.join(ROOT, 'sim', 'economy-sim.js');
  const R2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
  const R4 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 10000) / 10000;
  const WIN = (process.env.T1620_WIN || '').split('-').map(Number);
  const inWin = (d) => !(WIN.length === 2 && WIN[0] >= 0 && (d < WIN[0] || d > WIN[1]));
  const names = [], nameIdx = new Map();
  const nm = (v) => { let i = nameIdx.get(v.name); if (i == null) { i = names.length; names.push(v.name); nameIdx.set(v.name, i); } return i; };
  const rows = [];
  const stat = { begin: 0, calls: 0, took: 0, mismatch: 0, mismatchRows: [] };
  let V2 = null;
  const cur = new Map();   // 마을 이름 → 오늘 줄(begin 이 열고 end 가 닫는다)
  const hshRef = { v: null };
  function candTable(v, W) {   // `_t1147Pick` 끔 세계 길 되짚기(읽기만)
    const ev = W && W.villages, M = W && W._distMatrix, useM = !!(M && ev && M.length === ev.length), i = useM ? ev.indexOf(v) : -1;
    const E1 = require(EF);
    const h0 = v.lastStats && typeof v.lastStats.happiness === 'number' ? v.lastStats.happiness : null;
    const cnt = { dead: 0, unreach: 0, far: 0, notHappier: 0, noBeds: 0, noFood: 0, ok: 0 }, list = [];
    let best = null, bh = -Infinity, bd = Infinity;
    for (const e of (ev || [])) {
      if (e === v) continue;
      if (!e || !(e.npcs.length > 0) || e._banditized) { cnt.dead++; continue; }
      let dist = Infinity;
      if (useM && i >= 0) { const j = ev.indexOf(e); if (j >= 0 && M[i] && isFinite(M[i][j])) dist = M[i][j]; }
      else dist = NaN;   // 이 판은 행렬이 있다(없으면 mismatch 로 드러난다)
      const row = { n: e.name, h: null, beds: null, pop: e.npcs.length, fe: null, days: null, why: '' };
      if (!isFinite(dist)) { cnt.unreach++; row.why = 'unreach'; list.push(row); continue; }
      const days = V2.travelDaysForDistance(dist); row.days = R2(days); row.dist = R2(dist);
      if (days > 4) { cnt.far++; row.why = 'far'; list.push(row); continue; }
      const h = e.lastStats && typeof e.lastStats.happiness === 'number' ? e.lastStats.happiness : null; row.h = R4(h);
      const beds = Math.min(e.housing !== undefined ? e.housing : Infinity, e._mapBeds !== undefined ? e._mapBeds : Infinity); row.beds = isFinite(beds) ? R2(beds) : 'inf';
      const fe = E1.totalFoodEquivalent(e); row.fe = R2(fe);
      if (h0 == null || h == null || !(h > h0)) { cnt.notHappier++; row.why = 'notHappier'; list.push(row); continue; }
      if (!(beds > e.npcs.length)) { cnt.noBeds++; row.why = 'noBeds'; list.push(row); continue; }
      if (!(fe >= (e.npcs.length + 1) * 3)) { cnt.noFood++; row.why = 'noFood'; list.push(row); continue; }
      cnt.ok++; row.why = 'ok'; list.push(row);
      if (h > bh || (h === bh && dist < bd)) { bh = h; bd = dist; best = e; }
    }
    // 후보표: 길이 닿는(거리 유한 · 4일 안) 이웃을 가까운 차례로 앞 5 + 고른 곳 · 나머지는 갯수(cnt)로만
    const near = list.filter((r) => r.days != null).sort((a, b) => a.days - b.days).slice(0, 5);
    if (best && !near.some((r) => r.n === best.name)) { const r = list.find((x) => x.n === best.name); if (r) near.push(r); }
    return { h0: R4(h0), cnt, best: best ? best.name : null, bestH: best ? R4(bh) : null, bestDays: best ? R2(V2.travelDaysForDistance(bd)) : null, near };
  }
  globalThis.__t1620 = {
    hsh: null,
    begin(v, day, o) {
      stat.begin++;
      const W = v._world, st = o.stats || {}, N = o.N;
      const row = { d: day | 0, v: nm(v), N, hn: o.homeN, pop: v.npcs.length, fe: R2(o.fe), fs: R2((+v.storage.food || 0) + (+v.storage.cooked_food || 0)),
        h: R4(st.happiness), S: R4(v._t1205S), E: R4(v._t1134E), B: R4(st.happinessBurden), hs: R4(this.hsh), ht: R4(o.happyTerm), raw: R4(o.raw),
        a0: R4(o.acc0), a1: R4(v._emigAccum), need: o.need === Infinity ? null : o.need, go: o.go ? 1 : 0,
        fd0: v._fdDeadTot || 0, nd0: v._natDeadTot || 0, et0: v._emigTot || 0, att: [], cand: null };
      this.hsh = null;
      row._wantCand = (st.happiness != null && st.happiness < 0.5) || o.raw > 0 || o.fe < N * 10;
      if (row._wantCand && W && V2) { try { row.cand = candTable(v, W); } catch (e) { row.cand = { err: String(e && e.message || e) }; } }
      cur.set(v.name, row);
      return row;
    },
    go(fn, v, p, day) {
      stat.calls++;
      const row = cur.get(v.name);
      let pre = null;
      if (row && V2 && v._world) { try { pre = candTable(v, v._world); } catch (e) { pre = { err: String(e && e.message || e) }; } }
      const r = fn(v, p, day);
      const took = !!r; if (took) stat.took++;
      if (row) {
        row.att.push(took ? 1 : 0);
        if (pre && !pre.err) { row.cand = pre; const predictOk = pre.best != null; if (predictOk !== took) { stat.mismatch++; if (stat.mismatchRows.length < 30) stat.mismatchRows.push([day | 0, v.name, predictOk, took, pre.best]); } }
      }
      return r;
    },
    end(v, day, out, row) {
      if (!row) return;
      row.a2 = R4(v._emigAccum); row.out = out; row.pop2 = v.npcs.length; row.et1 = v._emigTot || 0; row.fd1 = v._fdDeadTot || 0; row.nd1 = v._natDeadTot || 0;
      delete row._wantCand;
      if (inWin(row.d)) rows.push(row);
      cur.delete(v.name);
    },
  };
  // 1) 글자 끼우기(메모리 안)
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const must = (a) => { const c = cnt(src, a); if (c !== 1) throw new Error('t1620-probe 앵커가 ' + c + '번: ' + a.slice(0, 60)); };
    const a1 = 'let _t1205Out = 0;\n    while (_go && v._emigAccum >= 1';
    const a2 = 'try { took = !!_go(v, p, day); }';
    const a3 = '    if (T1205_HAPPY && _t1205Out >= _t1205Need && _t1205Need < Infinity)';
    const a0 = '    const _t1205Need = (T1205_HAPPY && _t1075Emig > 0 && v.lastStats) ?';
    const a4 = 'const _r = t1205Step(v, _G, _homeN, _T, _hsh);';
    for (const a of [a0, a1, a2, a3, a4]) must(a);
    src = src.replace(a0, '    const __t1620acc0 = v._emigAccum || 0;\n' + a0);
    src = src.replace(a1, 'let _t1205Out = 0;\n    const __t1620row = globalThis.__t1620.begin(v, day, { N, homeN: _homeN, stats, raw: _t1075Emig, happyTerm: _happyTerm, need: _t1205Need, go: !!_go, acc0: __t1620acc0, fe: totalFoodEquivalent(v) });\n    while (_go && v._emigAccum >= 1');
    src = src.replace(a2, 'try { took = !!globalThis.__t1620.go(_go, v, p, day); }');
    src = src.replace(a3, '    globalThis.__t1620.end(v, day, _t1205Out, __t1620row);\n' + a3);
    src = src.replace(a4, a4 + ' globalThis.__t1620.hsh = _hsh;');
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) {
      const _c = m._compile;
      m._compile = function (src, fn) { return _c.call(this, patch(src), fn); };
    }
    const r = _p(m, filename);
    if (filename === path.join(ROOT, 'sim', 'economy-sim-v2.js')) V2 = m.exports;
    return r;
  };
  process.on('exit', () => {
    try {
      const J = JSON.stringify({ names, stat, rows });
      if (/\.gz$/.test(OUT)) fs.writeFileSync(OUT, zlib.gzipSync(J)); else fs.writeFileSync(OUT, J);
    } catch (e) { /* 관찰 실패는 세계에 아무것도 안 한다 */ }
  });
}
