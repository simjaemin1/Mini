#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1629 맞물림 ⑥ · 코너 ① 잰 자) 접속 직후 첫 프레임들에 **철 판이 빠진 채 그려지는가** — 가을 · 겨울에 접속해 프레임마다 (고른 판 ↔ 그린 판)을 잰다.
// 쓰는 법: node scripts/t1629-first.js <chromium|webkit> <A|W|S> <cold|warm>   (상주 서버 `t1629-serve.js` 위 · 시계는 크롬 한 창이 세워 두고 닫는다 → 잰 창이 새로 접속한다 = 서버 달력이 welcome 으로 온다)
// 프레임마다: 고른 판(`__leafPlates` = 그리는 `_speciesPick`) ↔ 그린 판(`__treeSpriteFor` = 받기 대체 포함) · 달력 · 켬 칸 · 종 표 · 세계 안인가.
'use strict';
process.env.WEATHER_SEED = process.env.WEATHER_SEED || '1020';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
const L = require('./t1629-lib'); const { FX, D, sleep } = L;
const BD = require('./browser-driver');
const OUT = path.join(ROOT, '계측', 'T1629_2026-12-04'); fs.mkdirSync(OUT, { recursive: true });
const JF = path.join(OUT, '맞물림-첫프레임.json');
const kind = process.argv[2] || 'chromium', which = process.argv[3] || 'A', mode = process.argv[4] || 'cold';
const DAY = { A: D.A_MID, W: D.W_MID, S: D.S_MID }[which];
const procs = []; const boot = (cmd, args, env) => { const p = spawn(cmd, args, { stdio: 'ignore', env: { ...process.env, ...(env || {}) } }); procs.push(p); return p; };
process.on('exit', () => procs.forEach((p) => { try { p.kill('SIGKILL'); } catch (e) { } }));
const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).join(' ');
const NAMES = L.SEASON_ARR;
const HOOK = (names) => {
  const S = new Set(names); window.__ff = []; window.__ffT0 = null;
  const o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => o((ts) => { cb(ts); try {
    const g = document.getElementById('game'); if (!(g && !g.classList.contains('hidden'))) return;
    const f = { t: performance.now(), w: !!(window.__inWorld && window.__inWorld()), tbl: !!(window.__treeSpeciesTable && window.__treeSpeciesTable()), cal: (typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar.season : null, ls: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) ? 1 : 0, n: 0, picked: 0, drawn: 0, h: 0 };
    try { const H = window.__leafHold ? window.__leafHold() : null; if (H && H.held > 0 && !H.done) f.h = 1; } catch (e) { }   // [첫 프레임 고침] 세계 첫 그림을 미룬 판 — 아무것도 안 그렸다(틀린 철 판이 그려진 판이 아니다)
    if (f.tbl && window.__leafPlates && f.cal) { const P = window.__leafPlates([myCalendar]); if (P) { f.n = P.trees.length; P.trees.forEach((t, i) => { const p = P.dict[P.rows[i].charCodeAt(0) - 48], d = window.__treeSpriteFor(t[0], t[1], t[2], false) || ''; if (S.has(p)) f.picked++; if (S.has(d)) f.drawn++; }); } }
    else { try { let n = 0; for (const c of conns.values()) if (c.resources) for (const r of c.resources.values()) if (r.type === 'tree') n++; f.n = n; } catch (e) { } }
    window.__ff.push(f);
  } catch (e) { } });
  return true;
};
(async () => {
  const { chromium } = require('playwright'); const pw = await chromium.launch({ headless: true });
  // 1) 시계 — 크롬 한 창이 서버 시계를 그날에 세우고 닫는다(잰 창은 새로 접속한다)
  const pre = await L.enter(pw); for (let k = 0; k < 3; k++) { await pre.page.evaluate((m) => window.__sendPrimary(m), { type: '__e2e_clock', day: DAY, night: false }); await sleep(1200); } const ck = { ok: true, note: '3회 보냄 · 증인 = 잰 창 welcome 달력 날(아래 settled.season · welcomeDay)' }; await pre.ctx.close(); await pw.close();
  const loadPre = load();
  const Dv = kind === 'webkit' ? await BD.webkitGtkDriver(boot) : await BD.playwrightDriver('chromium');
  const P = await Dv.page(1400, 900);
  const ev = (fn, arg) => P.ev(`(${fn.toString()})(${JSON.stringify(arg === undefined ? null : arg)})`);
  const run = async () => {
    await P.goto('http://localhost:3010/');
    for (let i = 0; i < 180; i++) { if (await ev(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); })) break; await sleep(500); }
    await ev(HOOK, NAMES);
    await ev(() => { window.__ffT0 = performance.now(); const b = document.getElementById('enter'); if (b) b.click(); return true; });
    for (let i = 0; i < 40; i++) { await sleep(500); const n = await ev(() => (window.__ff ? window.__ff.length : 0)); if (i > 10 && n > 0) { const L2 = await ev(() => { const a = window.__ff; const l = a[a.length - 1]; return l && l.w && l.n > 0 && l.picked > 0 && l.drawn === l.picked; }); if (L2) { await sleep(2500); break; } } }
    return ev(() => ({ t0: window.__ffT0, fr: window.__ff, day: (typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar.day : null }));
  };
  let r = await run();
  if (mode === 'warm') { r = await run(); }   // 같은 브라우저 · 캐시가 데워진 두 번째 접속(같은 서버 시계)
  const fr = r.fr, t0 = r.t0;
  const worldFr = fr.filter((f) => f.w);
  const heldFr = worldFr.filter((f) => f.h);   // 미룬 판(그림 0)은 "틀린 판으로 그려진 프레임"에 안 센다
  const withTrees = worldFr.filter((f) => f.n > 0 && !f.h);
  const cat = (f) => !f.tbl ? 'noTable' : !f.cal ? 'noCalendar' : !f.ls ? 'noLeafCfg' : (f.picked > 0 && f.drawn < f.picked) ? 'missPlate' : f.picked > 0 ? 'ok' : 'noSeasonPick';
  const counts = {}; for (const f of withTrees) { const c = cat(f); counts[c] = (counts[c] || 0) + 1; }
  const firstTree = withTrees[0], firstOk = withTrees.find((f) => cat(f) === 'ok');
  const lastBad = [...withTrees].reverse().find((f) => cat(f) !== 'ok');
  const last = withTrees[withTrees.length - 1];
  const out = {
    browser: Dv.version || kind, day: DAY, clientCalendarDay: r.day, welcomeDayIsWanted: r.day === DAY, which, mode, serverClockOk: ck.ok, loadPre, loadPost: load(), at: new Date().toISOString(),
    framesAll: fr.length, framesInWorld: worldFr.length, heldFrames: heldFr.length, heldSpanMs: heldFr.length ? Math.round(heldFr[heldFr.length - 1].t - heldFr[0].t) : 0, firstDrawnFrameMs: withTrees[0] ? Math.round(withTrees[0].t - t0) : null, framesInWorldWithTrees: withTrees.length,
    firstWorldFrameMs: worldFr[0] ? Math.round(worldFr[0].t - t0) : null, firstTreeFrameMs: firstTree ? Math.round(firstTree.t - t0) : null, firstOkFrameMs: firstOk ? Math.round(firstOk.t - t0) : null,
    lastNotOkFrameMs: lastBad ? Math.round(lastBad.t - t0) : null,
    badFramesAfterFirstTree: withTrees.filter((f) => cat(f) !== 'ok').length, byCategory: counts,
    badSpanMs: firstTree && lastBad ? Math.round(lastBad.t - firstTree.t) : 0,
    settled: last && { picked: last.picked, drawn: last.drawn, trees: last.n, season: last.cal },
    sample: withTrees.slice(0, 12).map((f) => ({ ms: Math.round(f.t - t0), tbl: f.tbl ? 1 : 0, cal: f.cal, ls: f.ls, n: f.n, picked: f.picked, drawn: f.drawn })),
  };
  let j = {}; try { j = JSON.parse(fs.readFileSync(JF, 'utf8')); } catch (e) { }
  j[`${kind}-${which}-${mode}${process.argv[5] ? '-' + process.argv[5] : ''}`] = out; fs.writeFileSync(JF, JSON.stringify(j, null, 1));
  console.log(JSON.stringify(out).slice(0, 1800));
  await P.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
