#!/usr/bin/env node
// T2420 할 일 3 · 5 — 저장 세계 하나의 부탁 삯 표 재료(제품 무변 · 세계 사본만 씀)
//   [T2416_PAY_UNIT=0] node pay.js <세계 db> <날> <낼 json>      끔 = 0 · 켬 = 안 줌
// 내는 것: stand = 지금 서 있는 부탁(게시판이 보이는 삯) · post = 다 거두고 다시 세운 부탁(올려 물음 포함 · T2382 zero.js --post 와 같은 길)
//   · alt = 서 있는 부탁(마을 · 품목)마다 오늘 재고로 갈래별 다시 셈(갈래 '지금'은 제품 makeRequest 와 같은지 하나씩 맞댄다)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), Module = require('module'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT] = process.argv.slice(2);
const EF = path.join(ROOT, 'server/events.js'), G = globalThis.__T2420 = {}, js0 = Module._extensions['.js'];
Module._extensions['.js'] = (m, f) => { if (f !== EF) return js0(m, f);
  const s = fs.readFileSync(f, 'utf8'), a = '  function makeRequest(s, v, item, prices, day) {'; if (s.split(a).length !== 2) throw new Error('makeRequest 자리');
  m._compile(s.replace(a, '  Object.assign(globalThis.__T2420, { mk: (vid, v, item, px, day) => makeRequest(byVid.get(vid), v, item, px, day), glut: (vid, r) => { const d = byVid.get(vid).det.get(r); return !!(d && d.glut); }, DEL, cfg, view: _t2382View, items: t2382Items, min: t2382Min, climb: t2382Climb, MAXUP: T2382_MAX_UP });\n' + a), f); };
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2420-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), R = (p) => require(path.join(ROOT, p)), K = R('server/kcal.js'), IC = R('server/item-counts.js'), W = R('server/weights.js'), E = R('server/events.js'), E2 = R('sim/economy-sim-v2.js');
const CAP = 25;
setTimeout(() => { try { main(); } catch (e) { process.stderr.write(String(e.stack) + '\n'); process.exitCode = 1; }
  for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(); }, 2500);
