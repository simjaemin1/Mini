#!/usr/bin/env node
// (@regress 없음 — T2163 브라우저 판틀 · 제품 글자 0) 「지금 할 일」 칸의 몸이 급한 걸음(물 · 먹을 것)을 화면 말만 따르는 손님 넷이 한 세계에서 함께 따른다.
//   세계 = T2138 쉼터 백필 세계(`/tmp/t2138-base320sh.db` · 날 320 · 새 세계 51 마을) · 실제 시계(하루 24분 · VILLAGE_DAY_MS=1440000 · T1517_WAR_SNAP=0) · lib-epoch-pin 으로 시각을 민다.
//   `--phase day|night` — 띄울 때 농촌22 자리 현지 몫이 낮(해 뜬 뒤 0.25) · 밤(해 진 뒤 0.08)
//   `--guests 이름:kind,...` — kind = thirst(깬 손님: 쉼터 문 앞 · 갈증 13 · 허기 50 — S4 T2155 · T2144 깬 값) | hunger(가방 빈 배고픈 손님: 쉼터 문 앞 · 허기 20 · 갈증 80)
//   틀이 하는 것 = 시작 마을 고르기 · 입장 · 쉼터 문 앞으로 옮기기 · 몸 값 세우기(`__e2e_body` · E2E_GIVE) — 그 뒤는 화면 말만(아래 규칙).
//   손님 규칙(화면이 시킨 것만):
//     W1 칸 글에 "[E]를 누르면 마실" · 목표 없음 → E 를 누른다
//     W2 칸 목표가 있으면 그 쪽으로 걷는다(64 px/초 = MOVE_SPEED · 순간이동을 걸음 몫으로 쪼갬 · 막히면 ±30° 씩 꺾음) · 닿고 "[E] 키로" 글이면 E 를 누르고 있는다
//     W3 "가방의 X를 드십시오 … [I] 키로 열고" → I 로 가방을 열고 먹을 것 줄의 X 를 누른다
//     W4 "조금 걸어 보십시오" · "물가를 찾으십시오" → 한 쪽으로 걷는다(막히면 45° 씩) · "땅 밖으로 <방위>으로" → 그 방위로
//     W5 "게시판 … [Shift G]" → 한 번 연다(판 글을 적는다)
//   잰 것: 첫 물(갈증이 오른 순간 · 서버 게이지)까지 초 · 첫 먹기(허기가 오른 순간)까지 분 · 칸 글이 바뀐 때마다 한 줄 · 그림.
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CPORT = 3010, ZPORT = 3020, DAY = C.WORLD.dayLengthMs, D = 320;
const HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const BASE = '/tmp/t2138-base320sh.db';
const procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env, outdir) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const log = fs.createWriteStream(path.join(outdir, path.basename(file) + '.log')); p.stdout.pipe(log); p.stderr.pipe(log); procs.push(p); return p; }
const SUNSET = C.WORLD.dayPhaseRatio;
const get = (u) => new Promise((res) => { require('http').get(`http://localhost:${ZPORT}${u}`, (r) => { let s = ''; r.on('data', (b) => { s += b; }); r.on('end', () => { try { res(JSON.parse(s)); } catch (e) { res(null); } }); }).on('error', () => res(null)); });

async function main() {
  const PH = arg('--phase', 'day'), OUTDIR = arg('--outdir', `/tmp/t2163-${PH}`), CAP = +arg('--cap', '20') * 60000;
  const GUESTS = arg('--guests', '농촌22:thirst').split(',').map((s) => { const [n, k] = s.split(':'); return { vname: n, kind: k }; });
  fs.mkdirSync(OUTDIR, { recursive: true });
  const VIL = JSON.parse(fs.readFileSync(path.join(__dirname, 'villages.json'), 'utf8'));
  const refV = VIL.find((v) => v.name === GUESTS[0].vname);
  const refX = HZ.worldOffsetX + refV.cx * 32 + 16;
  const now0 = Date.now(), want = PH === 'night' ? SUNSET + 0.06 : 0.22;   // 부팅 몫(실제 약 2분 = 현지 0.06)을 더하면 들어올 때 낮 0.28 · 밤 해 진 뒤 0.12
  const cur = C.localPhase(refX, now0); const shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` -r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`).trim() };
  const ZDB = `/tmp/t2163-zone-${PH}.db`, CDB = `/tmp/t2163-central-${PH}.db`;
  for (const f of [ZDB, CDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  fs.copyFileSync(BASE, ZDB);
  const out = { phase: PH, shift, epoch, guests: [] };
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN), OUTDIR);
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, PIN), OUTDIR);
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const lp = () => C.localPhase(refX, Date.now() + shift);
  out.bootPhase = +lp().toFixed(4);
  const SH = await get('/shelterdbg');
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const runs = GUESTS.map((G, gi) => guest(browser, G, gi, VIL, SH, OUTDIR, CAP, lp).then((r) => { out.guests[gi] = r; fs.writeFileSync(path.join(OUTDIR, 'run.json'), JSON.stringify(out, null, 1)); }));
  await Promise.all(runs);
  fs.writeFileSync(path.join(OUTDIR, 'run.json'), JSON.stringify(out, null, 1));
  console.log('@@done', JSON.stringify(out.guests.map((g) => ({ v: g.vname, k: g.kind, first: g.firstSec, err: g.err || null }))));
  await browser.close(); process.exit(0);
}

