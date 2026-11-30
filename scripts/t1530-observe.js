'use strict';
// (@regress 없음 — 러너 밖 · T1530 관찰기 · 제품 무변 · 읽기만)
// === scripts/t1530-observe.js — 몸이 실제로 쉰 시간: 몸-날마다 일 · 걸음 · 불려 감 · 순찰 · 쉼 · 귀가 · 요양 · 잠 (직업 × 철 · 가운데) + 마을-날 장부 여가 ↔ 몸 쉼 =====
//   서버 판 자: NODE_OPTIONS="-r $PWD/scripts/t1530-observe.js" node scripts/t577-server-run.js <날> <시드>  (판 JSON 곁 `<판>-<시드>.t1530.json`)
//   존(아이)에서만 선다. villages 글자 덧댐(메모리 · 제품 파일 손 0 · 바꾼 자리 수는 rec.hooks):
//     ① `npcLifeTick` 을 감싸 그 몸의 라벨(`_lifeAct`)을 지난 부름부터 흐른 시간으로 센다(생활층이 몸을 안 쥔 부름도 시각을 받는다 — 그 시간은 '밖')
//     ② `state` 를 읽기 전용으로 내놓는다(끝에 한 줄)
//   가름(몸이 제 일과로 고른 라벨 — 깸 · 잠은 몸의 결정 그대로): 잠 = '취침' · 잠길 = '귀가'인데 목표가 침상 · 요양 = '요양' · 불려 감 = 일감 'meat'(T1439) · 걸음 = '출근' ·
//     순찰 = '경작'인데 배정 밭 칸(`_farmK`) 없음(작물이 안 부름) · 쉼 = '휴식' · '배회' · '식사' · 귀가 = '귀가'(움직임 · 섬 따로) · 밖 = 생활층이 안 쥔 시간(사냥 두뇌 · 싸움 · 휴면) ·
//     그 밖 라벨 = 일. 깸 = 잠 · 잠길 밖. 남는 시간 일(T1422 `t.side` · `_t1422J`)은 곁 칸에 따로.
//   쓰기 0 — 몸 · 마을 · econ 칸을 안 바꾼다.
const path = require('path');
const fs = require('fs');
const A1 = process.argv[1] || '';
const SERVER = !!(process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1));
const OUT = !SERVER ? '' : (process.env.T1530_OUT || (process.env.T577_OUT ? process.env.T577_OUT.replace(/\.json$/, '') + '.t1530.json' : ''));
if (!OUT) return;
const ROOT = path.join(__dirname, '..');
const VS = path.join(ROOT, 'server', 'villages.js');
const HOOKS = [
  ['function npcLifeTick(npc, now) {', 'function npcLifeTick(npc, now) { const __r = __nlt1530(npc, now); if (globalThis.__t1530T) globalThis.__t1530T(npc, now, __r); return __r; }\nfunction __nlt1530(npc, now) {'],
];
const HN = [];
{ const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (c, f) {
    if (f === VS) {
      for (const [a, b] of HOOKS) { const n = c.split(a).length - 1; HN.push(n); if (n === 1) c = c.replace(a, b); }
      c += '\n;globalThis.__t1530VS = { state };\n';
    }
    return _c.call(this, c, f);
  }; }
