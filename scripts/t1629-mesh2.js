'use strict';
// T1629 맞물림 · 코너 잰 자 — 둘째 묶음(t1629-mesh.js 가 register 로 부른다)
const path = require('path'), fs = require('fs');
const L = require('./t1629-lib');
const { ROOT, FX, PNG, TBL, sleep, cal, D, kindOf } = L;
exports.register = (M) => {
  const { ITEMS, scene, boxes, resList, send, side, w2s, rec, nOn, clamp, W, H, SPOT, PICS, PHF } = M;
  const relp = (f) => path.relative(ROOT, path.join(PICS, f));
  const frameDiffIn = (a, b, U, Mask, thr) => { let n = 0; for (let i = 0; i < Mask.length; i++) { if (!Mask[i] || U[i]) continue; if (thr ? (Math.abs(L.lumAt(a, i % a.width, (i / a.width) | 0) - L.lumAt(b, i % a.width, (i / a.width) | 0)) > thr) : L.differs(a, b, i)) n++; } return n; };

  // ══ 맞물림 ③ 어린나무 + ⑤ 사유지 — 같은 장면(내 사유지 3×3 안에 묘목을 심는다) ══
  ITEMS.m35 = async () => {
    const s = await scene(); const page = s.page; const out = { scene: 'S_MID ↔ A_MID ↔ W_MID · 사유지 3×3 + 묘목' };
    const me = await page.evaluate(() => window.__getSrvAbs());
    await send(page, { type: '__e2e_give', items: { wood: 30, stone: 30, acorn: 3, chestnut: 3 } }); await sleep(1200);
    const c0 = await page.evaluate(() => { let n = 0; for (const c of conns.values()) n += c.claims ? c.claims.size : 0; return n; });
    await send(page, { type: 'claim', kind: 'personal' }); await sleep(2500);
    const claims = await page.evaluate(() => { const o = []; for (const c of conns.values()) if (c.claims) for (const q of c.claims.values()) o.push({ x: q.x, y: q.y, w: q.w, h: q.h, kind: q.kind, ox: c.meta.worldOffsetX || 0, oy: c.meta.worldOffsetY || 0 }); return o; });
    out.claimsBefore = c0; out.claimsAfter = claims.length; out.claimRects = claims.slice(0, 12).map((c) => [c.x, c.y, c.w, c.h]);
    // 사유지 안 묘목 — 내 칸(플레이어 주변)에 심는다
    const before = new Set((await resList(page)).map((r) => r.id));
    const planted = [];
    for (const item of ['chestnut', 'acorn']) {
      for (const [dx, dy] of [[24, 0], [-24, 0], [0, 24], [0, -24], [24, 24], [-24, -24], [48, 0], [0, 48]]) {
        await send(page, { type: 'plant_tree', x: me.x - (await page.evaluate(() => (window.__getPrimaryZoneId && conns.get(window.__getPrimaryZoneId()).meta.worldOffsetX) || 0)) + dx, y: me.y - (await page.evaluate(() => (window.__getPrimaryZoneId && (conns.get(window.__getPrimaryZoneId()).meta.worldOffsetY) || 0))) + dy, item });
        await sleep(1100);
        const nw = (await resList(page)).filter((r) => !before.has(r.id) && r.type === 'sapling');
        if (nw.length > planted.length) { planted.push(...nw.slice(planted.length)); break; }
      }
    }
    out.planted = planted.map((r) => ({ id: r.id, type: r.type, sp: r.sp, x: Math.round(r.x), y: Math.round(r.y) }));
    out.plantedInsideClaim = planted.filter((r) => claims.some((c) => r.x >= c.ox + c.x && r.x < c.ox + c.x + c.w && r.y >= c.oy + c.y && r.y < c.oy + c.y + c.h)).length;
    await L.waitWorld(page); await L.bakeWait(page);
    await L.feed(page, D.S_MID); await L.learn(page, s.U, 6); const Sf = await L.settle(page, s.U);
    const aS = await L.active(page);
    await L.feed(page, D.A_MID); const Af = await L.settle(page, s.U); const aA = await L.active(page);
    await L.feed(page, D.W_MID); const Wf = await L.settle(page, s.U); const aW = await L.active(page);
    const bb = await boxes(page, { W, H }, D.S_MID, D.A_MID);
    out.activeS = aS; out.activeA = aA; out.activeW = aW;
    // 묘목 상자 — 바뀐 활엽 상자 밖에서 여름 ↔ 가을 · 겨울 바뀐 화소
    const saps = (await resList(page)).filter((r) => r.type === 'sapling' && planted.some((p) => p.id === r.id));
    const sp = await w2s(page, saps.map((r) => [r.x, r.y]));
    out.saplings = saps.map((r, i) => { const [px, py] = sp[i]; const Bm = L.boxMask(W, H, [[px - 20, py - 34, px + 20, py + 8]]); let free = 0, nA = 0, nW = 0; for (let q = 0; q < Bm.length; q++) { if (!Bm[q] || s.U[q] || bb.M_chg[q]) continue; free++; if (L.differs(Sf, Af, q)) nA++; if (L.differs(Sf, Wf, q)) nW++; } return { id: r.id, sp: r.sp, scr: [Math.round(px), Math.round(py)], freePx: free, diffA: nA, diffW: nW }; });
    // 사유지 안 · 둘레 나무 — 사유지 칸 상자(월드)에서 2칸(64px) 안 활엽 수관의 철 판 수 + 사유지 그림(점선 · 글자)은 상자 밖 화소로 잰다
    const rs = await resList(page); const near = [];
    for (const c of claims) { for (const r of rs) if (r.type === 'tree' && r.x >= c.ox + c.x - 64 && r.x < c.ox + c.x + c.w + 64 && r.y >= c.oy + c.y - 64 && r.y < c.oy + c.y + c.h + 64) near.push(r); }
    const uniq = [...new Map(near.map((r) => [r.id, r])).values()];
    out.treesWithin2Cells = uniq.length; out.broadleafWithin2Cells = uniq.filter((r) => kindOf(r.sp) === 'aut').length;
    out.treeSeasonPlatesInA = await page.evaluate((ids) => { const o = []; for (const c of conns.values()) for (const id of ids) { const r = c.resources && c.resources.get(id); if (r) o.push([r.sp, window.__treeSpriteFor(r.sp, (c.meta.worldOffsetX || 0) + r.x, (c.meta.worldOffsetY || 0) + r.y, false)]); } return o; }, uniq.map((r) => r.id));
    out.treesInClaimRect = rs.filter((r) => r.type === 'tree' && claims.some((c) => r.x >= c.ox + c.x && r.x < c.ox + c.x + c.w && r.y >= c.oy + c.y && r.y < c.oy + c.y + c.h)).length;
    // 사유지 테두리·글자(상자 밖 화소): 여름 ↔ 가을 바뀐 화소 = 바뀐 활엽 상자 밖에서 0 이어야
    out.outsideBoxesDiffAutumn = L.diffCount(Sf, Af, s.U, bb.M_chg).n;
    out.outsideBoxesDiffWinter = L.diffCount(Sf, Wf, s.U, bb.M_chg).n;
    const b0 = saps[0] ? await w2s(page, [[saps[0].x, saps[0].y]]) : null;
    const cx = b0 ? clamp(Math.round(b0[0][0]) - 130, 0, W - 260) : 500, cy = b0 ? clamp(Math.round(b0[0][1]) - 190, 0, H - 260) : 300;
    out.picBytes = await side(Sf, Af, 'm3m5-lot-sapling-summer-vs-autumn.jpg', [cx, cy, 260, 260]); out.pic = relp('m3m5-lot-sapling-summer-vs-autumn.jpg');
    out.errs = page._errs.length;
    rec('m35-sapling-claim', out); await s.E.ctx.close();
  };

  // ══ 맞물림 ④ 숲 밴드 ══
  ITEMS.m4 = async () => {
    const s = await scene(); const page = s.page; const out = { scene: 'A_MID · 밴드 돌출목 켬 ↔ 끔(`__mt3trees(0)`) · 여름 ↔ 가을' };
    const ui = await page.evaluate(() => ({ mtBand: !!(uiCfg && uiCfg.mtBand), mt: window.__mtDbg && { segs: window.__mtDbg.segs, cached: window.__mtDbg.cached, bakeN: window.__mtDbg.mt3bakeN } }));
    out.ui = ui; const Sf = s.f;
    await L.feed(page, D.A_MID); const Af = await L.settle(page, s.U); const act = await L.active(page);
    await L.feed(page, D.S_MID); const S2 = await L.settle(page, s.U);
    const bb = await boxes(page, { W, H }, D.S_MID, D.A_MID);
    out.active = act;
    out.nearCrownBoxes = bb.chg.length;
    out.bandOutsideBoxesDiffSummerVsAutumn = L.diffCount(Sf, Af, s.U, bb.M_chg).n; out.outsideSeen = L.diffCount(Sf, Af, s.U, bb.M_chg).seen;
    out.insideBoxesDiff = L.diffCount(Sf, Af, s.U, null, bb.M_chg).nIn;
    // 밴드 돌출목 끄기 → 가을 장
    await L.feed(page, D.A_MID); const AonF = await L.settle(page, s.U);
    const r = await page.evaluate(() => window.__mt3trees(0)); out.mt3treesOff = r;
    await sleep(1500); await L.bakeWait(page); await L.learn(page, s.U, 4); const AoffF = await L.settle(page, s.U);
    const U2 = new Uint8Array(s.U.length); let n = 0, sr = 0, sg = 0, sb = 0, nIn = 0;
    for (let i = 0; i < U2.length; i++) { if (s.U[i] || bb.M_chg[i]) continue; if (AonF && AoffF && L.differs(AonF, AoffF, i)) { n++; const j = i * 4; sr += AonF.data[j]; sg += AonF.data[j + 1]; sb += AonF.data[j + 2]; } }
    out.bandTreePixels = n; out.bandTreePixelFracOfFrame = +(n / U2.length).toFixed(5);
    out.bandTreeMeanRGB = n ? [Math.round(sr / n), Math.round(sg / n), Math.round(sb / n)] : null;
    // 같은 장 안 바뀐 활엽 수관 평균색 대비
    let cr = 0, cg = 0, cb = 0, cn = 0; for (let i = 0; i < U2.length; i++) if (bb.M_chg[i] && !s.U[i] && Af) { const j = i * 4; if (L.differs(Sf, Af, i)) { cr += Af.data[j]; cg += Af.data[j + 1]; cb += Af.data[j + 2]; cn++; } }
    out.nearCrownMeanRGBAutumn = cn ? [Math.round(cr / cn), Math.round(cg / cn), Math.round(cb / cn)] : null; out.nearCrownChangedPx = cn;
    // 그림: 돌출목이 많은 곳 + 바뀐 수관을 한 장에(전 화면 축소)
    const sharp = require('sharp');
    const sm = async (p) => sharp(PNG.sync.write(p)).resize(700, 450).toBuffer();
    const a = await sm(Sf), b = await sm(Af);
    await sharp({ create: { width: 1406, height: 450, channels: 3, background: '#fff' } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: 706, top: 0 }]).jpeg({ quality: 55 }).toFile(path.join(PICS, 'm4-band-summer-vs-autumn.jpg'));
    out.pic = relp('m4-band-summer-vs-autumn.jpg'); out.picBytes = fs.statSync(path.join(PICS, 'm4-band-summer-vs-autumn.jpg')).size;
    out.errs = page._errs.length; rec('m4-band', out); await s.E.ctx.close();
  };

  // ══ 코너 ④ 침엽(무변) + 맞물림 ⑦ 의 밑자료 ══
  ITEMS.c4 = async () => {
    const s = await scene(); const page = s.page; const out = { scene: '여름 ↔ 가을 ↔ 겨울 한가운데' };
    const Sf = s.f; await L.feed(page, D.A_MID); const Af = await L.settle(page, s.U); const aA = await L.active(page);
    await L.feed(page, D.W_MID); const Wf = await L.settle(page, s.U); const aW = await L.active(page);
    const bb = await boxes(page, { W, H }, D.S_MID, D.A_MID); const bw = await boxes(page, { W, H }, D.S_MID, D.W_MID);
    const kinds = { aut: 0, win: 0, con: 0 }; bb.P.trees.forEach((t) => { const k = kindOf(t[0]); if (k) kinds[k]++; });
    out.kindsKnown = kinds; out.activeA = aA; out.activeW = aW;
    // 침엽 상자(바뀐 활엽 상자와 겹치는 화소는 뺀다)
    const M_conA = bb.M_con, M_conW = bw.M_con;
    const conPx = (M, X) => { let n = 0; for (let i = 0; i < M.length; i++) if (M[i] && !s.U[i] && !X[i]) n++; return n; };
    out.conBoxes = bb.con.length; out.conFreePxA = conPx(M_conA, bb.M_chg); out.conFreePxW = conPx(M_conW, bw.M_chg);
    const cnt = (a, b, M, X) => { let n = 0; for (let i = 0; i < M.length; i++) if (M[i] && !s.U[i] && !X[i] && L.differs(a, b, i)) n++; return n; };
    out.conChangedA = cnt(Sf, Af, M_conA, bb.M_chg); out.conChangedW = cnt(Sf, Wf, M_conW, bw.M_chg);
    out.broadleafChangedA = L.diffCount(Sf, Af, s.U, null, bb.M_chg).nIn; out.broadleafChangedW = L.diffCount(Sf, Wf, s.U, null, bw.M_chg).nIn;
    // 침엽 그루의 고른 판 이름 한 해 내내
    const YR = []; for (let d = 0; d <= D.SP2; d++) YR.push(d);
    const P = await L.plates(page, YR); let conTrees = 0, conVary = 0; P.trees.forEach((t, i) => { if (kindOf(t[0]) === 'con') { conTrees++; if (new Set(P.rows[i]).size !== 1) conVary++; } });
    out.conTreesAllYear = conTrees; out.conVaryingPlate = conVary;
    // 그림: 침엽 많은 자리 두 장
    const best = bb.con[0]; const cx = best ? clamp(Math.round(best[0]) - 60, 0, W - 300) : 400, cy = best ? clamp(Math.round(best[1]) - 40, 0, H - 300) : 300;
    out.picBytes = await side(Sf, Af, 'c4-conifer-summer-vs-autumn.jpg', [cx, cy, 300, 300]); out.pic = relp('c4-conifer-summer-vs-autumn.jpg');
    out.errs = page._errs.length; rec('c4-conifer', out); await s.E.ctx.close();
  };

  // ══ 맞물림 ⑦ 밤 · 안개 ══
  ITEMS.m7 = async () => {
    const out = { scene: '한낮(위상 0.25) ↔ 밤(위상 0.8) × 여름 ↔ 가을' };
    fs.writeFileSync(PHF, '0.25'); await sleep(1500);
    const d = await scene(); const dp = d.page;
    const Sd = d.f; await L.feed(dp, D.A_MID); const Ad = await L.settle(dp, d.U); const act = await L.active(dp);
    await L.feed(dp, D.S_MID); await L.settle(dp, d.U);
    const bb = await boxes(dp, { W, H }, D.S_MID, D.A_MID);
    const hud = await dp.evaluate(() => (document.querySelector('#hud') || document.body).innerText.slice(0, 60)).catch(() => null);
    const U = d.U; await d.E.ctx.close();
    fs.writeFileSync(PHF, '0.8'); await sleep(1800);
    const n = await scene(); const np = n.page;
    const Sn = n.f; await L.feed(np, D.A_MID); const An = await L.settle(np, n.U); const actN = await L.active(np);
    for (let i = 0; i < U.length; i++) if (n.U[i]) U[i] = 1;
    out.activeDay = act; out.activeNight = actN;
    const lum = (p, Mk) => L.meanLum(p, Mk);
    const M = bb.M_chg; const rs = lum(Sn, M) / lum(Sd, M), ra = lum(An, M) / lum(Ad, M);
    out.lumDay = { S: +lum(Sd, M).toFixed(2), A: +lum(Ad, M).toFixed(2) }; out.lumNight = { S: +lum(Sn, M).toFixed(2), A: +lum(An, M).toFixed(2) };
    out.nightOverDay = { summer: +rs.toFixed(3), autumn: +ra.toFixed(3), diff: +Math.abs(rs - ra).toFixed(3) };
    out.nightIsDark = rs < 0.8;
    // 밤에도 바뀐 화소는 상자 안에만 · 상자 안에서 실제 바뀜
    const dn = L.diffCount(Sn, An, U, M); out.nightSummerVsAutumn = { insideBoxes: L.diffCount(Sn, An, U, null, M).nIn, outsideBoxes: dn.n };
    // 안개(전장의 안개 — 안 가 본 곳은 검다): 여름 장에서 검은(밝기 < 8) 화소 · 그 안 바뀐 활엽 상자 그루 수 · 가을 장에서 그 화소가 밝아졌나(새는가)
    const leak = (S0, A0) => { let black = 0, leakN = 0; for (let i = 0; i < M.length; i++) { if (!M[i] || U[i]) continue; const x = i % W, y = (i / W) | 0; if (L.lumAt(S0, x, y) < 8) { black++; if (L.lumAt(A0, x, y) > 25) leakN++; } } return { blackPxInBoxes: black, leakedPx: leakN }; };
    out.fogDay = leak(Sd, Ad); out.fogNight = leak(Sn, An);
    let fogged = 0, partly = 0; bb.chgIdx.forEach((ti) => { const b = bb.all[ti]; if (!b) return; const Bm = L.boxMask(W, H, [b]); let tot = 0, blk = 0; for (let i = 0; i < Bm.length; i++) if (Bm[i]) { tot++; if (L.lumAt(Sd, i % W, (i / W) | 0) < 8) blk++; } if (tot && blk / tot > 0.5) fogged++; else if (blk > 0) partly++; });
    out.treesMostlyUnderFog = fogged; out.treesPartlyUnderFog = partly;
    const best = bb.chg[Math.floor(bb.chg.length / 2)] || [500, 300, 600, 400];
    const cx = clamp(Math.round(best[0]) - 100, 0, W - 360), cy = clamp(Math.round(best[1]) - 100, 0, H - 300);
    out.picBytes = await side(Sn, An, 'm7-night-summer-vs-autumn.jpg', [cx, cy, 360, 300]); out.pic = relp('m7-night-summer-vs-autumn.jpg');
    out.errs = np._errs.length; rec('m7-night-fog', out);
    fs.writeFileSync(PHF, '0.25'); await n.E.ctx.close();
  };

  // ══ 맞물림 ⑧ 3D 짐승 그림판과 겹침 + 저사양(1024×768) ══
  const mobsOf = (pg, type) => pg.evaluate((type) => { const o = []; for (const c of conns.values()) for (const m of c.mobs.values()) if (!type || m.type === type) { const s = window.__w2s(c.meta.worldOffsetX + m.x, (c.meta.worldOffsetY || 0) + m.y); o.push({ mid: m.mid, type: m.type, x: c.meta.worldOffsetX + m.x, y: (c.meta.worldOffsetY || 0) + m.y, sx: s.px, sy: s.py }); } return o; }, type);
  ITEMS.m8 = async () => {
    const s = await scene(); const page = s.page; const out = { scene: '길든 고라니(모델 시트) — 활엽 수관 앞 · 뒤 · 여름 ↔ 가을' };
    const cfg = await page.evaluate(() => ({ waterDeer: !!(uiCfg && uiCfg.waterDeer), modelSprites: !!(uiCfg && uiCfg.modelSprites) })); out.cfg = cfg;
    const bb = await boxes(page, { W, H }, D.S_MID, D.A_MID);
    const me = await page.evaluate(() => window.__getSrvAbs());
    // 화면 가운데 가까운 활엽 한 그루
    const rs = (await resList(page)).filter((r) => r.type === 'tree' && kindOf(r.sp) === 'aut');
    const scr = await w2s(page, rs.map((r) => [r.x, r.y]));
    await L.feed(page, D.S_MID); await sleep(800); const E0 = await L.frame(page);                                   // 짐승 없는 여름 장
    const litAt = (x, y) => { let sum = 0, n = 0; for (let yy = Math.max(0, y - 18); yy < Math.min(H, y + 18); yy += 3) for (let xx = Math.max(0, x - 18); xx < Math.min(W, x + 18); xx += 3) { sum += L.lumAt(E0, xx, yy); n++; } return n ? sum / n : 0; };
    const cand = rs.map((r, i) => ({ r, sx: scr[i][0], sy: scr[i][1] })).filter((c) => c.sx > 250 && c.sx < 1150 && c.sy > 200 && c.sy < 700 && litAt(Math.round(c.sx), Math.round(c.sy + 24)) > 45).sort((a, b) => Math.hypot(a.sx - 700, a.sy - 450) - Math.hypot(b.sx - 700, b.sy - 450));
    out.litCandidates = cand.length;
    const tries = [];
    await send(page, { type: '__e2e_beast', kind: 'water_deer', n: 1, x: SPOT[0] + 360, y: SPOT[1] - 200, r: 0, tame: false }); await sleep(12000);   // 그림판(시트)을 먼저 받게 한 마리 먼 곳에
    await L.feed(page, D.S_MID); await sleep(500); const E0b = await L.frame(page); E0.data.set(E0b.data);
    await L.feed(page, D.A_MID); await sleep(900); const Aempty = await L.frame(page); await L.feed(page, D.S_MID); await sleep(600);   // 짐승 없는 가을 장(수관이 바뀌는 화소를 알려 준다)
    const uq = (Date.now() / 1000 | 0) % 31;
    const tryBeast = async (tag, ci, ddx, ddy) => {
      const c = cand[ci]; if (!c) return null;
      const pre = (await mobsOf(page)).map((m) => m.mid);
      await send(page, { type: '__e2e_beast', kind: 'water_deer', n: 1, x: c.r.lx + ddx, y: c.r.ly + ddy, r: 0, tame: true }); await sleep(3500);
      const m0 = (await mobsOf(page, 'water_deer')).find((m) => !pre.includes(m.mid)); if (!m0) return { tag, err: '짐승이 안 섰다', cand: ci };
      await L.feed(page, D.S_MID);
      const box0 = { x: clamp(Math.round(m0.sx) - 70, 0, W - 140), y: clamp(Math.round(m0.sy) - 90, 0, H - 120), w: 140, h: 120 };
      let B = null, seen = 0;
      for (let k = 0; k < 8; k++) { await sleep(1500); B = await L.frame(page); seen = 0; for (let y = box0.y; y < box0.y + box0.h; y++) for (let x = box0.x; x < box0.x + box0.w; x++) if (!s.U[y * W + x] && Math.abs(L.lumAt(B, x, y) - L.lumAt(E0, x, y)) > 12) seen++; if (seen > 30) break; }
      if (seen <= 30) return { tag, cand: ci, notDrawn: true, beastScr: [Math.round(m0.sx), Math.round(m0.sy)], seen };
      await sleep(400); B = await L.frame(page);
      // 겹침 — 짐승 몸 둘레 5 화소 안에 수관이 바뀌는 화소(짐승 없는 여름 ↔ 짐승 없는 가을 장이 다른 화소)가 30 넘게 있어야 겹친 장면이다
      let ovl = 0; for (let y = box0.y; y < box0.y + box0.h; y++) for (let x = box0.x; x < box0.x + box0.w; x++) { const i = y * W + x; if (s.U[i] || !L.differs(E0, Aempty, i)) continue; let nearBody = false; for (let yy = -5; yy <= 5 && !nearBody; yy += 5) for (let xx = -5; xx <= 5; xx += 5) { const X = x + xx, Y = y + yy; if (X >= 0 && Y >= 0 && X < W && Y < H && Math.abs(L.lumAt(B, X, Y) - L.lumAt(E0, X, Y)) > 12) { nearBody = true; break; } } if (nearBody) ovl++; }
      if (ovl <= 30) return { tag, cand: ci, notOverlapping: true, overlapPx: ovl, beastScr: [Math.round(m0.sx), Math.round(m0.sy)] };
      await L.feed(page, D.A_MID); await sleep(700); const A = await L.frame(page); const actA = (await L.active(page)).drawnSeason;
      await L.feed(page, D.S_MID); await sleep(700); const B2 = await L.frame(page);
      const m1 = (await mobsOf(page, 'water_deer')).find((m) => m.mid === m0.mid);
      const box = box0;
      let mask = 0, core = 0, coreChg = 0, coreNoise = 0, bodyChg = 0;
      for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) { const i = y * W + x; if (s.U[i]) continue; const e = L.lumAt(E0, x, y), b = L.lumAt(B, x, y), a = L.lumAt(A, x, y), b2 = L.lumAt(B2, x, y);
        if (Math.abs(b - e) > 12) { mask++; if (Math.abs(a - b) > 10) bodyChg++; } if (Math.abs(b - e) > 30) { core++; if (Math.abs(a - b) > 15) coreChg++; if (Math.abs(b2 - b) > 15) coreNoise++; } }
      const inC = (q) => (q && bb.M_chg[clamp(Math.round(q.sy), 0, H - 1) * W + clamp(Math.round(q.sx), 0, W - 1)] ? 1 : 0);
      const crop = [clamp(Math.round(m0.sx) - 90, 0, W - 180), clamp(Math.round(m0.sy) - 130, 0, H - 180), 180, 180];
      const pf = `m8-beast-${tag}-summer-vs-autumn.jpg`; const bytes = await side(B, A, pf, crop, 2);
      return { tag, cand: ci, overlapPx_crownChangingPixelsNearBody: ovl, tree: [c.r.sp, Math.round(c.sx), Math.round(c.sy)], beastScr: [Math.round(m0.sx), Math.round(m0.sy)], beastInsideChangedCrownBox_atSpawn: inC(m0), beastInsideChangedCrownBox_atMeasure: inC(m1), maskPx: mask, corePx: core, coreChangedPx_autumnVsSummer: coreChg, coreChangedPx_summerVsSummerAgain: coreNoise, coreChangedFrac: core ? +(coreChg / core).toFixed(3) : null, maskChangedFrac: mask ? +(bodyChg / mask).toFixed(3) : null, driftPx: m1 ? Math.round(Math.hypot(m1.x - m0.x, m1.y - m0.y)) : null, activeAutumnAtThatDay: actA, pic: relp(pf), picBytes: bytes };
    };
    for (const [tag, order, ddx, ddy] of [['front', [3, 4, 5, 6, 7, 8, 9, 0, 1, 2], 4 + uq % 8, 4 + uq % 8], ['behind', [1, 2, 0, 9, 3, 4, 5, 6], -12 - uq % 8, -12 - uq % 8]]) {
      for (const ci of order) { const r = await tryBeast(tag, ci, ddx, ddy); tries.push(r); if (r && !r.notDrawn && !r.err && !r.notOverlapping) break; }
    }
    out.tries = tries; out.errs = page._errs.length; rec('m8-beast', out); await s.E.ctx.close();
  };

  // ── 날 굴리기 — 서버 방송(`sim_village_day`) 처리 두 줄(주입)로 날마다 · 그날 화면 ──
  async function roll(page, s, d0, d1, pxDays) {
    const rows = []; const px = new Set(pxDays || []);
    const grab = async () => (await L.settle(page, s.U, 2, 8)) || (await L.frame(page));
    let prevF = null, prevD = d0; await L.feed(page, d0); if (px.has(d0 + 1)) prevF = await grab();
    for (let d = d0 + 1; d <= d1; d++) {
      await L.feed(page, d);
      const doPx = px.has(d) && prevF; const F = doPx ? await grab() : null;
      const bb = await boxes(page, { W, H }, prevD, d);
      const dec = bb.P.trees.filter((t) => kindOf(t[0]) === 'aut' || kindOf(t[0]) === 'win').length;
      const ch = bb.chgIdx.length;
      let inn = null, outn = null;
      if (doPx) { outn = L.diffCount(prevF, F, s.U, bb.M_chg).n; inn = L.diffCount(prevF, F, s.U, null, bb.M_chg).nIn; }
      const cd = await page.evaluate(() => myCalendar && myCalendar.day);
      rows.push({ day: d, label: cal(d).label, calOk: cd === d, decidous: dec, changedTrees: ch, frac: dec ? +(ch / dec).toFixed(3) : 0, pxInsideChangedBoxes: inn, pxOutside: outn });
      prevD = d; prevF = px.has(d + 1) ? (F || await grab()) : null;
    }
    return rows;
  }
  const summ = (rows) => ({ days: rows.length, maxFrac: Math.max(0, ...rows.map((r) => r.frac)), totalChanged: rows.reduce((a, r) => a + r.changedTrees, 0), daysWithChange: rows.filter((r) => r.changedTrees > 0).length, pxOutsideTotal: rows.reduce((a, r) => a + (r.pxOutside || 0), 0), pxDaysMeasured: rows.filter((r) => r.pxOutside !== null).length, pxInsideTotal: rows.reduce((a, r) => a + (r.pxInsideChangedBoxes || 0), 0), allCalOk: rows.every((r) => r.calOk) });
  const setClockPre = async (browser, day, night) => { const pre = await L.enter(browser); for (let k = 0; k < 3; k++) { await pre.page.evaluate((m) => window.__sendPrimary(m), { type: '__e2e_clock', day, night: !!night }); await sleep(1200); } const g = await pre.page.evaluate(() => (window.__wx ? window.__wx() : null)); await pre.ctx.close(); return { ok: true, sent: 3, wx: g && { night: g.night, tempC: g.tempC } }; };
  const keyOf = (r) => r[0] + '@' + Math.round(r[1]) + ',' + Math.round(r[2]);

  // ══ 코너 ② 철이 바뀌는 날 자정을 걸친 접속(넘어가는 열흘) ══
  ITEMS.c2 = async () => {
    const browser = M.getBrowser(); const out = { scene: '가을 첫날 앞 열흘(여름 끝) — 서버 시계 = 그 앞 밤에 접속(welcome) → 자정마다 달력 하나씩 넘김(주입 = `sim_village_day` 두 줄)' };
    const d0 = D.B_AUT - 11; out.days = [d0, D.B_AUT + 1];
    const ck = await setClockPre(browser, d0, true); out.serverClockOk = ck.ok;
    const s = await scene({ real: true }); const page = s.page; out.welcomeDay = s.E.welcomeDay; out.welcomeDayIsWanted = s.E.welcomeDay === d0;
    out.activeAtConnect = await L.active(page); out.setup = !!(s.f && s.ww && s.bk);
    const rows = await roll(page, s, d0, D.B_AUT + 1, [D.B_AUT - 8, D.B_AUT - 5, D.B_AUT - 2]); out.perDay = rows; out.summary = summ(rows);
    // 접속 대 방송 — 열흘 한가운데 다음 날에 새로 접속한 창의 판 = 방송으로 넘어온 창의 판
    const dm = D.B_AUT - 5; await L.feed(page, dm); await L.waitPlates(page);
    const Pm = await page.evaluate(() => { const P = window.__leafPlates([myCalendar]); return P.trees.map((t, i) => [t[0], t[1], t[2], P.dict[P.rows[i].charCodeAt(0) - 48]]); });
    const ck2 = await setClockPre(browser, dm, true); out.parityClock = ck2.ok;
    const s2 = await scene({ real: true }); const p2 = s2.page;
    const Pn = await p2.evaluate(() => { const P = window.__leafPlates([myCalendar]); return P.trees.map((t, i) => [t[0], t[1], t[2], P.dict[P.rows[i].charCodeAt(0) - 48]]); });
    const m = new Map(Pm.map((r) => [keyOf(r), r[3]])); let common = 0, diff = 0, nextPlate = 0; for (const r of Pn) { const k = keyOf(r); if (m.has(k)) { common++; if (m.get(k) !== r[3]) diff++; } }
    out.parity = { welcomeDay: s2.E.welcomeDay, wantedDay: dm, common, mismatch: diff, treesNextSeasonPlateAtThatDay: Pn.filter((r) => L.SEASON_ARR.includes(r[3])).length, decTrees: Pn.filter((r) => kindOf(r[0]) === 'aut').length };
    out.errs = page._errs.length + p2._errs.length; rec('c2-midnight', out); await s.E.ctx.close(); await s2.E.ctx.close();
    await setClockPre(browser, D.S_MID, false);
  };

  // ══ 코너 ⑤ 한 해가 지나 다시 봄(잎이 돌아옴 · 넘어가는 열흘) ══
  ITEMS.c5 = async () => {
    const browser = M.getBrowser(); const out = { scene: '겨울 끝 열흘(2/20~3/1) → 둘째 봄 · 서버 시계 = 둘째 봄 한가운데에 접속(welcome)' };
    const d0 = D.B_SPR2 - 11; out.days = [d0, D.B_SPR2 + 1];
    const ck = await setClockPre(browser, d0, false); out.serverClockOk = ck.ok;
    const s = await scene({ real: true }); const page = s.page; out.welcomeDay = s.E.welcomeDay; out.welcomeDayIsWanted = s.E.welcomeDay === d0;
    out.activeAtConnect = await L.active(page);
    const rows = await roll(page, s, d0, D.B_SPR2 + 1, [D.B_SPR2 - 8, D.B_SPR2 - 5, D.B_SPR2 - 2]); out.perDay = rows; out.summary = summ(rows);
    await s.E.ctx.close();
    // 둘째 봄 한가운데 접속 ↔ 첫 해 봄 한가운데(주입) 화소
    const ck2 = await setClockPre(browser, D.SP2, false); out.sp2ClockOk = ck2.ok;
    const t = await scene({ real: true }); const tp = t.page; out.sp2WelcomeDay = t.E.welcomeDay;
    const P2 = await L.plates(tp, [D.SP2]); let grownAll = 0, seasonPlates = 0; P2.trees.forEach((tr, i) => { if (TBL[tr[0]] && TBL[tr[0]].sprites.includes(P2.rows[i][0])) grownAll++; if (L.SEASON_ARR.includes(P2.rows[i][0])) seasonPlates++; });
    out.sp2 = { trees: P2.trees.length, grownPlate: grownAll, seasonPlate: seasonPlates };
    const F2 = await L.settle(tp, t.U); await L.feed(tp, D.SP1); const F1 = await L.settle(tp, t.U);
    out.sp2VsSp1Pixels = F1 && F2 ? L.diffCount(F2, F1, t.U).n : -1;
    // 잎이 돌아온 그루 — 겨울 판 → 봄(성목판) 바뀐 그루 수
    const PW = await L.plates(tp, [D.W_MID, D.SP2]); out.leavesReturned = PW.rows.filter((r) => r[0] !== r[1]).length;
    out.errs = page._errs.length + tp._errs.length; rec('c5-spring-again', out); await t.E.ctx.close();
    await setClockPre(browser, D.S_MID, false);
  };

  // ══ 코너 ⑥ 서버 달력과 클라 달력이 어긋난 접속 ══
  ITEMS.c6 = async () => {
    const browser = M.getBrowser(); const out = { scene: '서버 시계 = 가을 한가운데 · 클라 시계(`Date`)를 틀어 접속' };
    const ck = await setClockPre(browser, D.A_MID, false); out.serverClockOk = ck.ok; out.serverDay = D.A_MID; out.runs = [];
    for (const [tag, days] of [['+120일', 120], ['-60일', -60], ['+2일', 2]]) {
      const sh = days * 86400000;
      const init = `(() => { const sh = ${sh}; const R = Date; const N = R.now.bind(R); function DD(...a) { if (!(this instanceof DD)) return new R(N() + sh).toString(); if (a.length === 0) return new R(N() + sh); return new R(...a); } DD.prototype = R.prototype; DD.now = () => N() + sh; DD.UTC = R.UTC; DD.parse = R.parse; window.Date = DD; })();`;
      const s = await scene({ real: true, init }); const page = s.page;
      const nodeNow = Date.now(); const pageNow = await page.evaluate(() => Date.now());
      const a0 = await L.active(page); const cb0 = await page.evaluate(() => (document.getElementById('calBadge') || {}).textContent);
      const off = await page.evaluate(() => (window.__t728Clock ? window.__t728Clock() : null));
      await sleep(25000); const a1 = await L.active(page); const cb1 = await page.evaluate(() => (document.getElementById('calBadge') || {}).textContent);
      const dayMid = await page.evaluate(() => myCalendar && myCalendar.day);
      out.runs.push({ skew: tag, appliedSkewDays: +((pageNow - nodeNow) / 86400000).toFixed(2), welcomeDay: s.E.welcomeDay, welcomeDayIsServer: s.E.welcomeDay === D.A_MID, active0: a0, calBadge0: cb0, active25s: a1, calBadge25s: cb1, dayAfter25s: dayMid, t728: off, errs: page._errs.length });
      if (tag === '+120일') { await side(s.f, s.f, 'c6-skew-120d-autumn.jpg', [350, 150, 400, 300]).catch(() => {}); }
      await s.E.ctx.close();
    }
    rec('c6-clock-skew', out); await setClockPre(browser, D.S_MID, false);
  };

  // ══ 맞물림 ① 먼 나무(T380_FAR_TREES=1 서버) ══
  ITEMS.m1 = async () => {
    const out = { scene: 'A_MID · 서버 `T380_FAR_TREES=1`(원경 방송) · 여름 ↔ 가을' };
    const s = await scene(); const page = s.page;
    out.farWantCall = await page.evaluate(() => (typeof _farWant === 'function' ? _farWant(6000) : null));   // 큰지도가 부르는 그 함수(반경 6000 px 를 서버에 묻는다)
    for (let k = 0; k < 25; k++) { const f = await page.evaluate(() => window.__farDbg && window.__farDbg()); if (f && f.chunks > 3 && f.frames > 5) break; await sleep(1000); }
    const f0 = await page.evaluate(() => window.__farDbg()); out.farDbg = { on: f0.on, chunks: f0.chunks, far: f0.far, drawn: f0.drawn, near: f0.near, tileR: f0.tileR, viewR: f0.viewR, reqR: f0.reqR, done: !!f0.done };
    const farList = await page.evaluate(() => { const o = []; for (const [k, pts] of Object.entries(window.__farPts())) { for (let i = 0; i + 4 < pts.length; i += 5) o.push([pts[i + 4], pts[i], pts[i + 1], pts[i + 3]]); } return o; });
    // 월드 → 존 오프셋(한반도 0)
    const offs = await page.evaluate(() => { const c = conns.get(window.__getPrimaryZoneId()); return [c.meta.worldOffsetX || 0, c.meta.worldOffsetY || 0]; });
    const fl = farList.map((t) => [t[0], t[1] + offs[0], t[2] + offs[1], t[3] || 60]);
    out.farTreesKnown = fl.length; out.farKinds = { aut: fl.filter((t) => kindOf(t[0]) === 'aut').length, win: fl.filter((t) => kindOf(t[0]) === 'win').length, con: fl.filter((t) => kindOf(t[0]) === 'con').length };
    const P = await L.plates(page, [D.S_MID, D.A_MID, D.W_MID], fl); const dr = await page.evaluate((T) => T.map((t) => window.__treeSpriteFor(t[0], t[1], t[2], false) || ''), fl);
    out.farPickChangedSummerToAutumn = P.rows.filter((r) => r[0] !== r[1]).length; out.farPickChangedSummerToWinter = P.rows.filter((r) => r[0] !== r[2]).length;
    out.farPickAutumnIsSeasonPlate = P.rows.filter((r, i) => kindOf(fl[i][0]) === 'aut' && L.SEASON_ARR.includes(r[1])).length;
    // 먼 그루 화면 안 · 그리는 수
    const scr = await page.evaluate((T) => T.map((t) => { const s = window.__w2s(t[1], t[2]); return [s.px, s.py]; }), fl);
    const onS = scr.map((p, i) => ({ i, p })).filter((q) => q.p[0] > -100 && q.p[0] < W + 100 && q.p[1] > -100 && q.p[1] < H + 200);
    out.farTreesOnScreen = onS.length; out.farTreesOnScreenBroadleaf = onS.filter((q) => kindOf(fl[q.i][0]) === 'aut').length;
    await L.feed(page, D.A_MID); const Af = await L.settle(page, s.U); out.activeA = await L.active(page);
    const f1 = await page.evaluate(() => window.__farDbg()); out.farDrawnNow = f1.drawn;
    const near = await boxes(page, { W, H }, D.S_MID, D.A_MID);
    // 먼 그루 상자(화면 안) 화소 — 가까운 활엽 상자와 겹치는 화소는 뺀다
    const farBoxes = await L.treeBoxes(page, fl, P.rows.map((r) => r[0])); const farBoxesA = await L.treeBoxes(page, fl, P.rows.map((r) => r[1]));
    const chgB = []; fl.forEach((t, i) => { if (P.rows[i][0] !== P.rows[i][1] && farBoxes[i] && farBoxesA[i]) { const a = farBoxes[i], b = farBoxesA[i]; chgB.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]); } });
    const Mf = L.boxMask(W, H, chgB); let free = 0; for (let i = 0; i < Mf.length; i++) if (Mf[i] && !near.M_chg[i] && !s.U[i]) free++;
    out.farChangedBoxesOnScreenFreePx = free;
    const Sf = s.f; let n = 0; for (let i = 0; i < Mf.length; i++) if (Mf[i] && !near.M_chg[i] && !s.U[i] && L.differs(Sf, Af, i)) n++; out.farBoxPixelsChangedSummerToAutumn = n;
    out.errs = page._errs.length; rec('m1-far', out); await s.E.ctx.close();
  };

  ITEMS.m8low = async () => {
    const out = { scene: '1024×768 뷰포트(저사양 화면) · 여름 ↔ 가을 ↔ 겨울' };
    const s = await scene({ w: 1024, h: 768 }); const page = s.page; const w = 1024, h = 768;
    out.setup = !!(s.f && s.ww && s.bk); out.settled = { S: !!s.f }; const Sf = s.f || await L.frame(page);
    await L.feed(page, D.A_MID); let Af = await L.settle(page, s.U); out.settled.A = !!Af; if (!Af) Af = await L.frame(page); out.activeA = await L.active(page);
    await L.feed(page, D.W_MID); let Wf = await L.settle(page, s.U); out.settled.W = !!Wf; if (!Wf) Wf = await L.frame(page); out.activeW = await L.active(page);
    const bb = await boxes(page, { W: w, H: h }, D.S_MID, D.A_MID); const bw = await boxes(page, { W: w, H: h }, D.S_MID, D.W_MID);
    out.autumnChangedInBoxes = L.diffCount(Sf, Af, s.U, null, bb.M_chg).nIn; out.autumnChangedOutsideBoxes = L.diffCount(Sf, Af, s.U, bb.M_chg).n;
    out.winterChangedInBoxes = L.diffCount(Sf, Wf, s.U, null, bw.M_chg).nIn; out.winterChangedOutsideBoxes = L.diffCount(Sf, Wf, s.U, bw.M_chg).n;
    out.viewport = await page.evaluate(() => [innerWidth, innerHeight, document.getElementById('canvas').width, document.getElementById('canvas').height, window.devicePixelRatio]);
    out.imgsLoaded = await page.evaluate((names) => { let n = 0, bytes = 0; for (const e of performance.getEntriesByType('resource')) if (/trees\//.test(e.name)) { n++; bytes += e.transferSize || 0; } return { treeFiles: n, treeBytes: bytes }; }, L.SEASON_ARR);
    out.picBytes = await side(Sf, Af, 'm8low-1024x768-summer-vs-autumn.jpg', [212, 180, 600, 400]); out.pic = relp('m8low-1024x768-summer-vs-autumn.jpg');
    out.errs = page._errs.length; rec('m8low-1024x768', out); await s.E.ctx.close();
  };
};
