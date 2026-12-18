'use strict';
// (@regress 없음 — T2116 계측 프리로드 · 제품 글자 0) 존에서만: ① 기온 날 밀기(econDayT + T2116_DSHIFT — T2074 꼴) ② 사람 플레이어 몸 걸음(Body.tick)의 ctx · 체력 · 몸 추위를 10초마다 한 줄 jsonl(T2116_OUT)
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!/server[\/\\]zone\.js$/.test(A1)) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = process.env.T2116_OUT, SH = +(process.env.T2116_DSHIFT || 0);
const fV = require.resolve(path.join(ROOT, 'server', 'villages')), fB = require.resolve(path.join(ROOT, 'server', 'body'));
let vDone = false, bDone = false;
const last = new Map();
const iv = setInterval(() => {
  if (!vDone && require.cache[fV]) { const V = require.cache[fV].exports; if (typeof V.econDayT === 'function') { const e = V.econDayT; if (SH) V.econDayT = function () { const t = e.apply(this, arguments); return Number.isFinite(t) ? t + SH : t; }; vDone = true; } }
  if (!bDone && require.cache[fB]) {
    const B = require.cache[fB].exports; const tk = B.tick; const W = require(path.join(ROOT, 'server', 'weather'));
    B.tick = function (p, dt, ctx) {
      const r = tk.apply(this, arguments);
      try {
        if (p && !p.isNpc && OUT) {
          const now = Date.now(), k = p.pid || p.name;
          if (!last.has(k) || now - last.get(k) >= 10000) {
            last.set(k, now);
            const b = p.body || {};
            let C = null; try { C = +W.tempAtT(ctx.dayT, ctx.elevKm || 0, ctx.dayPh).toFixed(2); } catch (e) {}
            fs.appendFileSync(OUT, JSON.stringify({ at: now, name: p.name, x: Math.round(p.x), y: Math.round(p.y), hp: +(+p.hp).toFixed(2), cold: +(+(b.cold || 0)).toFixed(3), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst),
              dayT: +(+ctx.dayT).toFixed(4), dayPh: +(+ctx.dayPh).toFixed(4), day: ctx.day, C, nearFire: !!ctx.nearFire, indoor: !!ctx.indoor, indoorF: ctx.indoorF, fireF: ctx.fireF || 0, wind: +(+(ctx.windExposure || 0)).toFixed(3), sh: +(+(ctx.villageShelter || 0)).toFixed(3), warmth: ctx.warmth, night: !!ctx.night }) + '\n');
          }
        }
      } catch (e) {}
      return r;
    };
    bDone = true;
  }
  if (vDone && bDone) clearInterval(iv);
}, 50);
if (iv.unref) iv.unref();
// [T2262] 칸 물음 길 찾기 ms — 30초마다 존의 `_t2262Stat` 사본을 T2116_OUT 곁 파일(…-reach.json)에 통째로 씀(읽기만)
if (OUT) {
  const iv2 = setInterval(() => {
    try {
      const Z = process.mainModule && process.mainModule.exports; if (!Z || typeof Z.__testBind !== 'function') return;
      const S = Z.__testBind()._t2262Stat; if (!S) return;
      fs.writeFileSync(OUT.replace(/\.jsonl?$/, '') + '-reach.json', JSON.stringify(S));
    } catch (e) {}
  }, 30000);
  if (iv2.unref) iv2.unref();
}
