// (@regress 없음 — 계측 훅 · 러너 밖 · T1822 · 판정 0 · 제품 무접촉)
// === scripts/t1822-path.cjs — 돌 짐의 길(출발 · 닿음 · 되사 감 · 집에 닿음)과 돌 원정의 값을 사건 차례대로 적는다 — 읽기만 ===
//   존 아이가 `sim/economy-sim-v2.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커 수가 맞지 않으면 던진다 · t1796-stone 훅 뒤에 실려도 그 앵커 줄은 그대로라 같이 선다). 세계에 쓰는 것 0.
//   ev 줄(차례 그대로): ['d', 날, id, 집, 목적지, 품목, 양, pFrom, pTo, 이익(떠날 때), 낱개 운반비, 기대 손실, 거리, 왕복 날, 상인 하루 몫, 받는 마을 곳간, 받는 마을 목표]   — 모든 품목 출발(첫 화물) · 뒤 둘 [T1829]
//                      ['d2', 날, id, 집, 품목, 양]                     — 둘째 화물
//                      ['s', 날, id, 집, 목적지, 품목, 닿은 양, 판 값(적분), 품목2, 닿은 양2, 판 값2, 사 온 품목, 사 온 양, TAU, 잃음, 닿기 앞 곳간, 목표]  — 도착 정산(모든 캐러밴) · 뒤 둘 [T1829]
//                      ['b', 날, id, 판 마을(c.to), 산 마을(c.from), 양, 품목, 치른 값]  — 되사 감(모든 품목 · [T1829] 품목 · 치른 값 `_buy.cost` 더함 · 세는 × TAU)
//                      ['h', 날, id, 집, 품목, 양, 짐 칸, 집 값]        — 짐이 집 곳간에 닿음(되사 온 · 안 판 짐 · 모든 품목) · 집 값 = 더하기 앞 `_impactSellV2(집, 품목, 양)`(안 판 짐은 0) — [T1829]
//                      ['c', 날, 마을, spareCap, 원정 중, 먹을 것 surplusEMA, _idleFrac, 사람]  — [T1829] 마을 교역 문 앞(남는 일손)
//                      ['v', 날, 마을, 사람, 직업별 수]                  — [T1829] tickVillage 끝(7) 직업 전환 앞)
//                      ['k', 날, 마을, 바람(_t958Want), 방아쇠, 집터 있었나, 집터 있음, 단계, 크루, 짐, 날라 온 양, 올림, 멈춤, 멈춘 자재, 돌 곳간, 통나무 곳간, 주거, 침상, 사람, 생활층 날, 크루가 꺼낸 돌, 크루가 꺼낸 통나무]  — [T1873] 생활층 집 하루(server/villages.js)
//   끝에 dist = { infoRange, names, M }(마을 사이 길 거리 — `world._distMatrix`)
//   T1822_PATH_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1822_PATH_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const E2 = path.join(process.cwd(), 'sim', 'economy-sim-v2.js'), E1 = path.join(process.cwd(), 'sim', 'economy-sim.js'), E3 = path.join(process.cwd(), 'server', 'villages.js');
  const R4 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1e4) / 1e4;
  const ev = []; let W = null, PP = null; const SA = new Map(), SK = new Map(), TK = new Map();
  const _tg = (v, r) => { try { return PP ? PP(v, r).target : null; } catch (e) { return null; } };   // [T1829] 받는 마을 그 품목 목표(정산 `_priceParamsV2` — 읽기만)
  const nm = (v) => (v && v.name) || null;
  globalThis.__t1822 = {
    dep(world, av, bv, res, n, best, mv, trip) { W = world; ev.push(['d', world.day | 0, (world._caravanIdCounter || 0) + 1, nm(av), nm(bv), res, R4(n), R4(best.pFrom), R4(best.pTo), R4(best.profit), R4(best.transportCostPerUnit), R4(best.expectedLossRatio), R4(best.dist), trip, R4(mv), R4((bv.storage && bv.storage[res]) || 0), R4(_tg(bv, res))]); },
    dep2(world, av, res, n) { ev.push(['d2', world.day | 0, (world._caravanIdCounter || 0) + 1, nm(av), res, R4(n)]); },
    settle(c, day, dg, gc, loss, d2, g2, tau) { ev.push(['s', day | 0, c.id, nm(c.from), nm(c.to), c.giveRes, R4(dg), R4(gc), c.giveRes2 || null, R4(d2), R4(g2), c._returningRes || null, R4(c._returningAmt || 0), tau, R4(loss), R4(((c.to.storage && c.to.storage[c.giveRes]) || 0) - (dg || 0)), R4(_tg(c.to, c.giveRes))]); },
    sell(c, day, q, cost, res) { ev.push(['b', day | 0, c.id, nm(c.to), nm(c.from), R4(q), res, R4(cost)]); },
    home(c, res, q, slot, hv) { ev.push(['h', W ? W.day | 0 : -1, c.id, nm(c.from), res, R4(q), slot || null, R4(hv)]); },
    pp(f) { PP = f; },
    // [T1873] 짓기 문 — 방아쇠 앞(바람 · 방아쇠 · 집터 있었나) · 크루 하루 뒤(크루 · 날라 옴 · 올림 · 멈춤 · 멈춘 자재) · 곳간 돌 · 통나무 · 주거 · 침상
    siteA(vil, want) { const e = vil.econ || {}; SA.set(vil.name, [R4(e._t958Want || 0), want ? 1 : 0, vil._site ? 1 : 0]); },
    stallK(v, k) { SK.set(v.name, k); },
    took(v, k, q) { let o = TK.get(v.name); if (!o) TK.set(v.name, o = {}); o[k] = (o[k] || 0) + q; },
    crewD(vil) {
      const e = vil.econ || {}, g = vil._t400Dbg || {}, a = SA.get(vil.name) || [null, null, null], st = e.storage || {};
      ev.push(['k', W ? W.day | 0 : -1, vil.name, a[0], a[1], a[2], vil._site ? 1 : 0, vil._site ? (vil._site.stage | 0) : null, g.crew || 0, g.trips || 0, R4(g.took || 0), g.adv || 0, g.stall || 0, SK.get(e.name || vil.name) || null, R4(st.stone || 0), R4(st.wood || 0), R4(e.housing), e._mapBeds == null ? null : R4(e._mapBeds), (e.npcs || []).length, g.day == null ? null : g.day, R4((TK.get(e.name || vil.name) || {}).stone || 0), R4((TK.get(e.name || vil.name) || {}).wood || 0)]);
      SA.delete(vil.name); SK.delete(e.name || vil.name); TK.delete(e.name || vil.name);
    },
    cap(v, day, sc, tr, sf, idle) { ev.push(['c', day | 0, nm(v), sc, tr, R4(sf), R4(idle), v.npcs.length]); },
    vd(v, day) { const o = {}; const c = v.counts || {}; for (const k in c) if (c[k]) o[k] = c[k]; ev.push(['v', day | 0, nm(v), v.npcs.length, o]); },
  };
  const cnt = (s, a) => s.split(a).length - 1;
  const one = (src, a, b, tag) => { const c = cnt(src, a); if (c !== 1) throw new Error('t1822-path 앵커 ' + tag + ' 가 ' + c + '번'); return src.replace(a, b); };
  function patch2(src) {
    src = one(src, '      a.v.storage[cand.res] -= N_units;\n', '      globalThis.__t1822.dep(world, a.v, b.v, cand.res, N_units, best, lp.mv, tripDays);\n      a.v.storage[cand.res] -= N_units;\n', 'dep');
    src = one(src, '        a.v.storage[_res2] -= _n2;', '        globalThis.__t1822.dep2(world, a.v, _res2, _n2);\n        a.v.storage[_res2] -= _n2;', 'dep2');
    src = one(src, '    world.tradeLog.push({\n      day, from: c.from.name, to: c.to.name,\n', '    globalThis.__t1822.settle(c, day, deliveredGive, grossCredit, outboundLoss, _delivered2, _gross2, TAU);\n    world.tradeLog.push({\n      day, from: c.from.name, to: c.to.name,\n', 'settle');
    src = one(src, '      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;\n', '      globalThis.__t1822.sell(c, day, _buy.qty, _buy.cost, returnRes);\n      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;\n', 'sell');
    src = one(src, '  c.from.storage[res] = (c.from.storage[res] || 0) + received;\n', '  globalThis.__t1822.home(c, res, received, slot, (received > 0 && !unsold && !c._abandoned) ? _impactSellV2(c.from, res, received) : 0);\n  c.from.storage[res] = (c.from.storage[res] || 0) + received;\n', 'home');
    src = one(src, '    // ★top-20 최근접 목적지만(마을 정적이라', '    globalThis.__t1822.cap(a.v, day, spareCap, currentlyTrading, (a.v.surplusEMA && a.v.surplusEMA.food) || 0, a.v._idleFrac || 0);\n    // ★top-20 최근접 목적지만(마을 정적이라', 'cap');
    src = src + '\n;globalThis.__t1822.pp(_priceParamsV2);\n';
    return src;
  }
  function patch1(src) {
    src = one(src, '  // 7) 직업 자율 전환', '  globalThis.__t1822.vd(v, day);\n  // 7) 직업 자율 전환', 'vd');
    src = one(src, 'const took = module.exports.actFromGranary(v, k, want);', 'const took = module.exports.actFromGranary(v, k, want); globalThis.__t1822.took(v, k, took);', 'took');   // [T1873] 크루가 곳간에서 꺼낸 자재
    src = one(src, 'if (!(took > 0)) { short = true; dbg.stall = 1; break; }', 'if (!(took > 0)) { globalThis.__t1822.stallK(v, k); short = true; dbg.stall = 1; break; }', 'stallK');   // [T1873]
    return src;
  }
  function patch3(src) {   // [T1873] server/villages.js — 방아쇠 앞 · 크루 하루 뒤
    src = one(src, '  if (!vil._site && _wantSite) { try { _lifeAddHouseSite(vil); }', '  globalThis.__t1822.siteA(vil, _wantSite);\n  if (!vil._site && _wantSite) { try { _lifeAddHouseSite(vil); }', 'siteA');
    src = one(src, 'try { _t400BuildDay(vil); }', 'try { _t400BuildDay(vil); globalThis.__t1822.crewD(vil); }', 'crewD');
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === E2 || filename === E1 || filename === E3) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, filename === E2 ? patch2(src) : filename === E1 ? patch1(src) : patch3(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try {
    let dist = null;   // 마을 사이 길 거리 표(`v1.villageDist` 가 읽는 `world._distMatrix`) · 정보 반경
    try { if (W && W._distMatrix) { const vs = W.villages.filter((v) => v._distIdx != null); dist = { infoRange: W.infoRange, names: vs.map((v) => v.name), M: vs.map((a) => vs.map((b) => { const r = W._distMatrix[a._distIdx]; return r ? R4(r[b._distIdx]) : null; })) }; } } catch (e) { dist = { err: String(e) }; }
    fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ ev, dist }))); } catch (e) { /* 무시 */ } });
}
