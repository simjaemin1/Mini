#!/usr/bin/env node
// (@regress 없음 — T2167 브라우저 판틀 · 제품 글자 0) 아무것도 모르는 새 손님이 「지금 할 일」 칸 맨 위 글만 따라 첫 30분(실제 시계)을 산다 — 네 손님이 한 세계에서 함께.
//   세계 = T2138 쉼터 백필 세계(`/tmp/t2138-base320sh.db` · 날 320) · 하루 24분(VILLAGE_DAY_MS=1440000 · T1517_WAR_SNAP=0) · lib-epoch-pin 으로 시각을 민다(T2163 guest.js 그대로).
//   틀이 하는 것 = 시작 마을 고르기 · 입장뿐(몸 값 · 자리 안 건드림). 쓰러지면 갈래 창 첫 단추(사람이 누르는 그대로)만.
//   손님 규칙(칸 맨 위 글이 시키는 것만):
//     단추가 보이면 누른다 · "[E]를 누르면 마실"(목표 없음) → E · "가방의 X를 드십시오" → I 가방 먹을 것 줄의 X
//     "제작 창에서 X를 만드십시오 … [K]" → K 제작 창 X 의 「제작」 · "X를 손에 들어야 … [I]" → I 가방 도구 줄 X · "[J] 키를 누르면 모닥불" → J
//     "[Shift N] 키로 납품" → 목표(마을)에 닿았으면 Shift+N(20초에 한 번) · "[Shift G] 키로 봅니다" → 5분에 한 번 열어 판 글을 적는다
//     "[C] 키로 땅을 걸고" → C(30초에 한 번) · 목표가 있으면 그 쪽으로 64 px/초 · 닿고 "[E] 키로"면 E 를 누르고 있는다 · 목표 없이 "[E] 키로"면 E
//     "땅 밖으로 <방위>으로" → 그 쪽 · "조금 걸어 보십시오" · "물가를 찾으십시오" · "둘레에 … 없습니다" · 칸 빔 → 그 자리에서 60초 기다리고(적음) 그 뒤 글이 걸으라면 걷는다
//   적는 것: 이정표(첫 물 · 첫 먹기 · 내 모닥불 · 첫 불 곁 · 첫 줍기 · 가입 권유 봄 · 가입 · 첫 부탁 봄 · 첫 부탁 채움 · 집터) 초 · 칸 글 구간(멈춘 자리) · 끝 몸 값 · 쓰러짐.
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CPORT = 3010, ZPORT = 3020, DAY = C.WORLD.dayLengthMs, D = +arg('--day', '320');   // [T2173 덧] 뜬 세계의 날
const HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const BASE = arg('--base', '/tmp/t2138-base320sh.db');   // [T2173 덧] 부탁 있는 뜬 세계는 --base 로
const procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env, outdir) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const log = fs.createWriteStream(path.join(outdir, path.basename(file) + '.log')); p.stdout.pipe(log); p.stderr.pipe(log); procs.push(p); return p; }
const SUNSET = C.WORLD.dayPhaseRatio;

