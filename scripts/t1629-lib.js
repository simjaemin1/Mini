// (@regress 없음 — 러너 밖 · T1629 맞물림 · 코너 잰 자의 공용 도구) e2e-leaf-season 의 화소 · 날 주입 도구를 그대로 옮겼다(그 하네스는 불러 쓰면 판이 돈다).
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
const FX = require('./fixture-clock');
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const { PNG } = require('pngjs');
const TBL = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/trees/tree_species.json'), 'utf8')).species;
const ANCH = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/nature/nature_anchors.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cal = (d) => Ev.calendarOf(d);
function firstOf(season, from) { for (let d = Math.max(1, from); d < from + 800; d++) if (cal(d).season === season && cal(d - 1).season !== season) return d; return -1; }
function midOf(season, from) { const c = cal(from); const b = c.season === season ? from - c.dayOfSeason + 1 : firstOf(season, from); return b + Math.floor(cal(b).seasonDays / 2); }
const B_AUT = firstOf('autumn', 1), B_WIN = firstOf('winter', B_AUT), B_SPR2 = firstOf('spring', B_WIN);
const D = { B_AUT, B_WIN, B_SPR2, SP1: midOf('spring', 0), S_MID: midOf('summer', 0), A_MID: midOf('autumn', 0), W_MID: midOf('winter', 0), SP2: midOf('spring', B_SPR2) };
const kindOf = (sp) => { const e = TBL[sp]; return !e ? null : e.sprites_autumn ? 'aut' : e.sprites_winter ? 'win' : 'con'; };
// 철 판 이름 전부(가을 · 겨울) — "철 판이 그려졌나"의 증인
const SEASON_NAMES = new Set(); for (const e of Object.values(TBL)) for (const k of ['sprites_autumn', 'sprites_winter']) for (const n of (e[k] || [])) SEASON_NAMES.add(n);
const SEASON_ARR = [...SEASON_NAMES];

