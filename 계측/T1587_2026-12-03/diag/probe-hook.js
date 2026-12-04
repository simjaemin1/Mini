'use strict';
// (T1587 진단 귀 — 읽기만 · 제품 무변) 프레임마다 마을 20 · 34(T1587_VIDS) 의 진행 칸 지문을 바뀔 때만 jsonl 로. env T1587_LOG=<파일>
const fs = require('fs'), path = require('path');
if (!process.env.T577_SEED || !/server[\/\\]zone\.js$/.test(process.argv[1] || '')) return;
const LOG = process.env.T1587_LOG || ''; if (!LOG) return;
const VIDS = (process.env.T1587_VIDS || '20,34').split(',').map(Number);
const RES = process.env.T577_RESUMED === '1' ? 1 : 0;
const out = (o) => { try { fs.appendFileSync(LOG, JSON.stringify(o) + '\n'); } catch (e) {} };
const sz = (x) => (x == null ? null : (x.size != null ? x.size : (Array.isArray(x) ? x.length : (typeof x === 'object' ? Object.keys(x).length : x))));
if (RES) { try { const D = path.dirname(LOG); for (const x of ['', '-wal', '-shm']) if (fs.existsSync(path.join(D, 'w.db' + x)) && !fs.existsSync(path.join(D, 'cut.db' + x))) fs.copyFileSync(path.join(D, 'w.db' + x), path.join(D, 'cut.db' + x)); } catch (e) {} }   // 다시 뜬 쪽 — 부팅 전 저장 순간 DB 사본(읽기만)
let lastG = '', V = null, frame = 0, dayNow = -1, dayFrame = 0; const last = {};
function row(v, S) {
  const e = v.econ || {}, P = S.deps && S.deps.players;
  let bodies = 0, tasks = {}, nTask = 0;
  for (const pid of (v.npcPids || [])) { const b = P && P.get(pid); if (b) { bodies++; if (b._lifeTask) { nTask++; const k = b._lifeTask.k || b._lifeTask.type || '?'; tasks[k] = (tasks[k] || 0) + 1; } } }
  return { pop: v.pop, np: (v.npcPids || []).length, bodies, econN: e.npcs ? e.npcs.length : null, farm: sz(v._farmSet), dry: sz(v._drySet), pot: sz(v._potSet), crop: sz(v._crop), rich: sz(v._gameRich), mTk: v._mTk, mCl: v._mCl, mSt: v._mSt, farmN: v._farmN, dryN: v._dryN, terr: sz(v._terrSet), claim: sz(v._claim), clearCrew: v._clearCrew, tasks, nTask, bxQ: sz(v._bxQ), site: v._site ? [v._site.cx, v._site.cy, v._site.stage] : null, t1207: sz(v._t1207Pend), frontier: v._frontier ? 1 : 0 };
}
function install(VX) {
  V = VX; const _g = V.onGameTick;
  V.onGameTick = function () {
    const r = _g.apply(this, arguments);
    try {
      const S = V.__t740 && V.__t740(); if (!S || !S.world) return r;
      frame++; const d = S.world.day | 0; if (d !== dayNow) { dayNow = d; dayFrame = 0; } else dayFrame++;
      if (d < 43 || d > 48) return r;
      if (V.__t1198 && dayFrame <= 1 && lastG !== d + ':' + dayFrame) { lastG = d + ':' + dayFrame; let on = null; try { on = V.__t1198.on(); } catch (e) {} out({ G: 1, res: RES, f: frame, day: d, df: dayFrame, on, st: Object.assign({}, V.__t1198.stat) }); }
      (S.villages || []).forEach((v, ix) => {
        if (!VIDS.includes(ix)) return;
        const o = row(v, S), fp = JSON.stringify(o);
        if (fp !== last[ix]) { last[ix] = fp; out({ res: RES, f: frame, day: d, df: dayFrame, v: ix, db: v.dbId, tj: S.tickJobs ? 1 : 0, t731: S._t731 ? 1 : 0, ...o }); }
      });
    } catch (e) { out({ err: String(e && e.message).slice(0, 200) }); }
    return r;
  };
}
const Module = require('module'), _load = Module._load; let wrapped = false;
Module._load = function () { const ex = _load.apply(this, arguments); if (!wrapped && ex && typeof ex.onGameTick === 'function' && typeof ex.__t740 === 'function') { wrapped = true; install(ex); } return ex; };
