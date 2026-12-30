// T2458 — 계측용 앞 끼움(-r): 물 마을 셈의 150칸 문을 뗀다(가장 가까운 마을 · 거리 무제한). 제품 파일은 안 만진다. 같은 규칙이 "어느 물에서나" 서는 세계를 보려는 것.
const M = require('module'), path = require('path'), o = M._load; let done = false;
M._load = function (r, p, m) { const e = o.apply(this, arguments); if (!done && /villages(\.js)?$/.test(r) && e && typeof e.waterVillageAt === 'function' && typeof e.clientVillages === 'function') { done = true; const T = new Map();
  let vs = null; e.waterVillageAt = (x, y) => { const cx = x / 32, cy = y / 32; if (!vs || !vs.length) vs = e.clientVillages() || []; let b = null, bd = Infinity; for (const v of vs) { const d = Math.hypot(v.cx - cx, v.cy - cy); if (d < bd) { bd = d; b = v; } } if (!b) return null;
    let v = T.get(b.id); if (!v) { v = near0(b.cx * 32 + 16, b.cy * 32 + 16); if (v) T.set(b.id, v); } return v; }; } return e; };
let near0 = null; const _l = M._load; M._load = function (r, p, m) { if (!near0) { const e = o.apply(this, arguments); if (/villages(\.js)?$/.test(r) && e && typeof e.waterVillageAt === 'function') { near0 = e.waterVillageAt; return _l.apply(this, arguments); } return e; } return _l.apply(this, arguments); };
