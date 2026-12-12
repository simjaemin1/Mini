// T2149 덧 관찰기(값 무변) — 실체 싸움(war-live)의 궤주 문: 몸이 꺾이는 순간 사기 목표의 항을 적는다.
//   sim/battle-core.js `updateMorale` 몸 고리 끝에 한 줄 · server/war-live.js `buildRes` 머리에 한 줄(그 싸움 요약을 내보냄)
//   NODE_OPTIONS 에 t2143-hook.cjs 와 함께(그 파일의 $T2143_OUT/w-<pid>.jsonl 에 이어 씀 · 요약 줄 바로 뒤에 그 싸움의 battle 줄이 온다)
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T2143_OUT; if (!OUT) return;
fs.mkdirSync(OUT, { recursive: true });
const F = path.join(OUT, 'w-' + process.pid + '.jsonl');
const put = (o) => { try { fs.appendFileSync(F, JSON.stringify(o) + '\n'); } catch (_) { } };
const r3 = (x) => Math.round(x * 1000) / 1000;
const MRL0 = { champion: 1.0, spear: 0.85, pike: 0.80, greataxe: 0.80, dagger: 0.72, archer: 0.70, slinger: 0.68, militia: 0.62 };
const WM = new WeakMap();   // 싸움 ctx 에 칸을 달지 않는다(스냅 저장 무변)
globalThis.__T2149M = function (ctx, u, fN, eN, rN, champ, myRel, enRel, commit, wound, A) {
  let S = WM.get(ctx); if (!S) { S = { A: { brk: [], minT: 9, minAt: null }, B: { brk: [], minT: 9, minAt: null } }; WM.set(ctx, S); }
  const s = S[u.side]; if (!s) return;
  const odds = 0.45 * ((A.self ? fN + 1 : fN) - eN) / (fN + eN + 1);
  const comp = { base: MRL0[u.type] || 0.8, odds: r3(odds), contag: r3(-0.22 * rN), champ: 0.20 * champ, relcas: r3(enRel - myRel), abs: r3(-0.5 * myRel), commit: A.nocommit ? 0 : r3(0.38 * commit), wound: r3(-0.30 * wound * (A.wound ? 1 : (1 - commit))), form: u.form === 'wall' ? 0.30 : u.form === 'circle' ? 0.15 : u.form === 'open' ? -0.08 : 0, broken: u.broken ? -0.18 : 0, army: ctx.sides[u.side].armyMrl != null ? r3(ctx.sides[u.side].armyMrl) : null, fN, eN, type: u.type, t: r3(ctx.t || 0) };
  const tgt = comp.base + comp.odds + comp.contag + comp.champ + comp.relcas + comp.abs + comp.commit + comp.wound + comp.form + comp.broken;
  comp.tgt = r3(comp.army != null && comp.army < 1 ? tgt * Math.max(0, comp.army) : tgt); comp.mrl = r3(u.mrl);
  if (u.routing && !u._rPrev && s.brk.length < 400) s.brk.push(comp);
  if (!u.routing && comp.tgt < s.minT) { s.minT = comp.tgt; s.minAt = comp; }
};
globalThis.__T2149R = function (f) {
  const S = f && f.ctx && WM.get(f.ctx); if (!S) { put({ k: 'rout', none: 1 }); return; }
  const sum = (side) => { const s = S[side], b = s.brk; const avg = {}; if (b.length) for (const k of ['base', 'odds', 'contag', 'champ', 'relcas', 'abs', 'commit', 'wound', 'form', 'broken', 'tgt', 'mrl', 'fN', 'eN']) avg[k] = r3(b.reduce((a, x) => a + x[k], 0) / b.length);
    const army = b.length ? b[0].army : (s.minAt ? s.minAt.army : null); const types = {}; for (const x of b) types[x.type] = (types[x.type] || 0) + 1;
    return { nBreak: b.length, first: b.slice(0, 5), avg, army, types, minT: s.minT < 9 ? r3(s.minT) : null, minAt: s.minAt }; };
  put({ k: 'rout', start: { A: f.ctx.sides.A.start, B: f.ctx.sides.B.start }, dead: { A: f.ctx.sides.A.dead, B: f.ctx.sides.B.dead }, A: sum('A'), B: sum('B') });
};
const REP = {
  'sim/battle-core.js': [["    else if(!_A.norally && u.mrl>M_RALLY && eN===0)u.routing=false;   // ★[T1462 ㉲ norally]\n", "    else if(!_A.norally && u.mrl>M_RALLY && eN===0)u.routing=false;   // ★[T1462 ㉲ norally]\n    try{ if(globalThis.__T2149M) globalThis.__T2149M(ctx,u,fN,eN,rN,champ,myRel,enRel,commit,wound,_A); }catch(_){}\n"]],
  'server/war-live.js': [['  function buildRes(f, winner) {\n', '  function buildRes(f, winner) {\n    try { globalThis.__T2149R && globalThis.__T2149R(f); } catch (_) { }\n']],
};
const orig = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  const fn = filename ? filename.replace(/\\/g, '/') : '';
  for (const key of Object.keys(REP)) if (fn.endsWith(key)) {
    let n = 0; for (const [a, b] of REP[key]) { const i = content.indexOf(a); if (i >= 0 && content.indexOf(a, i + 1) < 0) { content = content.slice(0, i) + b + content.slice(i + a.length); n++; } }
    put({ k: 'hooked', file: filename, n, of: REP[key].length });
  }
  return orig.call(this, content, filename);
};
