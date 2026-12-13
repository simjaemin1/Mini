// T2194 maps.js — 덧: 재민이 고를 돌린 지도 그림(깬 글 + 작은 지도 한 화면 · 큰 지도 — 지금 ↔ 화면 쪽 · 글자 · 범례는 세움 · 제품 0 — 페이지 안에서만 CSS 로 돌리고 글자를 덧칠) · (T2190 shots.js 머리 사본) · (T2182 walk.js 사본 머리 · 먼 물 글 셋도 읽음 · 마을 = env DW_NAMES) (T2175 dirwalk.js 사본 · 물 줄 실제 길만 마디 글을 읽게 고침: DW_REAL=1 DW_ONLY_REAL=1) 방위 글을 화면대로 읽은 손님 · 세계대로 읽은 손님이 n걸음 걸은 뒤 목표까지 남은 걸음(브라우저 손님 · 진짜 키)
//   node dirwalk.js <base.db 사본> <out.json>     (env DW_REAL=1 이면 덧붙여 물 줄 실제 길: 네 손님이 들에서 쓰러져 깨어난 알림의 물 줄만 읽고 화면대로 걸어 마심)
//   존은 이 프로세스 안(목표 자리를 서버 정본 함수로 셈) · central 은 아이 프로세스 · 손님 = 크로미움 페이지(키 = page.keyboard)
//   목표(마을 넷 × 넷): ⓐ 쉼터 → 마실 물(`_t2161WaterLine` · 걸음 = 그 줄의 걸음) ⓑ 쉼터 → 가장 가까운 열매 덤불 ⓒ 마을 가운데 → 쉼터 ⓓ 쉼터 → 마을 가운데
//   낱말 = 정본 `public/dir-word.js` 에 세계 좌표 차를 넣은 것(부르는 자리들이 하는 그대로) · 물은 깨어난 알림이 실제로 말하는 줄
//   화면대로 읽기: 북쪽 = W · 남쪽 = S · 해 뜨는 쪽 = D · 해 지는 쪽 = A · 사이 방위 = 두 키.   세계대로 읽기(지금 봇들): 북 = W+D · 동 = S+D · 남 = S+A · 서 = W+A · 북동 = D · 북서 = W · 남동 = S · 남서 = A
//   걷기: 키를 쥐고 서버 자리가 n × 32 px 를 걸을 때까지(멎은 지 1.5초 · 시한 넘으면 그만) — 남은 걸음 = 서버 자리 ↔ 목표 / 32
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const DB = process.argv[2], OUT = process.argv[3];
const CDB = `/tmp/t2194m-central-${process.pid}.db`;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '3020', DB_PATH: DB, CENTRAL_URL: 'http://localhost:3010', VILLAGE_DAY_MS: process.env.VILLAGE_DAY_MS || '1440000', T1517_WAR_SNAP: '0' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const done = (o) => { try { fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); } catch (e) {} try { cen.kill('SIGKILL'); } catch (e) {} for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(CDB + s); } catch (e) {} } process.stdout.write('@@done\n'); process.exit(0); };
const cen = cp.spawn(process.execPath, ['--experimental-sqlite', path.join(ROOT, 'server', 'central.js')], { cwd: ROOT, env: Object.assign({}, process.env, { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), stdio: ['ignore', 'ignore', 'ignore'] });
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const KS = { '북쪽': 'w', '남쪽': 's', '해 뜨는 쪽': 'd', '해 지는 쪽': 'a', '해 뜨는 북쪽': 'wd', '해 지는 북쪽': 'wa', '해 뜨는 남쪽': 'sd', '해 지는 남쪽': 'sa' };
const KW = { '북쪽': 'wd', '해 뜨는 쪽': 'sd', '남쪽': 'sa', '해 지는 쪽': 'wa', '해 뜨는 북쪽': 'd', '해 지는 북쪽': 'w', '해 뜨는 남쪽': 's', '해 지는 남쪽': 'a' };
(async () => {
  await sleep(2500);
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
  const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE;
  const SV = Zone.__t2002Bind().SimVillages;
  const DW = require(ROOT + '/public/dir-word.js');
  const out = { fixed: !!DW.dirWordScreen, targets: [], walks: [] };
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const byName = Object.fromEntries(VL().map((v) => [v.name, v]));
  const NAMES = (process.env.DW_NAMES || '임업1,임업4').split(',');
  const W = (dx, dy) => DW.dirWord(dx, dy);
  // 출발 자리: 목표(마을마다 물 · 쉼터 · 마을 가운데) 둘레 10 ~ 20걸음, 세계 여덟 쪽 가운데 "참 곧은 줄 · 화면대로 읽은 줄 · 세계대로 읽은 줄"이
  //   셋 다 땅 · 벽에 안 막히는 첫 자리(목표마다 쪽을 돌려 여덟 방위가 고루 나오게) — 막힘이 읽기 어긋남을 가리지 않게 한다. 같은 목록을 고친 뒤 판이 다시 쓴다(DW_TARGETS).
  const KV = { w: [-1, -1], d: [1, -1], s: [1, 1], a: [-1, 1] };
  const kvec = (keys) => { let x = 0, y = 0; for (const k of keys) { x += KV[k][0]; y += KV[k][1]; } const L = Math.hypot(x, y); return [x / L, y / L]; };
  const clearSeg = (a, b) => { const L = Math.hypot(b.x - a.x, b.y - a.y), N = Math.ceil(L / 8); let cx = a.x, cy = a.y;
    for (let i = 1; i <= N; i++) { const x = a.x + (b.x - a.x) * i / N, y = a.y + (b.y - a.y) * i / N; if (H.isTerrainBlockedLocal(x, y) || H.isBlockedByWall(x, y, cx, cy, 0)) return false; cx = x; cy = y; } return true; };
  const TF = process.env.DW_TARGETS;
  if (TF && fs.existsSync(TF)) out.targets = JSON.parse(fs.readFileSync(TF, 'utf8'));
  else { let ti = 0;
    for (const n of NAMES) { const v = byName[n]; if (!v) continue; const sh = SV.shelterOf(v.dbId); if (!sh) continue;
      const ctr = { x: v.ccx * S + S / 2, y: v.ccy * S + S / 2 };
      const wl = H._t2161WaterLine(sh.x, sh.y);
      const goals = [['쉼터', { x: sh.x, y: sh.y }], ['마을 가운데', ctr]];
      if (wl && wl.dir !== null) goals.unshift(['물', { x: wl.wx * S + S / 2, y: wl.wy * S + S / 2 }]);
      for (const [kind, to] of goals) { let pick = null;
        for (let j = 0; j < 8 && !pick; j++) { const k = (ti * 3 + j) % 8, ang = k * Math.PI / 4;
          for (const m of [16, 13, 19, 10]) { const from = { x: to.x - Math.cos(ang) * m * S, y: to.y - Math.sin(ang) * m * S };
            if (H.isTerrainBlockedLocal(from.x, from.y)) continue;
            const word = W(to.x - from.x, to.y - from.y); const ks = KS[word], kw = KW[word];
            const e1 = kvec(ks), e2 = kvec(kw);
            const end1 = { x: from.x + e1[0] * m * S, y: from.y + e1[1] * m * S }, end2 = { x: from.x + e2[0] * m * S, y: from.y + e2[1] * m * S };
            if (clearSeg(from, to) && clearSeg(from, end1) && clearSeg(from, end2)) { pick = { vil: n, kind, worldDeg: k * 45, from: { x: Math.round(from.x), y: Math.round(from.y) }, to: { x: Math.round(to.x), y: Math.round(to.y) }, n: m }; break; } } }
        if (pick) out.targets.push(pick); ti++; } }
    if (TF) fs.writeFileSync(TF, JSON.stringify(out.targets)); }
  for (const t of out.targets) t.word = W(t.to.x - t.from.x, t.to.y - t.from.y);
  // 물 줄(깨어난 알림이 쉼터에서 실제로 말하는 것) — 고치기 전 · 뒤 글자를 함께 적는다
  out.waterLines = {}; for (const n of NAMES) { const v = byName[n]; const sh = v && SV.shelterOf(v.dbId); const wl = sh && H._t2161WaterLine(sh.x, sh.y); out.waterLines[n] = wl ? wl.text : null; }
  const browser = await require(ROOT + '/scripts/e2e-browser').launch({ headless: true });
  const mkGuest = async (vname) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(String(e && e.message || e).slice(0, 160)));
    await page.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' });
    let info = null; for (let i = 0; i < 80 && !info; i++) { info = await page.evaluate(() => (window.__onbInfo ? window.__onbInfo() : null)); if (!info) await sleep(700); }
    const before = new Set([...B.players.values()]);
    const pv = vname && info && info.villages ? info.villages.find((q) => q.name === vname) : null;
    if (pv) await page.evaluate((vid) => { window.__onbPick(vid); const b = document.getElementById('enter'); if (b) b.click(); }, pv.vid);   // 그 마을을 고른 첫 접속(깨는 자리 = 그 마을)
    else await page.evaluate(() => window.__onbAny());
    let p = null; for (let i = 0; i < 240 && !p; i++) { await sleep(500); const ok = await page.evaluate(() => !!(window.__getSrvAbs && window.__getSrvAbs())); if (ok) for (const q of B.players.values()) if (!before.has(q) && !q.isNpc) p = q; }
    return { page, p, errs };
  };


  const DIR = process.env.SHOT_DIR || '/mnt/project-files/T2194'; fs.mkdirSync(DIR, { recursive: true });
  const VN = process.env.MAP_VIL || '임업2';
  const v = byName[VN]; const sh = v && SV.shelterOf(v.dbId); const wl = sh && H._t2161WaterLine(sh.x, sh.y);
  out.vil = VN; out.waterLine = wl ? wl.text : null;
  const g = await mkGuest(VN); if (!g.p) return done(Object.assign(out, { err: 'join' }));
  const pg = g.page; await sleep(4000);
  if (sh) { await pg.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [Math.round(sh.x), Math.round(sh.y + 40)]); await sleep(2500); }
  const wake = `🏘️ 마을 사람들이 당신을 쉼터로 옮겼습니다. ${VN}에서 깨어났습니다.${wl ? ' ' + wl.text : ''}`; out.wake = wake;
  const say = async () => { g.p.ws.send(JSON.stringify({ type: 'notice', text: wake })); await sleep(900); };
  const shot = async (name) => { const f = path.join(DIR, name); await pg.screenshot({ path: f }); (out.shots = out.shots || []).push(f); };
  const ISO = 'matrix(0.7071, 0.3536, -0.7071, 0.3536, 0, 0)', INV = 'matrix(0.7071, -0.7071, 1.4142, 1.4142, 0, 0)';
  // ① 깬 글 + 작은 지도 — 지금
  await say(); await shot('1_깬글_작은지도_지금.png');
  // ② 깬 글 + 작은 지도 — 화면 쪽(세계 축 → 화면 축: x' = x − y · y' = (x + y)/2) · 존 이름은 거꾸로 돌려 세움 · 아래 글은 그대로
  await pg.evaluate(([T, I]) => { const r = document.getElementById('miniRow'); r.style.transform = T; r.style.transformOrigin = '50% 50%';
    for (const s of r.querySelectorAll('.mini-cell > span')) { s.style.display = 'inline-block'; s.style.transform = I; s.style.transformOrigin = '50% 50%'; s.style.whiteSpace = 'nowrap'; }
    const l = document.querySelector('#minimap .mini-label'); if (l) l.textContent = '월드 지도 (위 = 북쪽 = W 키)'; }, [ISO, INV]);
  await say(); await shot('2_깬글_작은지도_돌림.png');
  await pg.evaluate(() => { const r = document.getElementById('miniRow'); r.style.transform = ''; for (const s of r.querySelectorAll('.mini-cell > span')) s.style.transform = ''; const l = document.querySelector('#minimap .mini-label'); if (l) l.textContent = '월드 지도 (서 → 동)'; });
  // ③ 큰 지도 — 지금
  await pg.evaluate(() => window.bigMap && window.bigMap.show()); await sleep(2500);
  out.bigView = await pg.evaluate(() => { const a = window.__getSrvAbs && window.__getSrvAbs(); return (a && Number.isFinite(a.x) && window.__bigMapView) ? window.__bigMapView(0.02, a.x, a.y) : null; }); await sleep(3000);
  await shot('3_큰지도_지금.png');
  // ④ 큰 지도 — 화면 쪽 · 글자(존 · 마을 이름)와 범례는 캔버스에 안 그리고 위에 세워 덧칠
  out.lbl = await pg.evaluate(async ([T]) => {
    const c = document.getElementById('bigMapCanvas'); const P = CanvasRenderingContext2D.prototype; const ft = P.fillText, fr = P.fillRect;
    const rec = new Map(); let lastRect = null;
    P.fillText = function (t, x, y, ...a) { if (this.canvas === c) { const legend = y >= c.height - 24; rec.set(t + '|' + Math.round(x) + '|' + Math.round(y), { t, x, y, font: this.font, fill: this.fillStyle, align: this.textAlign, legend, sq: legend ? lastRect : null }); if (legend) lastRect = null; return; } return ft.call(this, t, x, y, ...a); };
    P.fillRect = function (x, y, w, h) { if (this.canvas === c && y >= c.height - 24) { if (w === 10 && h === 10) lastRect = this.fillStyle; return; } return fr.call(this, x, y, w, h); };
    const r0 = c.getBoundingClientRect(); const a = window.__getSrvAbs && window.__getSrvAbs(); if (a && window.__bigMapView) window.__bigMapView(0.02, a.x, a.y); await new Promise((r) => setTimeout(r, 1500));
    c.style.transform = T; c.style.transformOrigin = '50% 50%'; await new Promise((r) => setTimeout(r, 400));
    const k = r0.width / c.width, cx = r0.width / 2, cy = r0.height / 2;
    const ov = document.createElement('div'); ov.id = 't2194ov'; Object.assign(ov.style, { position: 'fixed', left: r0.left + 'px', top: r0.top + 'px', width: r0.width + 'px', height: r0.height + 'px', pointerEvents: 'none', zIndex: 99999 });
    const leg = document.createElement('div'); Object.assign(leg.style, { position: 'absolute', left: '4px', bottom: '2px', background: 'rgba(10,14,20,0.7)', padding: '3px 8px', font: '11px sans-serif', color: '#dde', display: 'flex', gap: '8px', alignItems: 'center' });
    let nL = 0;
    for (const L of rec.values()) {
      if (L.legend) { if (!L.t) continue; const it = document.createElement('span'); it.style.color = L.sq ? '#dde' : L.fill; it.innerHTML = (L.sq ? `<i style="display:inline-block;width:10px;height:10px;background:${L.sq};margin-right:3px;vertical-align:-1px"></i>` : '') + L.t; leg.appendChild(it); continue; }
      const qx = L.x * k - cx, qy = L.y * k - cy; const px = cx + 0.7071 * qx - 0.7071 * qy, py = cy + 0.3536 * qx + 0.3536 * qy;
      const s = document.createElement('span'); s.textContent = L.t; Object.assign(s.style, { position: 'absolute', left: px + 'px', top: py + 'px', font: L.font, color: L.fill, whiteSpace: 'nowrap', textShadow: '0 0 3px #000, 0 0 2px #000', transform: L.align === 'center' ? 'translate(-50%, -50%)' : 'translate(0, -50%)' });
      ov.appendChild(s); nL++;
    }
    ov.appendChild(leg); document.body.appendChild(ov);
    let nv = 0; try { for (const z of Object.values(window.zonesMeta || {})) nv += (z.villages || []).length; } catch (e) {}
    return { n: nL, legend: leg.children.length, rec: rec.size, nv };
  }, [ISO]);
  await sleep(600); await shot('4_큰지도_돌림.png');
  out.errs = g.errs.slice(0, 5);
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
