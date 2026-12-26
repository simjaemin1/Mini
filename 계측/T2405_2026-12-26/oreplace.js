#!/usr/bin/env node
// T2405 — 손님이 캔 칸의 품위 · 광물 몫 · 하나 캐는 기대(칸이 말하는 셈 ↔ 하나 쥐기까지 덩이). node oreplace.js <광물>:<존 칸x>,<존 칸y>:<캔 덩이> …
//   광맥은 존이 부팅하며 세우므로 제품 존 모듈을 빈 DB 로 읽는다(T2358 minecost.js 와 같은 길)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), TMP = path.join(os.tmpdir(), `t2405ore-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(37000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
(async () => {
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {}; require('../../server/zone.js').__testBind(); await new Promise((r) => setTimeout(r, 2500)); console.log = _l;
const T = require('../../server/terrain'), S = require('../../server/specialty.js');
let s = 1020; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
console.log('| 광물 | 칸 | 덩이에 광석이 들 몫 | 그 광물 몫 | 말하는 덩이(= 분) | 실제 평균 덩이 | 캔 덩이 | 그 덩이로 하나를 못 쥘 몫 |\n| --- | --- | --- | --- | --- | --- | --- | --- |');
for (const a of process.argv.slice(2)) {
  const [m, c, n0] = a.split(':'), [cx, cy] = c.split(',').map(Number), n = +n0, x = cx * 32 + 16, y = cy * 32 + 16;
  const p = Math.min(0.95, T.oreProbAt('hanbando', x, y) * S.mineDepthP(1)), mix = T.oreMixAt('hanbando', x, y) || {}, q = p * (+mix[m] || 0);
  if (!(q > 0)) { console.log(`| ${m} | ${c} | ${p.toFixed(3)} | ${JSON.stringify(Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, +(+v).toFixed(2)])))} | — |`); continue; }
  let sum = 0, miss = 0; const N = 40000; for (let i = 0; i < N; i++) { let kg = 0, k = 0; while (kg < S.CHUNK_KG) { k++; if (rnd() < q) kg += S.mineChunkRoll(S.CHUNK_KG, rnd); } sum += k; if (k > n) miss++; }
  console.log(`| ${m} | ${c} | ${p.toFixed(3)} | ${(+mix[m]).toFixed(2)} ${JSON.stringify(Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, +(+v).toFixed(2)]))).replace(/\|/g, '/')} | ${(1 / q).toFixed(1)} | ${(sum / N).toFixed(1)} | ${n} | ${(100 * miss / N).toFixed(0)}% |`);
}
fs.rmSync(TMP, { force: true }); process.exit(0);
})();
