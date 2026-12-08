#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1614 할 일 3 잰 수 · 제품을 읽기만)
// 오늘 기후 · 시드(기본 1020 = WEATHER_SEED 자리) · 날 1..1095 — 적설 일수 · 가장 깊음 · 하루 넘긴 눈 · 서리 아침. 새 수 0.
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] 린트 ⑯d — 존을 띄우지 않지만(제품을 읽기만) server 모듈을 부르는 파일의 머리 줄
const fs = require('fs'), path = require('path');
const R = (p) => path.join(__dirname, '..', p);
const SEED = +(process.argv[2] || 1020);
const OUT = process.argv[3] || R('계측/T1614_2026-12-04');
function loadWeather(seed) {   // test-snow loadWeather 와 같은 문법
  const p = require.resolve(R('server/weather.js'));
  const saved = process.env.WEATHER_SEED;
  delete require.cache[p]; process.env.WEATHER_SEED = String(seed);
  let m; try { m = require(p); } finally { delete require.cache[p]; if (saved === undefined) delete process.env.WEATHER_SEED; else process.env.WEATHER_SEED = saved; }
  return m;
}
const W = loadWeather(SEED);
const Snow = require(R('server/snow.js')).make(W);
const Ev = require(R('server/events.js'));
const YD = 365, N = 3 * YD;
const rows = [];
for (let d = 1; d <= N; d++) {
  const c = Ev.calendarOf(d);
  const s = Snow.snowAt(d);
  // 날 d 낮의 녹음을 뺀 뒤에도 남는 눈 = 하루를 넘겨 남은 눈(다음 결산의 max(0, S−melt) > 0)
  const carry = Math.max(0, Snow.at(d) - Snow.meltOf(d)) > 0;
  const fr = Snow.frostAt(d, false, 0);   // 날 d 아침(phase 0) 서리 — 클라는 myWeather.frost > 0 이면 칠한다(10-r1-terrain.js:297)
  rows.push({ d, year: Math.floor((d - 1) / YD), season: c.season, month: c.month, snow: s, tDay: +Snow.meltOf(d) + 0, tD: +W.tempAt(d, false, 0).toFixed(2), tN: +W.tempAt(d, true, 0).toFixed(2), precip: +W.precipAt(d).toFixed(4), carry, frost: fr });
}
for (const r of rows) delete r.tDay;
fs.writeFileSync(path.join(OUT, `적설-${SEED}.json`), JSON.stringify({ seed: SEED, days: [1, N], cols: 'd,year,season,month,snow,tD,tN,precip,carry,frost', rows: rows.map((r) => [r.d, r.year, r.season, r.month, r.snow, r.tD, r.tN, r.precip, r.carry ? 1 : 0, r.frost]) }));
const agg = (f) => [0, 1, 2].map((y) => rows.filter((r) => r.year === y && f(r)).length);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const snowY = agg((r) => r.snow > 0), winY = agg((r) => r.snow > 0 && r.season === 'winter');
const carY = agg((r) => r.carry), frY = agg((r) => r.frost > 0), frWinY = agg((r) => r.frost > 0 && r.season === 'winter');
const best = rows.reduce((a, r) => (r.snow > a.snow ? r : a), rows[0]);
const bestY = [0, 1, 2].map((y) => rows.filter((r) => r.year === y).reduce((a, r) => (r.snow > a.snow ? r : a)));
const winDays = agg((r) => r.season === 'winter');
const months = {};
for (const r of rows) { const k = r.month; months[k] = months[k] || { snow: 0, frost: 0, days: 0 }; months[k].days++; if (r.snow > 0) months[k].snow++; if (r.frost > 0) months[k].frost++; }
const cb = Ev.calendarOf(best.d);
let md = `# T1614 잰 수 — 적설 · 서리 (오늘 기후 · 시드 ${SEED} · 날 1~${N})\n\n`;
md += `**한 줄:** 적설 ${sum(snowY)}일(해마다 ${snowY.join(' · ')}; 겨울 안 ${sum(winY)}) · 가장 깊음 ${best.snow}(날 ${best.d} · ${cb.year}년 ${cb.month}월 ${cb.dom}일) · 하루 넘긴 눈 ${sum(carY)}날 · 서리 아침 ${sum(frY)}\n\n`;
md += `| 해(날) | 겨울일 | 적설 일수 | 그중 겨울 | 가장 깊음(날) | 하루 넘긴 눈 | 서리 아침 | 그중 겨울 |\n|---|---:|---:|---:|---|---:|---:|---:|\n`;
for (let y = 0; y < 3; y++) md += `| ${y} (${y * YD + 1}~${(y + 1) * YD}) | ${winDays[y]} | ${snowY[y]} | ${winY[y]} | ${bestY[y].snow} (${bestY[y].d}) | ${carY[y]} | ${frY[y]} | ${frWinY[y]} |\n`;
md += `| 셋 합 | ${sum(winDays)} | ${sum(snowY)} | ${sum(winY)} | ${best.snow} (${best.d}) | ${sum(carY)} | ${sum(frY)} | ${sum(frWinY)} |\n\n`;
md += `## 정의 (코드 줄)\n`;
md += `* 적설 일수: \`Snow.snowAt(d) > 0\` 인 날 — server/snow.js \`snowAt\`(L92 근방) · 갱신 \`stepOf\` S(d+1)=min(1,max(0,S(d)−melt(d))+acc(d)).\n`;
md += `* 가장 깊음: 같은 \`snowAt\` 의 최대(0..1 그대로).\n`;
md += `* 하루 넘긴 눈: 날 d 에 \`max(0, S(d) − meltOf(d)) > 0\` — 그날 낮이 녹이고도 눈이 남아 \`stepOf\` 의 이월 항이 양수인 날(= 쌓인 눈이 다음 날로 넘어감). T487 의 "넘긴 날"(전날 밤 안 쌓였는데 보이는 날)과 같은 사건.\n`;
md += `* 서리 아침: 날 d≥1 에 \`frostAt(d, false, 0) > 0\` — 클라가 \`myWeather.frost > 0\` 이면 칠한다(public/client/10-r1-terrain.js:297 \`_gtFrostAlpha\`, 칠 호출 00-const.js:1954·1993). 서버 값 \`zone.js:11754\` 가 \`frostAt(day, night, phase)\` 를 그대로 싣는다. 아침 = phase 0.\n`;
md += `* 시드: \`WEATHER_SEED\`(weather.js:38 CFG.SEED)가 날씨 fBm 의 씨앗 — 강수·편차·일교차 배율이 바뀐다. econ \`temperatureAt\` 연주기는 시드 무관.\n\n`;
md += `## 달별 (날 1~${N} 셋 합 · 달 = 달력 월)\n| 월 | 일수 | 적설 일수 | 서리 아침 |\n|---:|---:|---:|---:|\n`;
for (const m of Object.keys(months).map(Number).sort((a, b) => a - b)) md += `| ${m} | ${months[m].days} | ${months[m].snow} | ${months[m].frost} |\n`;
md += `\n## 9-28 T487 견줌\n(스크립트 밖에서 채움)\n`;
fs.writeFileSync(path.join(OUT, '표-적설.md'), md);
console.log(md.split('\n')[2]);
