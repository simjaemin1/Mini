#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2276 · 제품 무변) 날 100 세계(db 사본)를 존 하나로 띄워 51 마을을 그 자리에서 잰다(소켓 없이 · 같은 서버 함수 · 걷기 0):
//   ① 고기 6 kg → 곡식 견적 · ② 같은 마을에서 곡식 10 으로 고기를 사서 다 되팔면 곡식 몇(견적 둘) · ③ 게시판 고기 부탁 삯(보이는 값 · 장부 안 약속)
//   ④ 거래 표 먹을 것 칸의 곡식 환산 값(num) → 열량 규칙이면 몇 배(1 ÷ num) · ⑤ 끝에 고기 부탁 다섯 곳에 6 kg 실제 납품(받은 곡식)
//   쓰는 법: T2276_MEAT_KCAL_PRICE=<''|1> node 계측/T2276_2026-12-18/scan276.js <db 사본> <출력 json>
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const [DBP, OUTP] = process.argv.slice(2);
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
process.env.ZONE_ID = 'hanbando'; process.env.PORT = process.env.PORT || '36720'; process.env.DB_PATH = DBP; process.env.T1517_WAR_SNAP = '0';
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server', 'zone.js'));
const H = Zone.__testBind(); const V = H.SimVillages;
const K = require(path.join(ROOT, 'server', 'kcal.js'));
const uo = (it, n) => { const u = K.econUnitsOf(it, n); return u > 0 ? u : n; };
const out = { arm: process.env.T2276_MEAT_KCAL_PRICE === '1' ? 'on' : 'off', vils: [], deliver: [] };
(async () => {
  let list = [];
  for (let i = 0; i < 600; i++) { list = V.clientVillages ? V.clientVillages() : []; if (list && list.length >= 51 && V.eventLedger) break; await new Promise((r) => setTimeout(r, 1000)); }
  const led = V.eventLedger, D = led.deliverable; const foodIt = D.toEcon.get('food');
  out.foodIt = foodIt; out.n = list.length;
  for (const CV of list) {
    const PX = CV.cx * 32 + 16, PY = CV.cy * 32 + 16, vid = CV.id; const R = { vil: CV.name, vid };
    try {
      const vil = V.villageByDbId(vid); R.food = +(+vil.econ.storage.food || 0).toFixed(1); R.meatStock = +(+vil.econ.storage.meat_game || 0).toFixed(2);
      const q = V.villageTradeQuote(vid, PX, PY, 'meat_game', 'food', 6, uo, { inventory: { meat_game: 6 } });
      R.q6 = q.err ? null : q.take; R.q6err = q.err || q.why || null; R.cap = q.err ? null : q.cap; R.reserved = q.reserved || 0; R.pMeat = q.priceGive; R.pFood = q.priceTake;
      const qb = V.villageTradeQuote(vid, PX, PY, 'food', 'meat_game', 10, uo, { inventory: { [foodIt]: 10 } });
      R.buy10 = qb.err ? null : qb.take; R.buyErr = qb.err || qb.why || null;
      if (R.buy10 > 0) { const qs = V.villageTradeQuote(vid, PX, PY, 'meat_game', 'food', R.buy10, uo, { inventory: { meat_game: R.buy10 } }); R.back = qs.err ? null : qs.take; R.backErr = qs.err || qs.why || null; }
      R.reqN = led.board(vid).length; R.reqItems = led.board(vid).map((r) => r.item); R.req = led.board(vid).filter((r) => r.item === 'meat_game' || r.item === 'smoked_meat' || r.item === 'cooked_food').map((r) => ({ item: r.item, qty: r.qty, remain: r.remain, rewItem: r.rewItem, rewQty: r.rewQty, rewQty0: r.rewQty0 != null ? r.rewQty0 : r.rewQty }));
      const b = V.villageTradeBoard(vid, PX, PY, {}, 'food');
      R.num = {}; for (const r of (b.rows || [])) { const it = D.toEcon.get(r.res) || (D.items.get(r.res) || [])[0]; if (r.canGive && it && K.kcalOf(it) > 0) R.num[r.res] = r.num; }
    } catch (e) { R.err = String(e && e.message || e).slice(0, 200); }
    out.vils.push(R);
  }
  // ⑤ 실제 납품 — 고기 부탁이 걸린 마을 다섯(앞에서부터)
  for (const R of out.vils.filter((x) => (x.req || []).some((r) => r.item === 'meat_game' && r.remain > 0)).slice(0, 5)) {
    const CV = list.find((c) => c.id === R.vid); const PX = CV.cx * 32 + 16, PY = CV.cy * 32 + 16;
    const rq = R.req.find((r) => r.item === 'meat_game'); const n = Math.min(6, rq.remain); const inv = { meat_game: n };
    const f0 = inv[foodIt] || 0; const rr = V.villageDeliver(R.vid, PX, PY, inv, 'meat_game', n, uo);
    out.deliver.push({ vil: R.vil, n, rewItem: rq.rewItem, view: rq.rewQty, internal: rq.rewQty0, ok: !!(rr && rr.ok), rew: rr && rr.rew, got: rr && rr.rewItem ? (inv[rr.rewItem] || 0) : 0, err: rr && rr.err || null });
  }
  // ⑥ 고기 곳간이 차면 — 곳간 고기를 S 단위로 놓고 곡식 10 으로 사는 견적(끔 = 시장 · 켬 = min(시장, 열량 짝)) · 그 고기를 다 되파는 견적
  out.stockProbe = [];
  for (const nm of ['농촌1', '어촌2', '임업1']) { const CV = list.find((c) => c.name === nm); if (!CV) continue; const PX = CV.cx * 32 + 16, PY = CV.cy * 32 + 16; const st = V.villageByDbId(CV.id).econ.storage; const m0 = st.meat_game;
    for (const S of [0, 1, 3, 10, 30, 100, 300, 1000, 3000]) { st.meat_game = S;
      const qb = V.villageTradeQuote(CV.id, PX, PY, 'food', 'meat_game', 10, uo, { inventory: { [foodIt]: 10 } }); const m = qb.err ? 0 : (qb.take || 0);
      const qs = m > 0 ? V.villageTradeQuote(CV.id, PX, PY, 'meat_game', 'food', m, uo, { inventory: { meat_game: m } }) : null;
      out.stockProbe.push({ vil: nm, S, buy10: m, back: qs && !qs.err ? qs.take : null, pMeat: qb.priceTake, pFood: qb.priceGive, err: qb.err || qb.why || null }); }
    st.meat_game = m0; }
  out.reqAll = out.vils.reduce((a, v) => a + ((v.req || []).length), 0);
  fs.writeFileSync(OUTP, JSON.stringify(out, null, 1));
  console.log = _l; console.log('DONE ' + out.vils.length); process.exit(0);
})().catch((e) => { console.log = _l; console.log('ERR ' + (e && e.stack || e)); process.exit(1); });
