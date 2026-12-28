#!/usr/bin/env node
// T2437 — `계측/T2396_2026-12-25/pick-life.js` 에 새 손잡이 팔(`pick`)과 끝까지 치기(`--full` · 진짜로 깨질 때까지)를 더한 것. 인자: (없음) = 닳기 손잡이 끔 · `pick` = `T2437_PICK_WEAR` 켬 · `on` = 돌 규칙 통째.
// T2396 — 진짜 존 · 진짜 `mineOreCell` 로 곡괭이 한 자루의 수명(타 · 덩이 kg)을 잰다. 인자 `on` = 돌 규칙 켬(`T1146_STONE_RULE=1`) — 켬은 타당 닳기를 2,000타에서 재고 수명은 나눠서 낸다
'use strict';
const path = require('path'), fs = require('fs'), R = path.resolve(__dirname, '..', '..'), TMP = `/tmp/t2396-life-${process.pid}.db`, arm = process.argv[2] || 'off', on = arm === 'on', CAP = process.argv.includes('--full') ? 1e6 : 2000;
require(path.join(R, 'scripts/lib-port')).noCentral();
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(path.join(R, 'scripts/lib-port')).port(46200)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000', T1146_STONE_RULE: on ? '1' : '0', T2437_PICK_WEAR: arm === 'pick' ? '1' : '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(R, 'server/zone.js')).__testBind(), CH = require(path.join(R, 'server/chunk.js')), biome = require(path.join(R, 'server/zone-config.js')).ZONES.hanbando.biome;
const cells = []; for (let k = 0; k < 60; k++) for (const r of CH.generateChunkResources('hanbando', biome, k, k, CH.CHUNK_SIZE, new Set(), 0) || []) { const x = Math.floor(r.x / 32) * 32 + 16, y = Math.floor(r.y / 32) * 32 + 16; if (!H.isWaterTileLocal(x, y) && !H.isTerrainBlockedLocal(x, y)) cells.push([x, y]); }
const p = { pid: 'l', playerId: 'anon_l', name: 'l', ws: { readyState: 1, send() {} }, floor: 0, inventory: {}, equipment: [], equipSlots: {}, toolItems: [], equipped: null, hotkey1: null, tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, vp: 0, isDown: false, persistent: false };
H.players.set('l', p); const cost = H.RECIPES.pickaxe.cost; Object.assign(p.inventory, cost); H.doCraft(p, 'pickaxe'); const t = p.toolItems[0]; H.doEquip(p, t.id);
const d0 = t.d; let n = 0, kg = 0, ci = 0;
while (n < CAP && p.toolItems.length) { if (n % 60 === 0) [p.x, p.y] = cells[ci++ % cells.length]; p.inventory = {}; p.craftSkill = {}; p._mineT = 0; H.mineOreCell(p); n++; kg += p.inventory.ore_chunk || 0; }
const left = p.toolItems.length ? t.d : 0, per = (d0 - left) / n;
log(JSON.stringify({ 팔: arm, 레시피: cost, 새내구: d0, 친타: n, 남은내구: left, 타당닳기: +per.toFixed(5), 한자루타: Math.round(d0 / per), 한자루분: +(d0 / per / 60).toFixed(1), 덩이kg: +kg.toFixed(1), 깨짐: !p.toolItems.length, 한자루덩이: +(d0 / per / 60).toFixed(1) }));
for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} } process.exit(0);
