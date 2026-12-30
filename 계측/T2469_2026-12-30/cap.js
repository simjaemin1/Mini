#!/usr/bin/env node
// T2469 재기 — 저장 세계 하나의 부탁을 세 팔(지금 · 26만 · 26 + 25 kg)로 다시 센다(세계 사본만 씀 · 제품 함수 makeRequest 를 부른다)
//   node cap.js <세계 db> <날> <낼 json>       바탕 = 계측/T2420_2026-12-27/pay.js(존 띄우는 길)
//   rows = 부탁(서 있는 것 + 다 거두고 다시 세운 것 · 마을 × 품목 하나씩)마다 팔 셋의 { 개수 · 삯 · 낱개 · kg · 곡식 값 } · 서 있는 줄은 약속한 삯과 그 삯에 상한을 씌운 수도
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), Module = require('module'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT] = process.argv.slice(2);
const EF = path.join(ROOT, 'server/events.js'), G = globalThis.__T2469 = {}, js0 = Module._extensions['.js'];
Module._extensions['.js'] = (m, f) => { if (f !== EF) return js0(m, f);
  const s = fs.readFileSync(f, 'utf8'), a = '  function makeRequest(s, v, item, prices, day) {'; if (s.split(a).length !== 2) throw new Error('makeRequest 자리');
  m._compile(s.replace(a, '  Object.assign(globalThis.__T2469, { mk: (vid, v, item, px, day) => makeRequest(byVid.get(vid), v, item, px, day), view: _t2382View, max: t2469Max, DEL, cfg });\n' + a), f); };
const C = require(path.join(ROOT, 'server', 'zone-config')), TMP = path.join(os.tmpdir(), `t2469-${process.pid}.db`); fs.copyFileSync(DB, TMP);
C.WORLD.worldEpoch = Math.round(Date.now() - (+DAYN + 0.5) * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', ENABLE_ROADS: '0', T2469_PAY_CAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), R = (p) => require(path.join(ROOT, p)), K = R('server/kcal.js'), IC = R('server/item-counts.js'), W = R('server/weights.js'), Carry = R('server/carry.js'), E2 = R('sim/economy-sim-v2.js');
const CAP = Carry.CFG.CAP_KG, ARM = { '지금': ['0', CAP], '26만': ['1', Infinity], '26 + 25 kg': ['1', CAP] };
setTimeout(() => { try { main(); } catch (e) { process.stderr.write(String(e.stack) + '\n'); process.exitCode = 1; }
  for (const x of ['', '-wal', '-shm']) fs.rmSync(TMP + x, { force: true }); process.exit(); }, 2500);
function main() {
  const SV = H.SimVillages, L = SV.eventLedger, vs = SV.clientVillages(), src = SV.villageViewSrc(vs[0].id), day = src.day, D = G.DEL;
  const arm = (k, f) => { process.env.T2469_PAY_CAP = ARM[k][0]; Carry.CFG.CAP_KG = ARM[k][1]; try { return f(); } finally { process.env.T2469_PAY_CAP = '0'; Carry.CFG.CAP_KG = CAP; } };
  const px = new Map(), P = (vid, v) => { if (!px.has(vid)) px.set(vid, E2.computeShadowPrices(v)); return px.get(vid); };
  const see = (r, u, p) => { const it = D.toEcon.get(r.rewItem), n = IC.got(u, it, K), kc = K.kcalOf(it) > 0; return { q: r.qty, rew: r.rewItem, n, kg: +(n * W.kgOfOrDefault(it)).toFixed(2), g: +(kc ? n * K.kcalOf(it) / K.DAY_KCAL : n * p[r.rewItem] / p.food).toFixed(3), fit: r.fit || null }; };
  const keys = new Map(), board = (tag) => { for (const c of vs) for (const r of L.board(c.id)) if (r.rewItem && r.remain > 0) { const k = `${c.id}|${r.item}`; if (!keys.has(k)) keys.set(k, { vid: c.id, item: r.item, tag, row: r }); } };
  board('섬');
  for (const c of vs) for (const r of L.board(c.id)) L.claim(c.id, r.item, 1e9); L.scanDay(src.world, day + 1); for (let k = 5; k < 8; k++) L.scanDay(src.world, day + k);
  board('다시');
  const rows = [];
  for (const o of keys.values()) { const v = SV.villageByDbId(o.vid).econ, p = P(o.vid, v), z = { vid: o.vid, v: v.name, item: o.item, tag: o.tag, arms: {} };
    if (o.tag === '섬') { const r = o.row; z.stand = see(r, r.rewQty, p); for (const k of ['26만', '26 + 25 kg']) z['stand' + k] = see(r, Math.min(r.rewQty, arm(k, () => G.max(r.rewItem, p[r.rewItem], p.food, D, G.cfg))), p); }
    if (o.tag === '섬') { const m = arm('26 + 25 kg', () => G.max(o.row.rewItem, p[o.row.rewItem], p.food, D, G.cfg)), w = G.view(Object.assign({}, o.row, { rewQty: o.row.rewQty0 != null ? o.row.rewQty0 : o.row.rewQty }), D); z.set = w != null ? { cap: m } : { rq: Math.min(o.row.rewQty, m) }; }   // 저장 줄에 적을 값(capworld.js)
    for (const k of Object.keys(ARM)) { const r = arm(k, () => G.mk(o.vid, v, o.item, p, day)), w = r && G.view(r, D); z.arms[k] = r ? see(r, w != null ? w : r.rewQty, p) : null; }
    { const now = z.arms['지금'], cut = z.arms['26 + 25 kg']; if (now && cut && cut.n < now.n) z.alt = arm('26 + 25 kg', () => Object.keys(v.storage || {}).filter((r) => r !== o.item && r.charCodeAt(0) !== 95 && D.toEcon.has(r) && v.storage[r] > 0 && p[r] > 0).map((r) => {   // 깎인 부탁만: 같은 부탁을 다른 삯감으로 갚았다면(고르는 차례는 안 바꿈 · 표로만)
      const u = Math.min(G.max(r, p[r], p.food, D, G.cfg), Math.max(1, Math.round(cut.q * p[o.item] / p[r] * (1 + G.cfg.REQ_PREMIUM)))); return u > 0 && u <= v.storage[r] * G.cfg.REW_STOCK_FRAC ? see({ qty: cut.q, rewItem: r }, u, p) : null; }).filter((x) => x && x.n > 0 && x.g > cut.g * 1.05 && x.g > cut.g + 0.1).sort((x, y) => y.g - x.g).slice(0, 3)); }
    rows.push(z); }
  fs.writeFileSync(OUT, JSON.stringify({ db: path.basename(DB), day: +DAYN, rows }));
  log(`${path.basename(DB)} 부탁 ${rows.length}(서 있음 ${rows.filter((r) => r.stand).length})`);
}
