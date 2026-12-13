'use strict';
// T2150 장부 모으기: node agg.js <켬 json> <끔 json> <날 a> <날 b> [마디 10]
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const [, , fOn, fOff, A, B, STEP] = process.argv; const a = +A, b = +B, S = +(STEP || 10);
const ON = JSON.parse(fs.readFileSync(fOn, 'utf8')), OFF = JSON.parse(fs.readFileSync(fOff, 'utf8'));
const VN = ON.vil;
const FORAGE = /berr|nut|acorn|root|mushroom|herb|forage|wild|fruit|chestnut|honey|seaweed|shell|clam|egg/i, MEAT = /meat|game/i, FISH = /fish|eel|crab|shrimp|carp|mullet|anchov|seafood/i, GRAIN = /grain|rice|millet|barley|wheat|bean|sorghum|soy|crop|food$|cooked|bread|porridge/i;
function bucket(k, x) {
  const [fn, res] = k.split('|'); const f0 = fn.split('<')[0], f1 = fn.split('<')[1] || '';
  if (f0 === 'consumeFood') return '나감 · 먹음';
  if (f0 === 'tickDecay' || /rot|spoil|decay/i.test(f0)) return '나감 · 상함';
  if (f0 === 'tickSubsistence') return x >= 0 ? '들어옴 · 자급' : '나감 · 자급(바로 먹음)';
  if (f0 === '_caravanTrade' || /settleMarkets/.test(f1)) return x >= 0 ? '들어옴 · 행상 정산(사 옴)' : '나감 · 행상 정산(팔림)';
  if (/_homeDeposit/.test(f0)) return '들어옴 · 제 원정이 받아 옴';
  if (f0 === 'tickTradeV2Steps') return x >= 0 ? '들어옴 · 원정 그 밖' : '나감 · 제 원정에 실어 보냄';
  if (f0 === '_t1080Pack') return x >= 0 ? '들어옴 · 그 밖(_t1080Pack)' : '나감 · 떠나는 이가 싸 감';
  if (/caravan|Caravan|_dispatch|launch/i.test(f0)) return x >= 0 ? '들어옴 · 원정 그 밖' : '나감 · 원정 실어 보냄';
  if (f0 === 'addProduce' || /harvest|Harvest|produce|Produce/.test(f0)) { const r = res || ''; const k2 = MEAT.test(r) ? '사냥' : FISH.test(r) ? '낚시' : FORAGE.test(r) ? '채집' : GRAIN.test(r) ? '밭 · 곡식' : '생산 그 밖(' + r + ')'; return (x >= 0 ? '들어옴 · ' : '나감 · ') + k2; }
  return (x >= 0 ? '들어옴 · 그 밖(' : '나감 · 그 밖(') + fn + ')';
}
function block(D, d0, d1) {
  const o = {}; let dFe = 0, sumD = 0;
  for (let d = d0; d < d1; d++) { const r = D[d]; if (!r) continue; dFe += r.dFe || 0; sumD += r.sumD || 0; for (const [k, x] of Object.entries(r.flows || {})) { const bk = bucket(k, x); o[bk] = (o[bk] || 0) + x; } }
  return { o, dFe, sumD };
}
const lines = [];
const fmt = (x) => (Math.round(x * 10) / 10).toLocaleString('en-US');
let bad = 0;
for (let d = a; d < b; d += S) {
  for (const [nm, J] of [['켬', ON], ['끔', OFF]]) {
    const D = J.days, e = Math.min(b, d + S), k = block(D, d, e), r0 = D[d] || {}, r1 = D[e - 1] || {};
    const mis = Math.abs(k.dFe - k.sumD), rel = mis / Math.max(1, Object.values(k.o).reduce((s, x) => s + Math.abs(x), 0));
    if (rel > 0.05) bad++;
    const jobs = r1.jobs || {}; const J2 = ['farmer', 'hunter', 'fisher', 'forager', 'lumberjack', 'miner', 'tailor', 'smith', 'mason', 'warrior', 'caravan'].map((j) => `${j} ${jobs[j] || 0}`).join(' · ');
    lines.push(`| ${d}~${e - 1} | ${nm} | ${r0.N}→${r1.N} · 굶어 누계 ${r1.fd} | ${fmt(r0.fe)}→${fmt(r1.fe)} | ` + Object.entries(k.o).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).filter(([, x]) => Math.abs(x) >= 0.5).map(([bk, x]) => `${bk} ${fmt(x)}`).join(' · ') + ` | ${J2} | 옷 ${fmt(r1.clothes)} · 땔감 ${fmt(r1.wood)} | 맞춤 차 ${fmt(mis)} |`);
  }
}
console.log(`# ${VN} 장부 ${a} ~ ${b - 1} (식량 환산 · 하루치 단위)\n| 날 | 팔 | 사람 | 곳간 처음→끝 | 들고 남(큰 것부터) | 직업(끝 날) | 옷 · 땔감 | 맞춤 |\n|---|---|---|---|---|---|---|---|`);
console.log(lines.join('\n'));
console.log(`\n5 % 넘게 안 맞은 마디: ${bad}`);
// 굶는 동안 이웃
const V = require(path.join(ROOT, 'server', 'hanbando-terrain.json')).hanbando.villages; const me = V.find((v) => v.name === VN);
const td = (n) => { const o = V.find((v) => v.name === n); if (!o) return null; return Math.max(1, Math.round(Math.hypot(o.x - me.x, o.y - me.y) / 12.8 / 7200)); };
const zero = Object.keys(ON.days).map(Number).filter((d) => d >= a && d < b && ON.days[d].fe < 1).sort((p, q) => p - q);
console.log(`\n켬 식량 1 밑인 날: ${zero.length} (${zero[0]} ~ ${zero[zero.length - 1]})`);
if (zero.length) {
  const nb = {};
  for (const d of zero) for (const [n, [N, f]] of Object.entries(ON.days[d].all)) { if (n === VN) continue; const t = td(n); if (t == null || t > 2) continue; const x = nb[n] || (nb[n] = { t, days: [], n: 0 }); x.days.push(N > 0 ? f / N : 0); }
  console.log('| 이웃 | 걸어서(날) | 곳간 날치 가운데 | 가장 낮음 | 30날 넘은 날 몫 |\n|---|---|---|---|---|');
  for (const [n, x] of Object.entries(nb).sort((p, q) => p[1].t - q[1].t)) { const s = x.days.slice().sort((p, q) => p - q); console.log(`| ${n} | ${x.t} | ${fmt(s[s.length >> 1])} | ${fmt(s[0])} | ${x.days.filter((y) => y > 30).length}/${x.days.length} |`); }
}
// 교역 줄
const tl = ON.tl.filter((e) => e._d >= a - 30 && e._d < b);
console.log(`\n교역 줄(켬 · 날 ${a - 30} ~ ${b - 1}): ${tl.length}`);
for (const e of tl) console.log(JSON.stringify(e).slice(0, 400));
