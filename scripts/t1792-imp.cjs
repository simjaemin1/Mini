// (@regress 없음 — 계측 훅 · 러너 밖 · T1792 할 일 1 · 판정 0 · 제품 무접촉)
// === scripts/t1792-imp.cjs — 마을 곳간에 닿은 들여옴(품목 · 길)과 그날 길 위의 제 캐러밴 짐을 마을-날마다 적는다 — 읽기만 ===
//   존 아이가 `sim/economy-sim-v2.js` · `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커가 한 번씩 없으면 던진다). 세계에 쓰는 것 0.
//     v2 ① `_homeDepositV2` 곳간 넣기 — 제 캐러밴이 집에 닿아 내린 것(품목 · 양 · 안 판 짐인가)
//     v2 ② 한 품목 길 도착 · ③ 둘째 품목 · ④ 바구니 판 몫 — 남의 캐러밴이 이 마을에 와서 판 것
//     v1 ⑤ `// 7) 직업 자율 전환` 앞 — 그 마을의 지난 적음 뒤 닿은 것을 줄로 비우고, 그때 길 위 제 캐러밴(돌아오는 짐 · 나가는 짐의 받아 올 품목)을 적는다
//   주식 넷 = `foodImported` 가 세는 넷(food · cooked_food · fish · meat · v2 2848) — 날 단위 그대로(= `_importEMA` 의 단위). 그 밖 먹을 것 = 식량 등가(`totalFoodProductionEquivalent`)
//   덧붙임 칸: 사람 · 석공 · 돌 곳간 · 석기 곳간(셋 합) · 값표(`world.priceFn`) 돌 · 석기 · 값 곡선 칸(`_targetV2` — base · e · 목표 · 유효 재고 · 위끝 배수) 돌 · 석기
//   T1792_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1792_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const EF = path.join(process.cwd(), 'sim', 'economy-sim.js'), E2 = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const R4 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1e4) / 1e4;
  const FOUR = { food: 1, cooked_food: 1, fish: 1, meat: 1 };
  const rows = [], acc = new Map();
  const H = globalThis.__t1792 = {
    X: {},
    add(v, kind, res, q, unsold) {
      if (!v || !(q > 0)) return;
      const k = v.name; let a = acc.get(k); if (!a) acc.set(k, a = { own4: 0, own4u: 0, ownFE: 0, vis4: 0, visFE: 0, n: 0 });
      const fe = H.X.tfpe ? H.X.tfpe({ [res]: q }, v) : 0;
      if (kind === 'own') { if (FOUR[res]) { if (unsold) a.own4u += q; else a.own4 += q; } if (fe > 0 && !unsold) a.ownFE += fe; }
      else { if (FOUR[res]) a.vis4 += q; if (fe > 0) a.visFE += fe; }
      a.n++;
    },
    e(v, day) {
      const a = acc.get(v.name) || { own4: 0, own4u: 0, ownFE: 0, vis4: 0, visFE: 0, n: 0 }; acc.delete(v.name);
      let in4 = 0, inFE = 0, outN = 0, out4 = 0;
      for (const c of ((v._world && v._world.caravans) || [])) {
        if (!c || c.from !== v || c._done) continue;
        if (c.state === 'inbound') {
          const list = c._retBasket ? c._retBasket.filter((x) => !x.back) : (c._returningRes ? [{ res: c._returningRes, amt: c._returningAmt }] : []);
          for (const x of list) { if (!(x.amt > 0)) continue; if (FOUR[x.res]) in4 += x.amt; const fe = H.X.tfpe({ [x.res]: x.amt }, v); if (fe > 0) inFE += fe; }
        } else if (c.state === 'outbound') { outN++; if (c.returnRes && FOUR[c.returnRes]) out4++; }
      }
      const st = v.storage || {}, pt = (v._world && typeof v._world.priceFn === 'function') ? v._world.priceFn(v) : null;
      const tg = (r) => { const P = H.X.tgt ? H.X.tgt(v, r) : null; return P ? [R4(P.base), R4(P.e), R4(P.target), R4(P.sEff), R4(P.maxAdj)] : null; };
      const k = v.counts || {};
      rows.push({ d: day | 0, v: v.name, N: v.npcs.length, mason: k.mason || 0, stone: R4(st.stone || 0), tools: R4((st.tool || 0) + (st.bronze_tool || 0) + (st.iron_tool || 0)), pStone: pt ? R4(pt.stone) : null, pTool: pt ? R4(pt.tool) : null, tS: tg('stone'), tT: tg('tool'), own4: R4(a.own4), own4u: R4(a.own4u), ownFE: R4(a.ownFE), vis4: R4(a.vis4), visFE: R4(a.visFE), in4: R4(in4), inFE: R4(inFE), outN, out4, E: R4(v._importEMA || 0), I: R4((v.tradeStats && v.tradeStats.foodImported) || 0) });
    },
  };
  const cnt = (s, a) => s.split(a).length - 1;
  function patch2(src) {
    const A = {
      own: '  c.from.storage[res] = (c.from.storage[res] || 0) + received;\n',
      v1: '    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;\n',
      v2: '      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2;\n',
      vb: '      B.storage[it.res] = (B.storage[it.res] || 0) + qs;\n',
    };
    for (const a of Object.values(A)) { const c = cnt(src, a); if (c !== 1) throw new Error('t1792-imp v2 앵커가 ' + c + '번: ' + a.slice(0, 60)); }
    src = src.replace(A.own, '  globalThis.__t1792.add(c.from, "own", res, received, !!(c._abandoned || unsold));\n' + A.own);
    src = src.replace(A.v1, '    globalThis.__t1792.add(c.to, "vis", c.giveRes, deliveredGive, false);\n' + A.v1);
    src = src.replace(A.v2, '      globalThis.__t1792.add(c.to, "vis", c.giveRes2, _delivered2, false);\n' + A.v2);
    src = src.replace(A.vb, '      globalThis.__t1792.add(B, "vis", it.res, qs, false);\n' + A.vb);
    return src + '\nglobalThis.__t1792.X.tgt = (v, r) => { try { return _targetV2(v, r, _targetCtxV2(v)); } catch (e) { return null; } };\n';
  }
  function patch1(src) {
    const a = '  // 7) 직업 자율 전환';
    const c = cnt(src, a); if (c !== 1) throw new Error('t1792-imp v1 앵커가 ' + c + '번');
    return src.replace(a, '  globalThis.__t1792.e(v, day);\n' + a) + '\nglobalThis.__t1792.X.tfpe = totalFoodProductionEquivalent;\n';
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF || filename === E2) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, filename === EF ? patch1(src) : patch2(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ rows }))); } catch (e) { /* 무시 */ } });
}
