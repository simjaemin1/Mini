// (@regress 없음 — 계측 훅 · 러너 밖 · T1641 할 일 1 · 판정 0 · 제품 무접촉)
// === scripts/t1641-probe.cjs — 출생 · 식의 죽음 · 떠남 · 새 식(T1620 §5 ② · ③)이 읽을 칸을 마을 × 날마다 적는다 — 읽기만 ===
//   쓰는 법: `scripts/t1620-run.sh` 와 같은 판틀에 `--require` 로 싣는다(`scripts/t1641-run.sh`). 제품 파일은 디스크에서 한 글자도 안 바뀐다 —
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출 넷을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다).
//     ① `v._dPAccum = (v._dPAccum || 0) + dP;` 앞 — 그날 dP(모든 문 뒤) · K · 로지스틱 · 침상 상한 · 식량 생산(실제 · 잠재) · 들여옴 · 곳간 · 문 날 수 · 식량 자리
//     ② `v._shieldAte = 0; v._deathsToday = 0;` 앞 — 그날 태어난 수
//     ③ T924 줄 앞 — 그날 "기아 사망 고리"(`_dPAccum` 음수 → 가장 늙은 사람)가 지운 수 = 식의 죽음
//     ④ `// 7) 직업 자율 전환` 앞 — 떠난 수 · 빚 죽음 · 그 밖
//   길 거리: 50날마다 `_distMatrix` 를 걸음 날(`travelDaysForDistance`)로 적는다.
//   T1641_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1641_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const ROOT = process.cwd();
  const EF = path.join(ROOT, 'sim', 'economy-sim.js');
  const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const names = [], nameIdx = new Map();
  const nm = (v) => { let i = nameIdx.get(v.name); if (i == null) { i = names.length; names.push(v.name); nameIdx.set(v.name, i); } return i; };
  const cols = ['d', 'v', 'N', 'homeN', 'dP', 'K', 'logi', 'hcap', 'gated', 'prod', 'pot', 'imp', 'need', 'fe', 'nd', 'emig', 'h', 'acc0',
    'capF', 'cntF', 'r1306', 'born', 'fdel', 'out', 'fdd', 'pop2', 'acc2', 'housing', 'mapBeds'];
  const rows = [];
  const mats = [];   // { d, names(order), t: [[days]] }
  let V2 = null, lastMat = -1;
  const cur = new Map();
  const FOODJ = ['farmer', 'fisher', 'hunter'];
  globalThis.__t1641 = {
    pre(v, day, o, E) {
      const c = E.jobCapacity(v), k = v.counts || {};
      const capF = FOODJ.reduce((s, j) => s + (c[j] || 0), 0) + 0.5 * (c.forager || 0);
      const cntF = FOODJ.reduce((s, j) => s + (k[j] || 0), 0) + 0.5 * (k.forager || 0);
      const r = { d: day | 0, v: nm(v), N: o.N, homeN: o.homeN, dP: R3(o.dP), K: R3(o.K), logi: R3(o.logi), hcap: o.hcap === Infinity ? null : R3(o.hcap), gated: o.gated ? 1 : 0,
        prod: R3(o.prod), pot: R3(o.pot), imp: R3(o.imp), need: R3(o.need), fe: R3(E.totalFoodEquivalent(v)), nd: o.nd, emig: R3(o.emig), h: R3(o.h), acc0: R3(v._dPAccum || 0),
        capF: R3(capF), cntF: R3(cntF), r1306: R3(v._t1306R), L0: v.npcs.length, e0: v._emigTot || 0, f0: v._fdDeadTot || 0,
        housing: R3(v.housing), mapBeds: v._mapBeds === undefined ? null : R3(v._mapBeds) };
      cur.set(v.name, r);
      const W = v._world;
      if (V2 && W && W._distMatrix && W.villages && (lastMat < 0 || day - lastMat >= 50)) {
        lastMat = day | 0;
        try {
          const ev = W.villages, M = W._distMatrix;
          mats.push({ d: day | 0, names: ev.map((e) => e.name), t: M.map((row) => row.map((x) => isFinite(x) ? R3(V2.travelDaysForDistance(x)) : null)) });
        } catch (e) { /* 관찰 실패 무시 */ }
      }
    },
    born(v) { const r = cur.get(v.name); if (r) r.born = v.npcs.length - r.L0; },
    fdel(v) { const r = cur.get(v.name); if (r) { r.fdel = v._deathsToday || 0; r.acc2 = R3(v._dPAccum || 0); } },
    end(v) {
      const r = cur.get(v.name); if (!r) return;
      r.out = (v._emigTot || 0) - r.e0; r.fdd = (v._fdDeadTot || 0) - r.f0; r.pop2 = v.npcs.length;
      rows.push(cols.map((c) => r[c] == null ? null : r[c]));
      cur.delete(v.name);
    },
  };
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const must = (a) => { const c = cnt(src, a); if (c !== 1) throw new Error('t1641-probe 앵커가 ' + c + '번: ' + a.slice(0, 60)); };
    const a1 = '  v._dPAccum = (v._dPAccum || 0) + dP;';
    const a2 = '  v._shieldAte = 0; v._deathsToday = 0;';
    const a3 = '  if (T924_DEBT_CAP && v._dPAccum <= -1 && v.npcs.length > POP_MIN)';
    const a4 = '  // 7) 직업 자율 전환';
    for (const a of [a1, a2, a3, a4]) must(a);
    src = src.replace(a1, '  globalThis.__t1641.pre(v, day, { N, homeN: _homeN, dP, K, logi: _logiTerm, hcap: _hcap, gated: _gated, prod: dailyFoodProd, pot: dailyFoodProdPotential, imp: dailyImport, need: foodNeed, nd: t1297NeedDays(day, v), emig: _t1075Emig, h: stats && stats.happiness }, { jobCapacity, totalFoodEquivalent });\n' + a1);
    src = src.replace(a2, '  globalThis.__t1641.born(v);\n' + a2);
    src = src.replace(a3, '  globalThis.__t1641.fdel(v);\n' + a3);
    src = src.replace(a4, '  globalThis.__t1641.end(v);\n' + a4);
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
      const J = JSON.stringify({ names, cols, rows, mats });
      fs.writeFileSync(OUT, zlib.gzipSync(J));
      try {   // 길 위 장부(떠난 줄 · 닿음 · 길에서 죽음 · 짐) — 읽기만(T1641 할 일 5)
        const B = require(path.join(ROOT, 'server', 'bandits.js'));
        if (B && typeof B.t765 === 'function') fs.writeFileSync(OUT.replace(/probe\.json\.gz$/, 'road.json.gz'), zlib.gzipSync(JSON.stringify(B.t765().rows)));
      } catch (e) { /* 관찰 실패 무시 */ }
      try {   // ★[T1652] 켬 떠남 셈 칸(닿음 · 30날 안 다시 떠남 · 넘침 · 넘친 사람의 다시 떠남 · 셈 ms) — 읽기만
        const E = require(EF); if (E && E._t1641Stat) fs.writeFileSync(OUT.replace(/probe\.json\.gz$/, 'stat.json'), JSON.stringify(E._t1641Stat));
      } catch (e) { /* 관찰 실패 무시 */ }
    } catch (e) { /* 관찰 실패는 세계에 아무것도 안 한다 */ }
  });
}
