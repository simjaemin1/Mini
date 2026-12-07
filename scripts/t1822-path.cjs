// (@regress 없음 — 계측 훅 · 러너 밖 · T1822 · 판정 0 · 제품 무접촉)
// === scripts/t1822-path.cjs — 돌 짐의 길(출발 · 닿음 · 되사 감 · 집에 닿음)과 돌 원정의 값을 사건 차례대로 적는다 — 읽기만 ===
//   존 아이가 `sim/economy-sim-v2.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커 수가 맞지 않으면 던진다 · t1796-stone 훅 뒤에 실려도 그 앵커 줄은 그대로라 같이 선다). 세계에 쓰는 것 0.
//   ev 줄(차례 그대로): ['d', 날, id, 집, 목적지, 품목, 양, pFrom, pTo, 이익(떠날 때), 낱개 운반비, 기대 손실, 거리, 왕복 날]   — 모든 품목 출발(첫 화물)
//                      ['d2', 날, id, 집, 품목, 양]                     — 둘째 화물
//                      ['s', 날, id, 집, 목적지, 품목, 닿은 양, 판 값(적분), 품목2, 닿은 양2, 판 값2, 사 온 품목, 사 온 양, TAU, 잃음]  — 도착 정산(모든 캐러밴)
//                      ['b', 날, id, 판 마을(c.to), 산 마을(c.from), 양]  — 돌 되사 감(남의 캐러밴이 사 감)
//                      ['h', 날, id, 집, 품목, 양, 짐 칸]               — 돌이 집 곳간에 닿음(되사 온 · 안 판 짐)
//   끝에 dist = { infoRange, names, M }(마을 사이 길 거리 — `world._distMatrix`)
//   T1822_PATH_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1822_PATH_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const E2 = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const R4 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1e4) / 1e4;
  const ev = []; let W = null;
  const nm = (v) => (v && v.name) || null;
  globalThis.__t1822 = {
    dep(world, av, bv, res, n, best, mv, trip) { W = world; ev.push(['d', world.day | 0, (world._caravanIdCounter || 0) + 1, nm(av), nm(bv), res, R4(n), R4(best.pFrom), R4(best.pTo), R4(best.profit), R4(best.transportCostPerUnit), R4(best.expectedLossRatio), R4(best.dist), trip, R4(mv)]); },
    dep2(world, av, res, n) { ev.push(['d2', world.day | 0, (world._caravanIdCounter || 0) + 1, nm(av), res, R4(n)]); },
    settle(c, day, dg, gc, loss, d2, g2, tau) { ev.push(['s', day | 0, c.id, nm(c.from), nm(c.to), c.giveRes, R4(dg), R4(gc), c.giveRes2 || null, R4(d2), R4(g2), c._returningRes || null, R4(c._returningAmt || 0), tau, R4(loss)]); },
    sell(c, day, q) { ev.push(['b', day | 0, c.id, nm(c.to), nm(c.from), R4(q)]); },
    home(c, res, q, slot) { if (res === 'stone') ev.push(['h', W ? W.day | 0 : -1, c.id, nm(c.from), res, R4(q), slot || null]); },
  };
  const cnt = (s, a) => s.split(a).length - 1;
  const one = (src, a, b, tag) => { const c = cnt(src, a); if (c !== 1) throw new Error('t1822-path 앵커 ' + tag + ' 가 ' + c + '번'); return src.replace(a, b); };
  function patch2(src) {
    src = one(src, '      a.v.storage[cand.res] -= N_units;\n', '      globalThis.__t1822.dep(world, a.v, b.v, cand.res, N_units, best, lp.mv, tripDays);\n      a.v.storage[cand.res] -= N_units;\n', 'dep');
    src = one(src, '        a.v.storage[_res2] -= _n2;', '        globalThis.__t1822.dep2(world, a.v, _res2, _n2);\n        a.v.storage[_res2] -= _n2;', 'dep2');
    src = one(src, '    world.tradeLog.push({\n      day, from: c.from.name, to: c.to.name,\n', '    globalThis.__t1822.settle(c, day, deliveredGive, grossCredit, outboundLoss, _delivered2, _gross2, TAU);\n    world.tradeLog.push({\n      day, from: c.from.name, to: c.to.name,\n', 'settle');
    src = one(src, '      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;\n', '      if (returnRes === \'stone\') globalThis.__t1822.sell(c, day, _buy.qty);\n      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;\n', 'sell');
    src = one(src, '  c.from.storage[res] = (c.from.storage[res] || 0) + received;\n', '  globalThis.__t1822.home(c, res, received, slot);\n  c.from.storage[res] = (c.from.storage[res] || 0) + received;\n', 'home');
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === E2) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch2(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try {
    let dist = null;   // 마을 사이 길 거리 표(`v1.villageDist` 가 읽는 `world._distMatrix`) · 정보 반경
    try { if (W && W._distMatrix) { const vs = W.villages.filter((v) => v._distIdx != null); dist = { infoRange: W.infoRange, names: vs.map((v) => v.name), M: vs.map((a) => vs.map((b) => { const r = W._distMatrix[a._distIdx]; return r ? R4(r[b._distIdx]) : null; })) }; } } catch (e) { dist = { err: String(e) }; }
    fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ ev, dist }))); } catch (e) { /* 무시 */ } });
}
