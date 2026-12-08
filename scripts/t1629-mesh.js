#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1629 맞물림 8 · 코너 6 잰 자) 상주 서버(`t1629-serve.js` · 포트 3010/3020)에 붙어 항목마다 수를 JSON 에 적는다(판정 문턱으로 통과시키지 않는다 — 수 + ○/✗/회부 한 줄은 사람이 읽고 적는다).
// 제품 코드 0줄 수정. 쓰는 시험 문: `teleport_debug` · `__e2e_give` · `gather` · `plant_tree` · `claim` · `__e2e_beast` · `__e2e_clock` · 날 주입 = 서버 방송(`sim_village_day`) 처리 두 줄 그대로.
// 쓰는 법: node scripts/t1629-mesh.js <항목…>   (m2 stump · m3 sapling · m4 band · m5 claim · m7 night · m8 beast · c4 conifer · c5 spring …)
'use strict';
process.env.WEATHER_SEED = process.env.WEATHER_SEED || '1020';
const path = require('path'), fs = require('fs');
const L = require('./t1629-lib');
const { ROOT, FX, PNG, TBL, sleep, cal, D, kindOf } = L;
const OUT = path.join(ROOT, '계측', 'T1629_2026-12-04'); const PICS = path.join(OUT, '맞물림'); fs.mkdirSync(PICS, { recursive: true });
const JF = path.join(OUT, '맞물림-코너.json');
const { SPOT } = JSON.parse(fs.readFileSync('/tmp/t1629s3/spot.json', 'utf8'));
const PHF = '/tmp/t1629s3-phase.txt';
const rec = (k, v) => { let j = {}; try { j = JSON.parse(fs.readFileSync(JF, 'utf8')); } catch (e) { } j[k] = v; fs.writeFileSync(JF, JSON.stringify(j, null, 1)); console.log('[' + k + '] ' + JSON.stringify(v).slice(0, 900)); };
const W = 1400, H = 900;
let browser;

// 장면 하나 — 입장 · 자리 · 세계가 섬 · 여름 한가운데 달력 · 흔들림 표 · 섬
async function scene(o) {
  o = o || {};
  const E = await L.enter(browser, o); const page = E.page;
  const ABS = await L.warp(page, o.spot || SPOT);
  const ww = await L.waitWorld(page), bk = await L.bakeWait(page);
  if (o.real) { const cd = await page.evaluate(() => myCalendar && myCalendar.day).catch(() => null); await L.waitPlates(page); E.welcomeDay = cd; } else await L.feed(page, o.day == null ? D.S_MID : o.day);
  const U = new Uint8Array((o.w || W) * (o.h || H));
  await L.learn(page, U, 14); let f = await L.settle(page, U); for (let k = 0; k < 3 && !f; k++) { await L.learn(page, U, 20); f = await L.settle(page, U); }
  return { E, page, ABS, U, f, ww, bk, W: o.w || W, H: o.h || H };
}
// 그날(들) 고른 판 · 상자 — 활엽(철 판이 바뀌는 그루)과 침엽 상자 마스크
async function boxes(page, S, d1, d2) {
  const P = await L.plates(page, [d1, d2]); if (!P) return null;
  const plate0 = P.rows.map((r) => r[0]);
  const bx = await L.treeBoxes(page, P.trees, plate0);
  const bxA = await L.treeBoxes(page, P.trees, P.rows.map((r) => r[1]));
  const chg = [], con = []; const chgIdx = [];
  P.trees.forEach((t, i) => { const b = bx[i], b2 = bxA[i]; if (!b) return;
    const u = [Math.min(b[0], b2[0]), Math.min(b[1], b2[1]), Math.max(b[2], b2[2]), Math.max(b[3], b2[3])];
    if (P.rows[i][0] !== P.rows[i][1]) { chg.push(u); chgIdx.push(i); } else if (kindOf(t[0]) === 'con') con.push(u); });
  const onScreen = (b) => b[2] > 0 && b[3] > 0 && b[0] < S.W && b[1] < S.H;
  return { P, chg: chg.filter(onScreen), con: con.filter(onScreen), all: bx, chgIdx, M_chg: L.boxMask(S.W, S.H, chg), M_con: L.boxMask(S.W, S.H, con) };
}
const nOn = (M) => { let n = 0; for (let i = 0; i < M.length; i++) n += M[i]; return n; };
const resList = (page) => page.evaluate(() => { const o = []; for (const c of conns.values()) { const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; if (c.resources) for (const r of c.resources.values()) o.push({ id: r.id, type: r.type, sp: r.sp || null, x: ox + r.x, y: oy + r.y, lx: r.x, ly: r.y, r: r.r, h: r.h }); } return o; });
const send = (page, m) => page.evaluate((m) => window.__sendPrimary(m), m);
const w2s = (page, pts) => page.evaluate((T) => T.map((t) => { const s = window.__w2s(t[0], t[1]); return [s.px, s.py]; }), pts);
async function side(S, A, file, crop, scale) {   // 두 장 나란히(왼 = 여름 · 오른 = 가을/겨울) crop = [x,y,w,h]
  const sharp = require('sharp'); const [x, y, w, h] = crop;
  const sc = scale || 1; const ex = (p) => { let q = sharp(PNG.sync.write(p)).extract({ left: x, top: y, width: w, height: h }); if (sc !== 1) q = q.resize(w * sc, h * sc, { kernel: 'nearest' }); return q.png().toBuffer(); };
  const a = await ex(S), b = await ex(A);
  await sharp({ create: { width: w * sc * 2 + 6, height: h * sc, channels: 3, background: '#fff' } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: w * sc + 6, top: 0 }]).jpeg({ quality: 60 }).toFile(path.join(PICS, file));
  return fs.statSync(path.join(PICS, file)).size;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ITEMS = {};

