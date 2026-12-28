#!/usr/bin/env node
// T2427 ㉰ — 저장 세계의 온 마을에 걸린 부탁마다 삯 곡식 개 · kg · 그 삯을 지면 걸음 몇 배(제품 무변 · 세계 사본만 씀)
//   node payload.js <세계 db> <날> [낼 json]    삯 낱개 = 게시판이 보이는 수(`villageBoard` + `item-counts.got`) · 무게 = 화면이 쓰는 그 표(`Weights`) · 배수 = 제품 짐 줄 `Carry.effects`(다른 짐 0 · 몸 성함)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), NEW = DB === 'none', TMP = path.join(os.tmpdir(), `t2427p-${process.pid}.db`); if (!NEW) fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const R = (f) => require(path.join(ROOT, f)), H = R('server/zone.js').__testBind(), Kcal = R('server/kcal.js'), IC = R('server/item-counts.js'), Carry = R('server/carry.js'), W = R('server/weights.js');
const mv = (it, n, own) => { const p = { inventory: Object.assign({}, own, { [it]: n }), toolItems: [], equipment: [], equipSlots: {}, oreCarry: {}, kgLedger: {}, lots: {} }, e = Carry.effects(p); return [e.kg, e.moveMult]; };
let tries = 0; const go = () => { const SV = H.SimVillages, cc = (t) => t * 32 + 16, rows = [], vs = SV.clientVillages() || []; if ((!SV.eventLedger || vs.length < 51) && ++tries < 100) return setTimeout(go, 1000);
  for (const v of vs) for (const r of (SV.villageBoard(v.id, cc(v.cx), cc(v.cy)).rows || [])) { if (!(r.remain > 0)) continue;
    const it = r.take || r.rewItem, n = it ? (r.take ? IC.got(r.rewLeft != null ? r.rewLeft + 1e-4 : r.rewQty, r.take, Kcal) : r.rewQty) : 0, [kg, m] = it ? mv(it, n) : [0, 1]; rows.push({ v: v.name, item: r.item, q: r.remain, it, n, kg, w: W.kgOfOrDefault(it), m }); }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows));
  const q = (a, p) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : 0, f = (x) => (x >= 10 ? Math.round(x) : +(+x).toFixed(1)), F = rows.filter((r) => r.it === 'food');
  const line = (n, a) => log(`| ${path.basename(DB)} 날 ${DAYN} | ${n} | ${a.length} | ${[0.5, 0.9, 1].map((p) => f(q(a.map((r) => r.n), p))).join(' · ')} | ${[0.5, 0.9, 1].map((p) => f(q(a.map((r) => r.kg), p))).join(' · ')} | ${a.filter((r) => r.m >= 1).length} | ${a.filter((r) => r.m < 1 && r.m >= 0.6).length} | ${a.filter((r) => r.m < 0.6).length} | ${a.filter((r) => r.m <= 0.4).length} |`);
  line('곡식', F); line('곡식 아님', rows.filter((r) => r.it !== 'food')); log(`마을 ${vs.length} · 부탁 걸린 마을 ${new Set(rows.map((r) => r.v)).size} · 곡식 하나 ${W.kgOfOrDefault('food')} kg · 한도 ${Carry.CFG.CAP_KG} kg`);
  for (const r of rows.filter((r) => r.m < 0.6).sort((a, b) => b.kg - a.kg)) log(`  ${r.v} ${r.item} ${r.q}개 → ${r.it} ${r.n}개 = ${f(r.kg)} kg · ${r.m}배`);
  let c = 0; for (let n = 1; n < 400 && !c; n++) if (mv('food', n)[1] < 0.6) c = n; log(`곡식만 들 때 걸음 0.6배 밑이 되는 첫 수 ${c}개`);
  for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); }; setTimeout(go, 3000);
