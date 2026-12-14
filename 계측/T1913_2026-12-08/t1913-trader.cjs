'use strict';
// T1913 덧 관찰기(읽기만 · 제품 0): 행상 빠짐 갈래. 캐러밴(world.caravans.push · 날마다 훑기)의 행상을 적어 두고,
//   마을 npcs 배열 인스턴스의 splice 를 감싸 그 행상이 빠질 때 부른 자리(스택에서 sim/ · server/ 첫 줄)를 센다.
//   splice 밖(배열 갈음)으로 빠진 행상은 날마다 "마을 npcs 에 없음"으로 따로 센다. → <T577_OUT>.t1913.json
const fs = require('fs');
if (!process.env.T577_OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const OUT = process.env.T577_OUT + '.t1913.json';
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const T = new Map();   // trader → { cid, from(v), gone: null|why }
const why = {}, ev = [];
const frame = () => { const L = String(new Error().stack).split('\n').slice(3); for (const l of L) { const m = l.match(/at (?:(\S+) )?\(?.*[\\/]((?:sim|server)[\\/][^:]+):(\d+)/); if (m && !/t1913|t1901/.test(l)) return (m[1] || '?') + ' ' + m[2].replace(/\\/g, '/') + ':' + m[3]; } return '?'; };
function inst(v) {
  const a = v.npcs; if (!Array.isArray(a) || a._t1913) return;
  const sp = a.splice; Object.defineProperty(a, '_t1913', { value: 1 });
  Object.defineProperty(a, 'splice', { value: function () { const out = sp.apply(this, arguments);
    for (const p of out) { const r = p && T.get(p); if (r && !r.gone) { const f = frame(); r.gone = f; why[f] = (why[f] || 0) + 1; ev.push([r.d, r.cid, r.fromN, f]); } }
    return out; }, writable: true, configurable: true });
}
function reg(c, d) { if (c && c.trader && !T.has(c.trader) && c.from) T.set(c.trader, { cid: c.id, from: c.from, fromN: c.from.name, d, gone: null }); }
let wrapped = false;
const t = setInterval(() => {
  if (wrapped) { clearInterval(t); return; }
  const B = find(/[\\/]server[\\/]bandits\.js$/), V = find(/[\\/]server[\\/]villages\.js$/);
  if (!B || !V || typeof B.dayTick !== 'function' || !V.__t1551) return;
  const dt0 = B.dayTick;
  B.dayTick = function () {
    try { const st = V.__t1551.st(); const W = st && st.world;
      if (W) { const d = W.day | 0;
        for (const v of W.villages || []) inst(v);
        const C = W.caravans; if (Array.isArray(C)) { for (const c of C) reg(c, d);
          if (!C._t1913) { const pu = C.push; Object.defineProperty(C, '_t1913', { value: 1 }); Object.defineProperty(C, 'push', { value: function () { const n = pu.apply(this, arguments); for (const c of arguments) reg(c, (W.day | 0)); return n; }, writable: true, configurable: true }); } }
        for (const [p, r] of T) { if (!r.gone && r.from && Array.isArray(r.from.npcs) && r.from.npcs.indexOf(p) < 0) { r.gone = '배열 갈음(splice 밖)'; why[r.gone] = (why[r.gone] || 0) + 1; ev.push([d, r.cid, r.fromN, r.gone]); } }
        if (d % 5 === 0) fs.writeFileSync(OUT, JSON.stringify({ day: d, traders: T.size, why, ev }));
      } } catch (e) { try { fs.writeFileSync(OUT + '.err', String(e.stack || e)); } catch (_) {} }
    return dt0.apply(this, arguments);
  };
  wrapped = true;
}, 5);
t.unref && t.unref();
process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ end: 1, traders: T.size, why, ev })); } catch (_) {} });
