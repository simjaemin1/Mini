// [T2338] 물 그림 앞 ↔ 뒤 화소 맞대기 — 한 페이지 · 같은 순간에 **옛 글**(`fixture-t2338-old-water.js`)과 지금 글로 화면을 통째로 그려 화소를 센다.
//   시계 둘(`performance.now` · `Date.now`)과 `Math.random` · 물 시각(`_t19.freezeT`)을 못 박은 한 동기 덩이 안에서 옛 → 새 → 옛 차례로 그린다.
//   옛 ↔ 옛(제 짝)이 0 이 아니면 그 장면은 잴 수 없는 장면이다(부르는 쪽이 빨강으로 센다).
//   `e2e-t2338-water-same`(CI 밖 · 실클라)와 `계측/T2338_2026-12-22/sameprobe.js`(다 자란 세계)가 같이 쓴다.
'use strict';
const path = require('path');
async function install(pg) {
  await pg.addScriptTag({ path: path.join(__dirname, 'fixture-t2338-old-water.js') });
  await pg.evaluate(() => {
    const OLD = window.__t2338Old = t2338OldWater(), NEW = { d: _drawWaterLayer, p: _drawPrisms };
    const box = (a, b, w) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { const q = i >> 2, x = q % w, y = (q / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : [x0, y0, x1, y1]; };
    const diff = (a, b) => { let n = 0, m = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3])); if (d) { n++; if (d > m) m = d; } } return [n, m]; };
    const hash = (a) => { let h = 2166136261; const u = new Uint32Array(a.buffer); for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return (h >>> 0).toString(16); };
    const use = (old) => { _drawWaterLayer = old ? OLD._drawWaterLayer : NEW.d; _drawPrisms = old ? OLD._drawPrisms : NEW.p; };
    const forget = () => { __wfReset(); OLD._wfPrev.wet = null; OLD._wfCache.key = null; OLD._wfCache.pending = false; };
    // 시계를 못 박고 fn 을 부른다 — phase = 그 자리 하루 시각(0.25 한낮 · 0.8 한밤) · null 이면 지금
    const frozen = (phase, fn) => {
      const pn = performance.now, dn = Date.now, rn = Math.random, T = pn.call(performance), D = dn() + (phase == null ? 0 : ((phase - worldPhase()) % 1 + 1) % 1 * worldClock.dayLengthMs), ft = _t19.freezeT;
      let s = 1; performance.now = () => T; Date.now = () => D; Math.random = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; _t19.freezeT = 37.25;
      const seed = () => { s = 1; };
      try { return fn(seed); } finally { performance.now = pn; Date.now = dn; Math.random = rn; _t19.freezeT = ft; use(false); }
    };
    // 화면째: 옛 → 새 → 옛 → 새. 먼저 산 · 지면 굽기가 가라앉을 때까지 새 글로 그려 둔다.
    window.__t2338Scene = (phase, warm) => frozen(phase, (seed) => {
      const shot = (old) => { use(old); seed(); render(); return ctx.getImageData(0, 0, canvas.width, canvas.height).data; };
      for (let i = 0; i < (warm || 40); i++) { use(false); render(); }
      // ★창 무늬는 걸어온 길을 탄다(물음 반경 40칸 밖은 앞 창에서 베낀 칸만 안다 — 옛 글부터 그렇다) ⇒ 둘 다 빈 데서 같은 창을 굽게 한다.
      forget(); shot(true); shot(false);
      const a = shot(true), b = shot(false), a2 = shot(true), b2 = shot(false), prisms = window.__waterDbg.prisms, png = window.__t2338Png ? canvas.toDataURL('image/png') : undefined;
      const px = canvas.width * canvas.height; use(false); _drawWaterLayer = () => true; seed(); render(); const dry = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let lum = 0, dark = 0; for (let i = 0; i < b.length; i += 4) { const v = b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11; lum += v; if (v < 3) dark++; }
      return { px, png, same: diff(a, b), where: box(a, b, canvas.width), rect: _wfCache.rect, self: diff(a, a2), selfNew: diff(b, b2), hOld: hash(a), hNew: hash(b), water: diff(b, dry)[0], prisms, lum: +(lum / px).toFixed(1), dark, cam: [_lastCamAbs.x, _lastCamAbs.y], phase: +worldPhase().toFixed(3) };
    });
    // 물 층만: 같은 무늬 위에 카메라를 옮겨 가며(걷는 꼴 · 창이 바뀌는 자리 포함) 옛 · 새
    const areaOf = (r) => (r ? r[2] * r[3] : 0);   // 물 없는 화면이면 네모가 없다
    window.__t2338Layer = (n, step) => frozen(null, () => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), out = { n: 0, bad: 0, max: 0, wet: 0, texBad: 0, empty: 0, area: 0, areaOld: 0 };
      const cam = w2i(myAbsRender.x, myAbsRender.y), was = uiCfg.waterHalf; forget();
      const draw = (f, x, y, t) => { g.setTransform(1, 0, 0, 1, 0, 0); for (let k = 0; k < 12; k++) { g.fillStyle = ['#7a5', '#a75', '#57a', '#eee'][k % 4]; g.fillRect(k * 200, 0, 200, H); } const on = f(g, W, H, x, y, t); return { on, d: g.getImageData(0, 0, W, H).data }; };
      let blank = null;
      for (let k = 0; k < n; k++) for (const half of [true, false]) {
        uiCfg.waterHalf = half; const x = cam.x + (k * step) * (k % 2 ? 1 : 0.3), y = cam.y + (k * step) * (k % 3 ? 0.5 : -0.4), t = 5 + k * 1.37;
        const a = draw(OLD._drawWaterLayer, x, y, t), b = draw(NEW.d, x, y, t); if (!blank) blank = draw(() => false, x, y, t).d;
        const [bad, m] = diff(a.d, b.d); out.n++; if (half) { out.area += areaOf(_wfCache.rect); out.areaOld += areaOf(OLD._wfCache.rect); } if (bad || a.on !== b.on) { out.bad++; out.max = Math.max(out.max, m); if (!out.where) out.where = { k, half, n: bad, box: box(a.d, b.d, W), rect: _wfCache.rect, cam: [x, y] }; } if (diff(b.d, blank)[0]) out.wet++; else out.empty++;
        // 올린 무늬(마스크 · 위상)의 바이트
        if (OLD._wfCache.msk && _wfCache.msk) { for (let i = 0; i < _wfCache.msk.length; i++) if (OLD._wfCache.msk[i] !== _wfCache.msk[i]) { out.texBad++; break; } }
      }
      uiCfg.waterHalf = was; return out;
    });
  });
}
const scene = (pg, phase, warm) => pg.evaluate(([s, w]) => window.__t2338Scene(s, w), [phase, warm]);
const layer = (pg, n, step) => pg.evaluate(([a, b]) => window.__t2338Layer(a, b), [n, step]);
module.exports = { install, scene, layer };