function main() {
  const SV = H.SimVillages, L = SV.eventLedger, vs = SV.clientVillages(), src = SV.villageViewSrc(vs[0].id), day = src.day, D = G.DEL || L.deliverable, r4 = (z) => +(+z).toPrecision(5);
  const see = (vid, v, r) => { const it = L.deliverable.toEcon.get(r.rewItem), n = IC.got(r.rewQty, it, K), w = W.kgOfOrDefault(it); return { vid, v: v.name, item: r.item, q: r.qty, filled: r.filled || 0, rew: r.rewItem, n, kg: r4(n * w), day: r.day, fit: r.fit || null, led: r.rewQty0 != null ? r.rewQty0 : r.rewQty }; };
  const board = () => { const o = []; for (const c of vs) for (const r of L.board(c.id)) if (r.rewItem && r.remain > 0) { const v = SV.villageByDbId(c.id); o.push(Object.assign(see(c.id, v.econ, r), { ema: r4((v.econ._consEMA || {})[r.item] || 0) })); } return o; };
  const stand = board();
  // ── 갈래 셈(서 있는 부탁마다 · 오늘 재고) — makeRequest 를 그대로 옮긴 것에 갈래 세 자리(받침 · 짐 한도 · 고름)만 연다
  const cfg = G.cfg, rk = (r, u) => { const it = L.deliverable.toEcon.get(r); return IC.got(u, it, K) * W.kgOfOrDefault(it); };
  const px0 = new Map(), pxOf = (vid, v, floor) => { let p = px0.get(vid); if (!p) px0.set(vid, p = E2.computeShadowPrices(v)); if (!floor) return p;
    const ctx = E2._targetCtxV2(v), q = Object.assign({}, p); for (const r of Object.keys(p)) { const T = E2._targetV2(v, r, ctx); if (!T || !(T.target > 0)) continue; const f = floor(T); if (T.sEff < f) q[r] = T.base * Math.max(0.01, Math.min(T.maxAdj, Math.pow(T.target / f, T.e))); } return q; };
  function mk(vid, v, item, px, o) { const want = Math.max(1, Math.round((+((v._consEMA || {})[item]) || 0) * cfg.REQ_DAYS)), pW = +px[item] || 0, sto = v.storage; if (!(pW > 0)) return null;
    const kgOf = (q, r, rq) => { const x = { item, qty: q, rewItem: r, rewQty: rq }, w = G.view(x, G.DEL); return rk(r, w != null ? w : rq); };
    let cs = []; for (const r of Object.keys(sto)) { if (r === item || r[0] === '_' || !G.DEL.toEcon.has(r)) continue; const stock = +sto[r] || 0, p = +px[r] || 0; if (!(stock > 0) || !(p > 0)) continue; cs.push({ r, p, glut: G.glut(vid, r), pay: E.payableQty(stock, cfg.REW_STOCK_FRAC) }); }
    cs.sort((a, b) => ((b.glut ? 1 : 0) - (a.glut ? 1 : 0)) || (b.pay - a.pay));
    const rew = (q, c) => Math.max(1, Math.round(q * (pW / c.p) * (1 + cfg.REQ_PREMIUM))), z = (q, c, rq) => !(G.items({ item, qty: q, rewItem: c.r, rewQty: rq }, G.DEL) >= 1), heavy = (q, c, rq) => !!o.cap && kgOf(q, c.r, rq) > CAP;
    if (o.light) { const kg = new Map(cs.map((c) => [c, kgOf(want, c.r, rew(want, c))])); cs.sort((a, b) => (o.light === 'glut' ? (b.glut ? 1 : 0) - (a.glut ? 1 : 0) : 0) || kg.get(a) - kg.get(b)); }
    const out = (q, c, rq, fit) => ({ item, qty: q, rewItem: c.r, rewQty: rq, fit });
    for (const c of cs) { if (c.pay <= 0) continue; const rq = rew(want, c); if (rq <= c.pay && !z(want, c, rq) && !heavy(want, c, rq)) return out(want, c, rq, 'full'); }
    let best = null; for (const c of cs) { if (c.pay <= 0) continue; const m = Math.floor((c.pay * c.p) / (pW * (1 + cfg.REQ_PREMIUM))); if (m < 1) continue; let q = Math.min(want, m); while (o.cap && q > 1 && heavy(q, c, rew(q, c))) q--; const rq = rew(q, c); if (rq > c.pay || z(q, c, rq) || heavy(q, c, rq)) continue; if (!best || q > best.qty) best = out(q, c, rq, 'shrunk'); }
    if (best) return best;
    let up = null; for (const c of cs) { const q0 = Math.min(want, Math.floor((c.pay * c.p) / (pW * (1 + cfg.REQ_PREMIUM))) || 0), rq0 = q0 >= 1 ? rew(q0, c) : 0; if (!(rq0 > 0) || rq0 > c.pay) continue;
      const g = G.min(item, c.r, G.DEL), q = g != null ? g : G.climb(q0, (n) => G.items({ item, qty: n, rewItem: c.r, rewQty: rew(n, c) }, G.DEL)), x = out(q, c, g != null ? rq0 : rew(q, c), 'raised'), u = G.view(x, G.DEL);
      if (!(q <= q0 * G.MAXUP) || (u != null ? u : x.rewQty) > c.pay || heavy(q, c, x.rewQty)) continue; if (!up || q < up.qty) up = x; }
    return up; }
  const ARMS = { '지금': {}, '받침 1단위': { floor: () => 1 }, '받침 하루치': { floor: (T) => T.target / 30 }, '받침 사흘치': { floor: (T) => T.target / 10 }, '받침 하루치(찾는 물건 값에만)': { floor: (T) => T.target / 30, want: 1 }, '짐 한도(다른 삯 · 개수 줄임)': { cap: 1 }, '가벼운 삯 먼저': { light: 'all' }, '남아도는 것 안에서 가벼운 삯 먼저': { light: 'glut' }, '받침 하루치 + 짐 한도': { floor: (T) => T.target / 30, cap: 1 }, '가벼운 삯 먼저 + 짐 한도': { light: 'all', cap: 1 } };
  const alt = {}; let same = 0, diff = [];
  for (const [k, o] of Object.entries(ARMS)) { alt[k] = [];
    for (const s of stand) { const v = SV.villageByDbId(s.vid).econ, p1 = pxOf(s.vid, v, o.floor), px = o.want ? Object.assign({}, pxOf(s.vid, v), { [s.item]: p1[s.item] }) : p1, r = mk(s.vid, v, s.item, px, o);
      if (k === '지금') { const p = G.mk(s.vid, v, s.item, px, day), a = p && [p.qty, p.rewItem, p.rewQty, p.fit].join(), b = r && [r.qty, r.rewItem, r.rewQty, r.fit].join(); if (a === b) same++; else diff.push([s.v, s.item, a, b]); }
      if (!r) { alt[k].push(null); continue; } const w = G.view(r, G.DEL); alt[k].push(Object.assign(see(s.vid, v, Object.assign({}, r, { rewQty: w != null ? w : r.rewQty })), { fit: r.fit })); } }
  // ── 다 거두고 다시 세움
  for (const c of vs) for (const r of L.board(c.id)) L.claim(c.id, r.item, 1e9); L.scanDay(src.world, day + 1); for (let k = 5; k < 8; k++) L.scanDay(src.world, day + k);
  const post = board();
  fs.writeFileSync(OUT, JSON.stringify({ db: path.basename(DB), day: +DAYN, unit: process.env.T2416_PAY_UNIT !== '0', stand, post, alt, same, diff }));
  log(`${path.basename(DB)} 켬 ${process.env.T2416_PAY_UNIT !== '0'} 서 있음 ${stand.length} · 다시 세움 ${post.length} · 옮긴 셈 = 제품 ${same}/${stand.length} ${JSON.stringify(diff.slice(0, 3))}`);
}
