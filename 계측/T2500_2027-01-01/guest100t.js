#!/usr/bin/env node
// T2493 — guest99 글자 그대로 · 둘만 고침: ① [E] 는 칸이나 화면이 가리킨 것이 있을 때만(「나무는 걸어서 모두 n걸음 — 쪽으로 n걸음 옮기십시오 … 나무 곁에서 [E]」 앞에 서서 5초 걸음 쉼 사이에 [E] 를 눌러 곁의 자갈을 주웠다)
//   ② 「n걸음 옮기십시오」의 마지막 열두 걸음 안은 한 번에 그 걸음을 다 걷고, 걸은 만큼(n ÷ 2걸음 ÷ 짐 배수 초) 기다린다 — 앞 판틀은 짐 배수만큼 짧게 걷고 5초를 쉬어 15 → 9 → 5 → 3 → 2 → 1 로 줄었다. 열두 걸음 넘는 몫은 앞 판틀 그대로.
//   적는 것: R.near(초 · 걸음 · 걸은 초) · R.noE(안 누른 [E])
// T2481 — guest98 글자 그대로 · [Shift G] 를 다시 누를 때까지 쉬는 틈만 5분(다시 열기 90초) → 10초(멀리서 한 번 누르면 마을 한복판에서 2 ~ 5분을 서 있었다 · 보고/T2476)
// T2470 — guest97 글자 그대로 · 안 무는 찌를 거두는 금만 60초 → 20분(T2458 guest96 과 같은 고침: 뜸한 찌를 60초에 거두면 판틀이 물고기를 버린다)
// [T2462] T2445 guest95 사본 — 읽는 곳만 고침: 손님은 `onbNextPlan` 의 답이 아니라 화면에 그려진 칸(`#onbNext` 의 이름 · 글 · 단추)을 따른다.
//   ① 칸 이름 · 글 · 단추 = 그 순간의 화면 글자(DOM) · 목표 자리 = 그 칸을 그린 `onbNextRender` 의 답  ② 움직이기 바로 앞에 화면을 다시 읽고 그것을 따름
//   ③ 내려놓기도 화면의 단추를 누름(앞 판틀은 화면을 거치지 않고 drop_item 을 보냈다)  ④ 판틀이 `onbNextPlan` 을 따로 부르지 않음(셈 한 번 더 부르는 것이 물음 · 쪽 붙들기를 건드리지 않게)
//   적는 것: R.cmp(타마다 따른 칸 ↔ 그때 화면 · 어긋나면 그 글이 화면에서 사라진 지 몇 ms) · R.rawDiff(앞 판틀이 읽었을 칸이 화면과 달랐던 때)
// [T2425] T2422 guest91 사본 — 하나만 더함(읽기만 · 손은 그대로): 선 자리 · 칸 목표 · 칸 글을 2.5초마다 적음(R.pos) — 「곧은 쪽만 말하는 안내」 앞에서 선 분을 자리로 세려고. guest91 은 글이 바뀔 때의 자리만 적는다(걸음 수가 바뀌는 것은 같은 글로 침)
// [T2422] T2418 guest90 사본 — 하나만 더함: 막힌 집터 칸의 「<쪽>으로 n걸음 옮기십시오」를 그 낱말 폭의 가운데로 n칸 걸음(종전 「한두 걸음」 갈래는 그대로)
// [T2418] T2415 guest89 사본 — 하나만 고침: 서버 길 답 "1걸음"을 옆 칸 한가운데로 걸음
// [T2403] T2394 guest88 사본 — 광석 갈래 손님은 이웃 부탁이 떠도 다리 위로 안 걷는다(그 부탁을 안 따르므로) · 갈래 여는 때는 branch-page.js
// [T2394] T2390 guest88 사본 — 제품 칸의 이웃 마을 걸음(「길을 따라 <쪽>으로 n걸음」)을 따르고 · 짐이 무거우면 느리게 걷고 · 다녀오는 자취(R.tr)를 적음
// [T2388] T2385 guest46 사본 — 쉬는 40분 갈래만 더함: 손님 이름 뒤 `:ore` · `:give` · `:food` · `:trip`(+ `--trip-<마을> 광산3/어촌10`)(없으면 rest = 제품 칸 그대로). 집이 선 뒤 처음 「쉬어 가기」가 뜬 때부터 branch-page.js 의 칸을 따른다(글 · 걸음은 제품 함수)
// [T2346] guest43 사본 — 먹기 칸 이름 뒤 「n개」만 뗌(걸음 · 낚시 손 무변)
// [T2343] guest36 사본 — 셋만 더함: ① 칸 글의 「[0] 키로 손을 비우…」를 따름(T2337 guest37 `--hand0 1` 그대로 · 사람이 글을 끝까지 읽는 꼴) ② 몸 · 배탈 · 짐을 5초마다 적음(R.sick) ③ 2분마다 도는 중 기록(part-<마을>.json). 걸음 · 낚시 손은 guest36 그대로
// [T2336] guest27 사본 — 낚시만 고침: 찌가 화면에 잠긴 뒤 250 ~ 400 ms 에 누름(페이지 안 · 0.4초 박자와 Playwright 왕복을 뺌) · 늦은 누름이 새 던지기가 되면 그 줄의 찌를 그대로 기다림(guest27 은 다음 바퀴에 또 눌러 「너무 일찍」으로 스스로 버렸다)
//   --oldfish = 낚시도 guest27 글자 그대로(짝 판) · 어느 쪽이든 R.bites = [문 때부터 받음 · 보임 · 누름 ms · 결과]
// [T2327] T2322 guest22 사본 — 먹을 것 답마다 [받은 때 ms · ok 1/0 · 물음→답 ms · 답의 x · y](R.fok)만 더 적음(걸음 · 누름 무변)
// [T2322] T2317 guest12 사본 — 칸 물음 지연(클라가 reach_ask 를 처음 보낸 때 → 그 갈래 reach_hint 받은 때)만 더 적음(R.lat · 걸음 · 누름 무변)
// [T2312] guest04 사본 — 제작 판 · 모닥불 창을 사람처럼 연다(이미 열린 판은 K 로 안 닫음 · 열렸나 = 판이 그 창으로 열렸나 · 닫힌 판 단추를 안 누름) · 판 폴더 /home/user/t2312w
// [T2317] T2316 guest12 사본 — 물 길 답 글을 제자리 E 갈래가 가로채던 것만 고침(아래 [T2317])
// [T2304] guest82 사본 — 판 폴더만 /home/user/t2304w · 낚시 사다리 칸 글(걸어서 닿는 잔가지 자리 · 갈대 물가 · 낚을 물 · 화덕 · 여기서 [E])은 guest82 의 걸음 · 키 갈래 그대로 따른다
// [T2282] T2234 guest34 사본 + 포트 · 판 이름(--cport · --zport · --tag 로 둘 나란히) · T2209 낚시 [Shift F] · 모닥불 창 [Shift K] · T2262 "걸어서 닿는 … n걸음" 따르기(guest60 그대로) · 첫 먹기 앞 칸 글 몸 재기
// [T2234] guest30 사본 — `--base none` = 새 세계(빈 DB · `--day 0`) · R.gain(가방에 새로 든 것 · 판 돌 때마다 칸별 늘어난 몫) · R.groveGuide(칸 글이 버섯 · 나물 · 벌통 · 꿀을 말한 번) · 쓰러짐 R.downs.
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
// [T2429] guest93 = T2425 guest92 + 모아 굽기 셈 · 굽는 불 답 적기(R.pile · R.cookAns). 걸음 · 누름 무변
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const RIG0 = path.join(ROOT, '계측', 'T2403_2026-12-26');   // [T2415] 이 파일 = T2403 guest88 사본 + 두 고침(「사라진 단추」 · 「안 무는 찌」) — 마을 표 · 페이지 쪽 자는 그 폴더 것 그대로
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HAND0 = arg('--hand0', '1') === '1';
const CPORT = +arg('--cport', '3010'), ZPORT = +arg('--zport', '3020'), DAY = C.WORLD.dayLengthMs, D = +arg('--day', '320');   // [T2173 덧] 뜬 세계의 날
const HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const BASE = arg('--base', '/tmp/t2138-base320sh.db');   // [T2173 덧] 부탁 있는 뜬 세계는 --base 로
const procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env, outdir) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const log = fs.createWriteStream(path.join(outdir, path.basename(file) + '.log')); p.stdout.pipe(log); p.stderr.pipe(log); procs.push(p); return p; }
const SUNSET = C.WORLD.dayPhaseRatio;

