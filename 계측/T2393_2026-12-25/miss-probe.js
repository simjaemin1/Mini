#!/usr/bin/env node
// (@regress 없음 — 계측 · T2393) 걷는 마을 사람의 첫 우클릭이 왜 빗나가나 — 겨눈 때 → 눌린 때(사건의 때) → 처리된 때, 그 사람이 그려진 자리를 프레임마다 적어 가른다. 제품 0줄.
//   쓰는 법: node miss-probe.js [--n 30] [--pages 1,3] [--mode e2e,hand] [--out 파일]     MISS_ENGINE=webkit|chromium
//   mode e2e = `e2e-verbs` ⑬ 의 손 그대로(자리 읽기 → 지우기 왕복 → `mouse.click`) · hand = 커서를 먼저 얹고, 자리를 읽자마자 움직임 · 누름을 한꺼번에 보내고 80ms 뒤 뗀다
//   --stall 400 = 장마다 그만큼 멎는 화면(그리기 앞에 돈다)
//   한 누름을 여러 규칙으로 읽는다(점은 같다):  prod(hit) = 제품 · now = 처리된 때의 직전 그림(T2393 앞의 제품) · press = 눌린 때(`timeStamp`)까지 다 그려진 그림 · aim = 겨눈 때의 그림
//     swN = 눌린 때 앞 N ms 안의 그림들을 새것부터 훑어 처음 걸린 사람
//   손 흉내(하네스 늦음 0): 눌린 때 보이던 그림(v0) · 그보다 한 장 앞(v1 · 화면에 뜨는 데 한 장 걸린 꼴)의 그 사람 자리를 정확히 누른 셈으로 같은 규칙을 다시 읽는다
//   bg = 눌린 그림에서 그 사람 26px 뒤(상자 18 밖 · 땅)를 누른 셈인데 그 사람이 잡힌 수(= 띠를 넓힐 때의 값)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), ENG = process.env.MISS_ENGINE || 'chromium', A = process.argv.slice(2);
const opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; };
const N = +opt('--n', 30), PAGES = opt('--pages', '1,3').split(',').map(Number), MODES = opt('--mode', 'e2e,hand').split(','), OUT = opt('--out', ''), STALL = +opt('--stall', 0), CAP = +opt('--cap', 1200) * 1000;
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), { DatabaseSync } = require('node:sqlite');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'miss-')), procs = [], T0 = Date.now();
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, f)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p; };
const q = (a, f) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(s.length * f))]) : null; };
const mm = (a) => [q(a, 0.5), q(a, 0.9), q(a, 1)];   // 가운데 · 열에 아홉 · 가장 큼

