#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1614 맞물림 8 · 코너 6 잰 자)
// === scripts/t1614-mesh.js — 눈 · 서리 · 눈보라 켬이 "그 뒤에 생긴 것들"과 맞물리나 [T1614 2026-12-04] ===============
//
// 하네스가 아니다(러너 밖 · 판정 문턱을 정해 통과시키지 않는다 — 수를 JSON 에 적고 사람이 읽는다) — 이미 떠 있는 존(포트 3010 · 손잡이 셋 켬 · 날씨 시드 1020 ·
// 하루 위상 파일 `/tmp/t1614-phase.txt`)에 붙어 **잰다**. 제품 코드 0줄 수정. 쓰는 시험 문: `__e2e_clock`(날짜) · `__e2e_snow`(눈 0 ↔ 세계 값) ·
// `teleport_debug` · `place_building` · `__e2e_beast` · `claim`. 눈 0 ↔ 자연 눈 두 장을 **같은 카메라 · 같은 개체**로 비교한다.
//
// 개체 마스크 법: E = 개체 세우기 전 눈 0 · B = 개체 있고 눈 0 · A = 개체 있고 자연 눈 · B2 = 다시 눈 0(개체가 안 움직였나 B ≈ B2).
//   마스크 = |B−E| > 12(개체 몸 화소) · 판정 수 = 마스크 안 |A−B| > 10 인 화소 비율(눈 칠이 개체를 덮으면 커진다) ·
//   대조 = 마스크 밖 화소의 같은 비율(= 눈이 땅에 칠해졌다는 증거 · 이게 0 이면 "눈이 안 칠한 장면" = 장면 무효이지 통과가 아니다).
// 쓰는 법: node scripts/t1614-mesh.js <항목…>   서버: node /root/t1614/serve3.js (FLAGS=on · WELCOME=1|빈 값 · ROADS=1)
'use strict';
process.env.WEATHER_SEED = '1020';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const FX = require('./fixture-clock');
const Wx = require(path.join(ROOT, 'server', 'weather.js'));
const Snow = require(path.join(ROOT, 'server', 'snow.js'));
const { PNG } = require('pngjs');
const sharp = require('sharp');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = path.join(ROOT, '계측', 'T1614_2026-12-04');
const PICS = path.join(OUT, '맞물림'); fs.mkdirSync(PICS, { recursive: true });
const PHF = '/tmp/t1614-phase.txt';
const JSONF = path.join(OUT, '맞물림-코너.json');
const SNOWY = 655;   // 실제 눈이 쌓인 날(적설 0.2508 · 그날 강수 0 — 표-적설)
const A0 = FX.anchorDays();
const nearWinter = (pred) => { for (let k = 0; k < 120; k++) for (const d of [A0.winter - k, A0.winter + k]) if (pred(d)) return d; return null; };
const D_BLIZ = 1022;   // 눈 오는 밤 — 그날 밤 강수 0.0626 · 밤 기온 영하 · 땅에 이미 눈 0.287(가장 깊은 날 · 표-적설)
const FROSTS = [];
for (let n = A0.winter - 91; n < A0.winter + 91; n++) { const f = Snow.frostOf(n); if (f > 0 && !(Wx.precipAt(n + 1) > 0)) FROSTS.push({ night: n, f }); }
const MED = FROSTS.slice().sort((a, b) => a.f - b.f)[FROSTS.length >> 1];
const D_FROST = MED.night + 1, PH_FROST = +((MED.f / Math.max(1e-9, Snow.meltOf(D_FROST))) / 2).toFixed(4);

const res = (() => { try { return JSON.parse(fs.readFileSync(JSONF, 'utf8')); } catch (e) { return {}; } })();
const rec = (id, o) => { res[id] = o; fs.writeFileSync(JSONF, JSON.stringify(res, null, 1)); console.log('REC', id, JSON.stringify(o).slice(0, 1200)); };

const lumAt = (png, x, y) => { const i = (Math.round(y) * png.width + Math.round(x)) * 4; return png.data[i] * 0.3 + png.data[i + 1] * 0.59 + png.data[i + 2] * 0.11; };
function patchLum(png, x, y, r) { let s = 0, n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = Math.round(x + dx), Y = Math.round(y + dy); if (X < 0 || Y < 0 || X >= png.width || Y >= png.height) continue; s += lumAt(png, X, Y); n++; } return n ? s / n : NaN; }
const WK = !!process.env.T1614_WK;
const grab = async (pg) => { if (!WK) return PNG.sync.read(await pg.screenshot({ type: 'png' })); const f = `/tmp/t1614-wk-${process.pid}.png`; await pg.screenshot({ path: f }); return PNG.sync.read(fs.readFileSync(f)); };
const jpg = async (png, file, box, q) => { const out = path.join(PICS, file); let im = sharp(PNG.sync.write(png)); if (box) im = im.extract({ left: Math.round(box.x), top: Math.round(box.y), width: Math.round(box.w), height: Math.round(box.h) }); await im.jpeg({ quality: q || 78 }).toFile(out); return path.relative(ROOT, out); };
async function side(L, R, file, box, s) {   // 왼쪽 = 눈 0 · 오른쪽 = 자연 눈(빨간 줄이 가른다)
  const w = Math.round(box.w * s), h = Math.round(box.h * s), cr = [];
  for (const p of [L, R]) cr.push(await sharp(PNG.sync.write(p)).extract({ left: Math.round(box.x), top: Math.round(box.y), width: Math.round(box.w), height: Math.round(box.h) }).resize({ width: w, kernel: 'nearest' }).png().toBuffer());
  const out = path.join(PICS, file);
  await sharp({ create: { width: w * 2 + 6, height: h, channels: 3, background: '#d02020' } }).composite([{ input: cr[0], left: 0, top: 0 }, { input: cr[1], left: w + 6, top: 0 }]).jpeg({ quality: 78 }).toFile(out);
  return path.relative(ROOT, out);
}
const clampBox = (x, y, w, h) => ({ x: Math.max(0, Math.min(1280 - w, Math.round(x - w / 2))), y: Math.max(0, Math.min(720 - h, Math.round(y - h / 2))), w, h });