async function frame(page) {
  const u = await page.evaluate(() => { const c = document.getElementById('canvas'); return c ? c.toDataURL('image/png') : null; }).catch(() => null);
  return u ? PNG.sync.read(Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')) : null;
}
const differs = (a, b, i) => { const j = i * 4; return a.data[j] !== b.data[j] || a.data[j + 1] !== b.data[j + 1] || a.data[j + 2] !== b.data[j + 2]; };
function markDiff(a, b, U) { if (!a || !b) return; for (let i = 0; i < U.length; i++) if (differs(a, b, i)) U[i] = 1; }
function diffCount(a, b, U, X, inM) {
  let n = 0, nIn = 0, nOut = 0, seen = 0;
  for (let i = 0; i < U.length; i++) { if ((U && U[i]) || (X && X[i])) continue; seen++; if (!differs(a, b, i)) continue; n++; if (inM) { if (inM[i]) nIn++; else nOut++; } }
  return { n, nIn, nOut, seen };
}
function boxMask(W, H, boxes) { const M = new Uint8Array(W * H); for (const b of boxes) { const x0 = Math.max(0, Math.floor(b[0])), y0 = Math.max(0, Math.floor(b[1])), x1 = Math.min(W, Math.ceil(b[2])), y1 = Math.min(H, Math.ceil(b[3])); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) M[y * W + x] = 1; } return M; }
const lumAt = (p, x, y) => { const j = (y * p.width + x) * 4; return 0.299 * p.data[j] + 0.587 * p.data[j + 1] + 0.114 * p.data[j + 2]; };
function meanLum(p, M) { let s = 0, n = 0; for (let i = 0; i < M.length; i++) if (M[i]) { const j = i * 4; s += 0.299 * p.data[j] + 0.587 * p.data[j + 1] + 0.114 * p.data[j + 2]; n++; } return n ? s / n : null; }
async function learn(page, U, n) { let a = await frame(page); for (let k = 0; k < n; k++) { await sleep(300); const b = await frame(page); markDiff(a, b, U); a = b; } return a; }
async function settle(page, U, need, tries) {
  let a = await frame(page), same = 0;
  for (let k = 0; k < (tries || 80); k++) { await sleep(400); const b = await frame(page); if (a && b && diffCount(a, b, U).n === 0) { if (++same >= (need || 2)) return b; } else same = 0; a = b; }
  return null;
}
// 날 주입(서버 방송 `sim_village_day` 처리 두 줄 그대로) + 그날 고른 판이 다 받아질 때까지
async function feed(page, d) {
  const set = await page.evaluate((C) => { myCalendar = C; try { updateHud(); } catch (e) { } return !!(myCalendar && myCalendar.day === C.day); }, cal(d)).catch(() => false);
  await waitPlates(page);
  return set;
}
async function waitPlates(page) {
  for (let k = 0; k < 60; k++) {
    const miss = await page.evaluate(() => {
      const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; if (!P) return -1;
      let m = 0; P.trees.forEach((t, i) => { if ((window.__treeSpriteFor(t[0], t[1], t[2], false) || '') !== P.dict[P.rows[i].charCodeAt(0) - 48]) m++; });
      return m;
    }).catch(() => -1);
    if (miss <= 0) return true;
    await sleep(300);
  }
  return false;
}
async function plates(page, days, list) {
  const r = await page.evaluate((a) => (window.__leafPlates ? window.__leafPlates(a[0], a[1]) : null), [days.map(cal), list || null]).catch(() => null);
  if (!r) return null;
  return { on: r.on, trees: r.trees, rows: r.rows.map((s) => Array.from(s, (ch) => r.dict[ch.charCodeAt(0) - 48])) };
}
// 지금 화면에 "철 판이 그려진" 그루 수 — 그리는 함수(`__treeSpriteFor` · 받기 대체 포함)가 낸 이름이 철 판 이름인 수 · 활엽 수 · 침엽 수
async function active(page) {
  return page.evaluate((names) => {
    const S = new Set(names); const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; if (!P) return null;
    let drawnSeason = 0, pickedSeason = 0; const kinds = {};
    P.trees.forEach((t, i) => { const d = window.__treeSpriteFor(t[0], t[1], t[2], false) || ''; const p = P.dict[P.rows[i].charCodeAt(0) - 48];
      if (S.has(d)) drawnSeason++; if (S.has(p)) pickedSeason++; });
    return { trees: P.trees.length, drawnSeason, pickedSeason, on: P.on, day: myCalendar && myCalendar.day, season: myCalendar && myCalendar.season, dos: myCalendar && myCalendar.dayOfSeason };
  }, SEASON_ARR).catch(() => null);
}
async function treeBoxes(page, trees, plate0) {
  const pts = await page.evaluate((T) => T.map((t) => { const s = window.__w2s(t[1], t[2]); const s1 = window.__w2s(t[1] + 1, t[2]); return [s.px, s.py, s1.px - s.px]; }), trees).catch(() => null);
  if (!pts) return null;
  return trees.map((t, i) => { const [px, py, z] = pts[i], a = ANCH[plate0[i]], asp = a && a.h ? a.w / a.h : 1; const dh = (t[3] || 60) * 1.3 * z, dw = dh * asp; return [px - dw / 2 - 3, py - dh - 3, px + dw / 2 + 3, py + (t[3] || 60) * 0.25 * z + 3]; });
}
async function waitWorld(page) {
  const sig = () => page.evaluate(() => { let n = 0, f = 0; for (const c of conns.values()) if (c.resources) for (const r of c.resources.values()) { n++; if (r.fruitNow) f++; } return n + ':' + f; }).catch(() => null);
  let last = null, same = 0;
  for (let k = 0; k < 60 && same < 4; k++) { await sleep(700); const s = await sig(); if (s && s === last) same++; else same = 0; last = s; }
  return same >= 4 ? last : null;
}
async function bakeWait(page) {
  let last = null, same = 0;
  for (let k = 0; k < 120 && same < 5; k++) { await sleep(500); const n = await page.evaluate(() => (window.__mtDbg ? window.__mtDbg.mt3bakeN : null)).catch(() => null); if (n !== null && n === last) same++; else same = 0; last = n; }
  return same >= 5;
}
async function enter(browser, o) {
  o = o || {};
  const ctx = o.ctx || await browser.newContext({ viewport: { width: o.w || 1400, height: o.h || 900 } });
  if (o.init) await ctx.addInitScript(o.init);
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await page.goto('http://localhost:3010/');
  await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) { }
  const w = await FX.waitInWorld(page);
  await page.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; }).catch(() => {});
  await page.waitForFunction(() => typeof window.__rainForce === 'function', { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => { if (typeof window.__rainForce === 'function') window.__rainForce({ precip: 0 }); }).catch(() => {});
  await page.waitForFunction(() => !!(window.__treeSpeciesTable && window.__treeSpeciesTable()), { timeout: 60000 }).catch(() => {});
  page._errs = errs;
  return { ctx, page, inWorld: w.ok, errs };
}
// 서버 권위 값으로 자리 확인(예측 아님)
async function warp(page, SPOT) {
  for (let k = 0; k < 6; k++) {
    await page.evaluate((a) => window.__sendPrimary({ type: 'teleport_debug', x: a[0], y: a[1] }), SPOT).catch(() => {});
    for (let i = 0; i < 20; i++) {
      await sleep(300);
      const p = await page.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null)).catch(() => null);
      const off = await page.evaluate(() => { const c = window.__getPrimaryZoneId && conns.get(window.__getPrimaryZoneId()); return c && c.meta ? [c.meta.worldOffsetX || 0, c.meta.worldOffsetY || 0] : null; }).catch(() => null);
      if (p && off && Math.abs(p.x - off[0] - SPOT[0]) < 1 && Math.abs(p.y - off[1] - SPOT[1]) < 1) return [off[0] + SPOT[0], off[1] + SPOT[1]];
    }
  }
  return null;
}
async function jpg(png, file, q) { const sharp = require('sharp'); await sharp(PNG.sync.write(png)).jpeg({ quality: q || 60 }).toFile(file); return fs.statSync(file).size; }
async function jpgBuf(buf, file, q, crop) { const sharp = require('sharp'); let s = sharp(buf); if (crop) s = s.extract(crop); await s.jpeg({ quality: q || 60 }).toFile(file); return fs.statSync(file).size; }
module.exports = { ROOT, FX, Ev, PNG, TBL, ANCH, sleep, cal, D, kindOf, SEASON_ARR, frame, differs, markDiff, diffCount, boxMask, lumAt, meanLum, learn, settle, feed, waitPlates, plates, active, treeBoxes, waitWorld, bakeWait, enter, warp, jpg, jpgBuf };
