'use strict';
// (@regress 없음 — T2116 계측 프리로드 · 제품 글자 0) 존에서만: ① 기온 날 밀기(econDayT + T2116_DSHIFT — T2074 꼴) ② 사람 플레이어 몸 걸음(Body.tick)의 ctx · 체력 · 몸 추위를 10초마다 한 줄 jsonl(T2116_OUT)
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!/server[\/\\]zone\.js$/.test(A1)) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = process.env.T2116_OUT, SH = +(process.env.T2116_DSHIFT || 0);
const fV = require.resolve(path.join(ROOT, 'server', 'villages')), fB = require.resolve(path.join(ROOT, 'server', 'body'));
let vDone = false, bDone = false, hDone = false;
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
  //   [T2146] 해코지 원한 한 줄씩 — 존이 부르는 `SimVillages.t1520Harm` 을 감싼다(값 무변 · 읽기만): 까닭 · 자리 · 값 줄(`__t1520.gatherVal` 정본) · 오른 몫 · 쌓인 원한 ÷ 선
  if (!hDone && require.cache[fV] && process.env.T2146_HARM) {
    const V = require.cache[fV].exports;
    if (typeof V.t1520Harm === 'function') {
      const G = require(path.join(ROOT, 'server', 'grudge')); const h0 = V.t1520Harm;
      V.t1520Harm = function (vil, pid, raw, why, it, x, y, opt) {
        const d = h0.apply(this, arguments);
        try {
          let gv = null; try { const q = V.__t1520 && V.__t1520.gatherVal ? V.__t1520.gatherVal(vil, raw, x, y) : null; if (q) gv = { val: +(+q.val).toFixed(3), val0: +(+q.val0).toFixed(3), L: Math.round(q.L) }; } catch (e) {}
          const tot = G.harmOf ? G.harmOf(vil.econ, pid) : null;
          fs.appendFileSync(process.env.T2146_HARM, JSON.stringify({ at: Date.now(), vid: vil.dbId, vil: vil.name, cx: vil.cx, cy: vil.cy, pid, why, it, x: Math.round(x), y: Math.round(y), raw, gv, d: +(+d || 0).toFixed(4), tot: tot == null ? null : +tot.toFixed(4), th: G.TH != null ? G.TH : null }) + '\n');
        } catch (e) {}
        return d;
      };
      hDone = true;
    }
  }
  if (vDone && bDone && (hDone || !process.env.T2146_HARM)) clearInterval(iv);
}, 50);
if (iv.unref) iv.unref();
