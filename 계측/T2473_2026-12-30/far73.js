#!/usr/bin/env node
// [T2473] 진짜 존(저장 세계)의 칸 물음으로 — node far73.js ore|spot <세계 db> <날> <낼 json> [i/n]      앞뒤는 한 존 안에서 가른다(앞 = 마을 길 지도가 없을 때의 답 · 제 집터가 아닌 칸의 답 = 고치기 전과 같은 답)
//   ore  = 광석 부탁이 걸린 마을마다 둘레(마을에서 45 ~ 150걸음 · 열두 쪽) 손님의 광석 걸릴 분: 앞(곧은 거리) · 뒤(마을 길 답을 받은 뒤) · 참(끝없이 번져 잰 걸음) · 화면이 고르는 부탁(`onbQuestPick`) 앞 ↔ 뒤
//   cost = 앞뒤가 갈리는 자리마다 답 하나를 만드는 틱 몫 조각 ms(앞 · 뒤) · 지도 수(`LIST=` spot 산출)
//   spot = 마을마다 빈터 한복판을 집터로 삼고 60 ~ 230걸음 · 여덟 쪽에서 말대로만 걷는 손님: 닿음 · 걸음 · 답 걸린 틱 · 가장 긴 조각(틱 몫 2 ms). 앞뒤가 갈리는 손님(걸어서 310걸음 너머)만 둘 다 걷고, 나머지는 한 번 걷는다
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), [MODE, DB, DAYN, OUT, PT = '0/1'] = process.argv.slice(2), [pi, pn] = PT.split('/').map(Number);
const CF = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2473p-${process.pid}.db`); fs.copyFileSync(DB, TMP);
CF.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * CF.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(38000 + process.pid % 1900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const M = require('module'), ZF = path.join(ROOT, 'server/zone.js'), c0 = M.prototype._compile; M.prototype._compile = function (s, f) { return c0.call(this, f === ZF ? s + '\nmodule.exports.__e73 = (q) => eval(q);' : s, f); };
const Z = require(ZF), H = Z.__testBind(), E = Z.__e73, C = (t) => t * 32 + 16, F = Math.floor, got = [], isOre = (k) => /^ore(_|$)|_ore$/.test(k);
let n = 0; const guest = (x, y) => { const id = 'g73_' + (++n), g = { playerId: id, id, name: id, x, y, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(typeof s === 'string' ? JSON.parse(s) : s) } }; H.players.set(id, g); return g; };
const stat = { ticks: 0, max: 0, ms: 0 }, FL = () => E('_t2424Fields');
const ask = (g, m, ticks) => { H._t2262Last.clear(); got.length = 0; H._t2262Ask(g, m); let i = 0; const t0 = stat.ticks = 0; while (H._t2262Q.length && i++ < 2e6) { const h = process.hrtime(); H._t2262Tick(ticks ? 2 : 1e9); const e = process.hrtime(h), q = e[0] * 1e3 + e[1] / 1e6; if (ticks) { stat.ticks++; stat.ms += q; stat.max = Math.max(stat.max, q); if (stat.all) stat.all.push(q); } } return got.filter((q) => q.type === 'reach_hint' && q.kind === m.kind).pop() || null; };
const blocked = (x, y) => H.isTerrainBlockedLocal(C(x), C(y)), free = (x, y) => { for (let r = 0; r < 6; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (x + a > 0 && y + b > 0 && !blocked(x + a, y + b)) return [x + a, y + b]; return null; };
const field = (cx, cy, cap) => { const S = E('_t2262Open')(C(cx), C(cy), true, cap, null); S.goal = () => null; const Zn = E('ZONE'), zw = F(Zn.zoneWidth / 32), zh = F(Zn.zoneHeight / 32); for (let b = 0; b < S.N; b++) for (let a = 0; a < S.N; a++) if (S.ox + a < 0 || S.oy + b < 0 || S.ox + a >= zw || S.oy + b >= zh) S.blk[b * S.N + a] = 2; E('_t2262Run')(S); return (x, y) => { const a = x - S.ox, b = y - S.oy; return a < 0 || b < 0 || a >= S.N || b >= S.N ? Infinity : S.dist[b * S.N + a] <= S.MAXS ? S.dist[b * S.N + a] : Infinity; }; };   // 하네스 쪽 참 걸음 — 끝까지 번짐(존 밖은 막힌 칸 — 안 적으면 존 밖으로 도는 길이 나온다)
function ore(v, i) {
  const at = free(v.cx, v.cy); if (!at) return []; const b = H.SimVillages.villageBoard(v.id, C(at[0]), C(at[1])) || {}, rows = (b.rows || []).filter((r) => r.remain > 0), ks = [...new Set(rows.map((r) => r.item).filter(isOre))].sort(); if (!ks.length) return [];
  let D = null; const out = [], T = H._t1120Cfg ? H._t1120Cfg() : {};
  for (let k = 0; k < 12; k++) { const a = (k + v.id * 0.37) * Math.PI / 6, h = 45 + (k * 37 + v.id * 13) % 106, x = F(v.cx + Math.cos(a) * h), y = F(v.cy + Math.sin(a) * h); if (x < 2 || y < 2 || blocked(x, y)) continue;
    const g = guest(C(x), C(y)), m = { kind: 'ores', item: ks.join(','), vid: v.id, n: Object.fromEntries(ks.map((q) => [q, Math.max(...rows.filter((r) => r.item === q).map((r) => r.remain))])) };
    const keep = [...FL()]; FL().clear(); const A = ask(g, m); for (const [k, q] of keep) FL().set(k, q); const est = A && A.list && ks.some((q) => A.list[q] && A.list[q].est); if (!est) { out.push({ v: v.name, x, y, far: false }); continue; }
    const hm = ask(g, { kind: 'home', item: String(v.id) }), B = ask(g, m); if (!D) D = field(at[0], at[1], 2600); const w = D(x, y);
    const pick = (R) => { const X = ctx(); X.__I = { toolCfg: T, bag: {}, tools: [], recipes: {}, reach: (kind) => (kind === 'ores' ? R : null), itemKo: (q) => q }; X.__r = rows; const p = vm.runInContext('onbQuestPick(__I, __r, null, ' + v.id + ')', X); return p && { k: p.k, m: Number.isFinite(p.m) ? +p.m.toFixed(1) : null }; };
    const cut = (L) => Object.fromEntries(ks.map((q) => [q, L.list[q] && { steps: L.list[q].steps, walk: L.list[q].walk, est: !!L.list[q].est, home: !!L.list[q].home }]));
    out.push({ v: v.name, x, y, far: true, walk: w < Infinity ? Math.round(w) : null, line: Math.round(Math.hypot(x - v.cx, y - v.cy)), home: hm && (hm.ok ? hm.steps || 'line' : hm.out ? 'out' : hm.shut ? 'shut' : 'none'), a: cut(A), b: cut(B), pa: pick(A), pb: pick(B) }); }
  return out;
}
let _x = null; function ctx() { if (_x) return _x; _x = { console, Math, JSON, Map, Set, Date, DirWord: require(path.join(ROOT, 'public/dir-word.js')), document: { getElementById: () => null }, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, uiCfg: {} }; vm.createContext(_x); vm.runInContext(fs.readFileSync(process.env.LOBBY || path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), _x); return _x; }
const DW = require(path.join(ROOT, 'public/dir-word.js')).dirWord, ctr = new Map(); for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ctr.get(w) || [0, 0]; o[0] += Math.cos(a); o[1] += Math.sin(a); ctr.set(w, o); } for (const o of ctr.values()) { const h = Math.hypot(o[0], o[1]); o[0] /= h; o[1] /= h; }
const open = (px, py, x, y) => x >= 0 && y >= 0 && !H.isTerrainBlockedLocal(x, y) && !E('isBlockedByWall')(x, y, px, py, 0), mkKeep = require('../T2459_2026-12-30/rules.js');
function walk(x, y, lot, own) {   // 말대로만 걷기 — 답이 없으면 화면처럼 곧은 쪽
  const g = guest(C(x), C(y)), keep = mkKeep('on', open, ctr), cl = E('claims'), key = 'c73', R = { end: 'cap', walk: 0, ticks: 0, max: 0, first: null, kind: null }; cl.delete(key); FL().clear(); if (own) cl.set(key, { id: key, kind: 'personal', ownerPid: g.playerId, x: (lot[0] - 1) * 32, y: (lot[1] - 1) * 32, w: 96, h: 96, state: 'active' });
  let cell = '', A = null, still = 0; const gx = C(lot[0]), gy = C(lot[1]);
  for (let i = 0; i < 9000 && R.walk < 2600; i++) {
    if (Math.hypot(g.x - gx, g.y - gy) <= 3 * 32) { R.end = 'ok'; break; }
    const k = F(g.x / 32) + ',' + F(g.y / 32);
    if (k !== cell) { cell = k; stat.max = 0; const m = ask(g, { kind: 'spot', item: lot.join('_') }, true); R.max = Math.max(R.max, stat.max); if (!R.kind) { R.first = stat.ticks; R.kind = m ? (m.ok ? (m.line ? '곧게' : m.steps) : m.out ? '밖' : m.shut ? '갇힘' : '없음') : '답 없음'; } A = m && m.ok && !m.line ? keep(m) : null; }
    const dx = gx - g.x, dy = gy - g.y, w = A ? A.dir : keep.word({ x: g.x, y: g.y }, dx, dy); if (A) keep.word({ x: g.x, y: g.y }, dx, dy, w);
    const near = Math.hypot(dx, dy) < 10 * 32 && !A, u = near ? [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)] : ctr.get(w); let mv = 0;
    for (let s = 0; s < 4; s++) { const nx = g.x + u[0] * 8, ny = g.y + u[1] * 8; if (open(g.x, g.y, nx, ny)) { g.x = nx; g.y = ny; mv++; } else if (open(g.x, g.y, nx, g.y)) { g.x = nx; mv += 0.5; } else if (open(g.x, g.y, g.x, ny)) { g.y = ny; mv += 0.5; } else break; }
    R.walk += mv / 4; if (mv < 1) { if (++still > 6) { R.end = '섬'; break; } } else still = 0;
  }
  cl.delete(key); H.players.delete(g.id); R.walk = Math.round(R.walk); R.max = +R.max.toFixed(1); return R;
}
function spot(v) {
  const z = H.Onboarding.vacantZoneOf(v.id), lot = z && free(F(z.x / 32), F(z.y / 32)); if (!lot) return []; const D = field(lot[0], lot[1], 1300), out = [];
  for (let k = 0; k < 24; k++) { const a = (k % 8 + v.id * 0.37 + F(k / 8) / 3) * Math.PI / 4, h = [80, 150, 230][F(k / 8)], x = F(lot[0] + Math.cos(a) * h), y = F(lot[1] + Math.sin(a) * h); if (x < 2 || y < 2 || blocked(x, y)) continue; const d = D(x, y), r = { v: v.name, x, y, h, d: d < Infinity ? Math.round(d) : null }; out.push(r); if (r.d == null || process.env.ONLY_FAR && r.d <= 300) continue; r.b = walk(x, y, lot, true); r.a = r.d <= 300 ? r.b : walk(x, y, lot, false); }
  return out;
}
function cost(v, i, L) {   // [낼 json 대신] LIST=spot 산출 — 앞뒤가 갈리는 자리에서 한 번만 묻고 조각 ms 를 다 모은다
  const o = []; for (const r of L.filter((q) => q.v === v.name && q.a && q.a.kind === '없음')) { const z = H.Onboarding.vacantZoneOf(v.id), lot = free(F(z.x / 32), F(z.y / 32)), e = { v: v.name, d: r.d }; for (const own of [false, true]) { const g = guest(C(r.x), C(r.y)), cl = E('claims'); FL().clear(); if (own) cl.set('c73', { id: 'c73', kind: 'personal', ownerPid: g.playerId, x: (lot[0] - 1) * 32, y: (lot[1] - 1) * 32, w: 96, h: 96, state: 'active' }); stat.all = []; ask(g, { kind: 'spot', item: lot.join('_') }, true); e[own ? 'b' : 'a'] = stat.all.map((q) => +q.toFixed(2)); e[own ? 'mb' : 'ma'] = FL().size; stat.all = null; cl.delete('c73'); H.players.delete(g.id); } o.push(e); }
  return o;
}
setTimeout(() => { let out = []; const LIST = process.env.LIST && JSON.parse(fs.readFileSync(process.env.LIST)); try { H.SimVillages.clientVillages().forEach((v, i) => { if (i % pn !== pi) return; const t = Date.now(); out = out.concat(MODE === 'ore' ? ore(v, i) : MODE === 'cost' ? cost(v, i, LIST) : spot(v)); if (process.env.V) log(v.name, Date.now() - t); }); fs.writeFileSync(OUT, JSON.stringify(out)); log('끝', out.length); } catch (e) { log(e.stack); } for (const z of ['', '-wal', '-shm']) fs.rmSync(TMP + z, { force: true }); process.exit(0); }, 2500);