const CAL = require(path.join(ROOT, 'server', 'calendar'));
const SEASON = (m) => (m >= 3 && m <= 5) ? '봄' : (m >= 6 && m <= 8) ? '여름' : (m >= 9 && m <= 11) ? '가을' : '겨울';
const K = ['일', '걸음', '불려감', '순찰', '쉼', '귀가동', '귀가섬', '요양', '잠', '잠길', '밖', '곁일'];
const KI = Object.fromEntries(K.map((k, i) => [k, i]));
const NB = 200;   // 몫 칸(0.005)
//   H[철][직업] = { n: 몸-날, s: [칸별 몫 합], h: [칸별 몫 칸 수(NB+1)], a: 깬 창 몫 합, ha: 깬 창 안 쉼 몫 칸 } · V[마을] = [[날, N, h, 장부 여가, idleFrac, 깬 ms, 쉼 ms, 순찰 ms, 귀가섬 ms, 곁일 ms, 밖 ms, G, S, B, E]]
const rec = { hooks: HN, err: null, K, NB, H: {}, V: {}, days: 0, cov: [0, 0], lab: {} };
const ND = new WeakMap(), LAST = new WeakMap();
const VACC = new Map();
let curDay = -1, curS = null;
function S0() { return globalThis.__t1530VS && globalThis.__t1530VS.state; }
function rowOf(S, j) { const a = rec.H[S] || (rec.H[S] = {}); return a[j] || (a[j] = { n: 0, s: K.map(() => 0), h: K.map(() => new Array(NB + 1).fill(0)), a: 0, ha: new Array(NB + 1).fill(0), hw: new Array(NB + 1).fill(0) }); }
function flush(nd) {
  const st = S0(); const dm = (st && st.dayMs) || 0; let T = 0; for (const x of nd.ms) T += x;
  rec.cov[0]++; if (!(dm > 0) || T < 0.5 * dm) return; rec.cov[1]++;
  const r = rowOf(nd.S, nd.j); r.n++;
  for (let i = 0; i < K.length; i++) { const f = nd.ms[i] / T; r.s[i] += f; r.h[i][Math.min(NB, Math.round(f * NB))]++; }
  const aw = T - nd.ms[KI['잠']] - nd.ms[KI['잠길']]; r.a += aw / T;
  const rf = aw > 0 ? (nd.ms[KI['쉼']]) / aw : 0; r.ha[Math.min(NB, Math.round(rf * NB))]++;
  const wf = aw > 0 ? (nd.ms[KI['일']] + nd.ms[KI['걸음']] + nd.ms[KI['불려감']]) / aw : 0; r.hw[Math.min(NB, Math.round(wf * NB))]++;
}
function dayHead(d) {
  const st = S0(); const Vs = (st && st.villages) || [];
  for (const v of Vs) { const e = v.econ; if (!e || !e.npcs || !e.npcs.length || !e.lastStats) continue;
    const a = VACC.get(v) || [0, 0, 0, 0, 0, 0]; const L = e.lastStats;
    (rec.V[v.name] || (rec.V[v.name] = [])).push([d, e.npcs.length, +(+L.happiness || 0).toFixed(4), +(+L.leisure || 0).toFixed(4), +(+e._idleFrac || 0).toFixed(4), a[0], a[1], a[2], a[3], a[4], a[5],
      +(+L.happinessGoods || 0).toFixed(4), +(+L.happinessSlow || 0).toFixed(4), +(+L.happinessBurden || 0).toFixed(4), +(+e._t1134E || 0).toFixed(4)]); }
  VACC.clear();
}
globalThis.__t1530T = (npc, now, owned) => {
  try {
    if (!npc || !npc.simJob) return;
    const st = S0(); if (!st) return;
    const d = st.world ? st.world.day | 0 : 0;
    if (d !== curDay) { dayHead(curDay); curDay = d; rec.days++; curS = SEASON(CAL.dateOf(d).month); if (rec.days % 30 === 0) dump(); }
    const l = LAST.get(npc); LAST.set(npc, { t: now, x: npc.x, y: npc.y });   // 생활층이 몸을 안 쥔 틱(사냥 두뇌 · 싸움 · 휴면 마을)도 시각을 받는다 — 그 시간은 '밖'
    const dt = (l && now > l.t) ? now - l.t : 0;
    let nd = ND.get(npc);
    if (!nd || nd.d !== d) { if (nd) flush(nd); nd = { d, S: curS, j: npc.simJob, ms: K.map(() => 0) }; ND.set(npc, nd); }
    if (!(dt > 0)) return;
    const lab = npc._lifeAct || '(없음)', t = npc._lifeTask;
    const mv = l ? Math.hypot(npc.x - l.x, npc.y - l.y) > 0.5 : false;
    let k;
    if (!owned) k = '밖';
    else if (lab === '취침') k = '잠';
    else if (lab === '귀가' && npc.npcBedX != null && npc.targetX === npc.npcBedX && npc.targetY === npc.npcBedY) k = '잠길';   // 잠자리로 가는 길(`_lifeGoHome('취침')` 의 목표 = 침상)
    else if (lab === '요양') k = '요양';
    else if (t && t.k === 'meat') k = '불려감';
    else if (lab === '출근') k = '걸음';
    else if (lab === '경작' && !npc._farmK) k = '순찰';
    else if (lab === '휴식' || lab === '배회' || lab === '식사') k = '쉼';
    else if (lab === '귀가') k = mv ? '귀가동' : '귀가섬';
    else k = '일';
    nd.ms[KI[k]] += dt;
    const side = owned && ((t && t.side) || (npc._t1422J && npc._t1422J.day === npc._hd));
    if (side) nd.ms[KI['곁일']] += dt;
    const lk = (owned ? k + ':' : 'X:') + lab + (mv ? '/동' : '/섬'); rec.lab[lk] = (rec.lab[lk] || 0) + dt;
    const vil = st.byDbId && st.byDbId.get(npc.simVillageId);
    if (vil && k !== '잠' && k !== '잠길') { const a = VACC.get(vil) || (VACC.set(vil, [0, 0, 0, 0, 0, 0]), VACC.get(vil)); a[0] += dt; if (k === '쉼') a[1] += dt; else if (k === '순찰') a[2] += dt; else if (k === '귀가섬') a[3] += dt; else if (k === '밖') a[5] += dt; if (side) a[4] += dt; }
  } catch (e) { rec.err = String(e && e.stack || e).slice(0, 400); }
};
function dump() { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
process.on('exit', () => dump());
process.on('SIGTERM', () => { dump(); process.exit(0); });
