// T2201 — (T2194 walk.js 그대로 · 붙은 덩이 고친 뒤 다시) T2194 — (T2190 walk.js 사본 · 키만 쥔 손님이 숲 줄기에 닿은 수 · 멈춤(0.4초 넘게 선) 수 · 줄기 곁 그림 한 장(SHOT_DIR) 을 더 적음) (T2190 — (T2182 walk.js 사본 · 먼 물 글 셋도 읽음 · 마을 = env DW_NAMES) (T2175 dirwalk.js 사본 · 물 줄 실제 길만 마디 글을 읽게 고침: DW_REAL=1 DW_ONLY_REAL=1) 방위 글을 화면대로 읽은 손님 · 세계대로 읽은 손님이 n걸음 걸은 뒤 목표까지 남은 걸음(브라우저 손님 · 진짜 키)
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
const CDB = `/tmp/t2201-central-${process.pid}.db`;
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
  const g = await mkGuest(); if (!g.p) return done(Object.assign(out, { err: 'join' }));
  const tp = async (gg, at) => { await gg.page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [Math.round(at.x), Math.round(at.y)]);
    for (let i = 0; i < 40; i++) { await sleep(100); if (Math.hypot(gg.p.x - at.x, gg.p.y - at.y) < 2) break; } await sleep(1200); };
  const walk = async (gg, keys, n) => {
    const x0 = gg.p.x, y0 = gg.p.y; let lx = x0, ly = y0, path = 0, still = Date.now(); const T0 = Date.now(), cap = n * S / 40 * 1000 + 4000;
    for (const k of keys) await gg.page.keyboard.down(k);
    while (path < n * S && Date.now() - T0 < cap) { await sleep(60); const dx = gg.p.x - lx, dy = gg.p.y - ly, d = Math.hypot(dx, dy); if (d > 0.5) { path += d; lx = gg.p.x; ly = gg.p.y; still = Date.now(); } else if (Date.now() - still > 1500) break; }
    for (const k of keys) await gg.page.keyboard.up(k);
    await sleep(500);
    return { path: Math.round(path / S * 10) / 10, sec: Math.round((Date.now() - T0) / 100) / 10, end: { x: Math.round(gg.p.x), y: Math.round(gg.p.y) }, moved: { x: Math.round(gg.p.x - x0), y: Math.round(gg.p.y - y0) } };
  };
  if (process.env.DW_ONLY_REAL !== '1') for (const t of out.targets) for (const rd of ['화면', '세계']) {
    const keys = (rd === '화면' ? KS : KW)[t.word]; if (!keys) { out.walks.push({ vil: t.vil, kind: t.kind, rd, err: 'word ' + t.word }); continue; }
    g.p.hunger = 100; g.p.thirst = 100; g.p.hp = Math.max(g.p.hp, 80);
    await tp(g, t.from);
    const d0 = Math.hypot(t.to.x - g.p.x, t.to.y - g.p.y) / S;
    const w = await walk(g, keys.split(''), t.n);
    const left = Math.hypot(t.to.x - g.p.x, t.to.y - g.p.y) / S;
    out.walks.push({ vil: t.vil, kind: t.kind, rd, word: t.word, keys, n: t.n, d0: Math.round(d0 * 10) / 10, left: Math.round(left * 10) / 10, ...w });
    process.stdout.write(`${t.vil} ${t.kind} ${rd} ${t.word} ${keys} n${t.n} → 남은 ${left.toFixed(1)}\n`);
  }
  out.errs = g.errs.slice(0, 5);
  if (process.env.DW_REAL === '1') out.real = await real();
  done(out);

  // ── 물 줄 실제 길: 손님 넷(마을마다) — 들에 세우고 틀(허기 0 · 갈증 0 · 체력 20) 뒤로는 서버가 정함 · 깨어난 알림의 물 줄만 읽고 화면대로 걸어 1초마다 마심 ──
  async function real() {
    const R = {}; const gs = {};
    try { await g.page.context().close(); } catch (e) {}
    for (const n of NAMES) { const v = byName[n]; const sh = SV.shelterOf(v.dbId); const gg = await mkGuest(n); if (!gg.p) { R[n] = { err: 'join' }; continue; }
      let at = null;
      for (let d = 640; d < 2000 && !at; d += 64) for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const x = sh.x + ux * d, y = sh.y + uy * d; if (H.isTerrainBlockedLocal(x, y) || (SV.shelterAt(x, y) || 0) > 0) continue; const w = H.nearestVillageWake(x, y); if (w && w.vid === v.dbId) { at = { x, y }; break; } }
      if (!at) { R[n] = { err: 'no wild spot' }; continue; }
      gg.notes = []; const ws = gg.p.ws, _s = ws.send.bind(ws);
      ws.send = function (d, ...a) { try { const m = JSON.parse(String(d)); if (m && m.type === 'notice') gg.notes.push([Date.now(), m.text]); } catch (e) {} return _s(d, ...a); };
      await tp(gg, at); gs[n] = gg; R[n] = { fall: { x: Math.round(at.x), y: Math.round(at.y) } };
    }
    const T0 = Date.now();
    for (const n in gs) { const p = gs[n].p; p.hunger = 0; p.thirst = 0; p.hp = 20; }
    const st = {}; for (const n in gs) st[n] = { mode: 'fall' }; const shotDone = {};
    while (Date.now() - T0 < 30 * 60000 && Object.keys(gs).some((n) => !['water', 'missed', 'lost'].includes(st[n].mode))) {
      for (const n in gs) { const gg = gs[n], p = gg.p, s = st[n];
        if (s.mode === 'fall' && p.isDown) { s.mode = 'down'; s.downT = Date.now(); s.nNotes = gg.notes.length; }
        else if (s.mode === 'down' && !p.isDown) {
          const note = gg.notes.slice(s.nNotes).map((x) => x[1]).filter((t) => /깨어났습니다|눈을 떴습니다/.test(t)).pop() || null;
          //   ★[T2182] 글만 읽는다 — 두 마디 "먼저 ○으로 n걸음, 거기서 △으로 m걸음쯤" · 셋 넘음 "먼저 ○으로 n걸음, 거기서 △ 쪽에 있습니다(모두 k걸음쯤)" · 한 마디 종전 꼴
          let legs = null, m;
          if (note && (m = /마실 물은 멀리 있습니다\. 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)으로 (\d+)걸음쯤입니다/.exec(note))) legs = [[m[1], +m[2]], [m[3], +m[4]]];
          else if (note && (m = /마실 물은 멀리 있습니다\. 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)에 있습니다\(모두 (\d+)걸음쯤\)/.exec(note))) legs = [[m[1], +m[2]], [m[3], Math.max(1, +m[4] - +m[2])]];
          else if (note && (m = /마실 물은 멀리 (.+?)으로 (\d+)걸음쯤/.exec(note))) legs = [[m[1], +m[2]]];
          else if (note && (m = /마실 물은 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)으로 (\d+)걸음쯤/.exec(note))) legs = [[m[1], +m[2]], [m[3], +m[4]]];
          else if (note && (m = /마실 물은 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)에 있습니다\(모두 (\d+)걸음쯤\)/.exec(note))) legs = [[m[1], +m[2]], [m[3], Math.max(1, +m[4] - +m[2])]];
          else if (note && (m = /마실 물은 (.+?)으로 (\d+)걸음쯤/.exec(note))) legs = [[m[1], +m[2]]];
          s.wake = { min: Math.round((Date.now() - T0) / 6000) / 10, note, x: Math.round(p.x), y: Math.round(p.y), thirst: Math.round(p.thirst) };
          if (!legs || legs.some((l) => !KS[l[0]])) { s.mode = 'lost'; continue; }
          s.legs = legs; s.mode = 'walking'; s.w0 = Date.now();
          (async () => { let walked = 0; const th0 = p.thirst; let drank = false, lastTry = 0; s.legWalk = [];
            for (let li = 0; li < legs.length && !drank; li++) { const keys = KS[legs[li][0]].split(''), goal = (legs[li][1] + (li === legs.length - 1 ? 10 : 0)) * S; let lw = 0;
            for (const k of keys) await gg.page.keyboard.down(k);
            let lx = p.x, ly = p.y, still = Date.now(); const kv = kvec(keys); let inStop = false, inTouch = false;
            s.stops = s.stops || 0; s.touch = s.touch || 0; s.stopList = s.stopList || [];
            while (lw < goal && !drank) { await sleep(60);
              const tb = H.treeBlockerAt(p.x + kv[0] * 8, p.y + kv[1] * 8);
              if (tb && !inTouch) { s.touch++; inTouch = true;
                if (process.env.SHOT_DIR && !shotDone[n]) { shotDone[n] = 1; try { await sleep(120); await gg.page.screenshot({ path: path.join(process.env.SHOT_DIR, `trunk-${n}.png`) }); s.shot = { x: Math.round(p.x), y: Math.round(p.y), tree: { x: Math.round(tb.x), y: Math.round(tb.y), R: tb.R } }; } catch (e) { s.shotErr = String(e).slice(0, 120); } } }
              else if (!tb) inTouch = false;
              const d = Math.hypot(p.x - lx, p.y - ly); if (d > 0.5) { lw += d; walked += d; lx = p.x; ly = p.y; still = Date.now(); inStop = false; } else { if (!inStop && Date.now() - still > 400) { inStop = true; s.stops++; s.stopList.push({ x: Math.round(p.x), y: Math.round(p.y), tree: !!H.treeBlockerAt(p.x + kv[0] * 8, p.y + kv[1] * 8) }); } if (Date.now() - still > 3000) break; }
              if (Date.now() - lastTry > 1000) { lastTry = Date.now(); const th = p.thirst; await gg.page.evaluate(() => window.__sendPrimary({ type: 'gather', water: 'drink' })); await sleep(150); if (p.thirst > th + 0.5) drank = true; } }
            for (const k of keys) await gg.page.keyboard.up(k);
            s.legWalk.push({ word: legs[li][0], n: legs[li][1], walked: Math.round(lw / S * 10) / 10, stopAt: { x: Math.round(p.x), y: Math.round(p.y) } }); await sleep(200); }
            for (let i = 0; i < 3 && !drank; i++) { const th = p.thirst; await gg.page.evaluate(() => window.__sendPrimary({ type: 'gather', water: 'drink' })); await sleep(1000); if (p.thirst > th + 0.5) drank = true; }
            s.walk = { sec: Math.round((Date.now() - s.w0) / 1000), walked: Math.round(walked / S), drank, thirst0: Math.round(th0), thirst1: Math.round(p.thirst), end: { x: Math.round(p.x), y: Math.round(p.y) } };
            s.mode = drank ? 'water' : 'missed'; })();
        }
      }
      if (Date.now() - (st._d || 0) > 30000) { st._d = Date.now(); (R._diag = R._diag || []).push([Math.round((Date.now() - T0) / 1000), ...Object.keys(gs).map((n) => { const p = gs[n].p; return [n, st[n].mode, p.isDown ? 1 : 0, p._deadUntil ? Math.round((p._deadUntil - Date.now()) / 1000) : null, B.players.get(p.pid) === p ? 1 : 0]; })]); process.stdout.write(JSON.stringify(R._diag[R._diag.length - 1]) + '\n'); }
      await sleep(250);
    }
    for (const n in gs) Object.assign(R[n], st[n], { errs: gs[n].errs.slice(0, 3) });
    return R;
  }
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
