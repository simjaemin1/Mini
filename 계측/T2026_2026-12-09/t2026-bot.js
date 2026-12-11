#!/usr/bin/env node
// (@regress 없음 — T2026 덧 · 계측 · 제품 0) "추운 밤마다 조금씩" 식 후보 — 봇 안에서만 극단 추위 식을 바꿔 하룻밤 아침 HP 표.
//   걸음 = T2012 봇 그대로(body.js 정본 coldStep · hpDebtStep · takeHpDamage · 1초 × 720 · 밤 18 ~ 6시 · 날 1,037 · 바람 0.48 · 밤 최저는 고도로).
//   식 바꿈(이 프로세스 메모리 안만): ㉠ 극단 문턱 `STAGE_AT.cold[2]`(지금 0.93)을 낮춤 · ㉡ 다 찬 빠르기 `CFG.EXTREME_HP_COLD`(지금 100/360 HP/초)를 낮춤.
//   몸 둘: 집 = 마을 사람 · 집 안 · 불 0 · 마을 화덕 0 · 한복판 · 곱 1.0 · 몫 S / 한데 = 플레이어 · 집 밖 · 마을 밖(완충 0) · 맨몸.
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
if (process.argv[2] === '--worker') {
  const B = require(path.join(ROOT, 'server/body')), W = require(path.join(ROOT, 'server/weather'));
  const [D, el, wind, mode, at, r] = process.argv.slice(3).map((x, i) => (i === 3 ? x : +x));
  if (at > 0) B.STAGE_AT.cold[2] = at;
  if (r > 0) B.CFG.EXTREME_HP_COLD = r;
  const p = { hp: 100, body: null }; let lost = 0, cmax = 0, dead = null;
  for (let s = 0; s < 720; s++) {
    const t = D + 0.75 + s / 1440;
    const ctx = mode === 'in'
      ? { day: Math.floor(t), dayT: t, night: true, elevKm: el, warmth: 0, villageShelter: 1, windExposure: wind, cover: 0, nearFire: false, fireF: 0, indoor: true, villageFuelF: 0 }
      : { day: Math.floor(t), dayT: t, night: true, elevKm: el, warmth: 0, villageShelter: 0, windExposure: wind, cover: 0, nearFire: false, indoor: false };
    B.coldStep(p, 1, ctx); B.hpDebtStep(p, 1); const n = B.takeHpDamage(p); lost += n; p.hp -= n;
    if (p.hp <= 0 && dead == null) dead = s;
    if (p.body.cold > cmax) cmax = p.body.cold;
  }
  process.stdout.write('@@' + JSON.stringify({ hp: Math.max(0, p.hp), lost, dead, cmax: +cmax.toFixed(3), at: B.STAGE_AT.cold[2], r: B.CFG.EXTREME_HP_COLD }));
  process.exit(0);
}
const D = 1037, WIND = 0.48, EL = [0, 0.8895, 1.6587], TL = ['−4 ℃', '−10 ℃', '−15 ℃'];
const SS = ['0.2', '0.3', '0.4'];
const ARMS = JSON.parse(process.env.T2026_ARMS || '[["지금 식",0,0]]');
function one(env0, el, mode, at, r) {
  const env = Object.assign({}, process.env, { T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '1.0' }, env0);
  const o = spawnSync(process.execPath, [__filename, '--worker', D, el, WIND, mode, at, r].map(String), { env, encoding: 'utf8' });
  const m = /@@(.*)$/.exec(o.stdout || ''); return m ? JSON.parse(m[1]) : { err: (o.stderr || '').slice(-200) };
}
const fmt = (c) => c.err ? 'ERR' : (c.dead != null ? `죽음(${(c.dead / 60).toFixed(1)}시간째)` : `${c.hp}`);
const all = [];
for (const [name, at, r] of ARMS) {
  console.log(`\n### ${name}(극단 문턱 ${at || 0.93} · 다 찬 빠르기 ${r ? (r * 360).toFixed(0) + ' HP/6분' : '100 HP/6분'})`);
  console.log('| 자리 · 몫 | ' + TL.join(' | ') + ' |'); console.log('|---|---|---|---|');
  for (const S of SS) { const cs = EL.map((el) => one({ T1958_COLD_SHELTER: S }, el, 'in', at, r)); all.push({ name, S, mode: 'in', cs }); console.log(`| 불 꺼진 집 · 몫 ${S} | ` + cs.map(fmt).join(' | ') + ' |'); }
  const co = EL.map((el) => one({}, el, 'out', at, r)); all.push({ name, mode: 'out', cs: co });
  console.log('| 한데 맨몸(마을 밖) | ' + co.map(fmt).join(' | ') + ' |');
}
process.stdout.write('\n@@' + JSON.stringify(all) + '\n');
