// T2062 ① — 정산(_caravanTrade) 에서 나무가 오간 줄마다(받은 마을이 되사 가게 판 나무 · 제 캐러밴이 실어 간 나무) 날 · 두 마을 사람 · 나무 값 · 집 문 · 대가(값 무변 · 읽기만)
// NODE_OPTIONS 맨 앞 · 존 안(SBC_HOOK · T577_OUT) · T2062_RX_OUT 있을 때만.
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.T2062_RX_OUT) {
  const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
  const OUT = process.env.T2062_RX_OUT + '.' + process.pid; const ROWS = []; const SUB = []; let LD = -1;
  const A = 'c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;';
  const vi = (v) => v ? [v.name, (v.npcs || []).length, v._dpDebug && v._dpDebug.gated ? 1 : 0, v._priceCache && v._priceCache.wood != null ? +(+v._priceCache.wood).toFixed(2) : null, +(+((v.storage || {}).wood || 0)).toFixed(1), v.type || v.kind || null] : null;
  global.__rx62 = (world, c, day, dg, rr, buy) => { try {
    const w1 = c.giveRes === 'wood' ? dg : 0, w2 = c.giveRes2 === 'wood' ? (c.giveAmt2 || 0) : 0, wr = rr === 'wood' ? buy.qty : 0;
    if (!(w1 > 0 || w2 > 0 || wr > 0)) return;
    if ((day | 0) !== LD && (day | 0) % 10 === 0) { LD = day | 0; dump(); }
    ROWS.push([day | 0, vi(c.from), vi(c.to), c.giveRes, +(+dg || 0).toFixed(2), c.giveRes2 || null, +(+(c.giveAmt2 || 0)).toFixed(2), rr || null, +(+buy.qty || 0).toFixed(2), +(+buy.cost || 0).toFixed(1)]);
  } catch (e) {} };
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ SUB, ROWS })); } catch (e) {} };
  process.on('exit', dump);
  Module.prototype._compile = function (content, filename) {
    if (/sim\/economy-sim-v2\.js$/.test(filename)) { const i = content.indexOf(A);
      if (i < 0 || content.indexOf(A, i + 1) >= 0) SUB.push('MISS'); else { SUB.push('ok'); content = content.replace(A, A + ' if (global.__rx62) global.__rx62(world, c, day, deliveredGive, returnRes, _buy);'); } }
    return _c.call(this, content, filename); };
}
