// 로컬 꼴 판 지문 — 존(ZONE_ID 있음)만: listen 콜백 뒤(부팅 끝 · 틱 0) 한 번 · FP_SEC 초 뒤 한 번 마을 상태 지문을 FP_OUT 에 적는다
if (process.env.ZONE_ID && process.env.FP_OUT) {
  const fs = require('fs'), crypto = require('crypto'), http = require('http');
  const out = process.env.FP_OUT;
  const fp = (tag) => {
    try {
      const V = require(require('path').join(process.cwd(), 'server', 'villages.js'));
      const st = V.__p3Bind({}).state;
      const seen = new WeakSet();
      const rep = (k, v) => { if (typeof v === 'function') return undefined; if (v && typeof v === 'object') { if (seen.has(v)) return '[c]'; seen.add(v); } if (k === 'lastSeen' || k === 'ws') return undefined; return Object.is(v, -0) ? '-0' : v; };
      const vs = (st.villages || []).map((v) => [v.dbId, v.name, v.cx, v.cy, v.econ && v.econ.npcs ? v.econ.npcs.length : -1]);
      const h = crypto.createHash('sha256');
      for (const v of st.villages || []) { const s = new WeakSet(); h.update(JSON.stringify({ econ: v.econ, layout: v.layout, land: v.land }, (k, x) => { if (typeof x === 'function') return undefined; if (x && typeof x === 'object') { if (s.has(x)) return '[c]'; s.add(x); } return Object.is(x, -0) ? '-0' : x; }) || ''); }
      const rec = { tag, t: process.uptime(), n: vs.length, vs: crypto.createHash('sha256').update(JSON.stringify(vs)).digest('hex'), econ: h.digest('hex'), day: st.world ? st.world.day : null };
      fs.appendFileSync(out, JSON.stringify(rec) + '\n');
    } catch (e) { fs.appendFileSync(out, JSON.stringify({ tag, err: e.message }) + '\n'); }
  };
  const L = http.Server.prototype.listen;
  http.Server.prototype.listen = function (...a) {
    const i = a.findIndex((x) => typeof x === 'function');
    if (i >= 0) { const cb = a[i]; a[i] = function (...b) { const r = cb.apply(this, b); fp('boot'); setTimeout(() => fp('t' + (process.env.FP_SEC || 30)), 1000 * +(process.env.FP_SEC || 30)); return r; }; }
    return L.apply(this, a);
  };
}