let browser = null, ROWS = [];
async function openPage() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(); pg._errs = []; pg.on('pageerror', (e) => pg._errs.push(String(e.message).slice(0, 140)));
  await pg.goto('http://localhost:3010/');
  await pg.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) { }
  pg._in = (await FX.waitInWorld(pg)).ok; return pg;
}
const tele = (pg, x, y) => pg.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
const send = (pg, m) => pg.evaluate((o) => window.__sendPrimary(o), m);
const wxOf = (pg) => pg.evaluate(() => window.__wx());
async function snowSet(pg, v, settle) {   // v: 0 | null(세계 값) | 0..1 — 클라가 그 값을 받고 타일이 다시 구워질 때까지
  await send(pg, { type: '__e2e_snow', snow: v });
  const t0 = Date.now();
  for (;;) { const w = await wxOf(pg); if (w && (v === 0 ? w.snow === 0 : (v === null ? w.snow > 0 : Math.abs(w.snow - v) < 1e-6))) break; if (Date.now() - t0 > 20000) return false; await sleep(300); }
  await sleep(settle || 3200); return true;
}
async function clockOn(pg, day, night, phase) {
  fs.writeFileSync(PHF, String(phase)); await sleep(1000);
  const r = await FX.setClock(pg, { day, night }); return r.ok;
}
// 마을로 — 둘레 네 점을 지나 보고(안개) 돌아온다. offX/offY = 존 로컬 → 월드 절대 덧셈
async function goVillage(pg, V, dy) {
  const x0 = V.cx * 32 + 16, y0 = V.cy * 32 + 16 + (dy || 0);
  await tele(pg, x0, y0); await sleep(4500);
  for (const [sx, sy] of [[-300, 0], [300, 0], [0, -240], [0, 240]]) { await tele(pg, x0 + sx, y0 + sy); await sleep(500); }
  await tele(pg, x0, y0); await sleep(3000);
  const a = await pg.evaluate(() => window.__getMyAbs());
  return { lx: x0, ly: y0, ox: a.x - x0, oy: a.y - y0 };
}
// 칸(존 로컬 셀) → 화면 CSS px
const cellXY = (pg, cx, cy) => pg.evaluate(([a, b]) => { const s = window.__cellScreen(a, b); const c = document.getElementById('canvas'); const r = c.getBoundingClientRect(); return s && { x: r.left + s.x * r.width / c.width, y: r.top + s.y * r.height / c.height }; }, [cx, cy]);
// 지금 카메라 둘레의 빈 맨땅 칸 n 개 — 땅 · 길 0 · 건물 둘레 R 칸 밖 · 서로 sp 칸 이상
async function openCells(pg, off, n, R, sp, kind) {
  return pg.evaluate(([off, n, R, sp, kind]) => {
    const bc = window.__getAllBuildings().map((b) => [Math.floor((b.wx - off.ox) / 32), Math.floor((b.wy - off.oy) / 32), b.type]);
    const cam = window.__camCellLocal(), out = [];
    for (let r = 1; r < 16 && out.length < n; r++) for (let dx = -r; dx <= r && out.length < n; dx++) for (let dy = -r; dy <= r && out.length < n; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const X = cam[0] + dx, Y = cam[1] + dy, s = window.__tileStateAt(X, Y);
      if (!s || s.kind !== (kind || 'land') || s.road > 0) continue;
      if (bc.some((b) => Math.abs(b[0] - X) <= R && Math.abs(b[1] - Y) <= R)) continue;
      if (out.some((o) => Math.abs(o[0] - X) < sp && Math.abs(o[1] - Y) < sp)) continue;
      out.push([X, Y]);
    }
    return out;
  }, [off, n, R, sp, kind]);
}
// 눈이 실제로 칠하는 칸만 — 눈 0 화면 E · 자연 눈 화면 N 의 칸 둘레 평균 Δ(밝기)가 큰 순
async function snowyCells(pg, off, E, N, k, R, sp, minD) {
  const cs = await openCells(pg, off, 60, R, sp); const out = [];
  for (const c of cs) { const P = await cellXY(pg, c[0], c[1]); if (!P || P.x < 80 || P.x > 1200 || P.y < 120 || P.y > 640) continue; const d = patchLum(N, P.x, P.y, 10) - patchLum(E, P.x, P.y, 10); if (d >= (minD || 20)) out.push({ cell: c, d: +d.toFixed(1) }); }
  out.sort((a, b) => b.d - a.d); return out.slice(0, k);
}
function maskStats(E, B, A, B2, box) {
  let mask = 0, msd = 0, bgN = 0, bgd = 0, moved = 0, sm = 0, sd = 0, sumM = 0, sumBg = 0;   // sm/sd = 짐승 몸통(눈 0 에서 땅과 45 넘게 다른 화소 — 반투명 그림자 제외)
  for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) {
    const e = lumAt(E, x, y), b = lumAt(B, x, y), a = lumAt(A, x, y), b2 = lumAt(B2, x, y);
    if (Math.abs(b - e) > 12) { mask++; sumM += a - b; if (Math.abs(a - b) > 10) msd++; if (Math.abs(b2 - b) > 6) moved++; if (Math.abs(b - e) > 45) { sm++; if (Math.abs(a - b) > 20) sd++; } }
    else { bgN++; sumBg += a - b; if (Math.abs(a - b) > 10) bgd++; }
  }
  const f = (n, d) => d ? +(n / d).toFixed(3) : null;
  return { mask, maskSnowDiffFrac: f(msd, mask), body: sm, bodyChangedFrac: f(sd, sm), maskMeanDelta: mask ? +(sumM / mask).toFixed(2) : null, bg: bgN, bgChangedFrac: f(bgd, bgN), bgMeanDelta: bgN ? +(sumBg / bgN).toFixed(2) : null, moved, movedFrac: f(moved, mask) };
}
// 장면 하나 — 마을 · 날 · 위상 → 페이지 · 자리
async function scene(V, o) {
  const pg = await openPage(); if (!pg._in) throw new Error('입장 실패');
  const ok = await clockOn(pg, o.day == null ? SNOWY : o.day, !!o.night, o.phase == null ? 0.1 : o.phase);
  const off = await goVillage(pg, V, o.dy == null ? 200 : o.dy);
  await pg.evaluate(() => { window.__terrain19.windOff = true; });
  return { pg, off, clockOk: ok };
}

