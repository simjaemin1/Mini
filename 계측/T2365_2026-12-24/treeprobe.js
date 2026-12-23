#!/usr/bin/env node
// T2365 — 손님이 선 자리에서 나무 칸 물음의 답(155걸음)과, 청크를 넓게 깨웠을 때 · 더 멀리 찾았을 때를 견준다.  node treeprobe.js <세계 db 사본> x,y x,y …
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..'), [DB, ...PT] = process.argv.slice(2);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39871', DB_PATH: DB, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), got = [];
const g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [{ id: 'q', type: 'crude_axe', d: 100, max: 100 }], equippedTool: 'q', equipped: 'q', ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
H.players.set('s1', g);
const ask = (held) => { g.equippedTool = g.equipped = held ? 'q' : null; g.toolItems = held ? [{ id: 'q', type: 'crude_axe', d: 100, max: 100 }] : []; H._t2262Last.delete('q|tree'); H._t2262Ask(g, { kind: 'tree' }); let sl = 0; while (H._t2262Q.length && sl++ < 1e6) H._t2262Tick(50); const A = [sl]; const a = got.filter((m) => m.type === 'reach_hint').pop(); return a && (a.ok ? `${a.dir} ${a.steps}걸음(${sl}조각)` : a.out ? '밖' : '없음'); };
for (const s of PT) {
  const [x, y] = s.split(',').map(Number); g.x = x; g.y = y; H._t2182Wake(x, y);
  const a = [ask(false), ask(true)];
  for (let dx = -5000; dx <= 5000; dx += 500) for (let dy = -5000; dy <= 5000; dy += 500) H._t2182Wake(x + dx, y + dy);
  log(s, '둘레만 깨움: 맨손', a[0], '· 도끼', a[1], '| 넓게 깨움: 맨손', ask(false), '· 도끼', ask(true));
}
process.exit(0);
