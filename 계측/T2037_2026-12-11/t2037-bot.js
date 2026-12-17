#!/usr/bin/env node
// (@regress 없음 — T2037 · 계측 · 제품 0) 불 꺼진 집 추위 식 팔 — 깎이는 빠르기가 추위 깊이를 따라가게(봇 안에서만).
//   걸음 = T2026 봇 그대로(body.js 정본 coldStep · 1 × 720 걸음 = 밤 18 ~ 6시 · 날 1,037 · 바람 0.48 · 밤 최저는 고도로 −4 / −10 / −15 ℃).
//   추위 상태 `b.cold` 는 제품 coldStep 이 만든다(0 ~ 1 에서 잘림). 곁에서 같은 수렴을 자르지 않고 따라간 값 u(= 잘리기 전 추위)도 잰다.
//   HP 쌓기: 팔 'prod' = 제품 hpDebtStep(대조) · 그 밖 = 이 봇의 식(빚 쌓기 · 정수로 꺼냄 · 벗어나면 0 = 제품 takeHpDamage 규약 그대로).
//     ㉢ depth : 빠르기 = R × ((cold − at) ÷ (1 − at))^p(잘린 상태 값으로 · p = 1 · 문턱 0.93 = 지금 제품 식 그대로)
//     ㉣ over  : 빠르기 = R × min(1, ((u − at) ÷ (U − at))^p)(잘리기 전 값 u 로 · U = 다 찬 빠르기가 되는 추위 · U = 1 이면 글자 그대로 "1 위는 지금 빠르기")
//   두 밤: 18시 D ~ 6시 D+2(낮 12시간 포함 · HP 회복 0 — 봇은 회복을 안 셈).
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
if (process.argv[2] === '--worker') {
  const B = require(path.join(ROOT, 'server/body'));
  const a = JSON.parse(process.argv[3]);   // { D, el, wind, mode, warmth, arm:{kind, at, p, U} }
  const arm = a.arm || { kind: 'prod' };
  if (arm.at > 0) B.STAGE_AT.cold[2] = arm.at;
  const AT = B.STAGE_AT.cold[2], R = B.CFG.EXTREME_HP_COLD, K = 1 - Math.exp(-1 / Math.max(1, B.CFG.COLD_TAU_SEC));
  const p = { hp: 100, body: null }; if (a.hunger != null) p.hunger = a.hunger; B.ensure ? B.ensure(p) : null;   // ★[T2047] 배부름 고정(목마름 100)
  let hpMin = 100, hpE = null, u = 0, cmax = 0, umax = 0, tmax = 0, above = 0, at1 = 0, dead = null, hp1 = null;
  const N = a.two ? 2160 : 720;
  for (let s = 0; s < N; s++) {
    const tt = s / 1440, t = a.D + 0.75 + tt, hr = (18 + tt * 24) % 24, night = hr >= 18 || hr < 6;
    const base = { day: Math.floor(t), dayT: t, night, elevKm: a.el, warmth: a.warmth || 0, windExposure: a.wind, cover: 0 };
    const ctx = a.mode === 'in'
      ? Object.assign(base, { villageShelter: 1, nearFire: false, fireF: 0, indoor: true, villageFuelF: 0 })
      : Object.assign(base, { villageShelter: 0, nearFire: false, indoor: false });
    const tgt = B.coldStep(p, 1, ctx);
    u = u + (tgt - u) * K;
    const c = p.body.cold;
    if (arm.kind === 'prod') B.hpDebtStep(p, 1);
    else {
      let e = 0;
      if (arm.kind === 'depth') e = c > AT ? Math.pow(Math.min(1, (c - AT) / (1 - AT)), arm.p) : 0;
      else if (arm.kind === 'over') e = u > AT ? Math.min(1, Math.pow((u - AT) / (arm.U - AT), arm.p)) : 0;
      if (e > 0) p.body.hpDebt += R * e; else p.body.hpDebt = 0;
    }
    const n = B.takeHpDamage(p); p.hp -= n;
    if (a.regen && p.hp > 0 && p.hp < 100) { const rm = B.recoverMult(p), ex = B.extremeHpRate(p).rate; if (rm > 0 && ex <= 0) p.hp = Math.min(100, p.hp + 2 * 1 * 5 * rm); }   // ★[T2045 덧] zone `_hpRegenStep` 식 그대로(배부름 · 목마름 100 고정 · 극단 감소 중엔 멈춤 · 걸음 dt 1)
    if (p.hp <= 0 && dead == null) dead = s;
    if (s < 720) { if (c > cmax) cmax = c; if (u > umax) umax = u; if (tgt > tmax) tmax = tgt; if (c > AT) above++; if (c >= 0.9999) at1++; }
    if (a.vilRegen && s % 1440 === 360 && p.hp > 0 && p.hp < 100) p.hp = Math.min(100, p.hp + (p.hp < 60 ? 18 : 6));   // ★[T2047 덧] 마을 사람 날 경계(자정) 회복 — econ `NPC_HP_DAY` 요양 18(hp < 60 %) · 근무 6 · npcRegenMul = 1 로 둠
    if (s < 720 && p.hp < hpMin) hpMin = Math.max(0, p.hp);
    if (s === 719) hp1 = Math.max(0, p.hp);
    if (s === 1439) hpE = Math.max(0, p.hp);
  }
  process.stdout.write('@@' + JSON.stringify({ hpMin, hpE, hp: hp1, hp2: a.two ? Math.max(0, p.hp) : null, dead, cmax: +cmax.toFixed(3), umax: +umax.toFixed(3), tmax: +tmax.toFixed(3), above, at1, AT }));
  process.exit(0);
}
const D = 1037, WIND = 0.48, EL = [0, 0.8895, 1.6587], TL = ['−4 ℃', '−10 ℃', '−15 ℃'];
const ROWS = [
  { key: 'in0.2', label: '불 꺼진 집 · 몫 0.2', mode: 'in', S: '0.2' },
  { key: 'in0.3', label: '불 꺼진 집 · 몫 0.3', mode: 'in', S: '0.3' },
  { key: 'in0.4', label: '불 꺼진 집 · 몫 0.4', mode: 'in', S: '0.4' },
  { key: 'out0', label: '한데 맨몸', mode: 'out' },
  { key: 'out30', label: '한데 옷(방한 30)', mode: 'out', warmth: 30 },
  { key: 'out55', label: '한데 갖옷(방한 55)', mode: 'out', warmth: 55 },
];
if (process.env.T2037_VIL) ROWS.push({ key: 'vil0.3', label: '마을 사람 · 집 몫 0.3 · 옷(방한 30)', mode: 'in', S: '0.3', warmth: 30 }, { key: 'vil0.3g', label: '마을 사람 · 집 몫 0.3 · 갖옷(55)', mode: 'in', S: '0.3', warmth: 55 });
function one(row, el, arm, two) {
  const env = Object.assign({}, process.env, { T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '1.0' }, row.S ? { T1958_COLD_SHELTER: row.S } : {});
  const o = spawnSync(process.execPath, [__filename, '--worker', JSON.stringify({ D, el, wind: WIND, mode: row.mode, warmth: row.warmth || 0, arm, two, regen: !!(row.regen || process.env.T2037_REGEN), hunger: process.env.T2037_HUNGER ? +process.env.T2037_HUNGER : null, vilRegen: !!process.env.T2037_VILREGEN })], { env, encoding: 'utf8' });
  const m = /@@(.*)$/.exec(o.stdout || ''); return m ? JSON.parse(m[1]) : { err: (o.stderr || '').slice(-300) };
}
const MODE = process.argv[2] || 'arms';
const out = [];
if (MODE === 'sweep') {   // ★[T2047] 실제 회복(T2037_REGEN) 몫 훑기 — 칸 = 밤 최저 / 아침 · 둘째 아침(이틀 이어질 때)
  const arm = JSON.parse(process.env.T2037_ARM || '{"kind":"prod"}');
  const SH = (process.env.T2037_SH || '0.3,0.35,0.4').split(','), EL4 = [0, 0.8895, 1.1861, 1.6587], T4 = ['−4 ℃', '−10 ℃', '−12 ℃', '−15 ℃'];
  const f1 = (c) => c.dead != null && c.dead < 720 ? `死(${(c.dead / 60).toFixed(1)}h)` : `${c.hpMin} / ${c.hp}`;
  const f2 = (c) => c.dead != null ? `死(${(c.dead / 60).toFixed(0)}h)` : String(c.hp2);
  console.log('| 집 몫 | ' + T4.map((t) => t + ' 최저 / 아침').join(' | ') + ' | ' + T4.map((t) => t + ' 둘째 아침').join(' | ') + ' |'); console.log('|---' + '|---'.repeat(8) + '|');
  for (const S of SH) { const cs = EL4.map((el) => one({ mode: 'in', S, warmth: +(process.env.T2037_WARMTH || 0) }, el, arm, true)); out.push({ S, cs });
    console.log(`| ${S} | ` + cs.map(f1).join(' | ') + ' | ' + cs.map(f2).join(' | ') + ' |'); }
  process.stdout.write('\n@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (MODE === 'sheet') {   // 한 장 후보 찾기: 팔 하나 × 집 몫 여럿 × 밤 최저 −4 · −10 · −12 · −15 ℃ — 첫 밤 깎인 양(死 = 그 밤 죽음)
  const arm = JSON.parse(process.env.T2037_ARM || '{"kind":"prod"}');
  const SH = (process.env.T2037_SH || '0.25,0.3,0.35,0.4').split(','), EL4 = [0, 0.8895, 1.1861, 1.6587], T4 = ['−4 ℃', '−10 ℃', '−12 ℃', '−15 ℃'];
  console.log('| 집 몫 | ' + T4.join(' | ') + ' | 둘째 밤(−15) |'); console.log('|---|---|---|---|---|---|');
  for (const S of SH) { const row = { mode: 'in', S, regen: !!process.env.T2037_REGEN }; const cs = EL4.map((el) => one(row, el, arm, true)); out.push({ S, cs });
    console.log(`| ${S} | ` + cs.map((c) => c.dead != null && c.dead < 720 ? '死' : String(100 - c.hp)).join(' | ') + ` | ${cs[3].dead != null ? '死(' + (cs[3].dead / 60).toFixed(0) + 'h)' : 100 - cs[3].hp2} | 첫 아침 ${cs[3].hp} · 저녁 ${cs[3].hpE} |`); }
  process.stdout.write('\n@@' + JSON.stringify(out) + '\n'); process.exit(0);
}

if (MODE === 'cold') {
  console.log('| 자리 | 밤 최저 | 추위 최대(잘린 값) | 잘리기 전 u 최대 | 목표점 최대 | 문턱 0.93 위 시간 | 1 에 붙은 시간 |'); console.log('|---|---|---|---|---|---|---|');
  for (const row of ROWS) EL.forEach((el, i) => { const c = one(row, el, { kind: 'prod' }, false); out.push({ row: row.key, T: TL[i], c });
    console.log(`| ${row.label} | ${TL[i]} | ${c.cmax} | ${c.umax} | ${c.tmax} | ${(c.above / 60).toFixed(1)}시간 | ${(c.at1 / 60).toFixed(1)}시간 |`); });
} else {
  const ARMS = JSON.parse(process.env.T2037_ARMS || '[["지금 식(제품)",{"kind":"prod"}]]');
  const f = (h, d, two) => d != null && (!two || d < 720) ? `死(${(d / 60).toFixed(1)}h)` : String(h);
  for (const [name, arm] of ARMS) {
    console.log(`\n### ${name}`); console.log('| 자리 | ' + TL.join(' | ') + ' | 둘째 밤 아침(−4 / −10 / −15) |'); console.log('|---|---|---|---|---|');
    for (const row of ROWS) { const cs = EL.map((el) => one(row, el, arm, true)); out.push({ name, row: row.key, cs });
      console.log(`| ${row.label} | ` + cs.map((c) => c.err ? 'ERR' : f(c.hp, c.dead, true)).join(' | ') + ' | ' + cs.map((c) => c.err ? 'ERR' : (c.dead != null ? `死(${((c.dead) / 60).toFixed(0)}h)` : c.hp2)).join(' / ') + ' |'); }
  }
}
process.stdout.write('\n@@' + JSON.stringify(out) + '\n');