async function guest(browser, G, gi, VIL, SH, OUTDIR, CAP, lp) {
  const R = { vname: G.vname, kind: G.kind, steps: [], acts: [], shots: [], gauges: [], errs: [] };
  const V = VIL.find((v) => v.name === G.vname);
  const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  pg.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 160)));
  await sleep(gi * 4000);
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500); await pg.fill('#name', `t2163${G.kind[0]}${gi}`);
  for (let k = 0; k < 20; k++) { const ok = await pg.evaluate((v) => { if (typeof onbSelect !== 'function') return false; onbSelect(v); return onbStartVid === v; }, V.id).catch(() => false); if (ok) break; await sleep(500); }
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) { R.err = '입장 실패'; return R; }
  await pg.evaluate(() => {
    window.__N = [];
    const o = showNotice; showNotice = function (t, ms, k) { try { window.__N.push(String(t)); } catch (e) {} return o.apply(this, arguments); };
    window.__me = () => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; return { x: myAbsPredicted.x, y: myAbsPredicted.y, off }; };
  });
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  // 쉼터 문 앞(서버 `shelterOf` — 깨어나는 그 자리)으로 옮기고 몸 값을 세운다(틀)
  const row = (SH && SH.rows || []).find((r) => r.vid === V.id);
  const sh = row && row.shelter;
  if (!sh) { R.err = '쉼터 없음'; return R; }
  await sleep(3000);
  await say({ type: 'teleport_debug', x: sh.x, y: sh.y }); await sleep(1500);
  const body = G.kind === 'thirst' ? { thirst: 13, hunger: 50 } : { thirst: 80, hunger: 20 };
  await say(Object.assign({ type: '__e2e_body', quiet: true }, body)); await sleep(1500);
  R.inv0 = await pg.evaluate(() => { const o = {}; for (const [k, v] of Object.entries(inventory || {})) if (v) o[k] = v; return o; });
  R.phase0 = +lp().toFixed(4);
  const tag = `${G.kind}-${G.vname}`;
  const look = () => pg.evaluate(() => {
    let plan = null; try { plan = onbNextPlan(onbNextInputs()); } catch (e) {}
    const g = window.__getGauges ? window.__getGauges() : {};
    const N = window.__N.splice(0);
    const mo = document.getElementById('moodles');
    return { sky: gameTimeString(), dark: +darknessLevel().toFixed(2), thirst: g.thirst, hunger: g.hunger, me: window.__me(), notices: N,
      moods: mo ? (mo.innerText || '').replace(/\s+/g, ' ').trim() : '',
      plan: plan ? { stage: plan.stage, item: plan.item, target: plan.target || null, guide: (plan.guide || []).map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') } : null,
      shown: (() => { const e = document.getElementById('onbNext'); return e && !e.classList.contains('hidden') ? (e.innerText || '').trim() : null; })(),
      inv: (() => { const o = {}; for (const [k, v] of Object.entries(inventory || {})) if (v) o[k] = Math.floor(v); return o; })() };
  });
  const snap = async (why) => { const fn = `${tag}-${why}.png`; await pg.screenshot({ path: path.join(OUTDIR, fn) }); R.shots.push(fn); };
  const walkTo = async (x, y, dtSec) => {
    const me = await pg.evaluate(() => window.__me()); const d = Math.hypot(x - me.x, y - me.y); if (d < 8) return 0;
    const go = Math.min(d, 64 * dtSec), a0 = Math.atan2(y - me.y, x - me.x);
    for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
      const a = a0 + da * Math.PI / 180, nx = me.x + Math.cos(a) * go, ny = me.y + Math.sin(a) * go;
      await say({ type: 'teleport_debug', x: nx - me.off.x, y: ny - me.off.y }); await sleep(350);
      const m2 = await pg.evaluate(() => window.__me());
      if (Math.hypot(m2.x - me.x, m2.y - me.y) > 4) { if (da) R.detours = (R.detours || 0) + 1; return Math.hypot(x - m2.x, y - m2.y); }
    }
    R.stuck = (R.stuck || 0) + 1; return d;
  };
  const L0 = await look();
  R.start = { sky: L0.sky, thirst: L0.thirst, hunger: L0.hunger, moods: L0.moods, plan: L0.plan, me: L0.me };
  await snap('0-시작');
  const t0 = Date.now(); let last = null, lastAct = 0, wander = 0, boardSeen = false;
  const base = G.kind === 'thirst' ? L0.thirst : L0.hunger;
  let prev = base;
  while (Date.now() - t0 < CAP) {
    const L = await look();
    const sec = Math.round((Date.now() - t0) / 1000);
    const v = G.kind === 'thirst' ? L.thirst : L.hunger;
    if (sec % 30 < 2) R.gauges.push({ sec, sky: L.sky, thirst: L.thirst, hunger: L.hunger });
    if (typeof v === 'number' && typeof prev === 'number' && v > prev + 2) {   // 오름 = 마심 · 먹음(서버 게이지)
      R.firstSec = sec; R.firstSky = L.sky; R.firstAt = { x: Math.round(L.me.x), y: Math.round(L.me.y) }; R.after = { thirst: L.thirst, hunger: L.hunger, notices: L.notices };
      await snap('2-처음'); break;
    }
    prev = v;
    for (const n of L.notices) R.steps.push({ sec, sky: L.sky, src: '알림', text: n });
    const key = L.plan ? `${L.plan.item}|${L.plan.guide.replace(/[0-9]+걸음/g, '#걸음')}` : '(칸 없음)';
    if (key !== last) { last = key; R.steps.push({ sec, sky: L.sky, src: '칸', item: L.plan && L.plan.item, guide: L.plan && L.plan.guide, shown: L.shown, thirst: L.thirst, hunger: L.hunger, moods: L.moods }); if (R.steps.filter((s) => s.src === '칸').length <= 3) await snap(`1-칸${R.steps.filter((s) => s.src === '칸').length}`); }
    const now = Date.now();
    if (now - lastAct > 2500 && L.plan) {
      lastAct = now; const P = L.plan, acts = [];
      if (/\[E\]를 누르면 마실/.test(P.guide) && !P.target) { await pg.keyboard.press('e'); await sleep(600); acts.push('W1 E(마시기)'); }
      else if (/가방의 (.+?)[을를] 드십시오/.test(P.guide) && /\[I\] 키로 열고/.test(P.guide)) {
        const nm = P.guide.match(/가방의 (.+?)[을를] 드십시오/)[1];
        await pg.keyboard.press('i'); await sleep(1000);
        const r = await pg.evaluate((nm) => { const row = document.getElementById('invFoodRow'); if (!row) return { ok: false, why: '줄 없음' }; const sp = [...row.querySelectorAll('span')].find((s) => (s.innerText || '').indexOf(nm) >= 0); if (!sp) return { ok: false, why: '이름 없음', txt: (row.innerText || '').slice(0, 120) }; sp.click(); return { ok: true }; }, nm).catch((e) => ({ err: String(e).slice(0, 100) }));
        await sleep(800); await snap('가방'); await pg.keyboard.press('i'); acts.push(`W3 가방 ${nm} ${JSON.stringify(r)}`);
      }
      else if (/\[Shift G\]/.test(P.guide) && !boardSeen) { boardSeen = true; await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(1500); R.board = await pg.evaluate(() => { const e = document.getElementById('boardPane'); return e && !e.classList.contains('hidden') ? (e.innerText || '').trim().slice(0, 500) : null; }); await pg.keyboard.press('Escape'); acts.push('W5 게시판'); }
      else if (P.target) {
        const rem = await walkTo(P.target.x, P.target.y, 2.5); acts.push(`W2 걸음(${P.item} · 남은 ${Math.round(rem)})`);
        if (rem < 44 && /\[E\] 키로/.test(P.guide)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('W2 E 누름'); }
      }
      else if (/땅 밖으로 (.+?)으로 조금 걸어/.test(P.guide)) {
        const dw = P.guide.match(/땅 밖으로 (.+?)으로 조금 걸어/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; if (!W) return null; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw).catch(() => null);
        const a = ang == null ? 0 : ang; await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); acts.push(`W4 땅 밖 ${dw}`);
      }
      else if (/조금 걸어 보십시오|물가를 찾으십시오/.test(P.guide)) {
        const a = wander * Math.PI / 4; const rem = await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); if (rem > 280) wander = (wander + 1) % 8; acts.push(`W4 걷기 ${wander * 45}°`);
      }
      if (acts.length) R.acts.push({ sec, acts });
    }
    await sleep(800);
  }
  if (R.firstSec == null) { await snap('2-못함'); R.end = await look().catch(() => null); }
  R.steps = R.steps.slice(0, 60); R.acts = R.acts.slice(0, 80);
  return R;
}
main().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