async function main() {
  const PH = arg('--phase', 'day'), OUTDIR = arg('--outdir', `/tmp/t2173-${PH}`), CAP = +arg('--cap', '30') * 60000;
  const GUESTS = arg('--guests', '농촌22').split(',');
  fs.mkdirSync(OUTDIR, { recursive: true });
  const VIL = JSON.parse(fs.readFileSync(path.join(__dirname, 'villages.json'), 'utf8'));
  const refV = VIL.find((v) => v.name === GUESTS[0]);
  const refX = HZ.worldOffsetX + refV.cx * 32 + 16;
  const now0 = Date.now(), want = PH === 'night' ? SUNSET + 0.06 : 0.22;
  const cur = C.localPhase(refX, now0); const shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` -r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`).trim() };
  const ZDB = `/tmp/t2173-zone-${PH}.db`, CDB = `/tmp/t2173-central-${PH}.db`;
  for (const f of [ZDB, CDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  fs.copyFileSync(BASE, ZDB);
  const out = { phase: PH, shift, epoch, guests: [] };
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN), OUTDIR);
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, PIN), OUTDIR);
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const lp = () => C.localPhase(refX, Date.now() + shift);
  out.bootPhase = +lp().toFixed(4);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  await Promise.all(GUESTS.map((vn, gi) => guest(browser, vn, gi, VIL, OUTDIR, CAP, PH).then((r) => { out.guests[gi] = r; fs.writeFileSync(path.join(OUTDIR, 'run.json'), JSON.stringify(out, null, 1)); })
    .catch((e) => { out.guests[gi] = { vname: vn, err: String(e && e.stack).slice(0, 400) }; })));
  fs.writeFileSync(path.join(OUTDIR, 'run.json'), JSON.stringify(out, null, 1));
  console.log('@@done', JSON.stringify(out.guests.map((g) => ({ v: g.vname, ms: g.ms, downs: g.downs, err: g.err || null }))));
  await browser.close(); process.exit(0);
}

