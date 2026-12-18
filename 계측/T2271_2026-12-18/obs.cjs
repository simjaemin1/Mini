// T2271 관찰기(S1 T2004 obs.cjs 복사 + 직업 수 · 가죽/털 값 · T2015_STAT 위 상한/바닥 누계) — T1999 관찰기 — 덫 마을 표(나무): 숲 · 나무꾼 자리 · 나무 값 ÷ 이웃 · 나무 목표 항 · 사람 − 집 · 들어온 나무 · 제 캐러밴이 산 것(값 무변 · 읽기만)
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1999_OBS_OUT || '/tmp/t2271/obs';
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim-v2\.js$/.test(filename)) content += '\n;global.__t99V2 = { tg: _targetV2, ctx: _targetCtxV2, pn: _priceNowV2, SUBS: SUBSISTENCE_PER_NPC, sg: subsGuard };\n';
  if (/sim\/economy-sim\.js$/.test(filename)) content += '\n;global.__t99V1 = { jobCapacity, jobCounts, hasSlot, t1373Hcap, buildInputTarget, derivedInputTarget, houseDayBuild, totalFoodEquivalent, stat: T2015_STAT };\n';
  if (/server\/villages\.js$/.test(filename)) {
    content += `
;{ const fs = require('fs'); const __seen = new WeakSet(); const __own = {}, __in = {}, __buy = {}, __out = {}; const __snaps = {}; const __stat = {}; const __wl = []; let __ld = -1; let __fake = null; const FAKE = process.env.T2004_FAKE || ''; const DAYS = [100, 250, 400];
  const add = (M, k, r, a) => { const X = M[k] || (M[k] = {}); X[r] = (X[r] || 0) + (+a || 0); };
  const __scan = () => { const L = state.world && state.world.tradeLog; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const r = L[i]; if (__seen.has(r)) break; __seen.add(r); if (!r || !r.from) continue;
      if (r.retBasket) for (const x of r.retBasket) { add(__own, r.from, x.res, x.amt); add(__buy, r.from, x.res, x.amt); } else if (r.bought) { add(__own, r.from, r.bought.res, r.bought.amt); add(__buy, r.from, r.bought.res, r.bought.amt); }
      if (r.sent && r.sent.res === 'wood') __wl.push([r.day, r.from, r.to, Math.round(+r.sent.amt || 0), r.sent.pAtFrom, r.sent.pAtTo, r.raided ? 1 : 0, r.rerouted ? 1 : 0]); if (r.retBasket) for (const x of r.retBasket) if (x.res === 'wood') __wl.push([r.day, r.to, r.from, Math.round(+x.amt || 0), null, null, 9, 0]); if (r.sent && r.to && !r.raided) { add(__in, r.to, r.sent.res, r.sent.amt); add(__out, r.from, r.sent.res, r.sent.amt); } } };
  const top3 = (X) => Object.entries(X || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, a]) => k + ':' + Math.round(a));
  const __snap = (d) => { const G1 = global.__t99V1, G2 = global.__t99V2; if (!G1 || !G2) return; const SV = state.villages || []; const pos = new Map(); for (const x of SV) if (x.econ) pos.set(x.econ, x);
    const V = state.world.villages; const price = new Map(); for (const v of V) { try { price.set(v, G2.pn(v, 'wood')); } catch (e) { price.set(v, null); } }
    const rows = {}; for (const v of V) { const N = v.npcs.length; let T = null; try { T = G2.tg(v, 'wood', G2.ctx(v)); } catch (e) {}
      const subs = (G2.SUBS.wood || 0) * N * 30, flowT = G2.sg('wood', 'price') ? 0 : ((v._consEMA || {}).wood || 0) * 30; let derivT = 0, buildT = 0; try { derivT = G1.derivedInputTarget(v, 'wood'); buildT = G1.buildInputTarget(v, 'wood'); } catch (e) {}
      const cap = G1.jobCapacity(v), cnt = G1.jobCounts(v); const hc = G1.t1373Hcap(v); const sx = pos.get(v);
      const nb = sx ? V.filter((u) => u !== v && pos.get(u)).map((u) => [u, Math.hypot(pos.get(u).ccx - sx.ccx, pos.get(u).ccy - sx.ccy)]).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([u]) => price.get(u)).filter((x) => x != null).sort((a, b) => a - b) : [];
      const nbMed = nb.length ? nb[nb.length >> 1] : null;
      rows[v.name] = { N, hcap: hc === Infinity ? null : +hc.toFixed(1), housing: +(+v.housing).toFixed(1), landWood: +(v.land.wood || 0).toFixed(3), woodSustain: v.land.woodSustain != null ? +v.land.woodSustain.toFixed(2) : null, capLJ: cap.lumberjack, lj: cnt.lumberjack || 0, wood: +((v.storage.wood) || 0).toFixed(1),
        price: price.get(v) != null ? +price.get(v).toFixed(3) : null, nbMed: nbMed != null ? +nbMed.toFixed(3) : null, target: T ? +T.target.toFixed(1) : null, sEff: T ? +T.sEff.toFixed(2) : null, maxAdj: T ? +T.maxAdj.toFixed(1) : null, base: T ? T.base : null, e: T ? T.e : null, subs: +subs.toFixed(1), flowT: +flowT.toFixed(1), derivT: +derivT.toFixed(1), buildT: +buildT.toFixed(1),
        jobs: { lumberjack: cnt.lumberjack || 0, hunter: cnt.hunter || 0, tailor: cnt.tailor || 0, smith: cnt.smith || 0, farmer: cnt.farmer || 0 }, pHide: (() => { try { return +G2.pn(v, 'hide').toFixed(2); } catch (e) { return null; } })(), pFur: (() => { try { return +G2.pn(v, 'fur').toFixed(2); } catch (e) { return null; } })(),
        houseWant: (() => { try { return +(G1.houseDayBuild(v, N, G1.totalFoodEquivalent(v)) * 1.5).toFixed(2); } catch (e) { return null; } })(),
        ownWood: +(((__own[v.name] || {}).wood) || 0).toFixed(1), inWood: +(((__in[v.name] || {}).wood) || 0).toFixed(1), outWood: +(((__out[v.name] || {}).wood) || 0).toFixed(1), buyTop: top3(__buy[v.name]), sentTop: top3(__out[v.name]) }; }
    __snaps[d] = rows; __stat[d] = JSON.parse(JSON.stringify(G1.stat || {})); };
  const __w = () => { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify({ fake: __fake, stat: __stat, wl: __wl, snaps: __snaps, own: __own, inn: __in, buy: __buy })); } catch (e) { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.err', String(e && e.stack)); } catch (e2) {} } };
  const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { __scan(); const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; if (FAKE === 'rice' && !__fake && d >= 30) { let b = null; for (const v of state.world.villages) if (!b || ((v.storage || {}).rice || 0) > ((b.storage || {}).rice || 0)) b = v; const had = (b && b.storage && b.storage.rice) || 0; if (had >= 40) { b.storage.rice = had - 40; __fake = { d, vil: b.name, had }; } } if (DAYS.includes(d) || d === 10 || d % 50 === 0) { __snap(d); __w(); } } } catch (e) { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.err', String(e && e.stack)); } catch (e2) {} } return r; };
  process.on('exit', () => { try { __scan(); if (!__snaps[400]) __snap(state.world ? state.world.day | 0 : -1); } catch (e) {} __w(); }); }
`;
  }
  return _c.call(this, content, filename);
};