const items = {};

// ══ 맞물림 1 · 2 / 코너 ① — 접속 첫 묶음 뒤 첫 프레임 ══
async function firstFrame(label, mode) {
  const M = { snowy: { day: SNOWY, night: false, phase: 0.1 }, night: { day: D_BLIZ, night: true, phase: 0.8 }, frost: { day: D_FROST, night: false, phase: PH_FROST } }[mode];
  // 먼저 한 창으로 시계를 세운다(존 전역 `_e2eClock`) · 닫고 새 창으로 접속(첫 묶음이 그 날씨를 싣는다)
  fs.writeFileSync(PHF, String(M.phase)); await sleep(1200);
  const a = await openPage(); const ck = (await FX.setClock(a, { day: M.day, night: M.night })).ok; await a.context().close(); await sleep(500);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const pg = await ctx.newPage(); pg._errs = []; pg.on('pageerror', (e) => pg._errs.push(String(e.message).slice(0, 140)));
  const HOOK = () => {
    window.__fr = []; const o = window.requestAnimationFrame.bind(window); const sc = document.createElement('canvas'); sc.width = 16; sc.height = 9; const sg = sc.getContext('2d');
    window.requestAnimationFrame = (cb) => o((ts) => { cb(ts); try {
      const g = document.getElementById('game'); if (!(g && !g.classList.contains('hidden'))) return;
      let L = null; try { sg.drawImage(document.getElementById('canvas'), 0, 0, 16, 9); const d = sg.getImageData(0, 0, 16, 9).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; L = s / 144; } catch (e) { }
      let sn = null, fr = null, pc = null, rn = null, rk = null; try { const m = (typeof myWeather !== 'undefined') ? myWeather : null; sn = m ? m.snow : 'nomw'; fr = m ? m.frost : 'nomw'; pc = m ? m.precip : null; } catch (e) { }
      try { const d = window.__rainDbg && window.__rainDbg(); if (d) { rn = d.n; rk = d.kind; } } catch (e) { }
      window.__fr.push({ t: performance.now(), w: !!(window.__inWorld && window.__inWorld()), sn, fr, pc, rn, rk, L });
    } catch (e) { } });
  };
  await pg.goto('http://localhost:3010/');
  await pg.waitForFunction(() => { const x = document.getElementById('enter'); return !!(x && x.onclick && !x.disabled); }, { timeout: 90000 }).catch(() => {});
  await pg.evaluate(HOOK);   // 들어가기 직전에 심는다(첫 접속 첫 프레임을 놓치지 않는다 — 로그인 화면 rAF 는 이미 돌고 있다)
  await (await pg.$('#enter')).click(); await sleep(8000);
  const fr = await pg.evaluate(() => window.__fr); const last = fr[fr.length - 1];
  const t0 = fr[0].t, firstW = fr.find((f) => f.w);
  const drawn = fr.filter((f) => f.L > 3);                           // 화면에 뭔가 그려진 프레임
  const wantSnow = last.sn > 0, wantFrost = last.fr > 0, wantPrecip = last.pc > 0;
  const missing = drawn.filter((f) => (wantSnow && !(f.sn > 0)) || (wantFrost && !(f.fr > 0)));   // 눈 · 서리 값이 0(칸 없음 포함)인 채 그려진 프레임
  const missingRain = drawn.filter((f) => f.w && f.pc > 0 && !(f.rn > 0));   // 눈 내림 값이 있는데 눈 내림 층이 안 그린 프레임
  const shot = await jpg(await grab(pg), `first-${label}${WK ? '-wk' : ''}.jpg`, null, 55);
  await ctx.close();
  return { mode, clockOk: ck, frames: fr.length, drawnFrames: drawn.length, firstDrawnAtMs: drawn.length ? Math.round(drawn[0].t - t0) : null, firstInWorldAtMs: firstW ? Math.round(firstW.t - t0) : null,
    settled: { snow: last.sn, frost: last.fr, precip: last.pc, rain: last.rn, rainKind: last.rk, L: +last.L.toFixed(1) },
    firstDrawn: drawn[0] && { sn: drawn[0].sn, fr: drawn[0].fr, L: +drawn[0].L.toFixed(1), w: drawn[0].w }, firstInWorld: firstW && { sn: firstW.sn, fr: firstW.fr, rn: firstW.rn, rk: firstW.rk, L: +firstW.L.toFixed(1) },
    missingFrames: missing.length, missingRainFrames: missingRain.length, firstPrecipAtMs: (() => { const f = drawn.find((q) => q.pc > 0); return f ? Math.round(f.t - t0) : null; })(), firstRainAtMs: (() => { const f = drawn.find((q) => q.rn > 0); return f ? Math.round(f.t - t0) : null; })(), missingRainSample: missingRain.slice(0, 3).map((f) => [Math.round(f.t - t0), f.pc, f.rn]), errs: pg._errs.length, pic: shot };
}
items.first = async (tag, W) => {   // tag = 'welcome-on' | 'welcome-off'
  const out = {};
  for (const m of ['snowy', 'frost', 'night']) out[m] = await firstFrame(`${tag}-${m}`, m);
  rec('first-' + tag + (WK ? '-webkit' : ''), out);
};

