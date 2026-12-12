// T2136 덧 — T2128 who-hook 에 얹는 사냥 · 요양 관찰기(값 무변). NODE_OPTIONS 에서 who-hook 뒤에 싣는다.
//   5초마다 마을 몸 가운데 simJob 'hunter' 의 `_huntKil` 이 오른 만큼을 몸 · 마을별로 더하고(경계에서 비워지면 0 으로 다시 봄),
//   모든 마을 몸의 요양(`_rest`) 표본 수를 몸별로 센다. 60초마다 `T2128_OUT_FILE`.hunt.<pid>.json.
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const H = { kills: {}, vil: {}, rest: {}, samples: 0, t1195: null, err: null };
const last = new Map();
let Z = null, N = null, V = null;
function find() {
  if (!Z) for (const k of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(k) && require.cache[k].exports && typeof require.cache[k].exports.__t1861Bind === 'function') { Z = require.cache[k].exports; N = Z.__t1861Bind(); }
  const vk = path.join(ROOT, 'server', 'villages.js'); if (!V && require.cache[vk]) V = require.cache[vk].exports;
  return !!(N && V);
}
function vname(p) { try { const st = V.__t1551.st(), vil = st.byDbId && st.byDbId.get(p.simVillageId); return vil ? vil.name : String(p.simVillageId); } catch (e) { return '?'; } }
setInterval(() => {
  try {
    if (!find() || !N.players) return; H.samples++;
    for (const p of N.players.values()) {
      if (!p.isNpc || p.simVillageId == null) continue;
      if (p._rest) H.rest[p.pid] = (H.rest[p.pid] || 0) + 1;
      if (p.simJob !== 'hunter') continue;
      const k = p._huntKil || 0, l = last.get(p.pid) || 0;
      if (k > l) { const d = k - l; H.kills[p.pid] = (H.kills[p.pid] || 0) + d; const v = vname(p); H.vil[v] = (H.vil[v] || 0) + d; }
      last.set(p.pid, k);
    }
  } catch (e) { H.err = String(e && e.message); }
}, 5000).unref();
function dump() { try { if (V && V.t1195Stat) H.t1195 = V.t1195Stat(); if (process.env.T2128_OUT_FILE) fs.writeFileSync(process.env.T2128_OUT_FILE + '.hunt.' + process.pid + '.json', JSON.stringify(H)); } catch (e) {} }
setInterval(dump, 60000).unref(); process.on('exit', dump);
