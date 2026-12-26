#!/usr/bin/env node
// T2410 할 일 1 — 자리마다 「닿는 광맥」 답 표(진짜 존 함수 · 칸 물음 ores).  node veinprobe.js <세계 db> <날> <마을> [부탁 마을 vid 를 실음 1/0]
//   자리 = 마을 가운데 · 여덟 쪽 40/80/120/160걸음(막힌 칸은 가장 가까운 걷는 칸) · 한 프로세스. 조각 = 2 ms 몫.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), ROOT = process.env.ROOT || path.join(__dirname, '..', '..'), [DB, DAYN, NM, WITH] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2410v-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [], cc = (t) => t * 32 + 16;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const end = () => { for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0); };
setTimeout(() => { try {
  H.players.set('s1', g); const v = H.SimVillages.clientVillages().find((q) => q.name === NM);
  const { DatabaseSync } = require('node:sqlite'), db = new DatabaseSync(TMP), rq = db.prepare('select item from village_requests where vid=? and filled<qty').all(v.id).map((r) => r.item);
  const items = [...new Set((process.env.ITEMS ? process.env.ITEMS.split(',') : rq.filter((k) => /^ore(_|$)|_ore$/.test(k))))].sort();
  log(`\n### ${NM} · 날 ${DAYN} · 가운데 칸 ${v.cx},${v.cy} · 반경 ${Math.round((v.r || 0) / 32)}걸음 · 걸린 부탁: ${rq.join(' · ')} · 물은 광석: ${items.join(' · ')}\n`);
  log(`| 선 자리 | ${items.map((k) => k + ' (걸음 · 하나 분)').join(' | ')} | 조각 수 | 셈 ms | 가장 긴 조각 |\n|${' --- |'.repeat(items.length + 4)}`);
  const free = (tx, ty) => { for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !H.isTerrainBlockedLocal(cc(tx + dx), cc(ty + dy))) return [tx + dx, ty + dy]; return null; };
  const spots = [['마을 가운데', 0, 0]]; for (const d of (process.env.DS || '40,80,120,160').split(',').map(Number)) for (const [n, a, b] of [['동', 1, 0], ['동남', .707, .707], ['남', 0, 1], ['남서', -.707, .707], ['서', -1, 0], ['북서', -.707, -.707], ['북', 0, -1], ['북동', .707, -.707]]) spots.push([`${n} ${d}`, Math.round(a * d), Math.round(b * d)]);
  if (process.env.AT) for (const s of process.env.AT.split(';')) { const [n, x, y] = s.split(':'); spots.push([n, +x - v.cx, +y - v.cy]); }
  for (const [n, dx, dy] of spots) {
    const f = free(v.cx + dx, v.cy + dy); if (!f) { log(`| ${n} | 못 섬 |`); continue; }
    g.x = cc(f[0]); g.y = cc(f[1]); H._t2182Wake(g.x, g.y); H._t2262Last.clear(); H._t2262Stat.sliceMax = 0;
    const m0 = got.length; H._t2262Ask(g, Object.assign({ kind: 'ores', item: items.join(',') }, +WITH ? { vid: v.id } : {})); let sl = 0, ms = 0; while (H._t2262Q.length && sl < 1e6) { sl++; const h = process.hrtime(); H._t2262Tick(2); const e = process.hrtime(h); ms += e[0] * 1e3 + e[1] / 1e6; }
    const a = got.slice(m0).filter((m) => m.type === 'reach_hint').pop() || {}, L = a.list || {};
    log(`| ${n} (${f}) | ${items.map((k) => a.out ? '밖' : L[k] ? `${L[k].steps} · ${L[k].one}${L[k].via ? ' ⓥ' : ''}` : '**없음**').join(' | ')} | ${sl} | ${ms.toFixed(0)} | ${H._t2262Stat.sliceMax.toFixed(1)} |`);
  }
} catch (e) { log(e.stack); } end(); }, 2500);