// ══ 맞물림 3 — 3D 짐승 그림판(고라니) 위 눈 ══
const mobsOf = (pg, type) => pg.evaluate((type) => { const o = []; for (const c of conns.values()) for (const m of c.mobs.values()) if (!type || m.type === type) { const s = window.__w2s(c.meta.worldOffsetX + m.x, (c.meta.worldOffsetY || 0) + m.y); const cv = document.getElementById('canvas'), r = cv.getBoundingClientRect(); o.push({ mid: m.mid, x: Math.round(m.x), y: Math.round(m.y), tame: !!m.tameOwner, sx: r.left + s.px * r.width / cv.width, sy: r.top + s.py * r.height / cv.height }); } return o; }, type);
items.beast = async () => {
  const { pg, off } = await scene(ROWS[0], { dy: 520 });
  const cfg = await pg.evaluate(() => ({ waterDeer: !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.waterDeer), modelSprites: !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.modelSprites) }));
  const preM = (await mobsOf(pg)).map((m) => m.mid), pre = preM.length;
  await snowSet(pg, 0, 1200); const E = await grab(pg);   // 짐승 세우기 전 · 눈 0 (같은 카메라)
  await snowSet(pg, null, 1200); const N0 = await grab(pg); await snowSet(pg, 0, 1200);
  const sc = await snowyCells(pg, off, E, N0, 3, 3, 4); if (!sc.length) throw new Error('눈이 칠한 빈 땅이 화면에 없다');
  const [cx, cy] = sc[0].cell;
  await send(pg, { type: '__e2e_beast', kind: 'water_deer', n: 1, x: cx * 32 + 16, y: cy * 32 + 16, r: 0, tame: true }); await sleep(3500);
  const out = { cfg, mobsBefore: pre, tries: [] }; let best = null;
  for (let t = 0; t < 10; t++) {
    const m0 = (await mobsOf(pg, 'water_deer')).find((m) => !preM.includes(m.mid)); if (!m0) { out.err = '짐승이 안 섰다'; break; }
    const B = await grab(pg); await snowSet(pg, null, 900); const A = await grab(pg); await snowSet(pg, 0, 900); const B2 = await grab(pg);
    const m1 = (await mobsOf(pg, 'water_deer')).find((m) => m.mid === m0.mid);
    const box = clampBox(m0.sx, m0.sy - 14, 130, 110);
    const s = maskStats(E, B, A, B2, box); s.mobDriftPx = m1 ? Math.round(Math.hypot(m1.x - m0.x, m1.y - m0.y)) : null; out.tries.push(s);
    if (s.body > 80 && s.movedFrac < 0.25 && (!best || s.movedFrac < best.s.movedFrac)) best = { s, B, A, B2, box };
    if (best && best.s.movedFrac < 0.1) break;
  }
  await snowSet(pg, null, 900); const w = await wxOf(pg);
  const pic = best ? await side(best.B, best.A, 'beast-snow0-vs-natural.jpg', best.box, 3) : null;
  rec('3-beast', { cellGroundDelta: sc[0], scene: 'day655 · 자연 적설 ' + w.snow + ' ↔ 눈 0', beast: 'water_deer(고라니 · 모델 시트 · 길든 = 제자리)', best: best && best.s, errs: pg._errs.length, pic, tries: out.tries, cfg, err: out.err, mobsBefore: pre });
};

