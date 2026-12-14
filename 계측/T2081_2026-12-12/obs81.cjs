// T2081 관찰기(읽기만 · 제품 무변): 존 프로세스에 프리로드 — 3초마다 고른 마을(T2081_VILS)의 곳간 meat_game · 그날 먹은 meat_game · 곡식 · 날 셈을 jsonl 로
'use strict';
if (!process.env.T2081_OBS || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const fs = require('fs'), path = require('path');
const OUT = process.env.T2081_OBS, VILS = (process.env.T2081_VILS || '농촌1,임업1').split(',');
let keysDone = false; const ACC = {};
// ★메모리 안 글자 덧(정본 파일 무접촉 · 값 무변): consumeFood 끝 `if (foodConsOn())` 앞에서 그 끼니 먹은 meat_game 을 마을 이름별로 더한다
{ const Module = require('module'), orig = Module.prototype._compile, NEEDLE = '  if (foodConsOn()) for (const r in eaten) _cons(v, r, eaten[r]);';
  Module.prototype._compile = function (src, fn) { if (/sim[\\/]economy-sim\.js$/.test(fn)) { const n = src.split(NEEDLE).length - 1; if (n === 1) src = src.replace(NEEDLE, '  if (globalThis.__t2081Acc) globalThis.__t2081Acc(v, eaten);\n' + NEEDLE); try { fs.appendFileSync(OUT, JSON.stringify({ hook: n }) + '\n'); } catch (e) {} } return orig.call(this, src, fn); };
  globalThis.__t2081Acc = (v, eaten) => { const x = +(eaten.meat_game || 0); if (x > 0) { const a = ACC[v.name] || (ACC[v.name] = { eat: 0, n: 0 }); a.eat += x; a.n++; } }; }
setInterval(() => {
  try {
    const V = require(path.join(__dirname, '../../server/villages.js')); const st = V.__t740();
    if (!keysDone && st && st.villages && st.villages.length) { keysDone = true; fs.appendFileSync(OUT, JSON.stringify({ keys: Object.keys(st), dayMs: st.dayMs, epoch: st.epoch }) + '\n'); }
    const day = st.dayMs ? (Date.now() - (st.epoch || 0)) / st.dayMs : null;
    const rows = [];
    for (const v of st.villages || []) {
      if (!VILS.includes(v.name)) continue; const e = v.econ || {}; const s = e.storage || {};
      // 먹은 meat_game 누계 = 아래 글자 덧(consumeFood 끝에서 그 끼니 eaten 을 더함)
      // T2081_TRACE=1 = 곳간 meat_game 이 줄어드는 자리를 부른 길(스택)로 적는다(진단 판에서만 · 곳간 객체를 프록시로 감쌈)
      if (process.env.T2081_TRACE === '1' && e.storage && !e.storage.__t2081) { const o0 = e.storage, nm = v.name; e.storage = new Proxy(o0, { get: (o, k) => (k === '__t2081' ? true : o[k]), set: (o, k, x) => { if (k === 'meat_game' && +x < (+o[k] || 0) - 1e-9) { try { fs.appendFileSync(OUT, JSON.stringify({ tr: nm, t: Date.now(), from: +o[k], to: +x, st: String(new Error().stack).split('\n').slice(2, 9).map((l) => l.trim()) }) + '\n'); } catch (er) {} } o[k] = x; return true; } }); }
      rows.push({ vil: v.name, vid: v.dbId, mg: +(s.meat_game || 0).toFixed(5), eatMg: +((e._foodEaten || {}).meat_game || 0).toFixed(5), eatCum: +((ACC[v.name] || {}).eat || 0).toFixed(5), food: +(s.food || 0).toFixed(2), meat: +(s.meat || 0).toFixed(3), n: (e.npcs || []).length, p: e._priceCache ? +(e._priceCache.meat_game || 0).toFixed(4) : null, pf: e._priceCache ? +(e._priceCache.food || 0).toFixed(4) : null, anc: [v.ccx * 32 + 16, v.ccy * 32 + 16] });
    }
    fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), day: day == null ? null : +day.toFixed(4), rows }) + '\n');
  } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), err: String(e.message) }) + '\n'); } catch (x) {} }
}, 1000).unref();
