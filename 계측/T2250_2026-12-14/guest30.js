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
  const PH = arg('--phase', 'day'), OUTDIR = arg('--outdir', `/tmp/t2236-${PH}`), CAP = +arg('--cap', '30') * 60000;
  const GUESTS = arg('--guests', '농촌22').split(',');
  fs.mkdirSync(OUTDIR, { recursive: true });
  const VIL = JSON.parse(fs.readFileSync(path.join(__dirname, 'villages.json'), 'utf8'));
  const refV = VIL.find((v) => v.name === GUESTS[0].split('@')[0]);
  const refX = HZ.worldOffsetX + refV.cx * 32 + 16;
  const now0 = Date.now(), want = PH === 'night' ? SUNSET + 0.06 : 0.22;
  const cur = C.localPhase(refX, now0); const shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` -r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`).trim() };
  const ZDB = `/tmp/t2202-zone-${PH}.db`, CDB = `/tmp/t2202-central-${PH}.db`;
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
  const PLACE = (vname.split('@')[1] || null); vname = vname.split('@')[0];   // [T2188 덧] '어촌1@숲' = 들어온 뒤 그 마을 둘레 숲 · 들 자리로 옮겨 5분 서성임
  const R = { vname, place: PLACE, ms: {}, segs: [], acts: [], shots: [], gauges: [], errs: [], downs: 0, notices: [] };
  const V = VIL.find((v) => v.name === vname);
  const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  pg.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 160)));
  pg.on('dialog', (d) => { (R.dialogs = R.dialogs || []).push(String(d.message()).slice(0, 80)); d.accept().catch(() => {}); });   // [T2195] 사람은 확인을 누른다(길 비켜 가게 = 기본) — Playwright 기본은 닫기(= 취소)
  await sleep(gi * 5000);
  //   [T2208] 판틀 안에서만 — 클라 물가 밀기를 끈 판(`--wet off` = 공용 정본 water-e.js 를 빈 글로 받아 `onbNearRes` 밀기가 안 섬 · 서버는 제 파일을 읽어 그대로)
  if (arg('--wet', 'on') === 'off') await pg.route('**/water-e.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* T2208 rig: push-back off */' }));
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
  const tag = `${PH}-${vname}${PLACE ? '-' + PLACE : ''}`;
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
    let site = null, hut = false;   // [T2202] 내 움집터(단계 · 간이) · 다 지은 움집
    if (c && c.buildings) for (const b of c.buildings.values()) { if (!b || (((b.data && b.data.owner) || b.ownerId) !== who)) continue; if (b.type === 'hut_site') site = { stage: (b.data && b.data.stage) | 0, small: !!(b.data && b.data.small) }; if (b.type === 'hut') hut = true; }
    const dp = document.getElementById('downPanel');
    const bt = document.getElementById('onbNextBtn');
    const inv = {}; for (const [k, v] of Object.entries(inventory || {})) if (v) inv[k] = Math.floor(v);
    const st = (typeof onbState !== 'undefined' && onbState) || {};
    // [T2188 덧] 집터 미리보기 — 그리는 조건(lotPreviewWant) · 받은 판(lotPreview · 발밑 칸과 같을 때만 그림) · 둘레 나무 수(숲 · 들 가름)
    let lot = null; try { const want = lotPreviewWant(); const k = Math.floor(me.x / 32) + ',' + Math.floor(me.y / 32); const Lp = (typeof lotPreview !== 'undefined') ? lotPreview : null;
      let trees = 0; if (c && c.resources) for (const r of c.resources.values()) if (r && /tree/.test(r.type || '') && Math.hypot(off.x + r.x - me.x, off.y + r.y - me.y) < 128) trees++;
      lot = { want, shown: !!(want && Lp && Lp.key === k), red: (want && Lp && Lp.key === k) ? (Lp.cells || []).length : 0, gate: !!(want && Lp && Lp.key === k && Lp.gate), trees }; } catch (e) { lot = { err: String(e).slice(0, 80) }; }
    const carry = (typeof myCarry !== 'undefined' && myCarry) ? { kg: +(+myCarry.kg || 0).toFixed(1), cap: myCarry.cap, over: !!myCarry.over, mv: myCarry.moveMult != null ? +(+myCarry.moveMult).toFixed(2) : null } : null;   // [T2195 덧] 짐
    return { lot, carry, sky: gameTimeString(), dark: +darknessLevel().toFixed(2), thirst: g.thirst, hunger: g.hunger, hp: (typeof myHp !== 'undefined') ? Math.round(myHp) : null,
      cold: (typeof myBody !== 'undefined' && myBody) ? myBody.cold : null, me, notices: N, inv, myFire, nearFire, claim, site, hut,
      join: (typeof onbJoin !== 'undefined' && onbJoin) ? { member: !!onbJoin.member, offer: onbJoin.offer != null } : null,
      quest: !!(onbGreetGot && onbGreetGot.quest), firstDone: !!st.firstDone, contrib: st.contrib | 0,
      plan: plan ? { claimStep: !!plan.claimStep, stage: plan.stage, item: plan.item, target: plan.target || null, btn: plan.btn || null, guide: (plan.guide || []).map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') } : null,
      btn: bt && !bt.classList.contains('hidden') ? bt.textContent.trim() : null,
      down: !!(dp && !dp.classList.contains('hidden')),
      // [T2229] 짐 줄(화면 글 그대로) · 내 집터 한가운데(절대) · 내 집터 바닥 짐
      carryT: (() => { const e = document.getElementById('onbNextCarry'); return e && !e.classList.contains('hidden') ? (e.textContent || '').trim() : ''; })(),
      myLot: (() => { if (!c || !c.claims) return null; for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal') { const gi = []; if (c.groundItems) for (const g of c.groundItems.values()) if (g && g.item && g.x >= cl.x && g.x < cl.x + cl.w && g.y >= cl.y && g.y < cl.y + cl.h) gi.push({ id: g.id, k: g.item, n: g.count | 0 }); return { cx: off.x + cl.x + cl.w / 2, cy: off.y + cl.y + cl.h / 2, gi }; } return null; })(),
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
  const t0 = Date.now(); const S = () => Math.round((Date.now() - t0) / 1000);
  const mark = (k) => { if (R.ms[k] == null) R.ms[k] = S(); };
  let P0 = null;
  if (PLACE) {   // [T2188 덧] 마을 가운데에서 1,700 ~ 3,200 px(영토 밖) 떨어진 숲(둘레 128 px 나무 ≥ 5) · 들(둘레 160 px 자원 0) 칸을 받은 자원 줄에서 고름
    await sleep(4000);
    const sp = await pg.evaluate(([pl, vx, vy]) => { const c = conns.get(primaryZoneId); const off = { x: c.meta.worldOffsetX || 0, y: c.meta.worldOffsetY || 0 }; const R = [...c.resources.values()].filter(Boolean);
      const cx = off.x + vx * 32 + 16, cy = off.y + vy * 32 + 16; let best = null;
      for (let k = 0; k < 4000; k++) { const a = Math.random() * Math.PI * 2, d = 1700 + Math.random() * 1500, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        if (typeof isWaterAtAbs === 'function' && isWaterAtAbs(x, y)) continue;
        let t = 0, any = 0; for (const r of R) { const dd = Math.hypot(off.x + r.x - x, off.y + r.y - y); if (dd < 160) any++; if (dd < 128 && /tree/.test(r.type || '')) t++; }
        if (pl === '숲' ? t >= 5 : any === 0) { best = { x, y, t, any }; break; } }
      return best; }, [PLACE, V.cx, V.cy]).catch((e) => ({ err: String(e) }));
    R.placeAt = sp;
    if (sp && sp.x) { const off = (await pg.evaluate(() => window.__me())).off; await say({ type: 'teleport_debug', x: sp.x - off.x, y: sp.y - off.y }); await sleep(1500); P0 = await pg.evaluate(() => window.__me()); }
  }
  let L = await look();
  R.start = { sky: L.sky, thirst: L.thirst, hunger: L.hunger, hp: L.hp, cold: L.cold, plan: L.plan };
  await snap('0-들어옴');
  let lastWalk = 0, lastZero = 0, lastMv = 0, seg = null, lastAct = 0, wander = 0, waitFrom = 0, waitKey = null, lastN = 0, lastG = -1e9, lastC = 0, lastB = 0, downT = 0, downSt = 0;
  let prevT = L.thirst, prevH = L.hunger, prevInvN = Object.values(L.inv).reduce((a, b) => a + b, 0);
  const closeSeg = (L) => { if (seg) { seg.end = S(); seg.dur = seg.end - seg.start; seg.endBody = { hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold, sky: L.sky }; R.segs.push(seg); } };
  const AFTER = +arg('--after', '0') * 60000;   // [T2202] 집터를 잡은 뒤 이만큼 더 돌고 그침(0 = 끝까지 CAP)
  while (Date.now() - t0 < CAP && !(AFTER > 0 && R.ms['집터'] != null && Date.now() - t0 > R.ms['집터'] * 1000 + AFTER)) {
    L = await look();
    const sec = S();
    if (sec % 60 < 2) R.gauges.push({ sec, sky: L.sky, hp: L.hp, thirst: L.thirst, hunger: L.hunger, cold: L.cold });
    for (const n of L.notices) if (R.notices.length < 300) R.notices.push([sec, n]);
    //   [T2208] 물가 E 셈 — 글 300 상한과 따로 끝까지 센다(갈대 벰 · 바닥 글 · 넘김 글 · 그 밖 캠)
    R.e2208 = R.e2208 || { reed: 0, dry: 0, moveOn: 0, gather: 0, reedSecs: [] };
    for (const n of L.notices) { const t = String(n); if (/갈대 군락에서/.test(t)) { R.e2208.reed++; if (R.e2208.reedSecs.length < 400) R.e2208.reedSecs.push(sec); } if (/다 훑었습니다/.test(t)) R.e2208.dry++; if (/곁의 것을 캡니다/.test(t)) R.e2208.moveOn++; if (/풀/.test(t) && /주웠|얻었|모았|베었/.test(t)) { if (/갈대 군락에서/.test(t)) R.e2208.fibReed = (R.e2208.fibReed | 0) + 1; else { R.e2208.fibOther = (R.e2208.fibOther | 0) + 1; if ((R.e2208.fibOtherTxt || []).length < 3) (R.e2208.fibOtherTxt = R.e2208.fibOtherTxt || []).push(t.slice(0, 40)); } } if (/주웠|얻었|땄습|캤습|베었|모았/.test(t) && !/갈대 군락에서/.test(t)) R.e2208.gather++; }
    if (L.carry && L.carry.over && R.ms['짐 넘침'] == null) { mark('짐 넘침'); R.overAt = { sec, carry: L.carry, inv: L.inv, plan: L.plan, moods: L.moods }; await snap('짐넘침'); }   // [T2195 덧]
    if (L.carry) { const c = (R.carryMax = R.carryMax || { kg: 0 }); if (L.carry.kg > c.kg) R.carryMax = Object.assign({ sec }, L.carry); }
    //   [T2219] 짐 표본 — 10초마다(짐 kg · 걸음 배율 · 그때 칸 걸음 · 가방) + 그 사이 받은 알림 글(짐이 어디서 왔나 · 줍기 · 삯 · 만듦)
    R.w = R.w || []; R.wN = R.wN || [];
    for (const n of L.notices) R.wN.push(String(n).slice(0, 60));
    if (!R._wAt || sec - R._wAt >= 10) { R._wAt = sec; R.w.push({ sec, ct: (L.carryT || '').slice(0, 90), lotGi: L.myLot ? L.myLot.gi.reduce((a, g) => (a[g.k] = (a[g.k] || 0) + g.n, a), {}) : null, kg: L.carry ? L.carry.kg : null, mv: L.carry ? L.carry.mv : null, item: L.plan ? L.plan.item : null, inv: L.inv, n: R.wN.splice(0) }); }
    if (L.lot && (PLACE ? sec <= 300 : true)) { const vd = L.me ? Math.min(...VIL.map((v) => Math.hypot(HZ.worldOffsetX + v.cx * 32 + 16 - L.me.x, HZ.worldOffsetY + v.cy * 32 + 16 - L.me.y))) : 1e9;
      const pl = PLACE || (L.plan && L.plan.claimStep ? '터 걸음' : (L.plan && /마을로 들어가기/.test(L.plan.item || '') ? '들어가기 전' : (R.ms['집터'] != null ? '터 잡은 뒤' : '그 밖'))); const T = (R.lot = R.lot || {}); const t = (T[pl] = T[pl] || { n: 0, shown: 0, red: 0, gate: 0, cells: [] });
      t.n++; if (L.lot.shown) t.shown++; if (L.lot.red) { t.red++; t.cells.push(L.lot.red); } if (L.lot.gate) t.gate++; if (L.lot.err) T.err = L.lot.err; }
    if (PLACE && sec <= 300) { if (Date.now() - lastAct > 2500) { lastAct = Date.now(); const a = Math.random() * Math.PI * 2; const nx = L.me.x + Math.cos(a) * 64, ny = L.me.y + Math.sin(a) * 64;
        if (Math.hypot(nx - P0.x, ny - P0.y) < 300) await walkTo(nx, ny, 1); } await sleep(700); continue; }
    if (PLACE && sec > 300) break;
    if (typeof L.thirst === 'number' && typeof prevT === 'number' && L.thirst > prevT + 2) mark('물');
    if (typeof L.hunger === 'number' && typeof prevH === 'number' && L.hunger > prevH + 2) mark('먹기');
    prevT = L.thirst; prevH = L.hunger;
    const invN = Object.values(L.inv).reduce((a, b) => a + b, 0);
    if (invN > prevInvN && L.notices.some((n) => /주웠|얻었|땄습|캤습|베었|모았/.test(n))) mark('줍기');
    prevInvN = invN;
    if (L.myFire) mark('내 모닥불'); if (L.nearFire) mark('불 곁');
    if (L.join && L.join.offer) mark('가입 권유'); if (L.btn === '마을 가입') mark('가입 권유');
    if (L.join && L.join.member) mark('가입');
    if (L.quest || (L.plan && L.plan.stage === 'quest')) mark('부탁 봄');
    if (L.firstDone || L.contrib > 0) mark('부탁 채움');
    if (L.claim) mark('집터');
    if (L.site) { mark('움집터'); mark(`움집터 ${L.site.stage}${L.site.small ? ' 간이' : ''}`); }   // [T2202]
    if (L.hut) { mark('움집'); if (!R.hutShot) { R.hutShot = 1; await snap('움집'); } }
    // 칸 글 구간
    const key = L.plan ? `${L.plan.item}|${L.plan.guide.replace(/[0-9]+(\.[0-9]+)?/g, '#')}` : '(칸 없음)';
    if (!seg || seg.key !== key) { closeSeg(L); seg = { key, start: sec, sky: L.sky, item: L.plan ? L.plan.item : '(칸 없음)', guide: L.plan ? L.plan.guide : '', body: { hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold }, moods: L.moods, inv: L.inv, shot: null, me: L.me ? { x: Math.round(L.me.x - L.me.off.x), y: Math.round(L.me.y - L.me.off.y) } : null, tgt: L.plan && L.plan.target ? { x: Math.round(L.plan.target.x - L.me.off.x), y: Math.round(L.plan.target.y - L.me.off.y) } : null }; }   // [T2181] 구간 머리 자리(존 좌표) · 칸 목표 — 진단 표용
    if (seg && !seg.me2 && seg.tgt && L.me && Math.hypot(seg.tgt.x + L.me.off.x - L.me.x, seg.tgt.y + L.me.off.y - L.me.y) < 48) seg.me2 = { sec, x: Math.round(L.me.x - L.me.off.x), y: Math.round(L.me.y - L.me.off.y) };   // [T2181] 목표에 닿은 자리
    if (sec - seg.start >= 180 && !seg.shot) { seg.shot = `${tag}-멈춤${R.segs.length + 1}.png`; await snap(`멈춤${R.segs.length + 1}`); seg.atShot = { sky: L.sky, inv: L.inv, moods: L.moods }; }
    // 쓰러짐
    if (L.down) {
      if (downSt === 0) { downSt = 1; downT = Date.now(); R.downs++; R.acts.push({ sec, acts: [`쓰러짐 ${L.sky}`] }); await snap(`쓰러짐${R.downs}`); }
      else if (downSt === 1 && Date.now() - downT > 4000) { try { await pg.click('#downOptions button'); } catch (e) {} downSt = 2; }
      await sleep(1000); continue;
    } else downSt = 0;
    const now = Date.now();
    if (now - lastAct > 2500) {
      lastAct = now; const P = L.plan, acts = [];
      const there = !P || !P.target || Math.hypot(P.target.x - L.me.x, P.target.y - L.me.y) < 48;   // 목표에 닿음
      const idle = !P || /조금 걸어 보십시오|물가를 찾으십시오|둘레에 .*없습니다/.test(P.guide);
      if (idle && waitKey !== key) { waitKey = key; waitFrom = now; acts.push('60초 기다림 시작'); }
      if (!P) { /* 칸 없음 — 기다린다 */ }
      else if (idle && now - waitFrom < 60000) { /* 기다림 */ }
      else if (/(\S+(?: \S+)*?)으로 한두 걸음 옮기십시오/.test(P.guide) && now - lastMv > 5000) {   // [T2195] 막힌 집터 — 칸이 말한 쪽으로 두 칸
        lastMv = now; const dw = P.guide.match(/— (.+?)으로 한두 걸음/); const ang = dw ? await pg.evaluate((dw) => { try { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw[1]).catch(() => null) : null;
        const a = ang == null ? Math.random() * Math.PI * 2 : ang; await walkTo(L.me.x + Math.cos(a) * 64, L.me.y + Math.sin(a) * 64, 1); acts.push(`집터 옮김 ${dw ? dw[1] : '?'}`);
      }
      else if (/집터에 내려놓고 가십시오/.test(L.carryT || '') && L.myLot) {   // [T2229] 짐 줄이 내려놓으라 하면 — 집터로 가서 가방에서 바닥 칸으로 끌어 놓음(= drop_item 그 개수)
        const rem = await walkTo(L.myLot.cx, L.myLot.cy, 2.5);
        if (rem < 24) { const dr = await pg.evaluate(() => { try { const I = onbNextInputs(); return onbLotDrop(I, onbNextPlan(I)); } catch (e) { return null; } }).catch(() => null);
          if (dr) { for (const r of dr.list) { await say({ type: 'drop_item', item: r.k, amount: r.n }); await sleep(300); } (R.drops = R.drops || []).push({ sec, list: dr.list, kg: L.carry && L.carry.kg }); mark('집터에 내려놓음'); acts.push(`내려놓음 ${dr.list.map((r) => r.k + ' ' + r.n).join(' · ')}`); await snap('내려놓음'); } }
        else acts.push(`집터로 남은 ${Math.round(rem)}`);
      }
      else if (/집터에 둔 (.+?) (\d+)개를 가져오십시오/.test(L.carryT || '') && L.myLot) {   // [T2229] 집터에 둔 것을 가져오라 하면 — 집터로 가서 바닥 칸 → 가방(= pickup_item)
        const rem = await walkTo(L.myLot.cx, L.myLot.cy, 2.5);
        if (rem < 24) { const fe = await pg.evaluate(() => { try { const I = onbNextInputs(); return onbLotFetch(I, onbNextPlan(I)); } catch (e) { return null; } }).catch(() => null);
          const ids = fe ? L.myLot.gi.filter((g) => g.k === fe.k).map((g) => g.id) : [];
          if (ids.length) { await say({ type: 'pickup_item', giIds: ids.slice(0, 64) }); (R.fetches = R.fetches || []).push({ sec, k: fe.k, n: fe.n, piles: ids.length }); mark('집터 짐 가져옴'); acts.push(`가져옴 ${fe.k} ${fe.n}`); } }
        else acts.push(`집터로(가져오기) 남은 ${Math.round(rem)}`);
      }
      else if (/\[0\] 키로 손을 비우고/.test(P.guide) && now - lastZero > 8000) {   // [T2236] 칸이 손을 비우라 하면 [0]
        lastZero = now; await pg.keyboard.press('0'); mark('손 비움'); (R.zeros = R.zeros || []).push({ sec, item: P.item }); acts.push('0 손 비움');
      }
      else if (/[은는] ([^.]+?)으로 돌아 \d+걸음입니다/.test(P.guide) && now - lastWalk > 2000) {   // [T2250] 칸이 "○으로 돌아 n걸음" — 그 쪽으로(화살 없음 · 글이 말한 쪽)
        lastWalk = now; const dw = P.guide.match(/[은는] ([^.]+?)으로 돌아 \d+걸음입니다/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw).catch(() => null);
        if (ang != null) { await walkTo(L.me.x + Math.cos(ang) * 160, L.me.y + Math.sin(ang) * 160, 2.5); } R.bend = (R.bend || 0) + 1; acts.push(`돌아 ${dw}`);
      }
      else if (/물가를 따라 ([^.]+?)으로 걸어 보십시오/.test(P.guide) && now - lastWalk > 2000) {   // [T2250] 다 못 닿음 — 물가를 따라 그 쪽으로
        lastWalk = now; const dw = P.guide.match(/물가를 따라 ([^.]+?)으로 걸어 보십시오/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw).catch(() => null);
        if (ang != null) await walkTo(L.me.x + Math.cos(ang) * 300, L.me.y + Math.sin(ang) * 300, 2.5); R.shore = (R.shore || 0) + 1; acts.push(`물가 따라 ${dw}`);
      }
      else if (L.btn) { try { await pg.click('#onbNextBtn'); acts.push(`단추 ${L.btn}`); } catch (e) {} }
      else if (/\[E\]를 누르면 마실/.test(P.guide) && !P.target) { await pg.keyboard.press('e'); acts.push('E 마시기'); }
      else if (/가방의 (.+?)[을를] 드십시오/.test(P.guide)) {
        const nm = P.guide.match(/가방의 (.+?)[을를] 드십시오/)[1];
        await pg.keyboard.press('i'); await sleep(900);
        const r = await pg.evaluate((nm) => { const row = document.getElementById('invFoodRow'); const sp = row && [...row.querySelectorAll('span')].find((s) => (s.innerText || '').indexOf(nm) >= 0); if (!sp) return false; sp.click(); return true; }, nm).catch(() => false);
        await sleep(500); await pg.keyboard.press('i'); acts.push(`가방 ${nm} ${r}`);
      }
      else if (/제작 창에서 (.+?)[을를] 만드십시오/.test(P.guide) && /\[K\]/.test(P.guide)) {
        const nm = P.guide.match(/제작 창에서 (.+?)[을를] 만드십시오/)[1];
        await pg.keyboard.press('k'); await sleep(1100);
        const r = await pg.evaluate(async (nm) => { const vis = (e) => !!(e && e.offsetParent); const find = () => { const rows = [...document.querySelectorAll('button[data-craft]')].filter(vis).map((b) => ({ b, n: (((b.closest('.craft-recipe') || b).querySelector('.cr-name') || {}).innerText || (b.closest('tr,div,li') || b).innerText || '').trim() })); const q = rows.find((r) => r.n.startsWith(nm) && !r.b.disabled) || rows.find((r) => r.n.startsWith(nm)) || rows.find((r) => r.n.indexOf(nm) >= 0); return q ? q.b : null; };   // [T2202] 이름이 그 말로 시작하는 줄 먼저("도끼" ↔ "조잡한 돌도끼")
          let b = find(); if (!b) for (const c of [...document.querySelectorAll('[data-cat]')].filter(vis)) { c.click(); await new Promise((r) => setTimeout(r, 400)); b = find(); if (b) break; }
          if (!b) return false; b.click(); return true; }, nm).catch(() => false);
        await sleep(600); await pg.keyboard.press('k'); acts.push(`제작 ${nm} ${r}`);
      }
      else if (/(.+?)[을를] 손에 들어야/.test(P.guide) && /\[I\]/.test(P.guide)) {
        const nm = (P.item || '').replace(/ 손에 들기$/, '');
        await pg.keyboard.press('i'); await sleep(1000);
        const r = await pg.evaluate((nm) => { const vis = (e) => !!(e && e.offsetParent); const tr = [...document.querySelectorAll('tr[data-tool]')].find((t) => vis(t) && t.innerText.indexOf(nm) >= 0); if (!tr) return false; tr.click(); return true; }, nm).catch(() => false);
        await sleep(500); await pg.keyboard.press('i'); acts.push(`손에 들기 ${nm} ${r}`);
      }
      else if (/\[J\] 키를 누르면 모닥불/.test(P.guide)) { await pg.keyboard.press('j'); acts.push('J 모닥불'); }
      else if (/\[C\] 키로 땅을 걸고/.test(P.guide) && now - lastC > 30000) { lastC = now; await pg.keyboard.press('c'); acts.push('C 땅 걸기'); }
      else if (/\[Shift N\]/.test(P.guide) && there && now - lastN > 20000) { lastN = now; await pg.keyboard.down('Shift'); await pg.keyboard.press('n'); await pg.keyboard.up('Shift'); acts.push('Shift N 납품'); }
      else if (/\[Shift G\]/.test(P.guide) && there && now - lastG > 300000) {
        lastG = now; await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(1500);
        const bd = await pg.evaluate(() => { const e = document.getElementById('boardPane'); return e && !e.classList.contains('hidden') ? (e.innerText || '').trim().slice(0, 500) : null; }).catch(() => null);
        if (bd) { mark('게시판 엶'); (R.boards = R.boards || []).push([sec, bd]); } await pg.keyboard.press('Escape'); acts.push('Shift G 게시판');
      }
      else if (/건축 판 \[Shift B\] 에서 (.+?)[을를] 고르십시오/.test(P.guide) && there && now - lastB > 8000) {   // [T2202] 건축 판 열기 → 그 이름 단추 → 선 자리(목표가 있으면 목표)를 누름
        lastB = now; const nm = P.guide.match(/건축 판 \[Shift B\] 에서 (.+?)[을를] 고르십시오/)[1];
        await pg.keyboard.down('Shift'); await pg.keyboard.press('b'); await pg.keyboard.up('Shift'); await sleep(1000);
        const r = await pg.evaluate((nm) => { const b = [...document.querySelectorAll('#siteBuildList button')].find((x) => (x.textContent || '').trim() === nm); if (!b) return 'no-btn:' + [...document.querySelectorAll('#siteBuildList button')].map((x) => x.textContent.trim()).join('/'); b.click(); return 'ok'; }, nm).catch((e) => String(e).slice(0, 60));
        await sleep(600);
        let at = null; if (r === 'ok') at = await pg.evaluate((t) => { const me = window.__me(); const w = t || { x: me.x, y: me.y }; const s = window.__w2s(w.x, w.y); const cv = document.getElementById('canvas'); const rc = cv.getBoundingClientRect(); return { x: rc.left + s.px * rc.width / cvW(), y: rc.top + s.py * rc.height / cvH() }; }, P.target || null).catch(() => null);
        if (at) await pg.mouse.click(at.x, at.y);
        acts.push(`건축 판 ${nm} ${r}${at ? ' 누름' : ''}`);
      }
      else if (/움집터를 누르십시오/.test(P.guide) && !L.btn && there && now - lastB > 8000) {   // [T2202] 단추가 없으면 움집터를 누름
        lastB = now; const at = await pg.evaluate(() => { const c = conns.get(primaryZoneId); const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || myUsername; const off = { x: c.meta.worldOffsetX || 0, y: c.meta.worldOffsetY || 0 };
          for (const b of c.buildings.values()) if (b && b.type === 'hut_site' && (((b.data && b.data.owner) || b.ownerId) === who)) { const s = window.__w2s(off.x + b.x, off.y + b.y); const cv = document.getElementById('canvas'); const rc = cv.getBoundingClientRect(); return { x: rc.left + s.px * rc.width / cvW(), y: rc.top + s.py * rc.height / cvH() }; } return null; }).catch(() => null);
        if (at) await pg.mouse.click(at.x, at.y); acts.push(`움집터 누름 ${!!at}`);
      }
      else if (P.target) {
        const rem = await walkTo(P.target.x, P.target.y, 2.5); acts.push(`걸음 ${P.item} 남은 ${Math.round(rem)}`);
        if (rem < 44 && /\[E\] 키로/.test(P.guide)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('E 누름'); }
      }
      else if (/땅 밖으로 (.+?)으로 조금 걸어/.test(P.guide)) {
        const dw = P.guide.match(/땅 밖으로 (.+?)으로 조금 걸어/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw).catch(() => null);
        const a = ang == null ? 0 : ang; await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); acts.push(`땅 밖 ${dw}`);
      }
      else if (/조금 걸어 보십시오|물가를 찾으십시오/.test(P.guide)) {
        const a = wander * Math.PI / 4; const rem = await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); if (rem > 280) wander = (wander + 1) % 8; acts.push(`걷기 ${wander * 45}°`);
      }
      else if (/\[E\] 키로/.test(P.guide)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('E 누름(목표 없음)'); }
      if (acts.length && R.acts.length < 400) R.acts.push({ sec, acts });
    }
    await sleep(700);
  }
  closeSeg(L);
  R.walkStat = await pg.evaluate(() => { const w = window.__onbWalkStat; if (!w) return null; const a = w.ms.slice().sort((x, y) => x - y); return { runs: w.runs, med: a[Math.floor(a.length / 2)], max: a[a.length - 1], p95: a[Math.floor(a.length * 0.95)], nodesMax: Math.max(0, ...w.nodes) }; }).catch(() => null);   // [T2250] 걸음 돌리기 값
  R.end = { sky: L.sky, hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold, inv: L.inv, moods: L.moods, plan: L.plan };
  await snap('9-끝');
  return R;
}
main().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
