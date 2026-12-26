#!/usr/bin/env node
// T2416 할 일 1 — 저장 세계의 온 마을 게시판에서 삯 무게가 짐 줄 한도를 넘는 부탁(제품 무변 · 세계 사본만 씀)
//   node heavy.js <세계 db> <날> [--all]     삯 낱개 = 게시판이 보이는 수(`villageBoard` + `item-counts.got`) · 무게 = 화면이 쓰는 그 표(`Weights`) · 한도 = 맨몸 / 지게
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2416h-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), Kcal = require(path.join(ROOT, 'server/kcal.js')), IC = require(path.join(ROOT, 'server/item-counts.js')), Carry = require(path.join(ROOT, 'server/carry.js')), W = require(path.join(ROOT, 'server/weights.js'));
setTimeout(() => { const SV = H.SimVillages, cc = (t) => t * 32 + 16, rows = [];
  const cap0 = Carry.CFG.CAP_KG, cap1 = cap0 + +(process.env.LOAD || 20);
  for (const v of SV.clientVillages()) for (const r of (SV.villageBoard(v.id, cc(v.cx), cc(v.cy)).rows || [])) { if (!r.rewItem || !(r.remain > 0)) continue;
    const n = r.take ? IC.got(r.rewLeft != null ? r.rewLeft + 1e-4 : r.rewQty, r.take, Kcal) : r.rewQty, it = r.take || r.rewItem, w = W.kgOfOrDefault(it); rows.push({ v: v.name, item: r.item, q: r.remain, it, n, w, kg: n * w, day: r.day }); }
  const S = {}; for (const r of rows) { const s = S[r.it] = S[r.it] || { n: 0, a: 0, b: 0, x: 0, kgs: [] }; s.n++; if (r.kg > cap0) s.a++; if (r.kg > cap1) s.b++; if (r.kg > 3 * cap0) s.x++; s.kgs.push(r.kg); }
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1], f = (x) => (x >= 10 ? Math.round(x) : +x.toFixed(1)), all = Object.values(S);
  log(`${path.basename(DB)} 날 ${DAYN}: 부탁 ${rows.length} · 한도 맨몸 ${cap0} kg · 지게 ${cap1} kg`);
  log('| 삯 품목 | 부탁 | 맨몸 한도 넘음 | 지게 한도 넘음 | 맨몸 한도 세 배 넘음(걸음 0.4배) | 삯 무게 가운데 · 최대(kg) |\n|---|---|---|---|---|---|');
  for (const k of Object.keys(S).sort((a, b) => S[b].n - S[a].n)) { const s = S[k]; log(`| ${k} | ${s.n} | ${s.a} | ${s.b} | ${s.x} | ${f(med(s.kgs))} · ${f(Math.max(...s.kgs))} |`); }
  log(`| 모두 | ${rows.length} | ${all.reduce((a, s) => a + s.a, 0)} | ${all.reduce((a, s) => a + s.b, 0)} | ${all.reduce((a, s) => a + s.x, 0)} | ${f(med(rows.map((r) => r.kg)))} · ${f(Math.max(...rows.map((r) => r.kg)))} |`);
  for (const r of rows.sort((a, b) => b.kg - a.kg).slice(0, process.argv.includes('--all') ? 999 : 8)) log(`  ${r.v} ${r.item} ${r.q}개 → ${r.it} ${r.n}개 = ${f(r.kg)} kg · 선 날 ${r.day}`);
  for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); }, 2500);
