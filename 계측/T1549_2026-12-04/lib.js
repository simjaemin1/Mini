'use strict';
// (계측 자 · 판정 0) T1549 — 싸움 길이: battle-core 를 머리 없이(빈 들판 · 표준 배치 · dt 0.1 · 판 끝 = judge) 돌려 몸마다 줄을 낸다.
//   손잡이 둘을 판마다 env 로 고른다: T1462_MORALE(사기 팔) · T1549_FIGHT_LEN(싸움 길이 팔). 씨 = 1020 에서 판 번호로 갈라 쓴다.
const path = require('path');
const BC = require(path.join(__dirname, '..', '..', 'sim', 'battle-core.js'));
function mkRng(s) { s = (s >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const SEED = 1020;
const MORALE = { 끔: null, 가: 'nocommit,instant,breaknow', 다: 'self,nodesp,wound,nocommit,instant,breaknow' };
function setKnobs(mor, len) {
  if (MORALE[mor] == null) delete process.env.T1462_MORALE; else process.env.T1462_MORALE = MORALE[mor];
  if (!len || len === '끔') delete process.env.T1549_FIGHT_LEN; else process.env.T1549_FIGHT_LEN = len;
}
//   한 판 — 몸마다: 맞은 수(체력이 준 걸음) · 처음 맞은 때 · 죽은 때 · 죽기 전 사기 최저 · 죽을 때 꺾였나 · 꺾인 때
function fight(spec, seed, happy, maxT) {
  const h = BC.createBattle(Object.assign({ terrain: 'plain' }, spec), { rng: mkRng(seed) });
  if (happy != null) h.ctx.sides.A.armyMrl = happy;
  const U = h.units, S = new Map();
  for (const u of U) S.set(u, { hits: 0, hp0: u.hp, t1: null, tc: null, td: null, mMin: u.mrl, routAt: null, deadRouting: false, everRout: false });
  const lim = (maxT || 600) * 10;
  for (let t = 0; t < lim && !h.result; t++) {
    h.step(0.1);
    const now = h.ctx.tick;
    for (const u of U) { const s = S.get(u); if (s.td != null) continue;
      if (u.hp < s.hp0 - 1e-9) { s.hits++; if (s.t1 == null) s.t1 = now; }
      s.hp0 = u.hp;
      if (s.tc == null && u.st === 'melee') s.tc = now;
      if (u.hp <= 0) { s.td = now; s.deadRouting = !!u.routing; continue; }
      if (u.mrl < s.mMin) s.mMin = u.mrl;
      if (u.routing && s.routAt == null) s.routAt = now;
      if (u.routing) s.everRout = true;
    }
  }
  return { h, U, S, win: (h.result && h.result.win) || '무', secs: +h.ctx.tick.toFixed(1) };
}
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const pc = (a, b) => b ? Math.round(100 * a / b) : 0;
//   판 여럿 — 진 편 · 이긴 편 죽음 · 살아 달아남 · 쫓겨 죽은 몫 · 꺾이기 전에 죽은 몫 · 길이 · 한 몸이 죽기까지(처음 맞은 때 → 죽음) 초 · 맞은 수
function many(spec, N, happy, seed0) {
  const R = { n: 0, ld: 0, lN: 0, la: 0, wd: 0, wN: 0, chased: 0, unbroken: 0, deadAll: 0, deadBelow: 0, secs: [], ttk: [], hits: [], winA: 0, winB: 0, draw: 0 };
  for (let i = 0; i < N; i++) {
    const o = fight(spec, (seed0 || SEED) * 7919 + i * 104729 + 13, happy);
    R.secs.push(o.secs);
    for (const u of o.U) { const s = o.S.get(u); if (s.td == null) continue; R.deadAll++; if (s.mMin < BC.M_BREAK) R.deadBelow++; if (!s.everRout) R.unbroken++; if (s.t1 != null) R.ttk.push(s.td - s.t1); R.hits.push(s.hits); }
    if (o.win === '무') { R.draw++; continue; }
    if (o.win === 'A') R.winA++; else R.winB++;
    const L = o.U.filter((u) => u.side !== o.win), W = o.U.filter((u) => u.side === o.win);
    R.n++; R.lN += L.length; R.wN += W.length;
    for (const u of L) { const s = o.S.get(u); if (s.td != null) { R.ld++; if (s.deadRouting) R.chased++; } else if (u.routing) R.la++; }
    for (const u of W) if (o.S.get(u).td != null) R.wd++;
  }
  return {
    N, winA: R.winA, winB: R.winB, draw: R.draw,
    loseDie: pc(R.ld, R.lN), loseFlee: pc(R.la, R.lN), winDie: pc(R.wd, R.wN), chased: pc(R.chased, R.ld),
    unbrokenDead: pc(R.unbroken, R.deadAll), belowDead: pc(R.deadBelow, R.deadAll),
    secs: med(R.secs), ttk: med(R.ttk), hits: med(R.hits), deadAll: R.deadAll,
  };
}
const SCENES = [
  ['① 혼자(민병) ↔ 석검 도적 · 행복 0.9', { A: { militia: 1, form: 'line' }, B: { dagger: 1, form: 'line' } }, 0.9],
  ['② 혼자(민병) ↔ 석검 도적 · 행복 0.55', { A: { militia: 1, form: 'line' }, B: { dagger: 1, form: 'line' } }, 0.55],
  ['③ 창 2(원형) ↔ 석검 3', { A: { spear: 2, form: 'circle' }, B: { dagger: 3, form: 'line' } }, 1],
  ['④ 민병 20 ↔ 석검 20', { A: { militia: 20, form: 'line' }, B: { dagger: 20, form: 'line' } }, null],
  ['⑤ 창 20 ↔ 창 20', { A: { spear: 20, form: 'line' }, B: { spear: 20, form: 'line' } }, null],
  ['⑥ 창 40 ↔ 창 20', { A: { spear: 40, form: 'line' }, B: { spear: 20, form: 'line' } }, null],
];
const BIG = [
  ['민병 20 ↔ 석검 20', { A: { militia: 20, form: 'line' }, B: { dagger: 20, form: 'line' } }],
  ['창 20 ↔ 창 20', { A: { spear: 20, form: 'line' }, B: { spear: 20, form: 'line' } }],
  ['창 40 ↔ 창 20', { A: { spear: 40, form: 'line' }, B: { spear: 20, form: 'line' } }],
  ['섞인 43 ↔ 45', { A: { spear: 30, archer: 10, champion: 3, form: 'line' }, B: { spear: 20, dagger: 15, archer: 10, form: 'line' } }],
];
const TYPES = ['spear', 'dagger', 'militia', 'greataxe', 'pike', 'champion', 'archer', 'slinger'];
const KO = { spear: '창', dagger: '석검', militia: '민병', greataxe: '도끼', pike: '장창', champion: '청동전사', archer: '궁', slinger: '투석' };
//   상성 — 10 ↔ 10 A 이김 %(줄 A · 칸 B · N판)
function matchup(N) {
  const M = {};
  for (const x of TYPES) { M[x] = {}; for (const y of TYPES) { let w = 0; for (let s = 0; s < N; s++) { const o = fight({ A: { [x]: 10, form: 'line' }, B: { [y]: 10, form: 'line' } }, SEED * 31 + s * 977 + 5, null, 300); if (o.win === 'A') w++; } M[x][y] = Math.round(100 * w / N); } }
  return M;
}
//   뒤집힘 — 짝(x,y) 의 x 편 이김 평균((M[x][y] + 100 − M[y][x]) / 2)이 기준과 50 을 사이에 두고 갈리면 하나
function flips(M0, M1) { const out = []; for (let i = 0; i < TYPES.length; i++) for (let j = i + 1; j < TYPES.length; j++) { const x = TYPES[i], y = TYPES[j];
  const a = (M0[x][y] + 100 - M0[y][x]) / 2, b = (M1[x][y] + 100 - M1[y][x]) / 2; if ((a - 50) * (b - 50) < 0 && Math.abs(a - 50) >= 10) out.push(`${KO[x]} ↔ ${KO[y]} ${Math.round(a)} → ${Math.round(b)}`); } return out; }
module.exports = { BC, mkRng, SEED, MORALE, setKnobs, fight, many, med, pc, SCENES, BIG, TYPES, KO, matchup, flips };
