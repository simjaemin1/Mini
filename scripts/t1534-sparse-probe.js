// (@regress 없음 — 러너 밖 · T1534 판 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1534-sparse-probe.js — 사냥판 판 걸음(`wildlife.js _t1393Tick` 3) 의 `updateMobs(s, st)`) 마다 깬 짐승과 가장 가까운 사람 사이를 잰다 ======
//   쓰는 법: `T1534_PROBE_OUT=<파일.json> NODE_OPTIONS="--require $PWD/scripts/t1534-sparse-probe.js" node scripts/t1331-run.js …`(존 아이에서만 돈다)
//   판 갈래(걸음 앞): 봄(켜진 청크에 깬 몸 · 대리 — `_t1416Obs` 그 술어) · 사냥꾼(일하는 대리) · 마을 밖(마을 밖 몸 대리만) · 빈 판(대리 0) — 그리고 싸움(깬 몸이 달아남 · 돌진 · 노림 · 먹음).
//   짐승-분(깬 몸 × 그 걸음 분)을 가장 가까운 사람까지 거리 띠 · 닿기까지 시간 띠(T1534 식 — `wildlife.t1534Reach` 가 있으면 그것 · 없으면 같은 식을 여기서)로 가르고,
//   그 가운데 사람 60 m(블록 사람 소음 인지 상한 `_r2>3600`) 안에 든 분 · 든 횟수(밖 → 안) · 그 안에서 반응(경계 · 달아남 · 돌진)한 분을 센다.
//   어림: 마을 밖 · 빈 판이 정해진 것 1 대로면 걸음 수 = Σ 걸음 분 ÷ clamp(닿기까지 시간, 1, 8)(8 = 블록 `dt=Math.min(8,step)`).
//   덧: 걸음마다 깬 몸의 움직인 거리 ÷ (그 종 가장 빠른 빠르기 × 걸음 분) 의 최대 — 빠르기 위끝이 맞는지(넘으면 셈).
//   ⚠읽기만 — 세계에 아무것도 안 쓴다(굴림 0 · 자리 무변). 닻 줄이 없으면 아무것도 안 끼우고 `miss` 를 적는다.
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1534_PROBE_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const WF = path.join(__dirname, '..', 'server', 'wildlife.js');
const OUT = process.env.T1534_PROBE_OUT;
const DB = [60, 100, 150, 216];          // 거리 띠 끝(m) — 60 = 블록 사람 인지 상한 · 216 = 사냥판 잠듦 반경(T1393_SEE)
const TB = [1, 2, 4, 8];                 // 닿기까지 시간 띠 끝(분)
const REACT = new Set(['alert', 'flee', 'charge', 'huff']);
const FIGHT = new Set(['flee', 'charge', 'huff', 'chase', 'stalk', 'feed']);
const C = { miss: [], cls: {}, dispMax: {}, dispOver: 0, dispN: 0, win: {} };
const cls0 = () => ({ steps: 0, min: 0, mobSteps: 0, mobMin: 0, estMob: 0, estMobH: 0, dBin: [0, 0, 0, 0, 0, 0], tBin: [0, 0, 0, 0, 0], est: 0, inMin: 0, reactMin: 0, enter: 0, fight: 0 });
let W = null, pre = null;
// 닿기까지 시간(분) — T1534 식의 사본(제품에 `t1534Reach` 가 있으면 그것을 부른다)
const VA = 2 * 2.5;   // 사람 가장 빠른 빠르기 = 랩 걷기 L_WALK 2 m/분 × 존 달리기 SPRINT_MULT 2.5
const VMUL = { 0: 2.6, 1: 2.75, 2: 3.2 };   // 블록 가장 빠른 걸음 배수 — 초식 질주 2.6 · 늑대 추격 2.75 · 범 추격 3.2
function vOf(m, MD) { const D = MD[m.type]; return D ? D.spd * VMUL[D.pred | 0] + 0.45 : 20; }
global.__t1534p = {
  pre(F, s, st, act, on, wl) {
    if (!W) W = wl;
    const MD = W.MOB_DEF;
    let obs = false, hunt = false, player = false, fight = false;
    if (act && act.size) { for (const lm of s.mobs) if (lm.st !== 'hide' && on(lm.px * 32, lm.py * 32)) { obs = true; break; } if (!obs) for (const a of s.agents) if (on(a.px * 32, a.py * 32)) { obs = true; break; } }
    for (const a of s.agents) { if (a.state === 'work') hunt = true; if (a._real && !a._real.isNpc) player = true; }
    const ms = []; for (const m of s.mobs) if (m.st !== 'dead' && m.st !== 'hide' && m.px > -50) { ms.push(m); if (FIGHT.has(m.st) || m.fcd > 0) fight = true; }
    const k = (obs || player) ? 'obs' : (hunt ? 'hunt' : (s.agents.length ? 'out' : 'none'));
    const c = C.cls[k] || (C.cls[k] = cls0());
    c.steps++; c.min += st; c.mobSteps += ms.length; c.mobMin += ms.length * st; if (fight) c.fight++;
    let dl = Infinity;
    pre = []; const herd = new Map();
    for (const m of ms) {
      let d2 = Infinity; for (const a of s.agents) { const dx = a.px - m.px, dy = a.py - m.py, q = dx * dx + dy * dy; if (q < d2) d2 = q; }
      const d = Math.sqrt(d2); let b = 0; while (b < DB.length && d >= DB[b]) b++; if (d2 === Infinity) b = 5; c.dBin[b] += st;
      const T = W.t1534Reach ? W.t1534Reach(m, s.agents) : (d - 60) / (vOf(m, MD) + VA);
      if (T < dl) dl = T;
      const Tf = (FIGHT.has(m.st) || m.fcd > 0 || m.tgt) ? 0 : T; c.estMob += st / Math.max(1, Math.min(8, Tf)); const hk = m.gid, hh = herd.get(hk); if (!hh) herd.set(hk, [Tf, 1, !!(MD[m.type] && MD[m.type].pred)]); else { if (Tf < hh[0]) hh[0] = Tf; hh[1]++; if (MD[m.type] && MD[m.type].pred) hh[2] = true; }
      const inR = d < 60;
      if (inR) { c.inMin += st; if (REACT.has(m.st)) c.reactMin += st; if (!m._t1534in) c.enter++; }
      m._t1534in = inR ? 1 : 0;
      pre.push([m, m.px, m.py, vOf(m, MD)]);
    }
    let tb = 0; while (tb < TB.length && dl >= TB[tb]) tb++; c.tBin[tb]++;
    { let pred = false, tmin = Infinity; for (const [, h] of herd) { if (h[2]) pred = true; if (h[0] < tmin) tmin = h[0]; } let e = 0;   // 무리 어림(맹수 든 판 = 판 하나가 한 무리)
      if (pred) e = ms.length * st / Math.max(1, Math.min(8, tmin)); else for (const [, h] of herd) e += h[1] * st / Math.max(1, Math.min(8, h[0]));
      c.estMobH += (k === 'out' || k === 'none') ? e : ms.length; }
    const sparse = (k === 'out' || k === 'none') && !fight;
    c.est += sparse ? st / Math.max(1, Math.min(8, dl)) : 1;
    const day = Math.floor((W._lifeGM ? W._lifeGM() : 0) / 1440), wk = String(Math.floor(day / 50) * 50);
    const w = C.win[wk] || (C.win[wk] = {}); const cw = w[k] || (w[k] = { steps: 0, est: 0, inMin: 0, enter: 0 }); cw.steps++; cw.est += sparse ? st / Math.max(1, Math.min(8, dl)) : 1;
  },
  post(s, st) {
    if (!pre) return;
    if (W && W.T1534) { pre = null; return; }   // 켬 판 — 무리마다 제 시계라 판 분 한 걸음의 자리 옮김이 아니다
    for (const [m, x0, y0, v] of pre) { if (m.st === 'dead' || m.st === 'hide' || m.px < -50 || st < 1 - 1e-9) continue; const r = Math.hypot(m.px - x0, m.py - y0) / (v * Math.max(st, 1e-9)); C.dispN++; if (r > 1) C.dispOver++; if (!(C.dispMax[m.type] >= r)) C.dispMax[m.type] = r; }
    pre = null;
  },
};
const P = [
  ['      if (sp34) _t1534Herds(', '      global.__t1534p.pre(F, s, st, act, on, module.exports); if (sp34) _t1534Herds(', '      updateMobs(s, st);\n', '      global.__t1534p.pre(F, s, st, act, on, module.exports); updateMobs(s, st); global.__t1534p.post(s, st);\n'],
  ['      if (T1416_CARRY_HOME) for (const a of s.agents) if (a._t1416P', '      global.__t1534p.post(s, st);\n      if (T1416_CARRY_HOME) for (const a of s.agents) if (a._t1416P', null, null],
  ['module.exports.T1393 = T1393;', 'module.exports.MOB_DEF = MOB_DEF; module.exports._lifeGM = () => lifeGM;\nmodule.exports.T1393 = T1393;'],
];
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === WF) {
    const _c = m._compile;
    m._compile = function (src, fn) {
      const neu = src.indexOf('_t1534Herds(B, F, s, st,') >= 0;   // T1534 뒤 글자(무리 걸음 · 한 걸음 도움 함수) · 앞 글자(종전 고리 안 updateMobs)
      for (const e of P) { const [a, b] = (neu || e[2] === undefined) ? [e[0], e[1]] : [e[2], e[3]]; if (a == null) continue; if (src.split(a).length !== 2) { C.miss.push(a.slice(0, 30)); continue; } src = src.replace(a, () => b); }
      return _c.call(this, src, fn); };
  }
  return _p(m, filename);
};
function save() { try { if (W && W.t1534Stat) C.s34 = W.t1534Stat(); fs.writeFileSync(OUT, JSON.stringify(C)); } catch (e) {} }   // 켬 판 — 걸은 몸-걸음 · 판 분마다였다면 몸-걸음(`t1534Stat`)
let nSave = 0; const _pre = global.__t1534p.pre, _post = global.__t1534p.post; C.selfUs = 0;   // 계측기 자신의 CPU(µs — 존 CPU 에서 뺀다)
const _cu = () => { const u = process.cpuUsage(); return u.user + u.system; };
global.__t1534p.pre = function () { const t = _cu(); if ((++nSave % 200000) === 0) save(); const r = _pre.apply(this, arguments); C.selfUs += _cu() - t; return r; };
global.__t1534p.post = function () { const t = _cu(); const r = _post.apply(this, arguments); C.selfUs += _cu() - t; return r; };
process.on('exit', save);
