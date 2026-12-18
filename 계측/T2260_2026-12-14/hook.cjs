'use strict';
// T2260 재기(제품 0 · 값 무변): 시각 못 박기(lib-epoch-pin) + 청크 깸 조각 시간. 존 · chunk 글자를 메모리 안에서만 감싼다(이름 바꾸고 같은 이름 감싸개).
//   updateActiveChunks 한 번에 깬 청크가 있으면 한 줄: 그 부름 ms · 깬 수 · 조각(gen 굽기 · ovf 넘침 · bld 건물 싣기 · room 방 · send 방송 · act 깸 전체) · 그 틱의 rebuildSpatialIndex ms(다음 부름) → /root/t2103/cur/t2260.jsonl
require('/home/user/dist/scripts/lib-epoch-pin.js');
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'), Module = require('module'), OUT = '/root/t2103/cur/t2260.jsonl';
const W = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
const G = globalThis.__T60 = { ms: {}, n: {}, pend: null,
  w(name, fn, self, a) { const t = hr(); try { return fn.apply(self, a); } finally { G.ms[name] = (G.ms[name] || 0) + hr() - t; G.n[name] = (G.n[name] || 0) + 1; } } };
const ZN = ['updateActiveChunks', 'activateChunk', 'materializeBuildingsInChunk', 'roomsScanChunk', 'rebuildSpatialIndex', 'deactivateChunk'];
const CN = ['generateChunkResources', 'overflowInto'];
const SH = { updateActiveChunks: 'uac', activateChunk: 'act', materializeBuildingsInChunk: 'bld', roomsScanChunk: 'room', rebuildSpatialIndex: 'idx', deactivateChunk: 'deact', generateChunkResources: 'gen', overflowInto: 'ovf' };
const prev = Module._extensions['.js'];
function wrapNames(s, names, bad) { for (const N of names) { const k = 'function ' + N + '('; if (s.split(k).length !== 2) { bad.push(N); continue; }
  s = s.replace(k, 'function ' + N + '(...a) { return globalThis.__T60.w(' + JSON.stringify(SH[N]) + ', __o' + N + ', this, a); }\nfunction __o' + N + '('); } return s; }
Module._extensions['.js'] = function (m, f) {
  const isZ = /[\\/]server[\\/]zone\.js$/.test(f), isC = /[\\/]server[\\/]chunk\.js$/.test(f);
  if (!isZ && !isC) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const bad = [];
  if (isC) s = wrapNames(s, CN, bad);
  if (isZ) {
    s = wrapNames(s, ZN, bad);
    const B = "broadcast({ type: 'resources_spawn', resources: spawned });";
    if (s.split(B).length !== 2) bad.push('send'); else s = s.replace(B, "globalThis.__T60.w('send', () => " + B.replace(/;$/, '') + ", null, []); globalThis.__T60.nres = (globalThis.__T60.nres || 0) + spawned.length;");
  }
  W({ hooked: f, bad });
  return m._compile(s, f);
};
// 틱 머리마다(updateActiveChunks 부름) 앞 부름 몫을 적는다 — 깬 것이 있었던 부름만
let last = null;
const snap = () => ({ ms: Object.assign({}, G.ms), n: Object.assign({}, G.n), nres: G.nres || 0 });
setImmediate(function arm() {
  const Z = process.mainModule && process.mainModule.exports;
  if (!G.armed) { G.armed = 1; }
});
// updateActiveChunks 를 한 번 더 감싸 부름마다 차를 잰다
const _w = G.w;
G.w = function (name, fn, self, a) {
  if (name !== 'uac') return _w(name, fn, self, a);
  const s0 = snap(), t = hr();
  try { return _w(name, fn, self, a); } finally {
    const nAct = (G.n.act || 0) - (s0.n.act || 0);
    if (last) { last.idx = +(((G.ms.idx || 0) - last._idx0)).toFixed(2); W(last); last = null; }
    if (nAct > 0) {
      const d = {}; for (const k of Object.keys(G.ms)) { const x = G.ms[k] - (s0.ms[k] || 0); if (x > 0.01 && k !== 'uac') d[k] = +x.toFixed(2); }
      last = { at: Date.now(), ms: +(hr() - t).toFixed(2), nAct, nDeact: (G.n.deact || 0) - (s0.n.deact || 0), nres: (G.nres || 0) - s0.nres, d, _idx0: G.ms.idx || 0 };
    }
  }
};
// T2260 켬 판 — 10초마다 줄 셈(늦게 깬 수 · 기다림 ms) 한 줄
setInterval(() => { try { const Z = process.mainModule && process.mainModule.exports; const S = Z && Z.__t2002Bind && Z.__t2002Bind().t2260 ? Z.__t2002Bind().t2260() : null; if (S) W({ t2260: 1, at: Date.now(), on: S.on, budget: S.budget, stat: S.stat, want: S.want.length }); } catch (e) {} }, 10000).unref();
