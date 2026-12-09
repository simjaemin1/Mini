'use strict';
// (@regress 없음 — T1867 계측 · 제품 0) 셋째 겨울 두 팔 관찰기. NODE_OPTIONS 맨 앞에 --require 이 파일 · T1867_OBS=<폴더>. zone 아이에서만.
//   ① 저울 칸: 마을-날마다 [id, f(_fuelCov), 합리 피커 길(v._t1226 있음), need(그날 모자란 일), vs.lumberjack(30날 반감 평활 값), 평활 값이 가장 큰 일, 그 값, 나무꾼 수] → <폴더>/scale.jsonl
//   ② 추위 죽음: 추위 한 걸음이 HP 를 0 으로 만든 몸 [날, 마을, pid, econ 나이, f, 하는 일] → <폴더>/colddead.jsonl
//   ③ T1867_BEDHOOK=1 (ⓒ₂ 계측 ㉡ — 메모리 안 글자 덧붙임 · 제품 0): 하는 일이 취침 · 휴식인 마을 몸은 제 침대 칸으로 집 안을 판정.
//      `server/zone.js` 컴파일 때 `_t1518IndoorFn` 한 줄을 바꾼다 · 바꾼 파일 이름과 자리 수를 <폴더>/hook.txt 에 적는다.
const path = require('path'), fs = require('fs'), Module = require('module');
const A1 = process.argv[1] || '';
if (!(process.env.T1867_OBS && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1867_OBS; try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
const ROOT = path.resolve(path.dirname(A1), '..');
if (process.env.T1867_BEDHOOK === '1') {
  const FROM = 'let _t1518IndoorFn = (p) => _t1867Indoor(p);';
  const TO = "let _t1518IndoorFn = (p) => ((p && (p._lifeAct === '취침' || p._lifeAct === '휴식') && p.npcBedX != null) ? _t1867Indoor({ isNpc: true, simVillageId: p.simVillageId, x: p.npcBedX, y: p.npcBedY, floor: 0 }) : _t1867Indoor(p));";
  const c0 = Module.prototype._compile;
  Module.prototype._compile = function (src, file) {
    if (file === path.join(ROOT, 'server', 'zone.js')) { const n = src.split(FROM).length - 1; src = src.replace(FROM, TO); try { fs.appendFileSync(path.join(DIR, 'hook.txt'), `${new Date().toISOString()} ${file} sites=${n}\n`); } catch (e) {} }
    return c0.call(this, src, file);
  };
}
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
let cur = -1, rows = [], wrapped = false; const vmap = new Map();
const r3 = (x) => (typeof x === 'number' && isFinite(x)) ? Math.round(x * 1000) / 1000 : null;
function wrap() {
  if (wrapped) return; wrapped = true;
  let SV; try { SV = require(path.join(ROOT, 'server', 'villages')); } catch (e) { return; }
  const f0 = SV.t1518NpcColdStep; if (typeof f0 !== 'function') return;
  SV.t1518NpcColdStep = function (p, dt, env) {
    const hp0 = p && p.hp; const n = f0.apply(this, arguments);
    try { if (n > 0 && p && !(hp0 - n > 0)) { const v = vmap.get(p.simVillageId); let age = null;
      if (v && p._econId != null) { const q = (v.npcs || []).find((x) => x.id === p._econId); if (q) age = q.age; }
      fs.appendFileSync(path.join(DIR, 'colddead.jsonl'), JSON.stringify([cur, p.simVillageId, p.pid, age, v ? r3(v._fuelCov) : null, p._lifeAct || null, p.simJob || null]) + '\n'); } } catch (e) {}
    return n;
  };
}
function flush() { if (cur > 0 && rows.length) try { fs.appendFileSync(path.join(DIR, 'scale.jsonl'), JSON.stringify({ d: cur, r: rows }) + '\n'); } catch (e) {} rows = []; }
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  wrap();
  if (day !== cur) { flush(); cur = day; }
  const r = _t.apply(this, arguments);
  try {
    if (v.dbId != null) vmap.set(v.dbId, v);
    const id = v._t55id != null ? v._t55id : v.id, S = v._t1226, VS = S && S.vs; let top = null, tv = -Infinity;
    if (VS) for (const j in VS) if (VS[j] > tv) { tv = VS[j]; top = j; }
    let lj = 0; for (const q of v.npcs || []) if (q.currentJob === 'lumberjack') lj++;
    rows.push([id, r3(v._fuelCov), S ? 1 : 0, S ? S.need : null, VS ? r3(VS.lumberjack) : null, top, top ? r3(tv) : null, lj]);
  } catch (e) {}
  return r;
};
process.on('exit', flush);
