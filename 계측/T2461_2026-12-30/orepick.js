#!/usr/bin/env node
// [T2461] 광석 부탁이 걸린 마을마다 칸이 고르는 부탁 · 걸릴 분 · 칸 글(진짜 존의 게시판 · 칸 물음 답 + 화면 `onbQuestPlan`) — node orepick.js <세계 db> <날> [LOBBY=<앞 70-lobby.js>]
//   손님은 마을 한복판 · 곡괭이 없음 · PICK=1 이면 손에 곡괭이. 앞뒤는 LOBBY 만 바꿔 두 번.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN] = process.argv.slice(2);
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2461p-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [], cc = (t) => t * 32 + 16;
const mk = (f) => { const X = { console, Math, JSON, Map, Set, Date, DirWord: require(path.join(ROOT, 'public/dir-word.js')), document: { getElementById: () => null }, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, uiCfg: {} }; vm.createContext(X); vm.runInContext(fs.readFileSync(f, 'utf8'), X); return X; };
const NEW = mk(path.join(ROOT, 'public/client/70-lobby.js')), OLD = process.env.LOBBY ? mk(process.env.LOBBY) : null;
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
setTimeout(() => { const out = []; try {
  H.players.set('s1', g); const SV = H.SimVillages, T = H._t1120Cfg ? H._t1120Cfg() : {};
  const ask = (m) => { H._t2262Last.clear(); const n0 = got.length; H._t2262Ask(g, m); let i = 0; while (H._t2262Q.length && i++ < 1e6) H._t2262Tick(1e9); return got.slice(n0).filter((q) => q.type === 'reach_hint' && q.kind === m.kind).pop() || null; };
  const tools = process.env.PICK ? [{ id: 't', type: 'pickaxe' }] : [];
  for (const v of SV.clientVillages()) {
    let x = v.cx, y = v.cy; for (let r = 0; r < 9 && H.isTerrainBlockedLocal(cc(x), cc(y)); r++) x++; g.x = cc(x); g.y = cc(y);
    const b = SV.villageBoard(v.id, g.x, g.y) || {}, rows = b.rows || []; if (!rows.some((r) => /^ore(_|$)|_ore$/.test(r.item))) continue;
    if (H._t2182Wake) H._t2182Wake(g.x, g.y);
    const memo = {}, reach = (kind, item, vid, n) => { const k = [kind, item, vid].join('|'); return k in memo ? memo[k] : (memo[k] = ask({ kind, item, vid, ...(n && typeof n === 'object' ? { need: n } : { n }) })); };
    const one = (X) => { X.__I = { toolCfg: T, bag: {}, tools, held: tools.length ? 't' : null, recipes: T.recipes || { pickaxe: { cost: { log: 1, stone: 2 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 2, fiber: 1 } } }, reach, boards: () => ({ rows }), me: { x: g.x, y: g.y }, nearRes: () => null, anchor: () => ({ x: g.x, y: g.y, name: v.name }), itemKo: (k) => ({ pickaxe: '곡괭이', log: '통나무', stone: '돌', fish: '물고기', twig: '잔가지', fiber: '풀', wood: '나무', salt: '소금', ore_gold: '금 광석', ore_silver: '은 광석', ore_copper: '구리 광석', ore_lead: '납 광석', ore_tin: '주석 광석', ore_obsidian: '흑요석 원석', ore_sulfur: '유황 원석' })[k] || k, wordsCell: 32 }; X.__c = { near: v.id, greetVid: v.id };
      const p = vm.runInContext('onbQuestPick(__I, __I.boards().rows, null, __c.near)', X), q = vm.runInContext('onbQuestPlan(__I, (k) => ({ k }), __c)', X); return { k: p && p.k, m: p && p.m, long: !!(p && p.long), txt: q ? q.guide.map((z) => (typeof z === 'string' ? z : '[' + z.k + ']')).join('') : null, noWay: !!(q && q.noWay) }; };
    out.push({ v: v.name, rows: rows.map((r) => r.item + '×' + r.remain), ores: memo, old: OLD && one(OLD), now: one(NEW), all: Object.fromEntries(Object.entries((Object.values(memo).find((m) => m && m.kind === 'ores') || {}).list || {}).map(([k, a]) => [k, a && Math.round(a.walk + (a.first >= 0 ? a.first : a.one) - a.dug)])) });
  }
  for (const o of out) log([o.v, o.rows.join(' '), JSON.stringify(o.all), o.old ? '앞 ' + o.old.k + ' ' + (o.old.m | 0) + '분' : '', '뒤 ' + o.now.k + ' ' + (o.now.m | 0) + '분', o.now.txt].join(' | '));
} catch (e) { log(e.stack); } for (const z of ['', '-wal', '-shm']) fs.rmSync(TMP + z, { force: true }); process.exit(0); }, 2500);