// ══ 맞물림 4 · 8 — 사유지 가구 · 불 ══
// 자리 하나 — 마을 남쪽 풀밭(눈이 칠하는 땅)의 dx 칸 옆으로 가서 안개를 걷고 선다
async function grassSpot(pg, V, dxCells, dyPx) {
  const x0 = V.cx * 32 + 16 + dxCells * 32, y0 = V.cy * 32 + 16 + (dyPx == null ? 520 : dyPx);
  await tele(pg, x0, y0); await sleep(4000);
  for (const [sx, sy] of [[-260, 0], [260, 0], [0, -200], [0, 200]]) { await tele(pg, x0 + sx, y0 + sy); await sleep(450); }
  await tele(pg, x0, y0); await sleep(2500);
  const a = await pg.evaluate(() => window.__getMyAbs()); return { lx: x0, ly: y0, ox: a.x - x0, oy: a.y - y0, cell: [Math.floor(x0 / 32), Math.floor(y0 / 32)] };
}
items.furn = async () => {
  const V = ROWS[0];
  const { pg, off } = await scene(V, { dy: 520 });
  await send(pg, { type: '__e2e_give', items: { item_chest: 2, item_workbench: 2, item_drying_rack: 2, item_campfire: 3, wood: 40, plank: 20, stone: 40, fiber: 20 }, tools: ['hammer'] });
  await sleep(1500);
  const claims = () => pg.evaluate(() => { let n = 0; for (const c of conns.values()) n += c.claims ? c.claims.size : 0; return n; });
  const out = { items: [] };
  // ── 가구(사유지) ──
  let sp, E0, N0, me, P0, c0, c1; out.claimTries = [];
  for (const dxs of [44, 24, 54, 62]) {   // 아홉 칸이 다 빈 풀밭을 찾는다(나무 · 건물이 걸리면 안 선다)
    sp = await grassSpot(pg, V, dxs);
    await snowSet(pg, 0, 1200); E0 = await grab(pg); await snowSet(pg, null, 1200); N0 = await grab(pg); await snowSet(pg, 0, 1200);
    me = await pg.evaluate(() => window.__camCellLocal()); P0 = await cellXY(pg, me[0], me[1]);
    c0 = await claims(); await send(pg, { type: 'claim', kind: 'personal' }); await sleep(3000); c1 = await claims(); out.claimTries.push([dxs, c0, c1]);
    if (c1 > c0) break;
  }
  out.ground = +(patchLum(N0, P0.x, P0.y, 10) - patchLum(E0, P0.x, P0.y, 10)).toFixed(1);   // 눈이 칠한 땅이라는 증거(내 칸 둘레 Δ)
  out.claimBefore = c0; out.claimAfter = c1;
  const E = await grab(pg);   // 사유지 칠이 선 뒤 · 가구 전 · 눈 0
  const types = [['item_chest', -1, -1], ['item_workbench', 1, -1], ['item_drying_rack', -1, 1], ['item_chest', 1, 1]];
  const placed = [];
  for (const [t, dx, dy] of types) { const cx = me[0] + dx, cy = me[1] + dy; await send(pg, { type: 'place_building', itemType: t, atX: cx * 32 + 16, atY: cy * 32 + 16, floor: 0, dir: 'N' }); await sleep(1000); placed.push({ type: t, cell: [cx, cy] }); }
  await sleep(2000);
  const bl = await pg.evaluate((off) => window.__getAllBuildings().filter((b) => /chest|workbench|drying/.test(b.type)).map((b) => [b.type, Math.floor((b.wx - off.ox) / 32), Math.floor((b.wy - off.oy) / 32)]), off);
  out.buildingsInView = bl.filter((b) => Math.abs(b[1] - me[0]) <= 1 && Math.abs(b[2] - me[1]) <= 1);
  const B = await grab(pg); await snowSet(pg, null, 1000); const A = await grab(pg); await snowSet(pg, 0, 1000); const B2 = await grab(pg);
  for (const p of placed) {
    const P = await cellXY(pg, p.cell[0], p.cell[1]);
    const placedOk = out.buildingsInView.some((b) => b[0].replace('item_', '') === p.type.replace('item_', '').replace('drying_rack', 'drying_rack') && b[1] === p.cell[0] && b[2] === p.cell[1]);
    const s2 = maskStats(E, B, A, B2, clampBox(P.x, P.y - 14, 64, 64));
    out.items.push({ ...p, placedOk, screen: [Math.round(P.x), Math.round(P.y)], stats: s2 });
  }
  out.pic = await side(B, A, 'furn-claim-snow0-vs-natural.jpg', clampBox(P0.x, P0.y - 10, 300, 220), 2);
  // ── 불(8) — 따로 선 자리 · 둘레 1~3 칸 고리 ──
  sp = await grassSpot(pg, V, 74);
  await snowSet(pg, 0, 1200); const FE = await grab(pg); await snowSet(pg, null, 1200); const FN = await grab(pg); await snowSet(pg, 0, 1200);
  const fm = await pg.evaluate(() => window.__camCellLocal());
  await send(pg, { type: 'place_building', itemType: 'item_campfire', atX: (fm[0]) * 32 + 16, atY: (fm[1] - 1) * 32 + 16, floor: 0, dir: 'N' }); await sleep(3500);
  const fireCell = [fm[0], fm[1] - 1];
  const fb = await pg.evaluate((off) => window.__getAllBuildings().filter((b) => b.type === 'campfire').map((b) => [Math.floor((b.wx - off.ox) / 32), Math.floor((b.wy - off.oy) / 32)]), off);
  const FB = await grab(pg); await snowSet(pg, null, 1000); const FA = await grab(pg);
  const ring = async (cx, cy, r, E1, N1) => { let s = 0, n = 0; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; const q = await cellXY(pg, cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r)); if (!q || q.x < 20 || q.x > 1260 || q.y < 20 || q.y > 700) continue; s += patchLum(N1, q.x, q.y, 4) - patchLum(E1, q.x, q.y, 4); n++; } return n ? +(s / n).toFixed(2) : null; };
  const far = [fm[0] + 8, fm[1] + 4];   // 불에서 8 칸 떨어진 같은 풀밭 칸의 고리(대조)
  out.fire = { placed: fb.some((q) => q[0] === fireCell[0] && q[1] === fireCell[1]), campfiresInView: fb.length, cell: fireCell,
    ringDeltaNear: { r0: await ring(fireCell[0], fireCell[1], 0, FB, FA), r1: await ring(fireCell[0], fireCell[1], 1, FB, FA), r2: await ring(fireCell[0], fireCell[1], 2, FB, FA), r3: await ring(fireCell[0], fireCell[1], 3, FB, FA) },
    ringDeltaFar: { r1: await ring(far[0], far[1], 1, FB, FA), r2: await ring(far[0], far[1], 2, FB, FA), r3: await ring(far[0], far[1], 3, FB, FA) } };
  const FP = await cellXY(pg, fireCell[0], fireCell[1]);
  out.fire.pic = await side(FB, FA, 'fire-snow0-vs-natural.jpg', clampBox(FP.x, FP.y, 240, 170), 2);
  out.snow = (await wxOf(pg)).snow; out.errs = pg._errs.length;
  rec('4-8-furn-fire', out);
};