async function guest(browser, vname, gi, VIL, OUTDIR, CAP, PH) {
  const R = { vname, ms: {}, segs: [], acts: [], shots: [], gauges: [], errs: [], downs: 0, notices: [] };
  const V = VIL.find((v) => v.name === vname);
  const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  pg.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 160)));
  await sleep(gi * 5000);
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500); await pg.fill('#name', `t2173${PH[0]}${gi}`);
  for (let k = 0; k < 20; k++) { const ok = await pg.evaluate((v) => { if (typeof onbSelect !== 'function') return false; onbSelect(v); return onbStartVid === v; }, V.id).catch(() => false); if (ok) break; await sleep(500); }
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) { R.err = '입장 실패'; return R; }
  await pg.evaluate(() => {
    window.__N = [];
    const o = showNotice; showNotice = function (t) { try { window.__N.push(String(t)); } catch (e) {} return o.apply(this, arguments); };
    window.__me = () => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; return { x: myAbsPredicted.x, y: myAbsPredicted.y, off }; };
  });
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  const tag = `${PH}-${vname}`;
  const look = () => pg.evaluate(() => {
    let plan = null; try { plan = onbNextPlan(onbNextInputs()); } catch (e) {}
    const g = window.__getGauges ? window.__getGauges() : {};
    const N = window.__N.splice(0);
    const c = conns.get(primaryZoneId);
    const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 };
    const me = window.__me();
    const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
    let myFire = false, nearFire = false, claim = false;
    if (c && c.buildings) for (const b of c.buildings.values()) { if (!b) continue; const isF = /campfire|hearth|bonfire|fire/.test(b.type); if (!isF) continue;
      if (b.type === 'campfire' && (((b.data && b.data.owner) || b.ownerId) === who)) myFire = true;
      const lit = !(b.data && b.data.fire && b.data.fire.lit === false); if (lit && Math.hypot(off.x + b.x - me.x, off.y + b.y - me.y) < 110) nearFire = true; }
    if (c && c.claims) for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal') claim = true;
    const dp = document.getElementById('downPanel');
    const bt = document.getElementById('onbNextBtn');
    const inv = {}; for (const [k, v] of Object.entries(inventory || {})) if (v) inv[k] = Math.floor(v);
    const st = (typeof onbState !== 'undefined' && onbState) || {};
    return { sky: gameTimeString(), dark: +darknessLevel().toFixed(2), thirst: g.thirst, hunger: g.hunger, hp: (typeof myHp !== 'undefined') ? Math.round(myHp) : null,
      cold: (typeof myBody !== 'undefined' && myBody) ? myBody.cold : null, me, notices: N, inv, myFire, nearFire, claim,
      join: (typeof onbJoin !== 'undefined' && onbJoin) ? { member: !!onbJoin.member, offer: onbJoin.offer != null } : null,
      quest: !!(onbGreetGot && onbGreetGot.quest), firstDone: !!st.firstDone, contrib: st.contrib | 0,
      plan: plan ? { stage: plan.stage, item: plan.item, target: plan.target || null, btn: plan.btn || null, guide: (plan.guide || []).map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') } : null,
      btn: bt && !bt.classList.contains('hidden') ? bt.textContent.trim() : null,
      down: !!(dp && !dp.classList.contains('hidden')),
      moods: (() => { const mo = document.getElementById('moodles'); return mo ? (mo.innerText || '').replace(/\s+/g, ' ').trim() : ''; })() };
  });
  const snap = async (why) => { if (R.shots.length >= 14) return; const fn = `${tag}-${why}.png`; await pg.screenshot({ path: path.join(OUTDIR, fn) }); R.shots.push(fn); };
  const walkTo = async (x, y, dtSec) => {
    const me = await pg.evaluate(() => window.__me()); const d = Math.hypot(x - me.x, y - me.y); if (d < 8) return 0;
    const a0 = Math.atan2(y - me.y, x - me.x);
    //   한 몫 = 64 px/초 × dt · 아홉 쪽이 다 물이면 한 번만 몫을 288 px(T2135 · T2158 판틀의 4.5초 몫)까지 늘려 좁은 물을 건넌다(`hops` 로 셈 — 사람이 다리 · 여울을 찾아 도는 몫 대신)
    for (const go of [Math.min(d, 64 * dtSec), Math.min(d, 288)]) {
      for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
        const a = a0 + da * Math.PI / 180, nx = me.x + Math.cos(a) * go, ny = me.y + Math.sin(a) * go;
        await say({ type: 'teleport_debug', x: nx - me.off.x, y: ny - me.off.y }); await sleep(350);
        const m2 = await pg.evaluate(() => window.__me());
        if (Math.hypot(m2.x - me.x, m2.y - me.y) > 4) { if (da) R.detours = (R.detours || 0) + 1; if (go > 64 * dtSec + 1) R.hops = (R.hops || 0) + 1; return Math.hypot(x - m2.x, y - m2.y); }
      }
    }
    R.stuck = (R.stuck || 0) + 1; return d;
  };
  // ── [T2173 그림] 칸 글 세 장 — ① 몸 멀쩡 · 가방 빔 "쉬어 가기" 아래 덤불 줄(실제 그대로) ② 추위 2단계 · 쉼터 안 ③ 추위 2단계 · 타는 모닥불 쪽(②③ 은 몸 단계만 손으로 2 — `onbBodyNeed` 를 갈아 끼움 · 칸 글은 제품 함수 그대로)
  const box = () => pg.evaluate(() => { const p = onbNextPlan(onbNextInputs()); return p ? p.item + ' | ' + p.guide.map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') : null; });
  for (let k = 0; k < 60; k++) {   // 칸 목표(마을)로 걸어 들어가 촌장 인사를 받는다 — 덤불 줄이 서면 멈춤
    const b = await box(); if (b && /가방에 먹을 것이 없습니다/.test(b)) break;
    const t = await pg.evaluate(() => { const p = onbNextPlan(onbNextInputs()); return p && p.target ? p.target : null; });
    if (t) await walkTo(t.x, t.y, 2.5); else await sleep(1000);
  }
  await sleep(1500); R.box1 = await box(); await snap('1-쉬어가기-덤불줄');
  await pg.evaluate(() => { window.__realBN = onbBodyNeed; onbBodyNeed = () => ({ thirst: 0, hunger: 0, cold: 2 }); });
  await sleep(1500); R.box2 = await box(); await snap('2-추위-쉼터안');
  await say({ type: '__e2e_give', items: { wood: 6 } }); await sleep(800);
  await pg.keyboard.press('j'); await sleep(2500);
  const me0 = await pg.evaluate(() => window.__me());
  for (let k = 0; k < 6; k++) await walkTo(me0.x + 14 * 32, me0.y + 2 * 32, 2.5);
  await sleep(1500); R.box3 = await box(); await snap('3-추위-모닥불쪽');
  return R;
}

main().catch((e) => { console.error(e); process.exit(1); });