// ══ 맞물림 ② 벤 그루터기 ══
ITEMS.m2 = async () => {
  const s = await scene(); const page = s.page; const out = { scene: 'S_MID ↔ A_MID ↔ W_MID', setup: s.ww && s.bk && !!s.f };
  const rs = await resList(page);
  const me = await page.evaluate(() => window.__getSrvAbs());
  // 사람 둘레 GATHER_RANGE 안 활엽 중 다른 활엽 상자와 겹침이 가장 적은 그루를 고른다
  const S0 = { W, H }; const b0 = await boxes(page, S0, D.S_MID, D.A_MID);
  const trees = rs.filter((r) => r.type === 'tree');
  out.treesKnown = trees.length;
  await send(page, { type: '__e2e_give', items: { wood: 5 }, tools: ['axe'] }); await sleep(1200); await send(page, { type: 'equip', tool: 'axe' }); await sleep(600);
  const candidates = trees.filter((r) => kindOf(r.sp) === 'aut').sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 12);
  const felled = [];
  for (const c of candidates) {
    if (felled.length >= 2) break;
    // 그루 바로 곁으로
    await send(page, { type: 'teleport_debug', x: c.lx + 20, y: c.ly + 20 }); await sleep(1500);
    let st = null;
    for (let k = 0; k < 60; k++) {
      await send(page, { type: 'gather', resId: c.id }); await sleep(600);
      st = await page.evaluate((id) => { for (const cn of conns.values()) { const r = cn.resources && cn.resources.get(id); if (r) return { type: r.type, hp: r.hp }; } return { type: 'gone' }; }, c.id);
      if (st.type !== 'tree') break;
    }
    felled.push({ id: c.id, sp: c.sp, x: Math.round(c.x), y: Math.round(c.y), end: st });
  }
  out.felled = felled;
  // 서 있던 자리 다시 — 청크가 풀리도록 멀리 갔다 온다(그루터기 = 서버가 청크를 다시 지을 때 장부(벤 그루)에서 내는 개체)
  await L.warp(page, [SPOT[0] + 5000, SPOT[1] + 3000]); await sleep(5000); await L.warp(page, SPOT); await L.waitWorld(page); await L.bakeWait(page);
  const rs2 = await resList(page);
  const stumps = rs2.filter((r) => r.type === 'stump');
  out.stumpsOnClient = stumps.length; out.stumpsFelledMatch = felled.filter((f) => stumps.some((s) => Math.abs(s.x - f.x) < 4 && Math.abs(s.y - f.y) < 4)).length;
  await L.feed(page, D.S_MID); await L.learn(page, s.U, 6); const Sf = await L.settle(page, s.U);
  const hookPre = await L.active(page);
  await L.feed(page, D.A_MID); const Af = await L.settle(page, s.U);
  const actA = await L.active(page);
  await L.feed(page, D.W_MID); const Wf = await L.settle(page, s.U);
  const actW = await L.active(page);
  const bb = await boxes(page, S0, D.S_MID, D.A_MID);
  // 그루터기 상자(그림 : r × 1.3 폭 · h 높이)
  const sp = await w2s(page, stumps.map((r) => [r.x, r.y]));
  const res = [];
  stumps.forEach((r, i) => { const [px, py] = sp[i]; const z = 1; const box = [px - 22, py - 26, px + 22, py + 8];
    const Bm = L.boxMask(W, H, [box]); let n = 0, nA = 0, nW = 0, own = 0;
    for (let q = 0; q < Bm.length; q++) { if (!Bm[q] || s.U[q] || bb.M_chg[q]) continue; own++; if (L.differs(Sf, Af, q)) nA++; if (L.differs(Sf, Wf, q)) nW++; }
    res.push({ id: r.id, sp: r.sp, scr: [Math.round(px), Math.round(py)], boxPx: nOn(Bm), freePx: own, diffA: nA, diffW: nW }); });
  out.stumps = res;
  out.activeS = hookPre; out.activeA = actA; out.activeW = actW;
  out.drawnStumps = await page.evaluate(() => (window.__regrowDraw ? window.__regrowDraw() : null)).catch(() => null);
  const best = res.filter((r) => r.freePx > 150).sort((a, b) => b.freePx - a.freePx)[0] || res[0];
  if (best) { const cx = clamp(best.scr[0] - 120, 0, W - 240), cy = clamp(best.scr[1] - 160, 0, H - 240); out.pic = path.relative(ROOT, path.join(PICS, 'm2-stump-summer-vs-autumn.jpg')); out.picBytes = await side(Sf, Af, 'm2-stump-summer-vs-autumn.jpg', [Math.round(cx), Math.round(cy), 240, 240]); }
  out.errs = page._errs.length;
  rec('m2-stump', out); await s.E.ctx.close();
};
module.exports = { ITEMS, scene, boxes, resList, send, side, w2s, rec, nOn, clamp, W, H, SPOT, PICS, OUT, PHF, setBrowser: (b) => { browser = b; }, getBrowser: () => browser };
if (require.main === module) (async () => {
  const { chromium } = require('playwright'); browser = await chromium.launch({ headless: true });
  require('./t1629-mesh2').register(module.exports);
  for (const k of process.argv.slice(2)) { console.log('=== ' + k); try { await ITEMS[k](); } catch (e) { console.log('오류 ' + k + ': ' + (e && e.stack || e)); rec(k + '-error', String(e && e.message || e)); } }
  await browser.close(); process.exit(0);
})();
