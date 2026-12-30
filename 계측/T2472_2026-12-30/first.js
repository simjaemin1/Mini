#!/usr/bin/env node
// [T2472] 온 마을 51 — 새 손님(빈손 · 배 안 고픔)이 도착해 화면 칸이 권하는 첫 일을 끝내기까지의 분(제품 0줄 · 세계 사본만 씀)
//   node first.js <세계 db | none> <날> <낼 json> [마을 이름,…]
// 진짜: 게시판 · 이웃 줄(`villageBoard`) · 마을이 짓는 것 · 화면 칸(`onbNextPlan` · 제품 글자 vm) · 걸어서 닿는 길과 걸음(칸 물음 `_t2262Ask` — 벽 · 물 돌아감) · 광석 걸음과 캐는 분(`ores`) · 무는 종(`_t593Pick`) · 짐 곡선(carry.js) · 무게(weights.js)
// 잰 값(T2462 열두 판 run.json): 나무 · 바위 · 덤불 한 자리 9초(나무 6 · 돌 6 · 자갈 3 · 잔가지 1 · 철 안 덤불은 풀 1 도) · 만들기 4초 · 들기 2초 · 마을 창 4초 · 물고기 한 번 던져 7.3초 · 낚는 몫 78 %
// 걸음 = 1초 2걸음(MOVE_SPEED) × 짐 곡선. 판틀은 이보다 느리다(약 1.45) — 맞대기는 tab.js 가 걸음 초만 늘려 견준다.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), Module = require('module'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT, ONLY] = process.argv.slice(2);
const c0 = Module.prototype._compile, ZF = path.join(ROOT, 'server/zone.js');
Module.prototype._compile = function (s, f) { return c0.call(this, f === ZF ? s + '\n;globalThis.__z = { Onboarding, SimVillages, updateActiveChunks, resources, _t593Pick, _t593Pool, gameDayNow, isWaterTileLocal, _fishSea, Fishing, _terrain: () => _terrain, requt: () => { qtResources = new Quadtree(0, 0, ZONE.zoneWidth, ZONE.zoneHeight); for (const r of resources.values()) qtResources.insert({ x: r.x, y: r.y, ref: r }); }, lootOfResource, _t2261Off: typeof _t2261Off !== "undefined" ? _t2261Off : null };' : s, f); };
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2472-${process.pid}.db`); if (DB !== 'none') fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.45) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2260_CHUNK_SLICE: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(ZF).__testBind(), Z = globalThis.__z, E = require(path.join(ROOT, 'sim/economy-sim.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOfOrDefault, CR = require(path.join(ROOT, 'server/carry.js'));
const S = { NODE: 9, MAKE: 4, HOLD: 2, VV: 4, CAST: 7.3, LAND: 0.78, SPS: 2 }, YLD = { wood: 6, stone: 6, pebble: 3 }, cc = (t) => t * 32 + 16;
const CV = CR.MOVE_CURVE, mv = (x) => { if (x <= CV[0][0]) return CV[0][1]; for (let i = 1; i < CV.length; i++) if (x <= CV[i][0]) return CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * (x - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]); return CV[CV.length - 1][1]; };
const got = [], g = { playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 90, thirst: 90, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
const ask = (m) => { H._t2262Last.clear(); got.length = 0; H._t2262Ask(g, m); let i = 0; while (H._t2262Q.length && i++ < 1e6) H._t2262Tick(1e9); return got.filter((q) => q.type === 'reach_hint' && q.kind === m.kind).pop() || null; };
let qck = ''; const requt = () => { qck = ''; }, at = (x, y) => { g.x = x; g.y = y; const k = Math.floor(x / 1024) + '_' + Math.floor(y / 1024); if (k === qck) return; qck = k; Z.updateActiveChunks(); Z.requt(); };
const LSRC = fs.readFileSync(process.env.LOBBY || path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), VV = fs.readFileSync(path.join(ROOT, 'public/client/52-v-village-view.js'), 'utf8'), v0 = VV.indexOf('function vvJosa(');
const X = { console: { log() {}, warn() {}, error() {} }, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, DirWord: require(path.join(ROOT, 'public/dir-word.js')), document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, uiCfg: {}, sendPrimary() {} };
vm.createContext(X); vm.runInContext(VV.slice(v0, VV.indexOf('\n}\n', v0) + 3), X); vm.runInContext(LSRC, X);
const fin = () => { try { main(); } catch (e) { log(e.stack); process.exitCode = 1; } for (const z of ['', '-wal', '-shm']) fs.rmSync(TMP + z, { force: true }); process.exit(); };
let warm = 0, last = -1, same = 0; const iv = setInterval(() => { const VV = H.SimVillages.clientVillages() || []; if (VV.length < 40) return; let miss = 0, rows = 0; for (const v of VV) for (const r of (H.SimVillages.villageBoard(v.id, cc(v.cx), cc(v.cy)) || {}).nbr || []) { rows++; if (!r.way) miss++; }   // 이웃 길 표가 데워질 때까지(T2456 route-hook 과 같음)
  same = miss === last ? same + 1 : 0; last = miss; if (++warm < 700 && !(warm > 3 && miss === 0)) return; clearInterval(iv); log(`이웃 줄 ${rows} · 길 없음 ${miss} · 데움 ${warm}`); fin(); }, 2000);
function main() {
  const T = H._t1120Cfg(), SV = H.SimVillages, vs = SV.clientVillages(), dm = SV.playerVillageDepositMap(), W = {}, out = { day: Z.gameDayNow(), db: path.basename(DB), S, V: {} };
  H.players.set('s1', g);
  const landOf = (r) => { try { return !!SV.villageOfCell(Math.floor(r.x / 32), Math.floor(r.y / 32)); } catch (e) { return false; } };
  const FISH = new Set(Z.Fishing.FISH_ITEMS), isOre = (k) => /^ore(_|$)|_ore$/.test(k), dead = [];
  const boardOf = new Map(vs.map((v) => [v.id, SV.villageBoard(v.id, cc(v.cx), cc(v.cy)) || {}]));
  const toolMemo = new Map(), oreMemo = new Map(), ownMemo = new Map(), gone = [], resourcesDrop = (b) => { Z.resources.delete(b.id); gone.push(b); qck = ''; };   // 캔 것은 지도에서 뺀다(끝나면 도로)
  const kill = (types, x, y) => { let b = null, bd = 90; for (const r of Z.resources.values()) if (r.hp > 0 && types.includes(r.type)) { const d = Math.hypot(r.x - x, r.y - y); if (d < bd) { bd = d; b = r; } } if (b) { dead.push([b, b.hp]); b.hp = 0; resourcesDrop(b); } return b; };
  const back = () => { for (const [r, h] of dead) { r.hp = h; } dead.length = 0; for (const b of gone) Z.resources.set(b.id, b); gone.length = 0; qck = ''; };
  const sum = (o) => ({ walk: o.walk, act: o.act, st: o.st, s: o.walk + o.act });
  function body(x, y) {   // 한 손님 — 걸음 초 · 손 초를 따로 센다
    const o = { x, y, bag: {}, tools: new Set(), walk: 0, act: 0, st: 0, log: [], why: null };
    o.kg = () => Object.entries(o.bag).reduce((a, [k, n]) => a + n * KG(k), 0);
    o.go = (st, x1, y1, tag) => { o.st += st; o.walk += st / (S.SPS * mv(o.kg() / CR.CFG.CAP_KG)); o.x = x1; o.y = y1; if (tag) o.log.push(`${tag} ${Math.round(st)}`); };
    o.find = (kind, extra) => { at(o.x, o.y); const r = ask(Object.assign({ kind }, extra)); return r && r.ok ? r : null; };
    o.node = (kind, types, give, tag) => { const r = o.find(kind); if (!r) { o.why = `${tag} 155걸음 안 없음`; return false; } o.go(r.here ? 0 : r.steps, r.ex != null ? r.ex : r.gx, r.ey != null ? r.ey : r.gy, tag); at(o.x, o.y); const kb = types ? kill(types, r.gx, r.gy) : null; o.act += S.NODE; if (kb && kb.type === 'berry_bush' && !kb.bsOff) give = { twig: 1, fiber: 1, berry: 2 }; for (const k in give) o.bag[k] = (o.bag[k] || 0) + give[k]; return true; };
    const bush = (tw) => { at(o.x, o.y); const L = []; for (const r of Z.resources.values()) if (r.type === 'berry_bush' && r.hp > 0 && (!r.bsOff || (tw && r.bsTwig)) && !r.wsOff && !landOf(r)) L.push([Math.hypot(r.x - o.x, r.y - o.y) / 32, r]); L.sort((a, b) => a[0] - b[0]);
      for (const [d, b] of L.slice(0, 6)) { if (d > 155) break; if (d < 2) return { b, d: 0 }; at(o.x, o.y); const q = ask({ kind: 'pile', item: Math.floor(b.x / 32) + '_' + Math.floor(b.y / 32) }); if (q && q.ok) return { b, d: q.steps }; } return null; };   // 가까운 여섯 가운데 걸어서 닿는 첫 덤불(마을 땅 밖 — 화면 칸과 같음)
    o.need = (co) => { let n = 0; while ((o.bag.twig || 0) < (co.twig || 0) || (o.bag.fiber || 0) < (co.fiber || 0)) { if (++n > 9) { o.why = '풀 · 잔가지를 못 모음'; return false; }
        let Q = null; const fib = (o.bag.fiber || 0) < (co.fiber || 0), B = fib ? bush() : null, fib_ = (o.bag.fiber || 0) < (co.fiber || 0);
        if (fib) { const rd = o.find('reed'), dr = rd ? rd.steps : 1e9, db = B ? B.d : 1e9; if (dr === 1e9 && db > 155) { o.why = '풀(덤불 · 갈대) 155걸음 안 없음'; return false; } if (db <= dr + 10) { o.go(B.d, B.b.x, B.b.y, '덤불'); dead.push([B.b, B.b.hp]); B.b.hp = 0; resourcesDrop(B.b); o.act += S.NODE; for (const [k, m] of [['twig', 1], ['fiber', 1], ['berry', 2]]) o.bag[k] = (o.bag[k] || 0) + m; } else { o.go(rd.here ? 0 : rd.steps, rd.ex, rd.ey, '갈대'); while ((o.bag.fiber || 0) < co.fiber) { o.bag.fiber = (o.bag.fiber || 0) + 1; o.act += S.NODE / 2; } } }
        else if ((Q = bush(true))) { o.go(Q.d, Q.b.x, Q.b.y, '덤불'); dead.push([Q.b, Q.b.hp]); Q.b.hp = 0; resourcesDrop(Q.b); o.act += S.NODE; o.bag.twig = (o.bag.twig || 0) + 1; if (!Q.b.bsOff) { o.bag.fiber = (o.bag.fiber || 0) + 1; o.bag.berry = (o.bag.berry || 0) + 2; } }
        else if (!o.node('twig', ['berry_bush'], { twig: 1 }, '잔가지')) return false; }
      while ((o.bag.pebble || 0) < (co.pebble || 0)) if (!o.node('rock', ['rock'], { pebble: 3 }, '자갈')) return false;
      return true; };
    const key0 = Math.round(x) + '_' + Math.round(y), snapB = () => JSON.stringify({ x: o.x, y: o.y, bag: o.bag, tools: [...o.tools], walk: o.walk, act: o.act, st: o.st, log: o.log, why: o.why });
    o.make = (t, co) => { if (o.tools.has(t)) return true; const fresh = o.st === 0 && !Object.keys(o.bag).length && !o.tools.size, mk = key0 + t; if (fresh && toolMemo.has(mk)) { const m = toolMemo.get(mk), q = JSON.parse(m.s); Object.assign(o, q, { tools: new Set(q.tools) }); for (const b of m.gone) { dead.push([b, b._hp0 || b.hp]); b.hp = 0; resourcesDrop(b); } return m.ok; }
      const ok = o.make0(t, co); if (fresh) toolMemo.set(mk, { ok, s: snapB(), gone: gone.slice() }); return ok; };
    o.make0 = (t, co) => { if (co.wood && !(o.get('wood', co.wood) && o.get('stone', co.stone))) return false; if (!o.need(co)) return false; for (const k in co) o.bag[k] -= co[k]; o.tools.add(t); o.act += S.MAKE + S.HOLD; o.log.push('⚒' + t); return true; };
    o.get = (k, n) => {   // 부탁 물건 n 개
      if (k === 'wood') { if (!o.make('crude_axe', { pebble: 2, twig: 1, fiber: 2 })) return false; while ((o.bag.wood || 0) < n) if (!o.node('tree', ['tree'], { wood: YLD.wood, twig: 1 }, '나무')) return false; return true; }
      if (k === 'stone') { if (!o.make('crude_pick', { pebble: 3, twig: 1, fiber: 2 })) return false; while ((o.bag.stone || 0) < n) if (!o.node('rock', ['rock'], { stone: YLD.stone }, '바위')) return false; return true; }
      if (k === 'fiber' || k === 'twig' || k === 'pebble') return o.need({ [k]: n });
      if ((T.bare[k] || []).length) { const ty = T.bare[k]; for (let i = 0; i < 40 && (o.bag[k] || 0) < n; i++) { at(o.x, o.y); let b = null, bd = 1e9; for (const r of Z.resources.values()) if (r.hp > 0 && ty.includes(r.type) && !r.wsOff && !r.bsOff) { const d = Math.hypot(r.x - o.x, r.y - o.y); if (d < bd) { bd = d; b = r; } } if (!b || bd / 32 > 155) { o.why = `${k} 나는 자리 없음`; return false; } o.go(bd / 32 * 1.15, b.x, b.y, ty.join()); dead.push([b, b.hp]); b.hp = 0; o.act += S.NODE; o.bag[k] = (o.bag[k] || 0) + Math.max(1, Math.floor((Z.lootOfResource(b) || {})[k] || 1)); } return (o.bag[k] || 0) >= n; }
      return null; };
    o.fish = (ids, n) => { if (!o.make('crude_rod', { twig: 2, fiber: 1 })) return false; const r = o.find('fish'); if (!r) { o.why = '낚을 물 155걸음 안 없음'; return false; } o.go(r.steps, r.ex, r.ey, '물');
      const sp = Z.Fishing.spotAt(Z._terrain(), 'hanbando', r.gx, r.gy, Z._fishSea()); let hit = 0; const N = 400, day = Z.gameDayNow(); for (let i = 0; i < N; i++) { const q = Z._t593Pick(sp, r.gx, r.gy, Math.imul(i + 1, 0x9e3779b1) >>> 0, day); if (q && (ids.includes('fish') || ids.includes(q.id))) hit++; }
      o.log.push(`${sp.kind} 무는 몫 ${(hit / N).toFixed(2)}`); if (!hit) { o.why = '이 물 · 이 철에 안 무는 물고기'; return false; } o.act += S.CAST * n / (S.LAND * hit / N); o.bag[ids[0]] = (o.bag[ids[0]] || 0) + n; return true; };
    o.ore = (k, n, vid) => { if (!o.make('pickaxe', { wood: 3, stone: 5 })) return false; const v = vs.find((q) => q.id === vid); const mk = vid + k + n; if (!oreMemo.has(mk)) { at(v.X, v.Y); const a = ask({ kind: 'ores', item: k, vid, n: { [k]: n } }); oreMemo.set(mk, a && (a.list || {})[k] || null); } const q = oreMemo.get(mk); if (!q) { o.why = '광맥 155걸음 안 없음'; return false; }
      const d = q.walk + (q.first >= 0 ? q.first : q.one) + q.one * (n - 1); o.go(q.walk * 120, o.x, o.y, '광맥'); o.act += (d - q.walk) * 60; o.log.push(`캐기 ${(d - q.walk).toFixed(1)}분`); o.bag[k] = (o.bag[k] || 0) + n; o.oreBack = q.walk * 120; return true; };
    o.home = (vid) => { const v = vs.find((q) => q.id === vid); if (o.oreBack != null) { o.go(o.oreBack, cc(v.cx), cc(v.cy), '돌아옴'); return true; } const r = o.find('home', { item: String(vid) }); const st = r ? r.steps : Math.hypot(o.x - cc(v.cx), o.y - cc(v.cy)) / 32 * 1.2; if (Math.hypot(o.x - cc(v.cx), o.y - cc(v.cy)) > 64) o.go(st, cc(v.cx), cc(v.cy), '돌아옴' + (r ? '' : '~')); return true; };
    return o;
  }
  const doGet = (o, k, give, n, vid) => { const ids = (Array.isArray(give) && give.length ? give : [k]); if (ids.some((q) => FISH.has(q) || q === 'fish')) return o.fish([k].concat(ids), n); if (isOre(k)) return o.ore(k, n, vid);
    for (const q of [k].concat(ids)) if (((T.via || {})[q]) || (T.bare[q] || []).length || ['wood', 'stone'].includes(q)) { const r = o.get(q, n); if (r != null) return r; } o.why = '칸이 얻는 길을 모름'; return false; };
  const own = (v, k, give, n) => { const mk = [v.id, k, n].join('|'); if (!ownMemo.has(mk)) ownMemo.set(mk, own0(v, k, give, n)); return ownMemo.get(mk); };
  const own0 = (v, k, give, n) => { const o = body(v.X, v.Y); const ok = doGet(o, k, give, n, v.id) && o.home(v.id); back(); return Object.assign(sum(o), { ok: !!ok, why: ok ? null : o.why, log: o.log.join(' → '), kg: +o.kg().toFixed(1) }); };
  const trip = (v, r, k, n) => { const u = vs.find((q) => q.id === r.vid), R = SV.t2394Route(v.id, r.vid), L = R ? R.len : null; if (!L || !u) return { ok: false, why: '길 없음', walk: 0, act: 0, s: 0 }; const arr = [];
    const add = (z, how, kg) => arr.push(z.ok ? { ok: true, how, walk: z.walk + L / (S.SPS * mv(kg / CR.CFG.CAP_KG)), act: z.act, st: z.st + L, s: z.s + L / (S.SPS * mv(kg / CR.CFG.CAP_KG)), log: z.log } : { ok: false, why: z.why, walk: 0, act: 0, s: 0 });
    { const z = own(v, k, r.give, n); add(z, '모아서 감', z.kg || 0); } add(own(u, k, r.give, n), '가서 구함', 0);
    const good = arr.filter((a) => a.ok).sort((a, b) => a.s - b.s)[0]; return Object.assign(good || arr[1], { len: Math.round(L) }); };
  for (const v of vs) { let x = v.cx, y = v.cy; for (let r = 0; r < 9 && H.isTerrainBlockedLocal(cc(x), cc(y)); r++) x++; v.X = cc(x); v.Y = cc(y); }
  for (const v of vs) {
    if (ONLY && !ONLY.split(',').includes(v.name)) continue;
    const b = boardOf.get(v.id), rows = (b.rows || []).filter((r) => (r.remain | 0) > 0), nbr = b.nbr || [], w = SV.villageByDbId(v.id), O = { name: v.name, rows: rows.map((r) => ({ item: r.item, n: r.remain | 0, give: r.give, rq: r.rewQty })), nbr: nbr.map((r) => ({ vid: r.vid, name: r.name, item: r.item, n: (r.remain != null ? r.remain : r.qty) | 0, min: r.min, way: !!r.way, ago: r.ago })) };
    // 도착 자리 → 한복판
    const a = Z.Onboarding.arrivalOf(v.id); { const o = body(a ? a.x : v.X, a ? a.y : v.Y); o.home(v.id); O.arr = sum(o); }
    // 마을이 짓는 것
    const pend = !w._site && !!w._pendSite, si = w._site || (pend ? { stage: 1, mat: {} } : null), need = si ? E.hutEconStage(si.stage | 0) || {} : {}, lack = []; for (const k of Object.keys(need)) { const q = need[k] - (+((si.mat || {})[k]) || 0); if (q > 1e-6) lack.push({ k, q: +q.toFixed(2), ids: Object.keys(dm).filter((i) => dm[i] === k) }); }
    O.site = si ? { stage: si.stage | 0, pend, lack } : null;
    // 화면 칸이 권하는 첫 일
    at(v.X, v.Y); const memo = {}, reach = (kind, item, vid, n) => { const k = [kind, item, vid].join('|'); return k in memo ? memo[k] : (memo[k] = ask({ kind, item: item == null ? undefined : String(item), vid, ...(n && typeof n === 'object' ? { need: n, n } : { n }) })); };
    const land = (x, y) => { try { const q = SV.villageOfCell(Math.floor(x / 32), Math.floor(y / 32)); return !!q; } catch (e) { return false; } };
    const nearRes = (ty) => { let bb = null, bd = 1e9; for (const r of Z.resources.values()) if (r.hp > 0 && ty.includes(r.type) && !r.bsOff && !r.wsOff && !land(r.x, r.y)) { const d = Math.hypot(r.x - g.x, r.y - g.y); if (d < bd) { bd = d; bb = r; } } return bb ? { x: bb.x, y: bb.y, type: bb.type, d: bd } : null; };
    const st = { vid: v.id, need: 1, contrib: 0, siteLot: true, firstDone: false, lotOk: false }, q0 = b.rows && rows[0] ? { item: rows[0].item, remain: rows[0].remain, rewQty: rows[0].rewQty } : null, KO = { pickaxe: '곡괭이', stone: '돌', fish: '물고기', twig: '잔가지', fiber: '풀', wood: '나무', salt: '소금' };
    const Vk = si && !pend ? lack.map((l) => ({ name: '집', item: l.k, left: Math.max(1, Math.ceil(l.q)), ids: l.ids })) : [];
    const I = { state: st, greet: { vid: v.id, quest: q0, lines: [] }, nearVid: v.id, me: { x: g.x, y: g.y }, off: { x: 0, y: 0 }, arrive: a ? { vid: v.id, x: a.x, y: a.y, name: v.name, kind: a.kind } : null, toolCfg: T, bag: {}, tools: [], held: null, lots: {}, weights: {}, carry: { kg: 0, cap: 25, mv: 1, rest: 0 }, hunger: 90, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, recipes: T.recipes || { pickaxe: { cost: { wood: 3, stone: 5 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 2, fiber: 1 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } }, bldRecipes: {}, cookRecipes: {}, foodFx: {}, reach, nearRes, nearReed: () => null, tripRes: () => null, resBy: () => [], boardFood: () => null, fishWater: () => null, day: true, boards: (id) => (boardOf.has(id) ? { rows: (boardOf.get(id).rows || []), nbr: id === v.id ? nbr.map((r) => Object.assign({}, r, { remain: r.remain != null ? r.remain : r.qty })) : [], at: 10 } : null), anchor: (id) => { const u = vs.find((q) => q.id === id); return u ? { x: cc(u.cx), y: cc(u.cy), name: u.name } : null; }, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, vvLack: Vk, vvNeed: null, vvOpenFor: null, tripNo: {}, tripAt: 0, trip: null, matOn: false };
    X.__I = I; let p = null, vvOpen = 0, err = null; try { X.vv = 0; p = vm.runInContext('onbNextPlan(__I)', X); if (p && p.selfFood === 'vvOpen') { vvOpen = 1; I.vvOpenFor = v.id; p = vm.runInContext('onbNextPlan(__I)', X); } } catch (e) { err = String(e.stack).slice(0, 300); }
    let pick = null; if (p) { const txt = (p.guide || []).map((z) => (typeof z === 'string' ? z : '[' + (z.k || '') + ']')).join(''); pick = { item: p.item, txt: txt.slice(0, 260), kind: p.matStep ? 'mat' : (p.tripStep || p.trip) ? 'trip' : p.qItem ? 'own' : p.guestFood || p.selfFood ? 'food' : 'none', noWay: !!p.noWay, q: p.matStep ? Object.keys(p.use || {})[0] : p.trip ? { vid: p.trip.vid, item: p.trip.item, n: p.trip.n, k: p.trip.k } : p.qItem || null, vvOpen, late: undefined }; }
    O.pick = pick; O.err = err;
    // 후보마다 분
    O.own = O.rows.map((r) => Object.assign({ item: r.item, n: r.n }, own(v, r.item, r.give, r.n)));
    O.mat = []; for (const l of lack) for (const id of l.ids) if (['wood', 'stone', 'fiber', 'twig', 'pebble', 'log'].includes(id) || (T.bare[id] || []).length) O.mat.push(Object.assign({ item: id, pend }, own(v, id, null, 1)));
    O.small = ['wood', 'stone', 'fiber', 'twig'].map((k) => Object.assign({ item: k }, own(v, k, null, 1)));
    O.trip = nbr.filter((r) => r.way && r.min <= 40).map((r) => { const n = (r.remain != null ? r.remain : r.qty) | 0, now = (boardOf.get(r.vid).rows || []).find((q) => q.item === r.item && (q.remain | 0) > 0); return Object.assign({ vid: r.vid, name: r.name, item: r.item, n, min: r.min, live: !!now }, { full: trip(v, r, r.item, n), one: n > 1 ? trip(v, r, r.item, 1) : null }); });
    // 곡괭이만(하루 마감 뒤 다시 듣는 규칙 T2454 — 곡괭이를 들기 전까지)
    { const o = body(v.X, v.Y), ok = o.make('pickaxe', { wood: 3, stone: 5 }); back(); O.pickaxe = Object.assign(sum(o), { ok, why: o.why }); }
    out.V[v.id] = O;
  }
  fs.writeFileSync(OUT, JSON.stringify(out)); const A = Object.values(out.V); log(path.basename(DB), '날', out.day.toFixed(1), '마을', A.length, '부탁 있는', A.filter((o) => o.rows.length).length, '칸', JSON.stringify(A.reduce((m, o) => { const k = o.err ? 'err' : o.pick ? o.pick.kind : 'null'; m[k] = (m[k] || 0) + 1; return m; }, {})));
}