function install(stall) {
  const S = window.__m = { F: [], aim: null, rec: null }, cv = document.getElementById('canvas'), oPick = pickAt, oRender = render;
  window.showContextMenu = () => {};                 // 메뉴는 안 띄운다(다음 누름을 안 먹게)
  window.render = function () { const t0 = performance.now(); while (stall && performance.now() - t0 < stall); const r = oRender.apply(this, arguments); S.F.push({ i: (S.k = (S.k || 0) + 1), t0, t1: performance.now(), cam: _lastCamIso, ppl: _lastPeopleDrawn || [] }); if (S.F.length > 90) S.F.shift(); return r; };
  let dn = null;
  cv.addEventListener('mousedown', (e) => { if (e.button === 2) dn = { ts: e.timeStamp, now: performance.now(), H: S.F[S.F.length - 1] }; }, true);
  const of = (f, pid) => f && f.ppl.find((p) => p.pid === pid);
  const shift = (x, y, a, b) => { const i = w2i(x, y), ix = i.x - a.x + b.x, iy = i.y - a.y + b.y; return [ix * 0.5 + iy, iy - ix * 0.5]; };   // 그림 a 의 화면 점 → 그림 b 의 세계 점
  window.pickAt = function (wx, wy, o) {
    const r = oPick(wx, wy, o);
    if (o && o.live && o.drawn && S.aim && dn) {
      const pid = S.aim.pid, H = dn.H, F = S.F, nm = (t) => (t ? (t.kind === 'player' ? (t.id === pid ? 'hit' : 'other') : t.kind) : 'none');
      const P = F.filter((f) => f.t1 <= dn.ts).pop() || F[0], G = F.find((f) => f.i === S.aim.i), V = F.filter((f) => f.i < P.i).pop() || P;
      const at = (f, x, y) => { const w = shift(x, y, H.cam, f.cam); return nm(oPick(w[0], w[1], { live: true, drawn: f.ppl })); };   // (x, y) = H 그림에서 잰 세계 점
      const sweep = (x, y, ms) => { let g = null; for (const f of F.filter((f) => f.i <= P.i && f.t1 >= dn.ts - ms).reverse()) { const k = at(f, x, y); if (k === 'hit' || k === 'other') return k; g = g || k; } return g || at(P, x, y); };
      const rules = (x, y) => ({ now: at(H, x, y), press: at(P, x, y), sw100: sweep(x, y, 100), sw200: sweep(x, y, 200), sw300: sweep(x, y, 300) });
      const pH = of(H, pid), pP = of(P, pid), pG = of(G, pid), pV = of(V, pid), box = (a, b) => (a && b ? Math.max(Math.abs(a.wx - b.wx), Math.abs(a.wy - b.wy)) : null);
      const v = (p, f) => { if (!p) return null; const w = shift(p.wx, p.wy, f.cam, H.cam); return rules(w[0], w[1]); };
      let bg = null; if (pP && (S.aim.vx || S.aim.vy)) { const m = Math.max(Math.abs(S.aim.vx), Math.abs(S.aim.vy)), w = shift(pP.wx - 26 * S.aim.vx / m, pP.wy - 26 * S.aim.vy / m, P.cam, H.cam); bg = rules(w[0], w[1]); }
      const fs = F.filter((f) => f.i > S.aim.i && f.i <= H.i);
      S.rec = { prod: nm(r), ...rules(wx, wy), aim: G ? at(G, wx, wy) : null, v0: v(pP, P), v1: v(pV, V), bg,
        aimToPress: dn.ts - S.aim.now, pressToHandled: dn.now - dn.ts, frAim: P.i - S.aim.i, frPress: H.i - P.i,
        longest: fs.reduce((a, f) => Math.max(a, f.t1 - f.t0), 0), dAimPress: box(pG, pP), dPressHandled: box(pP, pH), dAimHandled: box(pG, pH) };
    }
    return r;
  };
}
// ⑬ 의 `ptNpc` 와 같은 고름(그려진 사람 · 가장 가까운 이) — 다만 걷는 사람만
const aimFn = () => {
  const cv = document.getElementById('canvas'), rc = cv.getBoundingClientRect(), S = window.__m; let b = null; S.aim = null; S.rec = null;
  if (Math.abs(_aimLookX) > 0.5 || Math.abs(_aimLookY) > 0.5) return { easing: 1 };   // 앞 누름이 민 화면이 아직 돌아오는 중
  for (const p of _lastPeopleDrawn || []) {
    if (!p.npc || !(p.vx || p.vy)) continue; const s = window.__w2s(p.wx, p.wy);
    if (!(s.px > 24 && s.py > 24 && s.px < cv.width - 24 && s.py < cv.height - 24)) continue;
    const x = rc.left + s.px * (rc.width / cv.width), y = rc.top + s.py * (rc.height / cv.height); if (document.elementFromPoint(x, y) !== cv) continue;
    const d = Math.hypot(p.wx - myAbsPredicted.x, p.wy - myAbsPredicted.y); if (!b || d < b.d) b = { pid: p.pid, x, y, d, vx: p.vx, vy: p.vy };
  }
  if (b) { const f = S.F[S.F.length - 1]; S.aim = { pid: b.pid, vx: b.vx, vy: b.vy, i: f.i, now: performance.now() }; } return b;
};
(async () => {
  const c = boot('server/central.js', { PORT: '3010', DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('server/zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: T + '/z.db', CENTRAL_URL: 'http://localhost:3010', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
  const br = await require('playwright')[ENG].launch({ headless: true }), pgs = [];
  const open = async () => { const p = await (await br.newContext({ viewport: { width: 1100, height: 720 } })).newPage(); if (ENG === 'webkit') await require(path.join(ROOT, 'scripts', 'e2e-browser')).hush(p); await p.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await p.evaluate(() => document.getElementById('enter').click()); await FX.waitInWorld(p); pgs.push(p); return p; };
  const pg = await open();
  let vs = []; for (let i = 0; i < 180 && !vs.length; i++) { const d = new DatabaseSync(T + '/z.db'); try { vs = d.prepare('SELECT id, name, cx, cy FROM villages WHERE zone = ?').all('hanbando').slice(0, 8); } catch (e) {} d.close(); if (!vs.length) await sleep(1000); }
  await pg.evaluate(install, STALL);
  let vi = 0, idle = 0, lost = 0; const go = async () => { const v = vs[vi++ % vs.length]; for (const p of pgs) await p.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [v.cx * 32 + 16 + 160, v.cy * 32 + 16 + 160]); await sleep(3000); };
  await go();
  for (const np of PAGES) {
    while (pgs.length < np) await open(); if (np > 1) { vi--; await go(); }
    // 두 손을 번갈아 — 같은 때 · 같은 사람들
    const H = Object.fromEntries(MODES.map((m) => [m, []])), end = Date.now() + CAP / PAGES.length, t1 = Date.now(); let n = 0;
    while (MODES.some((m) => H[m].length < N) && Date.now() < end) {
      const mode = MODES[n % MODES.length]; if (H[mode].length >= N) { n++; continue; }
      if (mode === 'hand') { const a = await pg.evaluate(aimFn); if (a && a.x) await pg.mouse.move(a.x, a.y); }
      const p = await pg.evaluate(aimFn); if (!p || p.easing) { if (p) await sleep(100); else if (++idle % 8 === 0) await go(); else await sleep(400); continue; }
      if (mode === 'e2e') { await pg.evaluate(() => { window.__t2391menu = null; }); await pg.mouse.click(p.x, p.y, { button: 'right' }); }
      else { const m = pg.mouse.move(p.x, p.y), d = pg.mouse.down({ button: 'right' }); await sleep(80); await Promise.all([m, d, pg.mouse.up({ button: 'right' })]); }
      let r = null; for (let i = 0; i < 12 && !r; i++) { await sleep(100); r = await pg.evaluate(() => window.__m.rec); }
      n++; if (r) { H[mode].push(r); if (OUT) fs.appendFileSync(OUT, JSON.stringify({ eng: ENG, pages: np, mode, ...r }) + '\n'); } else lost++;
    }
    console.log(`  화면 ${np} · ${Math.round((Date.now() - t1) / 1000)}초 · 처리가 안 온 누름 ${lost} · 사람 없어 기다린 번 ${idle}`);
    for (const mode of MODES) {
      const h = H[mode];
      const k = (f) => h.filter(f).length, col = (f) => mm(h.map(f)), rules = ['now', 'press', 'sw100', 'sw200', 'sw300'], tab = (g) => Object.fromEntries(rules.map((x) => [x, [k((r) => g(r) && g(r)[x] === 'hit'), k((r) => g(r) && g(r)[x] === 'other')]]));
      const fl = await pg.evaluate(() => { const F = window.__m.F; return { gap: F.slice(1).map((f, i) => f.t0 - F[i].t0), ren: F.map((f) => f.t1 - f.t0) }; }), miss = h.filter((r) => r.prod !== 'hit');
      console.log(JSON.stringify({ eng: ENG, stall: STALL, pages: np, mode, n: h.length, hit: k((r) => r.prod === 'hit'), 규칙_hit_other: { ...tab((r) => r), aim: [k((r) => r.aim === 'hit'), k((r) => r.aim === 'other')] }, 손v0: tab((r) => r.v0), 손v1: tab((r) => r.v1), 뒤땅: tab((r) => r.bg),
        ms: { 겨눔_누름: col((r) => r.aimToPress), 누름_처리: col((r) => r.pressToHandled), 긴그림: col((r) => r.longest), 프레임간격: mm(fl.gap), 그리기: mm(fl.ren) }, 장: { 겨눔_누름: col((r) => r.frAim), 누름_처리: col((r) => r.frPress) }, px: { 겨눔_누름: col((r) => r.dAimPress), 누름_처리: col((r) => r.dPressHandled), 겨눔_처리: col((r) => r.dAimHandled) } }));
      console.log('  빗나감 ' + JSON.stringify(miss.map((r) => [r.prod, 'press ' + r.press, 'aim ' + r.aim, Math.round(r.aimToPress) + '+' + Math.round(r.pressToHandled) + 'ms', r.frAim + '+' + r.frPress + '장', Math.round(r.dAimPress) + '+' + Math.round(r.dPressHandled) + 'px'].join(' · '))));
    }
  }
  console.log(`소요 ${Math.round((Date.now() - T0) / 1000)}초`); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