async function main() {
  const PH = arg('--phase', 'day'), OUTDIR = arg('--outdir', `/tmp/t2202-${PH}`), CAP = +arg('--cap', '30') * 60000;
  const GUESTS = arg('--guests', '농촌22').split(',');
  fs.mkdirSync(OUTDIR, { recursive: true });
  const VIL = JSON.parse(fs.readFileSync(path.join(RIG0, 'villages.json'), 'utf8'));
  const refV = VIL.find((v) => v.name === GUESTS[0].split(':')[0].split('@')[0]);
  const refX = HZ.worldOffsetX + refV.cx * 32 + 16;
  const now0 = Date.now(), want = PH === 'night' ? SUNSET + 0.06 : 0.22;
  const cur = C.localPhase(refX, now0); const shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` -r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`).trim() };
  SHIFT = shift;
  const TAG = arg('--tag', PH), ZDB = `/home/user/t2312w/z-${TAG}.db`, CDB = `/home/user/t2312w/c-${TAG}.db`;
  for (const f of [ZDB, CDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  if (BASE !== 'none') fs.copyFileSync(BASE, ZDB);   // [T2234] none = 새 세계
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

let SHIFT = 0;   // [T2336] 서버 시계 − 상자 시계
async function guest(browser, vname, gi, VIL, OUTDIR, CAP, PH) {
  const MODE = vname.split(':')[1] || 'rest'; vname = vname.split(':')[0]; const PLACE = (vname.split('@')[1] || null); vname = vname.split('@')[0];   // [T2188 덧] '어촌1@숲' = 들어온 뒤 그 마을 둘레 숲 · 들 자리로 옮겨 5분 서성임
  const R = { vname, mode: MODE, br: [], dumps: [], place: PLACE, ms: {}, segs: [], acts: [], shots: [], gauges: [], errs: [], downs: 0, notices: [] };
  const V = VIL.find((v) => v.name === vname);
  const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  { const T0 = Date.now(), W = (io, f) => { const s = String((f && f.payload) || f); if (s.length > 4000 || !/"kind":"(twig|reed|fish|home)"/.test(s) || !/reach_(hint|ask)/.test(s)) return; fs.appendFileSync(path.join(process.env.WSOUT || '/tmp', 'ws.jsonl'), JSON.stringify([Date.now() - T0, Date.now(), io, s]) + '\n'); };   // [T2500] 잔가지 · 갈대 · 물 물음과 답을 그대로 적음
    setInterval(() => pg.evaluate(() => { try { const I = onbNextInputs(), s = I.state, K = (k) => ({ k }), st = {}; if (!s || s.vid == null || !I.greet) return null; const b = I.boards(s.vid), rows = (b && b.rows) || [], ctx = { near: I.nearVid, greetVid: I.greet.vid, quest: I.greet.quest }, q = onbQuestPlan(I, K, ctx), f = onbQuestPlan(I, K, Object.assign({}, ctx, { noOre: true })), F = q ? onbAskFast(I, s, q, ctx) : null, A = onbReach.ores;
      return { bt: b && b.at, rows: rows.map((r) => [r.item, r.remain, r.rewQty || r.rewN]), q: q && [q.item, q.qItem, !!q.late, !!q.ore, !!q.noWay, !!q.oreWait], fish: f && [f.item, f.qItem, !!f.noWay], F: F && { own: F.own, same: F.same, trip: F.trip, sec: F.sec }, M: onbOreMins(I, rows, s.vid, st), walk: st.walk, A: A && { ok: A.ok, item: A.item, x: A.x, y: A.y, list: A.list }, now: ((onbNextLast || {}).item) || document.querySelector('#onbNext')?.innerText.slice(0, 40), rt: ['twig', 'reed', 'fish'].map((k) => onbReach[k] && [onbReach[k].ok, onbReach[k].steps, onbReach[k].here]) }; } catch (e) { return String(e); } }).then((r) => r && fs.appendFileSync(path.join(process.env.WSOUT || '/tmp', 'dump.jsonl'), JSON.stringify([Date.now() - T0, r]) + '\n')).catch(() => {}), 1500);   // [T2500] 부탁 고르기가 무엇을 보나(읽기만)
    pg.on('websocket', (ws) => { ws.on('framereceived', (f) => W('답', f)); ws.on('framesent', (f) => W('물음', f)); }); }
  pg.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 160)));
  pg.on('dialog', (d) => { (R.dialogs = R.dialogs || []).push(String(d.message()).slice(0, 80)); d.accept().catch(() => {}); });   // [T2195] 사람은 확인을 누른다(길 비켜 가게 = 기본) — Playwright 기본은 닫기(= 취소)
  await sleep(gi * 5000);
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500); await pg.fill('#name', `t2173${PH[0]}${gi}`);
  for (let k = 0; k < 20; k++) { const ok = await pg.evaluate((v) => { if (typeof onbSelect !== 'function') return false; onbSelect(v); return onbStartVid === v; }, V.id).catch(() => false); if (ok) break; await sleep(500); }
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) { R.err = '입장 실패'; return R; }
  await pg.evaluate(() => {   // [T2322] 지연 재기 — 갈래마다 답을 기다리는 첫 물음 때 → 답 받은 때(되묻기는 안 셈)
    window.__lat = {}; const wait = {};
    const s0 = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { try { if (typeof d === 'string' && d.indexOf('"reach_ask"') >= 0) { const m = JSON.parse(d); if (m.type === 'reach_ask' && wait[m.kind] == null) wait[m.kind] = Date.now(); } } catch (e) {} return s0.apply(this, arguments); };
    window.__meal = []; let mk = ''; const n0 = onbFishPileNote; onbFishPileNote = function (p, I) { const r = n0.apply(this, arguments);   // [T2429] 끼니 이음 — 칸이 바뀔 때마다 안의 값
      try { const cj = I.cookJob, A = (k) => { const q = onbReach[k]; return !q ? '-' : q.ok ? +q.steps : q.out ? 'out' : 'no'; }, k = [p && p.item, !!(p && p.guestFood), onbMealGo, I.nearVid].join();
        if (k !== mk) { mk = k; const g = onbGuestFood(I, (x) => x); window.__meal.push({ t: Date.now(), item: p && p.item, stage: p && p.stage, body: p && p.body, sf: p && p.selfFood, gf: !!(p && p.guestFood), go0: !!I.mealGo, go: onbMealGo, near: I.nearVid, trip: !!I.trip, hu: (I.bodyNeed || {}).hunger, cj: cj ? [cj.near, cj.done, Math.round(cj.sec), cj.left] : null, food: A('food'), twig: A('twig'), reed: A('reed'), fish: A('fish'), cook: A('cook'), rod: (I.tools || []).map((t) => t.type + ':' + t.d).join(), held: I.held, W: (I.fishWater && I.fishWater()) ? 1 : 0, g: g ? g.item : null }); } } catch (e) { window.__meal.push({ err: String(e) }); } return r; };
    window.__pile = []; let pk = '';   // [T2429] 모아 굽기 셈 — 부를 때마다 든 값과 답(같은 답이면 안 적음) · 굽는 불 답
    const p0 = onbFishPile; onbFishPile = function (I, steps, bagH) { const r = p0.apply(this, arguments); try { const Q = I.fishPile || {}, W = I.fishWater ? I.fishWater() : null, F = onbRawFish(I), k = [F.n, r ? r.more : 'x', Q.go ? 1 : 0, W && W.adj ? 1 : 0, I.fed ? 1 : 0].join(); if (k !== pk) { pk = k; window.__pile.push({ t: Date.now(), n: F.n, h: +F.h.toFixed(1), wilt: F.wilt, more: r ? r.more : null, steps: Math.round(steps), hu: Math.round(I.hunger), st: Q.st, go: !!Q.go, adj: !!(W && W.adj), fed: !!I.fed, drain: Q.drain, sps: Q.sps, cook: Q.cookSec, fish: Q.fishSec }); } } catch (e) {} return r; };
    window.__cook = []; const c0 = onbReachTake; onbReachTake = function (m) { try { if (m && m.kind === 'cook') window.__cook.push([Date.now(), m.ok ? +m.steps : m.out ? 'out' : 'no', Math.round(m.x || 0), Math.round(m.y || 0)]); } catch (e) {} return c0.apply(this, arguments); };
    const t0 = onbReachTake; onbReachTake = function (m) { try { if (m && wait[m.kind] != null) { (window.__lat[m.kind] = window.__lat[m.kind] || []).push(Date.now() - wait[m.kind]); if (m.kind === 'food') (window.__fok = window.__fok || []).push([Date.now(), m.ok ? 1 : 0, Date.now() - wait[m.kind], Math.round(m.x || 0), Math.round(m.y || 0)]); wait[m.kind] = null; } } catch (e) {} return t0.apply(this, arguments); };
  });
  await pg.evaluate(() => {
    window.__N = [];
    const o = showNotice; showNotice = function (t) { try { window.__N.push(String(t)); } catch (e) {} return o.apply(this, arguments); };
    window.__me = () => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; return { x: myAbsPredicted.x, y: myAbsPredicted.y, off }; };
  });
  const OLDFISH = argv.includes('--oldfish');
  await pg.evaluate(({ shift, human }) => {   // [T2336] 찌 보기 · 누르기 — 서버 말(fish_state)과 그려진 잠긴 찌(반지름 4.5)만 본다
    const F = window.__F = { cur: null, bites: [], casts: 0, early: 0 };
    const h0 = handleMessage;
    handleMessage = function (z, m, c) {
      const q = F.cur;
      if (m && m.type === 'fish_state') {
        if (m.state === 'wait') { F.casts++; if (q && !q.res) q.res = '놓침(새 던지기)'; F.cur = null; }
        else if (m.state === 'bite') F.bites.push(F.cur = { at: m.biteAt - shift, got: Date.now() - (m.biteAt - shift), win: m.windowMs });
      } else if (m && m.type === 'fish_catch' && q) q.res = '낚음';
      else if (m && m.type === 'notice') { const x = String(m.text || ''); if (/너무 일찍/.test(x)) F.early++; else if (q && !q.res && /놓쳤습니다/.test(x)) q.res = '놓침'; else if (q && !q.res && /빈 바늘/.test(x)) q.res = '빈바늘'; }
      return h0.apply(this, arguments);
    };
    F.key = () => { const o = { key: 'F', code: 'KeyF', shiftKey: true, bubbles: true, cancelable: true }; window.dispatchEvent(new KeyboardEvent('keydown', o)); window.dispatchEvent(new KeyboardEvent('keyup', o)); };
    const mc = new MessageChannel(); mc.port1.onmessage = () => { const q = F.cur; if (!q || q.seen != null) return; q.seen = Date.now() - q.at;
      if (human) setTimeout(() => { if (F.cur === q && !q.res) F.key(); }, 250 + Math.random() * 150); };   // 이미 끝난 줄(놓쳤다는 글이 뜬 뒤)은 사람도 안 누른다
    const a0 = CanvasRenderingContext2D.prototype.arc; CanvasRenderingContext2D.prototype.arc = function (x, y, r) { const q = F.cur; if (r === 4.5 && q && !q.drawn) { q.drawn = 1; mc.port2.postMessage(0); } return a0.apply(this, arguments); };
    const s0 = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { const q = F.cur; if (q && q.press == null && typeof d === 'string' && d.indexOf('"fish_cast"') >= 0) q.press = Date.now() - q.at; return s0.apply(this, arguments); };
  }, { shift: SHIFT, human: !OLDFISH });
  await pg.evaluate(fs.readFileSync(path.join(RIG0, 'branch-page.js'), 'utf8')); await pg.evaluate((m) => window.__brInit(m), MODE); if (MODE === 'trip') await pg.evaluate((t) => { window.__BR.trip = t; }, (arg('--trip-' + vname, '') || '').split('/').map((n) => (VIL.find((v) => v.name === n) || {}).id).filter((x) => x != null)); if (argv.includes('--force')) await pg.evaluate(() => { window.__BR.force = true; });   // [T2388]
  await pg.evaluate(() => {   // [T2462]
    const D = window.__D = { p: null, raw: null, seen: new Map(), follow: null, n: 0, bad: 0, rows: [], ren: 0, diff: 0 }; let inR = false;
    const txt = (g) => Array.isArray(g) ? g.map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') : String(g || '');
    const kp = (p) => p ? `${p.item}|${txt(p.guide)}` : '(없음)';
    window.__scr = () => { const el = document.getElementById('onbNext'); if (!el || el.classList.contains('hidden')) return null; const g = document.getElementById('onbNextGuide'), b = document.getElementById('onbNextBtn');
      return { item: document.getElementById('onbNextItem').textContent, guide: [...g.childNodes].map((n) => n.nodeType === 1 && n.classList.contains('key') ? `[${n.textContent}]` : n.textContent).join(''), btn: b && !b.classList.contains('hidden') ? b.textContent.trim() : null }; };
    const ks = (s) => s ? `${s.item}|${s.guide}` : '(없음)';
    const m0 = onbMineHand; onbMineHand = function (p) { if (inR) D.raw = p; return m0.apply(this, arguments); };
    const r0 = onbNextRender; onbNextRender = function () { inR = true; D.raw = undefined; let r; try { r = r0.apply(this, arguments); } finally { inR = false; } D.p = r; D.ren++; if (D.raw !== undefined && kp(D.raw) !== kp(r)) D.diff++; D.seen.set(ks(window.__scr()), performance.now()); if (D.seen.size > 40) D.seen.delete(D.seen.keys().next().value); return r; };
    window.__drawn = () => { const s = window.__scr(); if (!s) return null; const p = D.p || {}; return Object.assign({}, p, { item: s.item, guide: [s.guide], pk: kp(p) === ks(s) }); };
    window.__take = (sec) => { const p = window.__drawn(), s = window.__scr(); D.follow = { sec, k: ks(s), n: 0 }; if (p && !p.pk) (D.torn = D.torn || []).push([sec, ks(s).slice(0, 120), kp(D.p).slice(0, 120)]);
      return { btn: s ? s.btn : null, raw: D.raw !== undefined && kp(D.raw) !== kp(D.p) ? [D.raw ? D.raw.item : null, D.p ? D.p.item : null, txt(D.raw && D.raw.guide).slice(0, 160)] : null,
        plan: p ? { claimStep: !!p.claimStep, stage: p.stage, item: p.item, target: p.target || null, btn: p.btn || null, dropLot: p.dropLot || null, reopen: !!p.reopen, guide: p.guide.join('') } : null }; };
    window.__late = () => !!D.follow && D.follow.n === 0 && ks(window.__scr()) !== D.follow.k;
    const tap = (kind) => { const F = D.follow; if (!F) return; F.n++; const k = ks(window.__scr()), same = k === F.k; if (F.n === 1) { D.n++; if (!same) D.bad++; }
      if (!same && D.rows.length < 4000) { const t = D.seen.get(F.k); D.rows.push([F.sec, F.n, kind, t == null ? null : Math.round(performance.now() - t), F.k.slice(0, 200), k.slice(0, 200)]); } };
    window.addEventListener('keydown', (e) => { if (e.isTrusted && e.key !== 'Shift') tap('키 ' + e.key); }, true); window.addEventListener('mousedown', (e) => { if (e.isTrusted) tap('누름'); }, true);
    const s0 = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { try { if (typeof d === 'string' && d.indexOf('"teleport_debug"') >= 0) tap('걸음'); } catch (e) {} return s0.apply(this, arguments); };
  });
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  const tag = `${PH}-${vname}${PLACE ? '-' + PLACE : ''}`;
  const look = () => pg.evaluate(() => {
    let plan = null; try { plan = window.__BR.mode === 'rest' ? window.__drawn() : window.__brPlan(); } catch (e) { window.__BR.err = String(e && e.stack).slice(0, 300); }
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
      plan: plan ? { claimStep: !!plan.claimStep, stage: plan.stage, item: plan.item, target: plan.target || null, btn: plan.btn || null, dropLot: plan.dropLot || null, reopen: !!plan.reopen, guide: (plan.guide || []).map((x) => (x && x.k != null) ? `[${x.k}]` : String(x)).join('') } : null,
      btn: bt && !bt.classList.contains('hidden') ? bt.textContent.trim() : null,
      down: !!(dp && !dp.classList.contains('hidden')),
      moods: (() => { const mo = document.getElementById('moodles'); return mo ? (mo.innerText || '').replace(/\s+/g, ' ').trim() : ''; })() };
  });
  const snap = async (why) => { if (R.shots.length >= 14) return; const fn = `${tag}-${why}.png`; try { await pg.screenshot({ path: path.join(OUTDIR, fn), timeout: 15000 }); R.shots.push(fn); } catch (e) { R.snapFail = (R.snapFail || 0) + 1; } };   // [T2282] 상자가 바쁠 때 그림이 30초 넘으면 손님이 죽던 것(봄 뒤 첫 판 어촌1 · 광산4) — 그림만 거름
  const REDO = {}, step = async (m) => { if (!(await pg.evaluate((x) => { if (window.__late()) return false; window.__sendPrimary(x); return true; }, m))) throw REDO; };   // [T2462] 길을 고르는 사이(0.3초 남짓) 화면 글이 바뀌었으면 그 걸음은 안 떼고 새 글을 읽는다
  const walkTo = async (x, y, dtSec) => {
    const me = await pg.evaluate(() => window.__me()); const d = Math.hypot(x - me.x, y - me.y); if (d < 8) return 0;
    dtSec *= await pg.evaluate(() => { const c = onbNextInputs().carry; return c && c.mv > 0 ? Math.min(1, c.mv) : 1; }).catch(() => 1);   // [T2394] 짐이 무거우면 느리다(서버 걸음 배수)
    const a0 = Math.atan2(y - me.y, x - me.x);
    //   [T2366] 벽을 넘지 않고 돌아간다 — 텔레포트는 땅만 봐서 앞 판(가을 어촌1 47 · 51분)이 벽으로 막힌 집 안에 들어가 "광맥이 없습니다"에서 3분 넘게 섰다.
    //     둘레(±16칸 · 0.5초 안)에서 클라의 땅 · 벽 자로 칸 길을 찾아 목표에 가장 가까운 칸 쪽으로 제 몫(64 px/초)만큼 간다. 그렇게 더 가까워질 수 없을 때만 앞 판틀의 걸음(물 건너기).
    const to = await pg.evaluate(([x0, y0, x1, y1, go]) => {
      if (typeof clientIsBlockedByWall !== 'function' || typeof isTerrainBlockedAtAbs !== 'function') return { err: 1 };
      const WT = typeof isWaterAtAbs === 'function' && !(window.__BR && window.__BR.mode === 'trip') && !(typeof onbTrip !== 'undefined' && onbTrip && !(window.__BR && window.__BR.mode === 'ore'));   // [T2394] 제품 칸이 이웃 마을에 보내는 동안도 다리 위를 걷는다
        // [T2388] 이웃 마을 갈래는 다리 위도 걷는다(땅 자가 다리를 이미 뺌)
      const L = Math.hypot(x1 - x0, y1 - y0), g = Math.min(go, L), U = (t) => [x0 + (x1 - x0) * t / (L || 1), y0 + (y1 - y0) * t / (L || 1)]; let open = L > 1;   // 곧은 길이 트였으면 곧게(사람처럼) — 칸 길로만 걸으면 "곧게 닿는 덤불" 줄에서 벗어나 글이 오갔다(가을 셋째 판 어촌1)
      for (let t = 16; open && t < L + 16; t += 16) { const a = U(Math.min(t, L)), b = U(t - 16); if (t < L - 32 && (isTerrainBlockedAtAbs(a[0], a[1]) || (WT && isWaterAtAbs(a[0], a[1])) || clientIsBlockedByWall(a[0], a[1], b[0], b[1], 0))) open = false; }
      if (open && !(WT && isWaterAtAbs(...U(g))) && !isTerrainBlockedAtAbs(...U(g))) { const e = U(g); return { x: e[0], y: e[1] }; }
      const F = Math.floor, C = (t) => t * 32 + 16, R = 16, T0 = performance.now(), N = 2 * R + 1, sx = F(x0 / 32), sy = F(y0 / 32), I = (x, y) => (y - sy + R) * N + (x - sx + R), D = new Float64Array(N * N).fill(1e9), P = new Int32Array(N * N).fill(-1), W = new Uint8Array(N * N);
      const bad = (x, y) => { const i = I(x, y); if (!W[i]) W[i] = (isTerrainBlockedAtAbs(C(x), C(y)) || (WT && isWaterAtAbs(C(x), C(y)))) ? 2 : 1; return W[i] === 2; };
      const st = (x, y, nx, ny) => Math.abs(nx - sx) <= R && Math.abs(ny - sy) <= R && !bad(nx, ny) && !clientIsBlockedByWall(C(nx), C(ny), C(x), C(y), 0);
      const B = Array.from({ length: 400 }, () => []); D[I(sx, sy)] = 0; B[0].push([sx, sy]); let best = [sx, sy], bh = Math.hypot(x1 - x0, y1 - y0);
      for (let b = 0; b < 400; b++) for (let q = 0; q < B[b].length; q++) { if (performance.now() - T0 > 500) { b = 400; break; } const [x, y] = B[b][q], d = D[I(x, y)]; if (F(d * 2) !== b) continue;
        const h = Math.hypot(C(x) - x1, C(y) - y1); if (h < bh - 1 && !(x === sx && y === sy)) { bh = h; best = [x, y]; }
        const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => st(x, y, x + dx, y + dy));
        for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const nx = x + dx, ny = y + dy; if (dx && dy ? !(o[dx > 0 ? 0 : 1] && o[dy > 0 ? 2 : 3] && st(x, y, nx, ny)) : !o[dx ? (dx > 0 ? 0 : 1) : (dy > 0 ? 2 : 3)]) continue;
          const nd = d + c, i = I(nx, ny); if (nd < D[i] - 1e-9 && nd < 199) { D[i] = nd; P[i] = I(x, y); B[F(nd * 2)].push([nx, ny]); } } }
      const gx = F(x1 / 32), gy = F(y1 / 32); if (best[0] === sx && best[1] === sy) return (gx === sx && gy === sy) ? { x: x1, y: y1 } : null;
      const path = []; for (let i = I(best[0], best[1]); i >= 0; i = P[i]) path.push(i); path.reverse(); let e = 0; for (let j = 1; j < path.length; j++) { if (D[path[j]] * 32 > go) break; e = j; } e = Math.max(1, e);
      const ex = path[e] % N - R + sx, ey = F(path[e] / N) - R + sy; return (ex === gx && ey === gy) ? { x: x1, y: y1 } : { x: C(ex), y: C(ey) };
    }, [me.x, me.y, x, y, 64 * dtSec]).catch((e) => ({ err: String(e).slice(0, 80) }));
    if (to && to.err) { R.walkErr = to.err; R.walkErrN = (R.walkErrN || 0) + 1; }
    else if (to) {
      await step({ type: 'teleport_debug', x: to.x - me.off.x, y: to.y - me.off.y }); await sleep(350); const m2 = await pg.evaluate(() => window.__me());
      if (Math.hypot(m2.x - me.x, m2.y - me.y) > 4) { R.pathWalk = (R.pathWalk || 0) + 1; return Math.hypot(x - m2.x, y - m2.y); }
    }
    R.oldWalk = (R.oldWalk || 0) + 1;
    //   한 몫 = 64 px/초 × dt · 아홉 쪽이 다 물이면 한 번만 몫을 288 px(T2135 · T2158 판틀의 4.5초 몫)까지 늘려 좁은 물을 건넌다(`hops` 로 셈 — 사람이 다리 · 여울을 찾아 도는 몫 대신)
    for (const go of [Math.min(d, 64 * dtSec), Math.min(d, 32), Math.min(d, 288)]) {   // [T2304] 32 px 몫 덧 — 다리 위에서 160 px 몫은 여덟 쪽이 다 물이라 "강 · 바다 위로는 텔레포트할 수 없습니다" ×72 로 멎었다(끈 봄 뒤 어촌1 · 사람은 다리를 따라 걷는다)
      for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
        const a = a0 + da * Math.PI / 180, nx = me.x + Math.cos(a) * go, ny = me.y + Math.sin(a) * go;
        await step({ type: 'teleport_debug', x: nx - me.off.x, y: ny - me.off.y }); await sleep(350);
        const m2 = await pg.evaluate(() => window.__me());
        if (Math.hypot(m2.x - me.x, m2.y - me.y) > 4) { if (da) R.detours = (R.detours || 0) + 1; if (go > 64 * dtSec + 1 && go > 32) R.hops = (R.hops || 0) + 1; return Math.hypot(x - m2.x, y - m2.y); }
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
  let lastMv = 0, seg = null, lastAct = 0, wander = 0, waitFrom = 0, waitKey = null, lastN = 0, lastG = -1e9, lastC = 0, lastB = 0, downT = 0, downSt = 0;
  let prevT = L.thirst, prevH = L.hunger, prevInvN = Object.values(L.inv).reduce((a, b) => a + b, 0);
  const closeSeg = (L) => { if (seg) { seg.end = S(); seg.dur = seg.end - seg.start; seg.endBody = { hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold, sky: L.sky }; R.segs.push(seg); } };
  const AFTER = +arg('--after', '0') * 60000;   // [T2202] 집터를 잡은 뒤 이만큼 더 돌고 그침(0 = 끝까지 CAP)
  while (Date.now() - t0 < CAP && !(AFTER > 0 && R.ms['집터'] != null && Date.now() - t0 > R.ms['집터'] * 1000 + AFTER)) {
    L = await look();
    const sec = S();
    if (L.me && sec - (R._ps || -9) >= 2.5) { R._ps = sec; const P = L.plan, T = P && P.target, k = (v) => +(v / 32).toFixed(1), g = P ? P.item + ' | ' + P.guide : ''; (R.pos = R.pos || []).push([sec, k(L.me.x - L.me.off.x), k(L.me.y - L.me.off.y), T ? k(T.x - L.me.off.x) : null, T ? k(T.y - L.me.off.y) : null, g === R._pg ? 0 : g]); R._pg = g; }   // [T2425]
    if (sec % 60 < 2) R.gauges.push({ sec, sky: L.sky, hp: L.hp, thirst: L.thirst, hunger: L.hunger, cold: L.cold });
    if (sec - (R._sk || -9) >= 5) { R._sk = sec; (R.sick = R.sick || []).push([sec, await pg.evaluate(() => { try { const B = myBody || {}; const dr = window.__t2118 && window.__t2118.draining ? window.__t2118.draining() : []; const L = (typeof lots !== 'undefined' && lots) ? lots : ((typeof onbNextInputs === 'function' && onbNextInputs().lots) || {}); return { hp: Math.round(myHp), hu: B.hunger, th: B.thirst, s: B.sick || null, m: (B.moodles || []).map((x) => x.axis + x.stage).join(' '), dr: (dr || []).join(' '), held: (typeof equipped !== 'undefined' && equipped) || null, kg: myCarry ? +(+myCarry.kg).toFixed(1) : null, mv: myCarry ? myCarry.moveMult : null, berry: (L.berry || []).map((l) => [l.n, l.fresh, l.stage]) }; } catch (e) { return String(e).slice(0, 80); } }).catch(() => null)]); }
    if (sec - (R._pt || 0) >= 120) { R._pt = sec; try { fs.writeFileSync(path.join(OUTDIR, `part-${vname}.json`), JSON.stringify(Object.assign({}, R, { cmp: await pg.evaluate(() => ({ taps: __D.n, bad: __D.bad, rows: __D.rows, torn: __D.torn || [], ren: __D.ren, diff: __D.diff })), now: { sec, sky: L.sky, hp: L.hp, hunger: L.hunger, thirst: L.thirst, inv: L.inv, plan: L.plan }, fish: await pg.evaluate(() => ({ casts: __F.casts, early: __F.early, bites: __F.bites })) }))); } catch (e) {} }
    { R.gain = R.gain || {}; const pv = R._pv; if (pv) for (const [k, v] of Object.entries(L.inv || {})) { const d = v - (pv[k] || 0); if (d > 0) R.gain[k] = (R.gain[k] || 0) + d; } R._pv = Object.assign({}, L.inv || {}); }
    { const gt = L.plan ? (Array.isArray(L.plan.guide) ? L.plan.guide.map((x) => typeof x === 'string' ? x : '').join('') : String(L.plan.guide || '')) : ''; if (/버섯|나물|벌통|꿀/.test(gt) && gt !== R._lastGG) { R.groveGuide = (R.groveGuide || 0) + 1; (R.groveTexts = R.groveTexts || []).push([sec, gt.slice(0, 160)]); } R._lastGG = gt; }
    for (const n of L.notices) if (R.notices.length < 6000) R.notices.push([sec, n]);
    if (L.carry && L.carry.over && R.ms['짐 넘침'] == null) { mark('짐 넘침'); R.overAt = { sec, carry: L.carry, inv: L.inv, plan: L.plan, moods: L.moods }; await snap('짐넘침'); }   // [T2195 덧]
    if (L.carry) { const c = (R.carryMax = R.carryMax || { kg: 0 }); if (L.carry.kg > c.kg) R.carryMax = Object.assign({ sec }, L.carry); }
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
    // [T2388] 갈래 자취 — 30초마다 · 그때 세계에 있던 일은 갈래가 켜진 때 · 10분마다
    { const B = await pg.evaluate(() => { const b = window.__BR, r = onbNextInputs().homeOwn; const p = r ? window.__drawn() : null; return { on: b.on, rest: !!(p && p.item === '쉬어 가기'), done: b.done, pick: b.pick, phase: b.phase, need: b.need || null, mins: b.mins || null, have: b.have, rawH: b.rawH, goal: b.goal, log: b.log, err: b.err || null }; }).catch(() => null);
      if (B && (B.on || B.rest)) { if (R.brAt == null) { R.brAt = sec; R.brBody = { hunger: L.hunger, thirst: L.thirst, inv: L.inv }; await snap('쉼시작'); }
        R.brLog = B.log; if (B.err) R.brErr = B.err; if (sec - (R._br || -99) >= 30) { R._br = sec; delete B.log; R.br.push([sec, L.plan && L.plan.item, L.inv, L.hunger, L.carry && L.carry.kg, B]); }
        if (sec - (R._du || -9999) >= 600) { R._du = sec; R.dumps.push([sec, await pg.evaluate(() => { try { return window.__brDump(); } catch (e) { return String(e && e.stack).slice(0, 300); } }).catch((e) => String(e))]); } } }
    if (!R.tripShot && await pg.evaluate(() => typeof onbTrip !== 'undefined' && !!onbTrip && onbNextInputs().nearVid != null).catch(() => false)) {   // [T2394] 처음 떠날 때 그림 셋(두 배 촘촘하게) — 칸 · 마을 창 · 게시판 판
      R.tripShot = 1; const cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 2, mobile: false }).catch(() => {}); await sleep(900); await snap('이웃-칸');
      await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(2200); await pg.evaluate(() => { const e = document.getElementById('vvNbr'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {}); await sleep(500); await snap('이웃-마을창'); await pg.keyboard.press('Escape'); await sleep(500);
      R.nbrN = await pg.evaluate(() => { const v = onbNextInputs().nearVid, b = onbBoards[v]; if (!b) return null; boardOnMessage(Object.assign({ ok: true, vid: v, name: (onbNextInputs().anchor(v) || {}).name || '', news: [] }, b)); return (b.nbr || []).length; }).catch((e) => String(e).slice(0, 120)); await sleep(500); await snap('이웃-게시판'); await pg.evaluate(() => closeBoardPane()).catch(() => {}); await cdp.send('Emulation.clearDeviceMetricsOverride').catch(() => {}); await cdp.detach().catch(() => {}); }
    // [T2394] 이웃 마을 다녀오기 자취 — 10초마다 · 낸 때의 가방
    if (sec - (R._tr || -99) >= 10) { const q = await pg.evaluate(() => { const I = onbNextInputs(); return onbTrip || onbMatOn ? [onbTrip && Object.assign({}, onbTrip), onbMatOn, I.nearVid, I.carry && I.carry.mv, Object.assign({}, inventory)] : null; }).catch(() => null); if (q) { R._tr = sec; (R.tr = R.tr || []).push([sec, Math.round((L.me.x - L.me.off.x) / 32), Math.round((L.me.y - L.me.off.y) / 32)].concat(q)); } }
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
    if (now - lastAct > 2500) try {
      lastAct = now;
      if (MODE === 'rest') { const q = await pg.evaluate((s) => window.__take(s), sec).catch(() => null); if (q) { L.plan = q.plan; L.btn = q.btn; if (q.raw) (R.rawDiff = R.rawDiff || []).push([sec].concat(q.raw)); } }   // [T2462] 움직이기 바로 앞의 화면
      let P = L.plan; const acts = []; const key = P ? `${P.item}|${P.guide.replace(/[0-9]+(\.[0-9]+)?/g, '#')}` : '(칸 없음)';
      //   [T2445] 「쉬어 가기 … 마을 창은 마을 한복판에서 [Shift G] 키로 엽니다」 — 앞 판틀은 쉼터에 선 채 [Shift G] 를 눌러 판이 안 열렸다(마을 목소리 8칸 밖). 글대로 5분에 한 번 한복판까지 걸어가 연다.
      const toG = P && P.item === '쉬어 가기' && /마을 한복판에서 \[Shift G\]/.test(P.guide) && now - lastG > 10000 ? await pg.evaluate(() => { const I = onbNextInputs(), v = I.anchor(I.state.vid); return v ? { x: v.x, y: v.y } : null; }).catch(() => null) : null;
      if (toG) { P = Object.assign({}, P, { target: toG }); (R.toG = R.toG || []).push([sec, Math.round(Math.hypot(toG.x - L.me.x, toG.y - L.me.y) / 32)]); }
      const there = !P || !P.target || Math.hypot(P.target.x - L.me.x, P.target.y - L.me.y) < (toG ? 200 : 48);   // 목표에 닿음
      const idle = !P || /조금 걸어 보십시오|물가를 찾으십시오|둘레에 .*없습니다/.test(P.guide);
      if (idle && waitKey !== key) { waitKey = key; waitFrom = now; acts.push('60초 기다림 시작'); }
      if (P && /\[O\] 키로 가려냅니다/.test(P.guide) && (L.inv.ore_chunk || 0) > 0) { await pg.keyboard.press('o'); acts.push('O 가려내기'); }   // [T2366] 칸이 말한 대로 캔 돌덩이를 가려낸다 — 앞 판틀은 이 말을 안 따라 돌덩이만 쌓고 광물을 못 얻었다(가을 임업1 18 kg)
      if (P && P.dropLot && !L.btn) { const r = await pg.evaluate((d) => { try { window.__sendPrimary({ type: 'drop_item', item: d.item, amount: d.n }); return true; } catch (e) { return false; } }, P.dropLot).catch(() => false); acts.push(`내려놓기 ${P.dropLot.item} ${P.dropLot.n} ${r}`); await sleep(800); }   // [T2388]
      if (!P) { /* 칸 없음 — 기다린다 */ }
      else if (idle && now - waitFrom < 60000) { /* 기다림 */ }
      else if (/— (.+?)으로 \d+걸음 옮기십시오/.test(P.guide) && (now - lastMv > 5000 || (R._near && +P.guide.match(/으로 (\d+)걸음 옮기십시오/)[1] <= 12))) {   // [T2422] · [T2493] 가까운 몫은 걸은 만큼 이미 기다렸으니 5초 쉼 없이 이어 걷는다
        lastMv = now; R._near = false; const dw = P.guide.match(/— (.+?)으로 (\d+)걸음 옮기십시오/), n = +dw[2]; const ang = await pg.evaluate((dw) => { const W = onbNextInputs().words; let cx = 0, cy = 0; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32; if (W(Math.cos(a), Math.sin(a)) === dw) { cx += Math.cos(a); cy += Math.sin(a); } } return Math.atan2(cy, cx); }, dw[1]).catch(() => 0);
        if (n <= 12) {   // [T2493] 한 번에 다 걷는다 — walkTo 가 몫에 짐 배수를 곱하므로 초를 그만큼 늘려 준다 · 한두 걸음은 그 칸 한가운데로(빗금 반 칸 걸음에 맴돌지 않게)
          const mv = await pg.evaluate(() => { const c = onbNextInputs().carry; return c && c.mv > 0 ? Math.min(1, c.mv) : 1; }).catch(() => 1), secs = n / 2 / mv, t1 = Date.now();
          const cc = (v, d) => (Math.floor(v / 32) + Math.round(d)) * 32 + 16, tx = n <= 2 ? cc(L.me.x, Math.cos(ang) * n) : L.me.x + Math.cos(ang) * n * 32, ty = n <= 2 ? cc(L.me.y, Math.sin(ang) * n) : L.me.y + Math.sin(ang) * n * 32;
          const rem = await walkTo(tx, ty, (n <= 2 ? n + 1 : n) / 2 / mv); await sleep(Math.max(0, secs * 1000 - (Date.now() - t1))); R._near = true; (R.near = R.near || []).push([sec, n, +secs.toFixed(1), Math.round(rem)]); acts.push(`가까운 걸음 ${dw[1]} ${n}`);
        } else { await walkTo(L.me.x + Math.cos(ang) * n * 32, L.me.y + Math.sin(ang) * n * 32, Math.max(1, n / 2)); acts.push(`집터 옮김 ${dw[1]} ${n}`); }
      }
      else if (/(\S+(?: \S+)*?)으로 한두 걸음 옮기십시오/.test(P.guide) && now - lastMv > 5000) {   // [T2195] 막힌 집터 — 칸이 말한 쪽으로 두 칸
        lastMv = now; const dw = P.guide.match(/— (.+?)으로 한두 걸음/); const ang = dw ? await pg.evaluate((dw) => { try { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw[1]).catch(() => null) : null;
        const a = ang == null ? Math.random() * Math.PI * 2 : ang; await walkTo(L.me.x + Math.cos(a) * 64, L.me.y + Math.sin(a) * 64, 1); acts.push(`집터 옮김 ${dw ? dw[1] : '?'}`);
      }
      else if (HAND0 && /\[0\] 키로 손을 비우/.test(P.guide) && there) { await pg.keyboard.press('0'); await sleep(600); acts.push('0 손 비우기'); if (/비우고 누르십시오/.test(P.guide)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('E 누름'); } }   // [T2337]
      else if (L.btn) {   // [T2415] 「사라진 단추」 — 위에서 짐을 내려놓는 사이 칸이 바뀌면 단추가 없다. 옛 판틀은 그 단추를 30초(플레이라이트 기본) 기다렸다 → 지금 있나 보고 누름 · 누르기도 3초까지만
        const has = await pg.evaluate(() => { const b = document.getElementById('onbNextBtn'); return !!b && !b.classList.contains('hidden') && b.offsetParent !== null; }).catch(() => false); const t0 = Date.now();
        if (!has) { R.btnGone = (R.btnGone || 0) + 1; acts.push(`단추 사라짐 ${L.btn}`); }
        else { try { await pg.click('#onbNextBtn', { timeout: 3000 }); acts.push(`단추 ${L.btn}`); } catch (e) { acts.push(`단추 못 누름 ${L.btn}`); } }
        if (Date.now() - t0 > 2500) (R.btnWait = R.btnWait || []).push([sec, Date.now() - t0]); }
      else if (/\[E\]를 누르면 마실/.test(P.guide) && !P.target && !/걸어서 닿는 /.test(P.guide)) { await pg.keyboard.press('e'); acts.push('E 마시기'); }   // [T2317] 서버 길 답 글(「걸어서 닿는 마실 물은 … n걸음입니다. 물 바로 옆에 서서 [E]를 누르면 마실」)은 아래 길 답 갈래로 — T2316 판틀은 여기서 제자리 E 만 36분 눌렀다(잔가지 68개 · 걸음 0) await pg.keyboard.press('e'); acts.push('E 마시기'); }
      else if (/가방의 (.+?)[을를] 드십시오/.test(P.guide)) {
        const nm = P.guide.match(/가방의 (.+?)[을를] 드십시오/)[1].replace(/ \d+개$/, '');   // [T2346] 「구운 피라미 5개를 드십시오」 → 가방 줄 이름
        await pg.keyboard.press('i'); await sleep(900);
        const r = await pg.evaluate((nm) => { const row = document.getElementById('invFoodRow'); const sp = row && [...row.querySelectorAll('span')].find((s) => (s.innerText || '').indexOf(nm) >= 0); if (!sp) return false; sp.click(); return true; }, nm).catch(() => false);
        await sleep(500); await pg.keyboard.press('i'); acts.push(`가방 ${nm} ${r}`);
      }
      else if (/제작 창에서 (.+?)[을를] 만드십시오/.test(P.guide) && /\[K\]/.test(P.guide)) {
        const nm = P.guide.match(/제작 창에서 (.+?)[을를] 만드십시오/)[1];
        const _sd0 = await pg.evaluate(() => window.__getActiveSide()).catch(() => null); const _kop = _sd0 !== 'craft';   // [T2312] 제작 판이 이미 열렸으면 K 를 안 누름(누르면 닫힘) — 닫힌 판은 이제 비어 있다
        if (_kop) { await pg.keyboard.press('k'); await sleep(1100); }
        const r = await pg.evaluate(async (nm) => { const vis = (e) => !!(e && e.offsetParent) && document.getElementById('sidePanel').classList.contains('open'); const find = () => { const rows = [...document.querySelectorAll('button[data-craft]')].filter(vis).map((b) => ({ b, n: (((b.closest('.craft-recipe') || b).querySelector('.cr-name') || {}).innerText || (b.closest('tr,div,li') || b).innerText || '').trim() })); const q = rows.find((r) => r.n.startsWith(nm) && !r.b.disabled) || rows.find((r) => r.n.startsWith(nm)) || rows.find((r) => r.n.indexOf(nm) >= 0); return q ? q.b : null; };   // [T2202] 이름이 그 말로 시작하는 줄 먼저("도끼" ↔ "조잡한 돌도끼")
          let b = find(); if (!b) for (const c of [...document.querySelectorAll('[data-cat]')].filter(vis)) { c.click(); await new Promise((r) => setTimeout(r, 400)); b = find(); if (b) break; }
          if (!b) return false; b.click(); return true; }, nm).catch(() => false);
        await sleep(600); if (_kop) await pg.keyboard.press('k'); acts.push(`제작 ${nm} ${r}`);
      }
      else if (/(.+?)[을를] 손에 들어야/.test(P.guide) && /\[I\]/.test(P.guide)) {
        const nm = (P.item || '').replace(/ 손에 들기$/, '');
        await pg.keyboard.press('i'); await sleep(1000);
        const r = await pg.evaluate((nm) => { const vis = (e) => !!(e && e.offsetParent); const tr = [...document.querySelectorAll('tr[data-tool]')].find((t) => vis(t) && t.innerText.indexOf(nm) >= 0); if (!tr) return false; tr.click(); return true; }, nm).catch(() => false);
        await sleep(500); await pg.keyboard.press('i'); acts.push(`손에 들기 ${nm} ${r}`);
      }
      else if (/\[J\] 키를 누르면 모닥불/.test(P.guide)) { await pg.keyboard.press('j'); acts.push('J 모닥불'); }
      else if (/\[C\] 키로 땅을 걸고/.test(P.guide) && now - lastC > 30000) { lastC = now; await pg.keyboard.press('c'); acts.push('C 땅 걸기'); }
      else if (/\[Shift N\]/.test(P.guide) && !/길을 따라 .+?걸음입니다/.test(P.guide) && there && now - lastN > 20000) { lastN = now; await pg.keyboard.down('Shift'); await pg.keyboard.press('n'); await pg.keyboard.up('Shift'); acts.push('Shift N 납품'); }
      else if (/재료 가져오기를 누르/.test(P.guide) && there) {   // [T2385] 보태기 — 글이 말한 것만 누른다: Shift G → (글에 쪽 이름이 있으면) 그 쪽 → 재료 가져오기. T2374 판틀은 T2209 갈래(guest60)의 이 손이 빠져 [Shift G] 에서 끝났다
        if (now - lastG > 20000) { lastG = now;
          const open = () => pg.evaluate(() => window.__vvState().open).catch(() => false);
          if (!(await open())) { await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(1800); }
          const tm = P.guide.match(/위에서 (.+?)[을를] 고른 뒤/), tab = tm ? tm[1] : null; let tr = null;
          if (tab) { const k = (fs.readFileSync(path.join(ROOT, 'public/client/52-v-village-view.js'), 'utf8').match(new RegExp(`\\['(\\w+)', '${tab}'\\]`)) || [])[1] || null;   // 쪽 단추 글자는 캔버스로 그려져 DOM 에 없다 — 이름 → 쪽은 제품 줄(`tabs`)에서 읽는다
            tr = k ? await pg.evaluate((k) => { const b = [...document.querySelectorAll('#vvPane [data-vv="tab"]')].find((x) => x.offsetParent && x.dataset.k === k); if (!b) return false; b.click(); return true; }, k).catch((e) => String(e).slice(0, 60)) : `쪽 이름 없음 ${tab}`; await sleep(900); }
          const st = () => pg.evaluate(() => ({ inv: Object.assign({}, inventory), proj: ((vvData && vvData.projects && vvData.projects.active) || []).map((p) => [p.name, p.status, (p.needs || []).map((n) => `${n.item} ${n.have}/${n.need}`).join(' ')]) })).catch(() => null);
          const a0 = await st(), r = await pg.evaluate(() => { const b = [...document.querySelectorAll('#vvPane [data-vv="bring"]')].find((x) => x.offsetParent); if (!b) return false; b.click(); return true; }).catch(() => false);
          await sleep(1500); const a1 = await st(), gave = {}; if (a0 && a1) for (const k of Object.keys(a0.inv)) { const d = (a0.inv[k] || 0) - (a1.inv[k] || 0); if (d > 0) gave[k] = d; }
          (R.gives = R.gives || []).push({ sec, tab, tr, r, gave, before: a0 && a0.proj, after: a1 && a1.proj });
          if (R.gives.length === 1) await snap('보태기'); await pg.keyboard.press('Escape'); await sleep(400); acts.push(`보태기 쪽 ${tab} ${tr} 단추 ${r} ${JSON.stringify(gave)}`); }
      }
      else if (/\[Shift G\]/.test(P.guide) && there && now - lastG > 10000) {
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
      else if (/\[Shift F\] 키로 낚싯줄을 던지/.test(P.guide) && !P.target) {   // [T2209 guest60 그대로] 낚시 — 던지고 찌가 흔들리면 다시
        const sf = async () => { await pg.keyboard.down('Shift'); await pg.keyboard.press('f'); await pg.keyboard.up('Shift'); };
        if (!OLDFISH) {   // [T2336] 줄이 물에 있으면 안 던지고 그 찌를 본다 · 누르기는 페이지 안(위)
          const f0 = await pg.evaluate(() => ({ st: window.__fishState ? window.__fishState.state : null, n: __F.bites.length })).catch(() => ({ st: null, n: 0 }));
          // [T2415] 「안 무는 찌」 — 찌가 60초 넘게 기다림이면(무는 때 상한 26초) 사람처럼 [Shift F] 로 거두고 다시 던진다
          const stale = f0.st === 'wait' ? await pg.evaluate(() => (window.__fishState && window.__fishState.state === 'wait') ? performance.now() - window.__fishState.since : 0).catch(() => 0) : 0;
          if (stale > 1200000) { (R.recast = R.recast || []).push([sec, Math.round(stale / 1000)]); acts.push(`안 무는 찌 ${Math.round(stale / 1000)}초 — 거두고 다시`); await sf(); await sleep(1200); const s1 = await pg.evaluate(() => window.__fishState ? window.__fishState.state : null).catch(() => null); if (!s1) await sf(); }
          if (!f0.st) await sf(); const t2 = Date.now(); let r = null;
          while (Date.now() - t2 < 45000) { await sleep(400); r = await pg.evaluate((n) => { const b = __F.bites[n]; return { res: (b && b.res) || null, st: window.__fishState ? window.__fishState.state : null, last: window.__fishLast || null }; }, f0.n).catch(() => null); if (r && (r.res || (!r.st && Date.now() - t2 > 3000))) break; }
          const st = (r && r.res) || 'idle', got = r && r.last;
          if (got) { (R.catches = R.catches || []).push([sec, got.item, got.kg]); await pg.evaluate(() => { window.__fishLast = null; }).catch(() => {}); }
          acts.push(`Shift F 낚시 ${st}`); (R.casts = R.casts || []).push([sec, st]);
        } else {
        await sf(); let st = 'cast', t1 = Date.now(), got = null;
        while (Date.now() - t1 < 45000) { await sleep(400); const fs0 = await pg.evaluate(() => window.__fishState ? window.__fishState.state : null).catch(() => null);
          if (fs0 === 'bite') { await sf(); st = 'strike'; await sleep(1200); got = await pg.evaluate(() => window.__fishLast || null).catch(() => null); break; }
          if (!fs0) { st = 'idle'; break; } }
        if (got) { (R.catches = R.catches || []).push([sec, got.item, got.kg]); await pg.evaluate(() => { window.__fishLast = null; }).catch(() => {}); }
        acts.push(`Shift F 낚시 ${st}${got ? ' ' + got.item : ''}`); (R.casts = R.casts || []).push([sec, st]);
        }
      }
      else if (/모닥불 창에서 (.+?)의 만들기를 누르|모닥불 창에서 받기를 누르/.test(P.guide)) {   // [T2209 guest60 그대로] 굽기 = 모닥불 창 — 안 보이면 Shift K
        const mk = P.guide.match(/모닥불 창에서 (.+?)의 만들기를 누르/); const nm = mk ? mk[1] : null;
        const sel = nm ? '[data-fmake]' : '[data-fcollect]';
        const vis = async () => pg.evaluate((sel) => window.__getActiveSide() === 'facility' && document.getElementById('sidePanel').classList.contains('open'), sel).catch(() => false);   // [T2312] 창이 열렸나 = 판이 시설 창으로 열렸나(닫힌 판의 단추를 보지 않음 — 사람은 닫힌 창을 못 누름)
        if (!(await vis())) { await pg.keyboard.down('Shift'); await pg.keyboard.press('k'); await pg.keyboard.up('Shift'); await sleep(1100); }
        const r = await pg.evaluate(({ sel, nm }) => { const b = [...document.querySelectorAll(sel)].find((b) => b.offsetParent && !b.disabled && (!nm || (b.closest('.craft-recipe') || b.parentElement || b).innerText.indexOf(nm) >= 0)); if (!b) return false; b.click(); return true; }, { sel, nm }).catch(() => false);
        acts.push(`${nm ? '굽기 ' + nm : '받기'} ${r}`); if (!r && (R.cookDiag = R.cookDiag || []).length < 12) R.cookDiag.push([sec, await pg.evaluate(() => { try { const F = myFacility || {}; const fp = document.querySelector('#panelBody, .panel-body'); return { near: F.near || null, rec: (F.recipes || []).map((x) => [x.id, x.label, x.can]), inv: inventory, txt: [...document.querySelectorAll('[data-fmake]')].map((b) => [b.dataset.fmake, !!b.offsetParent, b.disabled]) }; } catch (e) { return String(e); } }).catch((e) => String(e))]);   // [T2304] 굽기 못 누름 — 창 칸 · 시설 쪽지 적기 if (r) (nm ? (R.cooks = R.cooks || []) : (R.collects = R.collects || [])).push([sec, nm || '받기']);
      }
      else if (/(?:걸어서 닿는 (?:은 광맥|[^.]*?)[은는]|길을 따라) ([^.]+?)으로 (?:돌아 )?\d+걸음입니다/.test(P.guide) && !P.target) {   // [T2262 guest60 그대로 · T2358 "은 광맥은"의 은(銀)을 조사로 읽던 것만 고침] 서버 길 답 — 그 쪽으로 160 px(답은 걸을 때마다 새로)
        const dw = P.guide.match(/(?:걸어서 닿는 (?:은 광맥|[^.]*?)[은는]|길을 따라) ([^.]+?)으로 (?:돌아 )?\d+걸음입니다/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; let cx = 0, cy = 0; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32; if (W(Math.cos(a), Math.sin(a)) === dw) { cx += Math.cos(a); cy += Math.sin(a); } } if (cx || cy) return Math.atan2(cy, cx); } catch (e) {} return null; }, dw).catch(() => null);
        const st = P.guide.match(/(\d+)걸음입니다/); const n = st ? +st[1] : 9;
        if (n <= 1 && /\[E\] 키로/.test(P.guide)) { if (ang != null) await walkTo(L.me.x + Math.cos(ang) * 32, L.me.y + Math.sin(ang) * 32, 1.2); await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('한 칸 옮겨 E 누름(길 답 끝)'); }   // [T2304] "1걸음" = 옆 칸 — 사람처럼 한 칸 옮겨 E(T2282 판틀은 제자리 E → 물가 칸이면 갈대만 벰)
        //   [T2366] 방위는 그 낱말 폭의 가운데로(종전 = 폭의 가장자리) · 1분 안에 섰던 칸으로 돌아오면 여덟 걸음은 한 칸씩 — 좁은 길에서 160 px 씩 지나쳐 두 칸을 6분 오갔다(가을 넷째 판 어촌1 · 서버 답은 칸마다 이어짐)
        else if (n <= 1 && ang != null) { R.snap = (R.snap || 0) + 1; const cc = (v, d) => (Math.floor(v / 32) + Math.round(d)) * 32 + 16; await walkTo(cc(L.me.x, Math.cos(ang)), cc(L.me.y, Math.sin(ang)), 1.2); }   // [T2418] "1걸음" = 그 쪽 옆 칸의 한가운데 — 32 px 몫은 빗금 쪽으로 반 칸만 가서, 화덕 앞 한 칸을 두고 17분을 맴돌았다(봄 뒤 판 어촌1)
        else if (ang != null) { const ck = Math.floor(L.me.x / 32) + ',' + Math.floor(L.me.y / 32), H = R._trail = (R._trail || []).filter((q) => now - q[1] < 60000); if (H.some((q) => q[0] === ck)) { if (!(R._slow > 0)) R.slowed = (R.slowed || 0) + 1; R._slow = 8; } H.push([ck, now]);
          const go = Math.min(R._slow > 0 ? 40 : 160, n * 32); if (R._slow > 0) R._slow--; await walkTo(L.me.x + Math.cos(ang) * go, L.me.y + Math.sin(ang) * go, 2.5); if (go <= 40) await sleep(500); }
        R.reachWalk = (R.reachWalk || 0) + 1; acts.push(`길 답 ${dw} ${n}`);
      }
      else if (P.target) {
        const rem = await walkTo(P.target.x, P.target.y, 2.5); acts.push(`걸음 ${P.item} 남은 ${Math.round(rem)}`);
        if (rem < 44 && /\[E\] 키로/.test(P.guide)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('E 누름'); }
      }
      else if (/땅 밖으로 (.+?)으로 조금 걸어/.test(P.guide)) {
        const dw = P.guide.match(/땅 밖으로 (.+?)으로 조금 걸어/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; let cx = 0, cy = 0; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32; if (W(Math.cos(a), Math.sin(a)) === dw) { cx += Math.cos(a); cy += Math.sin(a); } } if (cx || cy) return Math.atan2(cy, cx); } catch (e) {} return null; }, dw).catch(() => null);
        const a = ang == null ? 0 : ang; await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); acts.push(`땅 밖 ${dw}`);
      }
      else if (/조금 걸어 보십시오|물가를 찾으십시오/.test(P.guide)) {
        const a = wander * Math.PI / 4; const rem = await walkTo(L.me.x + Math.cos(a) * 300, L.me.y + Math.sin(a) * 300, 2.5); if (rem > 280) wander = (wander + 1) % 8; acts.push(`걷기 ${wander * 45}°`);
      }
      else if (/\[E\] 키로/.test(P.guide)) {   // [T2493] 가리킨 것이 있을 때만 — 칸 글이 "여기가/여기서/바로 앞"이라 하거나 화면이 지목한 자연물이 손에 닿을 때
        if (/여기가 |여기서 |바로 앞/.test(P.guide) || await pg.evaluate(() => typeof onbAimNow === 'function' && !!onbAimNow()).catch(() => false)) { await pg.keyboard.down('e'); await sleep(3000); await pg.keyboard.up('e'); acts.push('E 누름(목표 없음)'); }
        else (R.noE = R.noE || []).push([sec, P.item, P.guide.slice(0, 160)]); }
      if (acts.length && R.acts.length < 3000) R.acts.push({ sec, acts });
    } catch (e) { if (e !== REDO) throw e; R.redo = (R.redo || 0) + 1; lastAct = lastMv = 0; continue; }
    await sleep(700);
  }
  closeSeg(L);
  try { R.cmp = await pg.evaluate(() => ({ taps: __D.n, bad: __D.bad, rows: __D.rows, torn: __D.torn || [], ren: __D.ren, diff: __D.diff })); } catch (e) {}
  try { R.pile = await pg.evaluate(() => window.__pile); R.cookAns = await pg.evaluate(() => window.__cook); R.meal = await pg.evaluate(() => window.__meal); } catch (e) {}
  try { R.lat = await pg.evaluate(() => window.__lat); } catch (e) { R.latErr = String(e).slice(0, 100); }
  try { R.fok = await pg.evaluate(() => window.__fok || []); R.fokT0 = R.fok.length ? null : null; } catch (e) { R.fokErr = String(e).slice(0, 100); }
  try { R.fish = await pg.evaluate(() => ({ casts: __F.casts, early: __F.early, bites: __F.bites })); } catch (e) { R.fishErr = String(e).slice(0, 100); }
  R.dumps.push([S(), await pg.evaluate(() => { try { return window.__brDump(); } catch (e) { return String(e); } }).catch((e) => String(e))]);
  R.end = { sky: L.sky, hp: L.hp, hunger: L.hunger, thirst: L.thirst, cold: L.cold, inv: L.inv, moods: L.moods, plan: L.plan };
  await snap('9-끝');
  return R;
}
main().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
