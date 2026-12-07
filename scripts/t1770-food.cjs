// (@regress 없음 — 계측 훅 · 러너 밖 · T1770 할 일 1 · 판정 0 · 제품 무접촉)
// === scripts/t1770-food.cjs — 마을 × 날마다 먹을 것이 어디서 들어오고 얼마나 먹었나를 적는다 — 읽기만 ===
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다). 세계에 쓰는 것 0.
//     ① tickVillage 첫 줄 앞 — 아침 곳간(식량 등가) · 밭 누계 `_t368FoodTot`(밭 작물이 곳간에 든 누계) · 사람 · 빚 진 사람 수 · 빚 합
//     ② `const _fdGap = …` 앞 — 끼니 앞 곳간 · 그날 몫(need) · 갚을 빚(debt)
//     ③ T1419 먹은 흐름 줄 앞 — 못 먹은 몫(foodGap) · 끼니 뒤 곳간 · 빚 진 사람 수 · 빚 합
//     ④ `const dailyFoodProd = …` 앞 — 그날 생산 버퍼(`dailyProductionBuf`)의 품목마다 식량 등가(같은 정본 `totalFoodProductionEquivalent` 로 품목 하나씩)
//     ⑤ `// 7) 직업 자율 전환` 앞 — 저녁 곳간 · 밭 누계
//   들여옴 · 밭 거둠 · 썩음 같은 틱 밖 변화는 어제 저녁 ↔ 오늘 아침 곳간 차로 따로 적는다(표 스크립트가 셈).
//   T1770_OUT=<파일.json.gz> · T1770_VIL=<쉼표 마을 이름>(비우면 다)
'use strict';
const OUT = process.env.T1770_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const EF = path.join(process.cwd(), 'sim', 'economy-sim.js');
  const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
  const VIL = process.env.T1770_VIL ? new Set(process.env.T1770_VIL.split(',')) : null;
  const rows = [], cur = new Map();
  const dsum = (v) => { let n = 0, s = 0; for (const p of v.npcs) { const d = p._fd || 0; if (d > 0) { n++; s += d; } } return [n, R3(s)]; };
  globalThis.__t1770 = {
    a(v, day, X) { if (VIL && !VIL.has(v.name)) return; const [dn, ds] = dsum(v); cur.set(v.name, { d: day | 0, v: v.name, N0: v.npcs.length, F0: R3(X.fe(v)), T0: R3(v._t368FoodTot || 0), dn0: dn, ds0: ds }); },
    b(v, need, debt, X) { const r = cur.get(v.name); if (!r) return; r.need = R3(need); r.debt = R3(debt); r.Fb = R3(X.fe(v)); },
    c(v, gap, X) { const r = cur.get(v.name); if (!r) return; r.gap = R3(gap); r.Fc = R3(X.fe(v)); const [dn, ds] = dsum(v); r.dn = dn; r.ds = ds; },
    p(v, buf, X) {
      const r = cur.get(v.name); if (!r) return;
      const o = {}; for (const k of Object.keys(buf || {})) { const q = buf[k]; if (!(q > 0)) continue; const e = X.tfpe({ [k]: q }, v); if (e > 0) o[k] = R3(e); }
      r.prod = o; r.Imp = R3(v._importEMA || 0);
    },
    e(v, X) { const r = cur.get(v.name); if (!r) return; r.F1 = R3(X.fe(v)); r.T1 = R3(v._t368FoodTot || 0); r.N1 = v.npcs.length; rows.push(r); cur.delete(v.name); },
  };
  const X = { fe: null, tfpe: null };
  globalThis.__t1770X = X;
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const A = {
      a: '  if (T1276_FARM_K) t1276Note(v);   // ★[T1276] 한 해 창 기록(끔 = 무동작)\n',
      b: '  const _fdGap = _fdN ? consumeFood(v, _fdN.need + _fdN.debt) : 0;\n',
      c: "  if (T1419_FOOD_NEED === 'flow') t1419Eat(v, foodNeed - foodGap);",
      p: '  const dailyFoodProd = totalFoodProductionEquivalent(',
      e: '  // 7) 직업 자율 전환',
    };
    for (const a of Object.values(A)) { const c = cnt(src, a); if (c !== 1) throw new Error('t1770-food 앵커가 ' + c + '번: ' + a.slice(0, 60)); }
    src = src.replace(A.a, '  globalThis.__t1770.a(v, day, globalThis.__t1770X);\n' + A.a);
    src = src.replace(A.b, '  if (_fdN) globalThis.__t1770.b(v, _fdN.need, _fdN.debt, globalThis.__t1770X);\n' + A.b);
    src = src.replace(A.c, '  globalThis.__t1770.c(v, foodGap, globalThis.__t1770X);\n' + A.c);
    src = src.replace(A.p, '  globalThis.__t1770.p(v, dailyProduction, globalThis.__t1770X);\n' + A.p);
    src = src.replace(A.e, '  globalThis.__t1770.e(v, globalThis.__t1770X);\n' + A.e);
    return src + '\nglobalThis.__t1770X.fe = totalFoodEquivalent; globalThis.__t1770X.tfpe = totalFoodProductionEquivalent;\n';
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ rows }))); } catch (e) { /* 무시 */ } });
}
