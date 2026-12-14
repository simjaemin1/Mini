#!/usr/bin/env node
// (@regress 없음 — T1991 덧 · 계측 · 제품 무변) 불 꺼진 집에서 한겨울 밤을 자는 몸 하나 — 플레이어 몸 ↔ 마을 사람 몸(같은 자리 · 같은 밤).
//   쓰는 법: node t1991-bot.js <밤 시작 econ 날(정수)> — 자식 프로세스로 손잡이 조합마다 `body.js` 정본 세 함수(coldStep · hpDebtStep · takeHpDamage)를
//   존이 마을 몸에 하는 그대로(`t1518NpcColdStep`) 밤 18 시 ~ 아침 6 시(게임 720 분 = 몸 720 초) 1 초씩 부른다.
//   플레이어 = 마을 몫 칸(`villageFuelF`) 없음 · 불 칸 = 0(곁에 탄 불 없음) · 마을 사람 = 그 마을 화덕 세기 0 · 마을 몫 칸 0.
//   자리 = 마을 한복판(완충 1 · `T1991_SH=0` = 마을 반경 밖 집 — 광산4 죽은 두 몸의 자리) · 바람 노출 0 / 0.5 · 맨몸(warmth 0).
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
if (process.argv[2] === '--worker') {
  const B = require(path.join(__dirname, '../../server/body'));
  const W = require(path.join(__dirname, '../../server/weather'));
  const D = +process.argv[3], who = process.argv[4], wind = +process.argv[5];
  const p = { hp: 100, body: null };
  let lost = 0, cmax = 0, minC = 99;
  for (let s = 0; s < 720; s++) {
    const t = D + 0.75 + s / 1440;
    const ctx = { day: Math.floor(t), dayT: t, night: true, elevKm: 0, warmth: 0, villageShelter: +(process.env.T1991_SH || 1), windExposure: wind, cover: 0, nearFire: false, fireF: 0, indoor: true };
    if (who === 'npc') ctx.villageFuelF = 0;
    B.coldStep(p, 1, ctx); B.hpDebtStep(p, 1); const n = B.takeHpDamage(p); lost += n; p.hp -= n;
    if (p.body.cold > cmax) cmax = p.body.cold;
    const c = W.tempAtT(t, 0); if (Number.isFinite(c) && c < minC) minC = c;
  }
  const at = B.STAGE_AT.cold;
  process.stdout.write('@@' + JSON.stringify({ lost, hp: p.hp, cmax: +cmax.toFixed(3), stage: cmax >= at[2] ? 3 : cmax >= at[1] ? 2 : cmax >= at[0] ? 1 : 0, minC: +minC.toFixed(1) }));
  process.exit(0);
}
const D = +process.argv[2] || 1050;
const rows = [];
for (const [H, S] of [['-', '-'], ['0.7', '0.65'], ['1.0', '0.65'], ['1.0', '0']]) for (const wind of (process.env.T1991_WIND ? [+process.env.T1991_WIND] : [0, 0.5])) for (const who of ['player', 'npc']) {
  const env = Object.assign({}, process.env, { T1518_FUEL_COLD: '1' }); delete env.T1958_COLD_HOUSE; delete env.T1958_COLD_SHELTER;
  if (H !== '-') env.T1958_COLD_HOUSE = H; if (S !== '-') env.T1958_COLD_SHELTER = S;
  const r = spawnSync(process.execPath, [__filename, '--worker', String(D), who, String(wind)], { env, encoding: 'utf8' });
  const m = /@@(.*)$/.exec(r.stdout || ''); const o = m ? JSON.parse(m[1]) : { err: (r.stderr || '').slice(-200) };
  rows.push(Object.assign({ house: H === '-' ? '0.30(끔)' : H, shelter: S === '-' ? '0.65' : S, wind, who }, o));
}
console.log('| 곱 · 몫 | 바람 | 몸 | 아침 HP | 잃은 HP | 몸 추위 최대 | 단계 | 밤 최저 ℃ |\n|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.house} · ${r.shelter} | ${r.wind} | ${r.who === 'player' ? '플레이어' : '마을 사람'} | ${r.hp} | ${r.lost} | ${r.cmax} | ${r.stage} | ${r.minC} |`);
