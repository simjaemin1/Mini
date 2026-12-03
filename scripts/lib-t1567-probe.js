'use strict';
// (@regress 없음 — 러너 밖 · T1567 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1567-probe.js — 어부 자리 저울 판의 어장 재고 · 저울 계수(T1567) ===
//   쓰는 법: T1567_PROBE=<폴더> T1567_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1567-probe.js" node scripts/server-baseline-check.js --make … --vclock
//   → <폴더>/stock-<팔>-<시드>.json
//   ⚠env `T1567_PROBE` 가 없거나 아이 존(`T577_SEED` · argv[1] = server/zone.js)이 아니면 아무것도 안 건다.
//   재는 것: 5날마다 마을마다 "어부 몸이 서 본 일터"(`npc._workSite` — 판 내내 모음)의 던질 원판(반경 DRAW_R 셀) 재고 비 — `fishCells` 를 읽기만(`rec()` 는 재생을 쓰므로 안 부른다 · 빠진 칸 = 가득 CELL_K).
//     마을마다 그날의 가장 낮은 칸 → 마을마다 판 내내 가장 낮은 값 · 판 전체 가장 낮은 값 · 마지막 표본 날 마을 평균.
//     + `_t1567Probe.stat()`(저울 부른 수 · 옮김 · 머묾 · 닿음 아직 · 후보).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1567_PROBE && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1567_PROBE, ARM = process.env.T1567_ARM || 'x', SEED = process.env.T577_SEED;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(DIR, `stock-${ARM}-${SEED}.json`);
const Module = require('module');
const SNIP_V = `\n;(function(){ var H = global.__T1567P; if (!H) return; try { H.state = state; H.probe = (module.exports.__labProbe || {})._t1567Probe || null; H.hit = (H.hit||0)+1;
  var lt = module.exports.npcLifeTick;
  if (lt) module.exports.npcLifeTick = function(npc, now){ var r = lt.apply(this, arguments); try { H.life(npc); } catch (e) { H.err(e); } return r; };
} catch (e) { H.err(e); } })();\n`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string' && filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + SNIP_V;
  return _compile.apply(this, arguments);
};
const E = require(path.join(ROOT, 'sim', 'economy-sim'));
const rec = { seed: +SEED, arm: ARM, lastDay: 0, err: null, samples: 0, vmin: {}, gmin: 1, gminAt: null, lastMean: null, meanByDay: [], stat: null, sites: { n: 0, villages: 0 } };
const H = global.__T1567P = { state: null, probe: null, err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); } };
let last = -1;
const bodySites = new Map();   // 마을 id → Map(칸 키 → {x,y}) — 어부 몸이 서 있던 일터(표본 날 사이 모음)
H.life = (npc) => {
  if (npc.simJob !== 'fisher') return; const ws = npc._workSite; if (!ws || ws.x == null) return;
  let m = bodySites.get(npc.simVillageId); if (!m) bodySites.set(npc.simVillageId, m = new Map());
  const k = Math.floor(ws.x / 32) + ',' + Math.floor(ws.y / 32); if (!m.has(k)) m.set(k, { x: ws.x, y: ws.y });
};
function discAt(F, x, y) {
  const R = F.CFG.DRAW_R, K = F.CFG.CELL_K, cells = F.fishCells, cx = Math.floor(x / 32), cy = Math.floor(y / 32); let s = 0, n = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; if (F.T1596_FISH_DAY && F._t1596W && !F._t1596W(cx + dx, cy + dy)) continue; const r = cells.get((cx + dx) + '_' + (cy + dy)); s += r ? r.s : K; n++; }
  return n ? s / n / K : 1;
}
function sample(day) {
  const F = require(path.join(ROOT, 'server', 'fishing.js'));
  const st = H.state; if (!st || !st.byDbId) return;
  let sumM = 0, nM = 0;
  for (const [vid, m] of bodySites) {
    const vil = st.byDbId.get(vid); if (!vil || !m.size) continue;
    let vmin = Infinity; for (const q of m.values()) { const v = discAt(F, q.x, q.y); if (v < vmin) vmin = v; }
    const id = vil.name || vid; const cur = rec.vmin[id];
    if (cur == null || vmin < cur) rec.vmin[id] = +vmin.toFixed(4);
    if (vmin < rec.gmin) { rec.gmin = +vmin.toFixed(4); rec.gminAt = { v: id, day }; }
    sumM += vmin; nM++; rec.sites.n += m.size;
  }
  if (nM) { rec.lastMean = +(sumM / nM).toFixed(4); rec.meanByDay.push([day, rec.lastMean, nM]); rec.sites.villages = nM; }
  rec.samples++;
}
function save() { rec.dbg = { hit: H.hit || 0, st: !!H.state, by: !!(H.state && H.state.byDbId), n: H.state && H.state.byDbId && H.state.byDbId.size, bs: bodySites.size }; try { if (H.probe && H.probe.stat) rec.stat = H.probe.stat(); } catch (e) {} try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
const _t = E.tickVillage;
E.tickVillage = function (v, day) {
  if (day !== last) { if (last > 0 && last % 5 === 0) { try { sample(last); } catch (e) { H.err(e); } } if (last > 0 && last % 20 === 0) save(); last = day; rec.lastDay = day; }
  return _t.apply(this, arguments);
};
process.on('exit', () => { try { if (last > 0) sample(last); } catch (e) { H.err(e); } save(); });