// ══ 맞물림 5 — 길(길 위 눈) ══
items.road = async () => {
  const V = ROWS[0];
  const { pg, off } = await scene(V, { dy: 520 });
  await grassSpot(pg, V, 90);
  const countRoads = () => pg.evaluate(() => { const c = window.__camCellLocal(); let n = 0, mx = 0; for (let dx = -40; dx <= 40; dx++) for (let dy = -30; dy <= 30; dy++) { const s = window.__tileStateAt(c[0] + dx, c[1] + dy); if (s && s.road > 0) { n++; mx = Math.max(mx, s.road); } } return [n, mx]; });
  const nr0 = await countRoads();
  await snowSet(pg, 0, 1200); const E = await grab(pg); await snowSet(pg, null, 1200); const N0 = await grab(pg); await snowSet(pg, 0, 1200);
  const sc = await snowyCells(pg, off, E, N0, 3, 2, 4); if (sc.length < 3) throw new Error('눈 칠한 빈 땅 칸이 ' + sc.length);
  const lines = sc.map((q, i) => [q.cell[0], q.cell[1], i + 1]);   // 등급 1 · 2 · 3
  // 서버 방송과 같은 입구 `__roadFeed` — 마을 밖 풀밭엔 밟힌 길이 아직 없어서 등급 1·2·3 칸을 먹인다
  await pg.evaluate((f) => window.__roadFeed(f), lines.flat()); await sleep(2000);
  const rd = await pg.evaluate((L) => L.map((l) => window.__tileStateAt(l[0], l[1]).road), lines);
  const B0 = await grab(pg);                                   // 길 있음 · 눈 0
  await snowSet(pg, null, 1200); const A = await grab(pg);     // 길 있음 · 자연 눈
  const w = await wxOf(pg);
  const out = { realRoadCellsInView: nr0, fed: lines, readBack: rd, snow: w.snow, grades: [] };
  for (let i = 0; i < 3; i++) {
    const P = await cellXY(pg, lines[i][0], lines[i][1]);
    const grassBefore = sc[i].d;                                // 이 칸이 길이기 전 눈이 칠한 Δ(맨땅 대조)
    const roadSnowDelta = patchLum(A, P.x, P.y, 4) - patchLum(B0, P.x, P.y, 4);   // 길 칸에서 자연 눈 − 눈 0
    const roadPaint = patchLum(B0, P.x, P.y, 4) - patchLum(E, P.x, P.y, 4);      // 길 칠이 눈 0 에서 땅을 얼마나 바꿨나
    out.grades.push({ grade: lines[i][2], cell: [lines[i][0], lines[i][1]], groundSnowDeltaBeforeRoad: grassBefore, roadCellSnowDelta: +roadSnowDelta.toFixed(2), roadPaintDelta: +roadPaint.toFixed(2) });
  }
  const P0 = await cellXY(pg, lines[1][0], lines[1][1]);
  out.pic = await side(B0, A, 'road-snow0-vs-natural.jpg', clampBox(P0.x, P0.y, 300, 200), 2);
  out.errs = pg._errs.length;
  rec('5-road', out);
};

// ══ 맞물림 6 — 밭 ══
items.farm = async () => {
  const V = ROWS[0];
  const { pg, off } = await scene(V, { dy: 0 });
  const fm = await pg.evaluate((off) => window.__getAllBuildings().filter((b) => b.type === 'farmland').map((b) => [Math.floor((b.wx - off.ox) / 32), Math.floor((b.wy - off.oy) / 32), b.stage]), off);
  const cam = await pg.evaluate(() => window.__camCellLocal());
  fm.sort((a, b) => Math.hypot(a[0] - cam[0], a[1] - cam[1]) - Math.hypot(b[0] - cam[0], b[1] - cam[1]));
  const f = fm[0];
  await snowSet(pg, 0); const B = await grab(pg); await snowSet(pg, null); const A = await grab(pg);
  const w = await wxOf(pg);
  const ts = await pg.evaluate((f) => window.__tileStateAt(f[0], f[1]), f);
  const near = fm.filter((q) => Math.hypot(q[0] - f[0], q[1] - f[1]) < 6);
  let dF = 0, nF = 0;
  for (const q of near) { const P = await cellXY(pg, q[0], q[1]); if (!P || P.x < 10 || P.x > 1270 || P.y < 10 || P.y > 710) continue; dF += patchLum(A, P.x, P.y, 3) - patchLum(B, P.x, P.y, 3); nF++; }
  const oc = await openCells(pg, off, 1, 3, 3); const Q = await cellXY(pg, oc[0][0], oc[0][1]);
  const dG = patchLum(A, Q.x, Q.y, 3) - patchLum(B, Q.x, Q.y, 3);
  let sx = 0, sy = 0, sn = 0; for (const q of near) { const P = await cellXY(pg, q[0], q[1]); if (!P || P.x < 10 || P.x > 1270 || P.y < 10 || P.y > 710) continue; sx += P.x; sy += P.y; sn++; }
  const P0 = sn ? { x: sx / sn, y: sy / sn } : await cellXY(pg, f[0], f[1]);
  const pic = await side(B, A, 'farm-snow0-vs-natural.jpg', clampBox(P0.x, P0.y, 360, 240), 2);
  const full = await jpg(A, 'farm-full-natural.jpg', null, 45);
  rec('6-farm', { farmCellsInView: nF, farmlandNear: near.length, nearestStage: f[2], tileState: ts && { kind: ts.kind, soil: ts.soil && ts.soil.till, road: ts.road }, snow: w.snow, farmDelta: +(dF / Math.max(1, nF)).toFixed(2), grassDelta: +dG.toFixed(2), pic, full, errs: pg._errs.length });
};

