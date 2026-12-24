#!/usr/bin/env node
// T2366 표 — 마을 셋의 광석 부탁을 칸이 고르는 차례 앞(삯) · 뒤(기대 분). 차례는 제품 `onbQuestPick`(70-lobby)을 vm 으로 불러 하나씩 채운 셈으로 뽑는다.  node orders.js <세계 db> <날>
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2366o-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [], cc = (t) => t * 32 + 16;
const Cx = { console, Math, JSON, Map, Set, Date, document: { getElementById: () => null }, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, uiCfg: {} };
vm.createContext(Cx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), Cx);
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
setTimeout(() => {
  H.players.set('s1', g); const SV = H.SimVillages, T = H._t1120Cfg ? H._t1120Cfg() : {}, out = [];
  for (const nm of ['어촌1', '광산4', '임업1']) {
    const v = SV.clientVillages().find((q) => q.name === nm); g.x = cc(v.cx); g.y = cc(v.cy); H._t2182Wake(g.x, g.y);
    const rows = SV.eventLedger.board(v.id).map((r) => ({ item: r.item, remain: r.qty - r.filled, rewQty: r.rewQty })), ks = rows.map((r) => r.item).filter((k) => /^ore_/.test(k)).sort().join(',');
    let a = null, sl = 0; H._t2262Stat.sliceMax = 0; if (ks) { H._t2262Last.clear(); H._t2262Ask(g, { kind: 'ores', item: ks }); while (H._t2262Q.length && sl++ < 1e6) H._t2262Tick(2); a = got.filter((m) => m.kind === 'ores').pop(); }
    const seq = (A) => { const skip = {}, s = []; for (;;) { Cx.__a = [{ toolCfg: T || {}, bag: {}, reach: () => A }, rows, skip]; const p = vm.runInContext('onbQuestPick(...__a)', Cx); if (!p) return s; skip[p.k] = 1; s.push(p.k.replace('ore_', '') + (p.long ? '(여러 날)' : '')); } };
    const m = a ? Object.keys(a.list).map((k) => k.replace('ore_', '') + ' ' + (a.list[k] ? Math.round(a.list[k].walk + a.list[k].one) + '분(' + a.list[k].steps + '걸음)' : '닿는 광맥 없음')).join(' · ') : '-';
    out.push(`| ${DAYN} | ${nm} | ${seq(null).join(' → ')} | ${seq(a).join(' → ')} | ${m} | ${sl}조각 · 가장 긴 ${H._t2262Stat.sliceMax.toFixed(1)} ms |`);
  }
  log(out.join('\n')); for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(0);
}, 2500);
