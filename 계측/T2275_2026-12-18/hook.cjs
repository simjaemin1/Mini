'use strict';
// T2275 재기(제품 0 · 값 무변): 시각 못 박기 + 캐러밴 귀로 길 조각 시간. villages · zone 글자를 메모리 안에서만 감싼다(이름 바꾸고 같은 이름 감싸개).
//   startReturnLeg 한 번마다 한 줄 → /root/t2103/cur/t2275.jsonl : ms · 조각 ms · 부른 수 · 점 수 · 잇기 짝(같은 부름 안 되풀이 · 판 전체 되풀이) · 캐러밴 id · 짝(from→to)
//   tickCaravanBodies 한 번이 20 ms 넘으면 한 줄(tcb).
require('/home/user/dist/scripts/lib-epoch-pin.js');
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'), Module = require('module'), OUT = process.env.T2275_OUT || '/root/t2103/cur/t2275.jsonl';
const W = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
const G = globalThis.__T75 = { ms: {}, n: {}, depth: {}, pairs: null, seen: new Map(), cur: null,
  w(name, fn, self, a) {
    G.depth[name] = (G.depth[name] | 0) + 1; const t = hr();
    if (name === 'link' && G.cur) { const k = a[0].x + ',' + a[0].y + '>' + a[1].x + ',' + a[1].y; G.cur.links++; if (G.cur.keys.has(k)) G.cur.dupIn++; else G.cur.keys.add(k); if (G.seen.has(k)) G.cur.dupRun++; G.seen.set(k, (G.seen.get(k) | 0) + 1); }
    try { return fn.apply(self, a); } finally { G.depth[name]--; if (G.depth[name] === 0) { G.ms[name] = (G.ms[name] || 0) + hr() - t; } G.n[name] = (G.n[name] || 0) + 1; } } };
const VN = { startReturnLeg: 'ret', setBodyPts: 'sbp', _t1320ChainOf: 'chainOf', _t1320Chain: 'chain', _t1320Link: 'link', _t1320Clear: 'clear', _t1320Snap: 'snap', _t1327BodyLink: 'bfs', tickCaravanBodies: 'tcb', _t1440ChainOk: 'chainOk' };
const ZN = { _edgeScan: 'edge', findCellFence: 'fence', isBlockedByWall: 'wall' };
const prev = Module._extensions['.js'];
function wrapNames(s, map, bad) { for (const N of Object.keys(map)) { const k = 'function ' + N + '('; if (s.split(k).length !== 2) { bad.push(N); continue; }
  s = s.replace(k, 'function ' + N + '(...a) { return globalThis.__T75.w(' + JSON.stringify(map[N]) + ', __o' + N + ', this, a); }\nfunction __o' + N + '('); } return s; }
Module._extensions['.js'] = function (m, f) {
  const isZ = /[\\/]server[\\/]zone\.js$/.test(f), isV = /[\\/]server[\\/]villages\.js$/.test(f), isP = /[\\/]server[\\/]pathfind\.js$/.test(f);
  if (!isZ && !isV && !isP) return prev(m, f);
  if (isP) { let s = fs.readFileSync(f, 'utf8'); const bad = []; s = wrapNames(s, { findPath: 'pf' }, bad); W({ hooked: f, bad }); return m._compile(s, f); }
  let s = fs.readFileSync(f, 'utf8'); const bad = [];
  if (isZ && process.env.T2275_FINE !== '1') return m._compile(s, f);   // 벽 술어 감싸기는 T2275_FINE=1 판에서만(부름이 많아 감싸개 몫이 크다)
  s = wrapNames(s, isZ ? ZN : VN, bad);
  W({ hooked: f, bad });
  return m._compile(s, f);
};
const snap = () => ({ ms: Object.assign({}, G.ms), n: Object.assign({}, G.n) });
const diff = (s0) => { const d = {}, n = {}; for (const k of Object.keys(G.ms)) { const x = G.ms[k] - (s0.ms[k] || 0); if (x > 0.05) d[k] = +x.toFixed(2); } for (const k of Object.keys(G.n)) { const x = G.n[k] - (s0.n[k] || 0); if (x) n[k] = x; } return { d, n }; };
const _w = G.w;
G.w = function (name, fn, self, a) {
  if (name === 'ret') {
    const body = a[0], c = body && body.c; G.curId = c && c.id; const s0 = snap(), t = hr(); const was = G.cur; G.cur = { links: 0, dupIn: 0, dupRun: 0, keys: new Set() };
    let r; try { r = _w(name, fn, self, a); } finally {
      const ms = hr() - t, { d, n } = diff(s0);
      W({ ret: 1, at: Date.now(), ms: +ms.toFixed(2), id: c && c.id, from: c && c.from && c.from.name, to: c && c.to && c.to.name, t661: !!(body._t661 && body._t661.leg), npts: body.pts ? body.pts.length : null, links: G.cur.links, dupIn: G.cur.dupIn, dupRun: G.cur.dupRun, d, n });
      G.cur = was;
    }
    return r;
  }
  if (name === 'tcb') {
    const s0 = snap(), t = hr(); let r; try { r = _w(name, fn, self, a); } finally { const ms = hr() - t; if (ms > 20) { const { d, n } = diff(s0); W({ tcb: 1, at: Date.now(), ms: +ms.toFixed(2), d, n }); } }
    return r;
  }
  if (name === 'link') { const s0 = snap(), t = hr(); let r; try { r = _w(name, fn, self, a); } finally { const ms = hr() - t; if (ms > 2) { const { d, n } = diff(s0); W({ slow: 1, at: Date.now(), ms: +ms.toFixed(2), id: G.curId, a: [a[0].x, a[0].y], b: [a[1].x, a[1].y], out: r ? r.length : null, d, n }); } } return r; }
  return _w(name, fn, self, a);
};
// T2275 표 비트 판 — 10초마다 견줌 셈(=verify) · 문 표 답/모름
setInterval(() => { try { const V = require('/home/user/dist/server/villages.js'); const Z = process.mainModule && process.mainModule.exports; const g = Z && Z.__t734V ? Z.__t734V.gates : null; W({ t2275: 1, at: Date.now(), v: V.__t2275 ? V.__t2275() : null, gates: g }); } catch (e) { W({ t2275err: String(e) }); } }, 10000).unref();