// ══ 맞물림 7 — 다리 위 ══
items.bridge = async () => {
  const br = require(path.join(ROOT, 'server', 'zone-config')).ZONES.hanbando.bridges;   // 실제 놓인 다리 칸(welcome 이 클라에 싣는 것 · 29 덩이)
  const cells = []; for (let i = 0; i + 1 < br.length; i += 2) cells.push([br[i], br[i + 1]]);
  const b0 = cells.filter((c) => c[0] >= 288 && c[0] <= 289 && c[1] >= 1727 && c[1] <= 1732);   // 첫 다리(2 × 6 이상 · 덩이 16)
  const mid = b0[Math.floor(b0.length / 2)] || cells[0];
  const pg = await openPage(); await clockOn(pg, SNOWY, false, 0.1);
  const x0 = mid[0] * 32 + 16, y0 = mid[1] * 32 + 32;
  await tele(pg, x0, y0); await sleep(5000);
  for (const [sx, sy] of [[-260, 0], [260, 0], [0, -200], [0, 200]]) { await tele(pg, x0 + sx, y0 + sy); await sleep(500); }
  await tele(pg, x0, y0); await sleep(3500);
  await pg.evaluate(() => { window.__terrain19.windOff = true; });
  const me = await pg.evaluate(() => window.__getMyAbs()); const sv = await pg.evaluate(() => window.__getSrvAbs && window.__getSrvAbs());
  const ts = await pg.evaluate((c) => window.__tileStateAt(c[0], c[1]), mid);
  const hasBr = await pg.evaluate((c) => { let r = null; for (const k of conns.values()) if (k.bridges) r = k.bridges.has(c[0] + ',' + c[1]); return r; }, mid);
  const off = { ox: me.x - x0, oy: me.y - y0 };
  const oc = await openCells(pg, off, 1, 2, 3);
  await snowSet(pg, 0); const B = await grab(pg); await snowSet(pg, null); const A = await grab(pg); const w = await wxOf(pg);
  const P = await cellXY(pg, mid[0], mid[1]), Q = oc[0] && await cellXY(pg, oc[0][0], oc[0][1]);
  // 다리 판자 줄 — 가운데 칸 둘레 4 칸 줄의 Δ
  const dk = []; for (const c of b0.slice(0, 12)) { const q = await cellXY(pg, c[0], c[1]); if (q) dk.push(+(patchLum(A, q.x, q.y, 3) - patchLum(B, q.x, q.y, 3)).toFixed(2)); }
  const pic = await side(B, A, 'bridge-snow0-vs-natural.jpg', clampBox(P.x, P.y, 360, 220), 2);
  rec('7-bridge', { bridgeCell: mid, tile: ts && { kind: ts.kind, road: ts.road }, clientHasBridge: hasBr, standing: { abs: [Math.round(me.x), Math.round(me.y)], srv: sv && [Math.round(sv.x), Math.round(sv.y)] }, snow: w.snow, deckDeltas: dk, controlGroundCell: oc[0], controlGroundDelta: Q ? +(patchLum(A, Q.x, Q.y, 3) - patchLum(B, Q.x, Q.y, 3)).toFixed(2) : null, pic, errs: pg._errs.length });
};

