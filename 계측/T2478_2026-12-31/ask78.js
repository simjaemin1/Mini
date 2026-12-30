#!/usr/bin/env node
// [T2478] 이웃 광석의 분을 물으면 서버가 얼마나 더 셈하나 — node ask78.js <세계 db> <날> <낼 json> [i/N]
//   마을마다 손님이 한복판에 섰을 때: ㉠ 지금 물음(제 게시판 광석만) ㉡ 같은 물음에 이웃 광석 품목을 더함(제 둘레에서 캐서 들고 감) ㉢ 이웃 마을을 실어 따로 물음(그 둘레에서 캠)
//   ms = 물음 하나가 길 찾기에 쓴 시간(찬 = 그 마을의 마을 쪽 광맥 길을 오늘 처음 셈 · 더운 = 적어 둔 길이 있음)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), Module = require('module'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT, PART] = process.argv.slice(2);
const c0 = Module.prototype._compile, ZF = path.join(ROOT, 'server/zone.js');
Module.prototype._compile = function (s, f) { return c0.call(this, f === ZF ? s + '\n;globalThis.__z = { legs: _t2410Legs, updateActiveChunks };' : s, f); };
const C = require(path.join(ROOT, 'server/zone-config')), TMP = path.join(os.tmpdir(), `t2478-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.45) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(ZF).__testBind(), Z = globalThis.__z, SV = H.SimVillages, cc = (t) => t * 32 + 16, ore = (k) => /^ore(_|$)|_ore$/.test(k);
const got = [], g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 90, thirst: 90, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const ask = (m) => { H._t2262Last.clear(); got.length = 0; const t = process.hrtime.bigint(); H._t2262Ask(g, m); let i = 0; while (H._t2262Q.length && i++ < 1e6) H._t2262Tick(1e9); return { ms: Number(process.hrtime.bigint() - t) / 1e6, L: (got.filter((q) => q.kind === 'ores').pop() || {}).list || {} }; };
let warm = 0, last = -1, same = 0; const iv = setInterval(() => { const V = SV.clientVillages() || []; if (V.length < 40) return; let miss = 0; for (const v of V) for (const r of (SV.villageBoard(v.id, cc(v.cx), cc(v.cy)) || {}).nbr || []) if (!r.way) miss++;
  same = miss === last ? same + 1 : 0; last = miss; if (miss && same < 40 && ++warm < 700) return; clearInterval(iv); try { main(V); } catch (e) { log(e.stack); } for (const z of ['', '-wal', '-shm']) fs.rmSync(TMP + z, { force: true }); process.exit(); }, 2000);
function main(V) {
  H.players.set('s1', g); const [pi, pn] = (PART || '0/1').split('/').map(Number), out = [], min = (q, n) => (q ? q.walk * 2 + (q.first >= 0 ? q.first : q.one) + q.one * (n - 1) : null);
  const at = (v) => { let x = v.cx; for (let r = 0; r < 9 && H.isTerrainBlockedLocal(cc(x), cc(v.cy)); r++) x++; g.x = cc(x); g.y = cc(v.cy); Z.updateActiveChunks(); };
  const two = (m) => { Z.legs.clear(); const a = ask(m), b = ask(m); return { cold: a.ms, warm: b.ms, L: b.L }; };
  V.forEach((v, i) => { if (i % pn !== pi) return; const b = SV.villageBoard(v.id, cc(v.cx), cc(v.cy)) || {}, own = [...new Set((b.rows || []).filter((r) => (r.remain | 0) > 0 && ore(r.item)).map((r) => r.item))].sort();
    const N = (b.nbr || []).filter((r) => r.way && r.min <= 15 && ore(r.item)), nb = [...new Set(N.map((r) => r.item))], all = [...new Set(own.concat(nb))].sort(), nn = (r) => (r.remain != null ? r.remain : r.qty) | 0;
    at(v); const A = own.length ? two({ kind: 'ores', item: own.join(','), vid: v.id }) : null, B = all.length ? two({ kind: 'ores', item: all.join(','), vid: v.id }) : null, T = [];
    for (const u of [...new Set(N.map((r) => r.vid))]) { const R = N.filter((r) => r.vid === u), q = two({ kind: 'ores', item: [...new Set(R.map((r) => r.item))].sort().join(','), vid: u }); T.push({ vid: u, cold: q.cold, warm: q.warm }); }
    out.push({ vid: v.id, name: v.name, own, nb, all: all.length, A: A && { cold: A.cold, warm: A.warm }, B: B && { cold: B.cold, warm: B.warm }, near: N.map((r) => ({ to: r.name, item: r.item, n: nn(r), way: r.min, m: B && B.L[r.item] !== undefined ? min(B.L[r.item], nn(r)) : undefined })), T }); });
  fs.writeFileSync(OUT, JSON.stringify(out));
}
