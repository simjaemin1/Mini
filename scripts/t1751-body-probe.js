// (@regress 없음 — 판 자 탐침 · 읽기만 · 제품 무변) T1751: 마을 몇의 몸마다 모든 칸을 날 경계 · 재기동 첫 틱 · 종료 때 JSON 으로 떠 둔다.
// env: T1751_PROBE=<폴더> · T1751_VILS=8,49,3 · T1751_DAYS=61,62(그날로 넘어간 첫 관찰 때 뜸)
'use strict';
const A1 = process.argv[1] || '';
if (!process.env.T1751_PROBE || !/server[\/\\]zone\.js$/.test(A1)) return;
const fs = require('fs'), path = require('path');
const DIR = process.env.T1751_PROBE; fs.mkdirSync(DIR, { recursive: true });
const VILS = new Set(String(process.env.T1751_VILS || '8,49,3').split(',').map(Number));
const DAYS = new Set(String(process.env.T1751_DAYS || '61,62').split(',').map(Number));
const TAG = (String(process.env.T1308_KEEP_IN || '').match(/keep-(\d+)\.json$/) || [0, '0'])[1];
let V = null, firstDone = false, seen = new Set();
const enc = (x, d) => { if (x == null || typeof x !== 'object') return typeof x === 'function' ? undefined : x; if (d > 4) return '…';
  if (x instanceof Map) return { $M: [...x].slice(0, 50).map(([k, v]) => [enc(k, d + 1), enc(v, d + 1)]), n: x.size };
  if (x instanceof Set) return { $S: [...x].slice(0, 50).map((v) => enc(v, d + 1)), n: x.size };
  if (Array.isArray(x)) return x.length > 60 ? { $len: x.length, head: x.slice(0, 5).map((v) => enc(v, d + 1)) } : x.map((v) => enc(v, d + 1));
  const pr = Object.getPrototypeOf(x); if (pr !== Object.prototype && pr !== null) return '<' + (pr.constructor && pr.constructor.name) + '>';
  const o = {}; for (const k of Object.keys(x)) { const v = enc(x[k], d + 1); if (v !== undefined) o[k] = v; } return o; };
function dump(why) {
  try { if (!V) V = require(path.join(path.resolve(path.dirname(A1), '..'), 'server', 'villages.js')); const st = V.__t1461.st(); const P = st.deps && st.deps.players; if (!P) return;
    const out = { why, seg: TAG, lastGameDay: st.lastGameDay, econDay: cur, worldDay: st.world && st.world.day, at: Date.now(), vils: {} };
    for (const v of st.villages || []) { if (!VILS.has(v.dbId)) continue; const bodies = [];
      (v.npcPids || []).forEach((pid, i) => { const b = P.get(pid); if (!b) { bodies.push({ i, pid, missing: true }); return; } const o = {}; for (const k of Object.keys(b)) { if (k === 'socket' || k === 'ws') continue; const e = enc(b[k], 0); if (e !== undefined) o[k] = e; } bodies.push({ i, pid, o }); });
      const eo = {}; if (v.econ) for (const k of Object.keys(v.econ)) { if (k === 'npcs') continue; const e = enc(v.econ[k], 0); if (e !== undefined) eo[k] = e; }
      const so = {}; for (const k of Object.keys(v)) { if (k === 'econ' || k === 'npcPids') continue; const e = enc(v[k], 1); if (e !== undefined) so[k] = e; }
      out.vils[v.dbId] = { pop: v.pop, econN: v.econ && v.econ.npcs ? v.econ.npcs.length : null, bodies, econ: eo, sv: so }; }
    if (process.env.T1764_HUNT === '1') { try { const B = V.t1331Probe && V.t1331Probe.w(); const bm = [];   // ★[T1764] 짐승 몸 표의 보인 몸(mat · mid) · 모든 마을 사냥꾼 몸의 사냥 칸
        if (B) for (const b of B.W.bodies.values()) if (b.mat || b.mid != null || b.tr) bm.push([b.id, b.mat, b.mid, b.tr, b.cx, b.cy, b.hp, b.home]);
        const hs = []; for (const v of st.villages || []) (v.npcPids || []).forEach((pid, i) => { const b = P.get(pid); if (!b || b.simJob !== 'hunter') return; const o = {}; for (const k of Object.keys(b)) if (/hunt|1393|1195|_lifeAct$|_lifeTask$|^x$|^y$|_workSite|target/i.test(k)) { const e = enc(b[k], 1); if (e !== undefined) o[k] = e; } hs.push({ v: v.dbId, i, o }); });
        let mobs = null, h93 = null; try { const WL = require(require('path').join(__dirname, '..', 'server', 'wildlife.js')); mobs = WL._t1416Mobs ? WL._t1416Mobs() : null; h93 = WL.t1393Stat ? WL.t1393Stat() : null; } catch (e) { mobs = String(e); }
         out.hunt = { bm, hs, mobs, h93 }; } catch (e) { out.huntErr = String(e && e.stack); } }
    if (process.env.T1751_WORLD === '1' && st.world) { const wo = {}; for (const k of Object.keys(st.world)) { if (k === 'villages') continue; const e = enc(st.world[k], 1); if (e !== undefined) wo[k] = e; } out.world = wo; }
    fs.writeFileSync(path.join(DIR, `${why}.s${TAG}.json`), JSON.stringify(out)); } catch (e) { try { fs.appendFileSync(path.join(DIR, 'err.txt'), String(e && e.stack) + '\n'); } catch (er) {} } }
const ROOT = path.resolve(path.dirname(A1), '..');
const E1 = require(path.join(ROOT, 'sim', 'economy-sim.js'));
let cur = -1;
const _t = E1.tickVillage;
E1.tickVillage = function (v, day) {   // econ 날이 바뀐 첫 마을 틱 = 앞 날 끝(그 날 마을 일을 하기 전)
  if (day !== cur) { if (cur < 0 && TAG !== '0') dump('first'); cur = day; for (const D of DAYS) if (!seen.has(D) && day >= D) { seen.add(D); dump('d' + D); } }
  return _t.apply(this, arguments);
};
process.on('exit', () => dump('exit'));