// ══ 코너 ⑤ 물 위 · ⑥ 한여름 ══
items.c5 = async () => {
  const V = ROWS[1];
  const { pg, off } = await scene(V, { dy: 0 });
  let E, N, w, wc = [], lc = [], used = null;
  for (const dy of [0, 200, -200, 360, -360]) {
    const o2 = await goVillage(pg, V, dy);
    await snowSet(pg, 0, 1200); E = await grab(pg); await snowSet(pg, null, 1200); N = await grab(pg); w = await wxOf(pg);
    wc = (await openCells(pg, o2, 8, 0, 3, 'water')).filter((c) => true); lc = await snowyCells(pg, o2, E, N, 1, 2, 3, 14); used = dy;
    const vis = [];
    for (const c of wc) { const P = await cellXY(pg, c[0], c[1]); if (P && P.x > 40 && P.x < 1240 && P.y > 130 && P.y < 680) vis.push(c); }
    wc = vis; if (wc.length >= 3 && lc.length) break;
  }
  const out = { dy: used, snow: w.snow, tempC: w.tempC, water: [], land: null };
  for (const c of wc) { const P = await cellXY(pg, c[0], c[1]); out.water.push({ cell: c, kind: await pg.evaluate((c) => window.__tileStateAt(c[0], c[1]).kind, c), delta: +(patchLum(N, P.x, P.y, 3) - patchLum(E, P.x, P.y, 3)).toFixed(2) }); }
  out.land = lc[0] ? { cell: lc[0].cell, delta: lc[0].d } : null;
  const P = out.water.length ? await cellXY(pg, out.water[0].cell[0], out.water[0].cell[1]) : { x: 640, y: 360 };
  const Q = lc[0] ? await cellXY(pg, lc[0].cell[0], lc[0].cell[1]) : P;
  out.pic = await side(E, N, 'c5-water-snow0-vs-natural.jpg', clampBox((P.x + Q.x) / 2, (P.y + Q.y) / 2, 400, 260), 2); out.errs = pg._errs.length;
  rec('c5-water', out);
};
items.c6 = async () => {
  const day = A0.summer, V = ROWS[0];
  const { pg, off } = await scene(V, { day, phase: 0.3, dy: 520 });
  await grassSpot(pg, V, 90);
  const w0 = await wxOf(pg); await sleep(1500);
  const nat = await grab(pg);                                   // 자연(한여름 · 켬)
  await snowSet(pg, 0, 1200); const Z = await grab(pg); const w1 = await wxOf(pg);
  await snowSet(pg, 1, 1200); const T = await grab(pg); const w2 = await wxOf(pg);   // 시험 눈 1 — 한여름에도 칠하는 길이 살아 있다는 증거(헛통과 방지)
  const sc = await snowyCells(pg, off, Z, T, 3, 2, 3, 20);
  const dn = [], dt = [];
  for (const q of sc) { const P = await cellXY(pg, q.cell[0], q.cell[1]); dn.push(+(patchLum(nat, P.x, P.y, 6) - patchLum(Z, P.x, P.y, 6)).toFixed(2)); dt.push(+(patchLum(T, P.x, P.y, 6) - patchLum(Z, P.x, P.y, 6)).toFixed(2)); }
  const P0 = await cellXY(pg, sc[0].cell[0], sc[0].cell[1]);
  const pic = await side(nat, T, 'c6-summer-natural-vs-testsnow1.jpg', clampBox(P0.x, P0.y, 400, 240), 2);
  rec('c6-summer', { day, calendar: await pg.evaluate(() => (myCalendar && myCalendar.seasonKo) || null), wxNatural: { snow: w0.snow, frost: w0.frost, tempC: w0.tempC }, wxZero: w1.snow, cells: sc, naturalMinusZeroDelta: dn, testSnow1Value: w2.snow, testSnow1MinusZeroDelta: dt, pic, errs: pg._errs.length });
  await send(pg, { type: '__e2e_snow', snow: null });
};

// ══ 코너 ③ 지붕 아래 ══
items.c3 = async () => {
  const { pg, off } = await scene(ROWS[0], { day: D_BLIZ, night: true, phase: 0.8, dy: 200 });
  await sleep(2500);
  const out = { day: D_BLIZ };
  const dbg = () => pg.evaluate(() => ({ rain: window.__rainDbg ? window.__rainDbg() : null, indoor: (myWeather && myWeather.indoor), snow: myWeather && myWeather.snow, precip: myWeather && myWeather.precip, tempC: myWeather && myWeather.tempC, pin: (typeof window.playerIsIndoors === 'function') ? window.playerIsIndoors() : null }));
  out.outside = await dbg(); out.outsideAbs = await pg.evaluate(() => window.__getMyAbs());
  // 집 안 찾기 — 마을 바닥(floor) 칸에 하나씩 서 본다(게이지 indoor 가 참인 첫 칸)
  const floors = await pg.evaluate((off) => window.__getAllBuildings().filter((b) => b.type === 'floor').map((b) => [Math.floor((b.wx - off.ox) / 32), Math.floor((b.wy - off.oy) / 32)]), off);
  const cam = await pg.evaluate(() => window.__camCellLocal());
  floors.sort((a, b) => Math.hypot(a[0] - cam[0], a[1] - cam[1]) - Math.hypot(b[0] - cam[0], b[1] - cam[1]));
  out.floors = floors.length; out.tried = 0; let found = null;
  for (const f of floors.slice(0, 40)) {
    await tele(pg, f[0] * 32 + 16, f[1] * 32 + 16); await sleep(1500); out.tried++;
    const d = await dbg(); if (d.indoor === true || d.pin === true) { found = { cell: f, d }; break; }
  }
  if (found) { await sleep(2500); out.inside = await dbg(); out.insideCell = found.cell; const g = await grab(pg); out.pic = await jpg(g, 'c3-indoor-night.jpg', null, 55); }
  out.errs = pg._errs.length;
  // 바깥으로 돌아와 같은 값을 다시(눈이 실제로 내리는 장면이라는 증거)
  await tele(pg, cam[0] * 32 + 16, cam[1] * 32 + 16); await sleep(3000); out.outside2 = await dbg();
  rec('c3-roof', out);
};

(async () => {
  const todo = process.argv.slice(2); if (!todo.length) { console.log('항목: first:<tag> beast furn road farm bridge c5 c6 c3'); return; }
  ROWS = (await FX.waitVillages('/tmp/t1614-z.db')).rows;
  const { chromium } = require('playwright'); browser = WK ? await require('./e2e-browser').launch({ headless: true }) : await chromium.launch({ headless: true });
  for (const t of todo) {
    const [name, arg] = t.split(':');
    try { await items[name](arg); } catch (e) { console.log('ERR', t, e && e.stack || e); rec(t + '-ERR', { err: String(e && e.message || e).slice(0, 300) }); }
  }
  await browser.close(); process.exit(0);
})();
