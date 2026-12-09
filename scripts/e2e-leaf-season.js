#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly C   ← 야간 세 밤 분할(T238) · 실서버 판 둘 · 실클라 다섯(약 7분)
// @pixel    ← ★[T104] **프레임을 화소로 잰다**(본 캔버스 `toDataURL` → `PNG.sync.read` · 재민 눈용 그림은 `page.screenshot`).
// @bait 2
// =============================================================================
// e2e-leaf-season — 잎 철(가을 물듦 · 겨울 빈 가지)을 눈과 갈라 켬 기본으로 [T1629 · ★재민 판정 114 = 나 · S3]
//   재민 판정 114(12-04): *"단풍과 겨울 빈 가지만 먼저 켜고, 눈은 지붕 · 마당 · 가지에도 얹히게 손본 뒤 켠다."*
//   종전: 수관 철 판(활엽 가을 물듦 · 겨울 잎 짐)은 서버가 적설 칸(`snow` · `T487_SNOW`)을 보낼 때만 섰고, 철이 바뀌는 날 **한 번에** 바뀌었다.
//   이제: 손잡이 `T1629_LEAF_SEASON`(켬 기본 · 서버 env → welcome `uiCfg.leafSeason = { days }`) — 철 판은 **달력**에서 읽고,
//     철 경계 앞 `days` 날에 걸쳐 나무마다 **자리로 정해지는 차례**대로 넘어간다(40-r2 `_t1629Season` · 새 주사위 0 · 벽시계 0).
//
// ★판정 — 카드 하네스 (가) ~ (마):
//   (가) 끔(`T1629_LEAF_SEASON=0`) = 종전 — welcome `uiCfg` 에 칸이 없다(켬 판 `uiCfg` 에서 그 칸 하나를 빼면 글자가 같다) ·
//        달력을 한 해 내내 돌려도 고르는 판이 성목판 그대로 · 철마다 화소가 같다 · 켬 판의 여름 화소 = 끔 판 여름 화소.
//   (나) 켬에서 눈 · 서리 · 눈보라 · 입김 · 계절 소리는 끔 그대로 — 스냅 칸 · 클라 문(적설 · 서리 · 입김 · 눈발 · 계절 소리)이 끔 판과 같다 ·
//        서버 시계를 서리 아침 · 한겨울 밤으로 옮기고 적설을 세워도(테스트 문) 화소가 한 톨도 안 바뀐다 · 끔 판과의 화소 차는 넘어간 나무 상자 안에만.
//   (다) 가을 · 겨울에 활엽 수관이 바뀌고 침엽은 안 바뀐다 — 그날 고르는 판이 표의 그 칸 · 같은 그루 번호(종 표 `tree_species.json` 이 정본 · 사본 0) ·
//        화면에서 바뀐 화소는 **바뀐다고 한 나무의 상자 안에만** 있다(침엽만 덮은 화소 0 바뀜).
//   (라) 결정론 — 두 창(두 사람)이 같은 날 같은 나무에 같은 판 · 같은 화소.
//   (마) 이어짐(연속 원칙 — "입력(날)을 조금 바꾸면 화면이 조금만 바뀐다") — 하루에 넘어가는 활엽 몫의 위 끝 ≤ 2/days ·
//        한 번 넘어가는 데 걸리는 날 ≥ days − 1 · 하루 사이 바뀐 화소 몫 ≤ 넘어감 전체의 절반 · 한 해가 지나 봄에 잎이 돌아온다(그루마다 한 해 넘어감 수 = 칸 수).
//
// ★날은 **주입**한다 — 서버 달력 정본(`server/events.js calendarOf`)이 낸 달력 한 장을 클라에 서버 방송(`sim_village_day`)과
//   **같은 두 줄**(`myCalendar = …; updateHud()`)로 넣는다. 서버 시계는 `fixture-clock`(얼린 시계 · 증인 기다림)으로만 옮긴다. 날짜 · 벽시계 박음 0 —
//   어느 날이 가을 첫날인지 · 한가운데인지는 달력 정본에서 뽑는다.
// ★자리 — 시더 정본(`server/chunk.js generateChunkResources` · 존과 같은 생물대 · 같은 청크 크기)이 고른다: 화면 하나에 활엽 · 침엽 · 버들이
//   다 서고 너무 빽빽하지 않은 숲(좌표를 지어내지 않는다). 광장을 그리로 옮겨(`WRAP_ZONE_PATCH` — e2e-nature 문법) 그 자리에서 잰다.
// ★미끼 둘(파일 안 · 클라 사본을 `route` 로 싣는다 · 바꾼 자리를 센다 — e2e-downed 문법):
//   ① 수관이 다시 적설 칸을 읽는 사본(켬 갈래 문에 `myWeather.snow` 조건 한 겹) → (다) "가을 한가운데 활엽이 가을 판" 빨강
//   ② 이어짐을 끊은 사본(모든 나무의 차례 = 맨 끝 ⇒ 철 첫날 한 번에) → (마) "하루에 넘어가는 몫 ≤ 2/days" 빨강
//
// 사용: node scripts/e2e-leaf-season.js        (그림: $SHOTS — 없으면 판 끝에 지우는 임시 폴더)
// =============================================================================
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');     // 기동 기다리기 정본(사본 0)
const FX = require('./fixture-clock');    // 얼린 시계 · 입장 기다리기 정본(사본 0)
const LT = require('./lib-tmp');          // 판 끝에 지우는 임시 폴더
const { PNG } = require('pngjs');
const ROOT = path.join(__dirname, '..');
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const CH = require(path.join(ROOT, 'server', 'chunk.js'));
const Snow = require(path.join(ROOT, 'server', 'snow.js'));
const Wx = require(path.join(ROOT, 'server', 'weather.js'));
const ZC = require(path.join(ROOT, 'server', 'zone-config.js'));
const TBL = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/trees/tree_species.json'), 'utf8')).species;
const ANCH = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/nature/nature_anchors.json'), 'utf8'));
const CPORT = 3010, ZPORT = 3020;
const TMP = LT.dir('t1629leaf');
const SHOTS = process.env.SHOTS || TMP;
fs.mkdirSync(SHOTS, { recursive: true });
const ZDB = path.join(TMP, 'zone.db'), CDB = path.join(TMP, 'central.db');

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, x) => { if (c) pass++; else fail++; say((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
FB.reapOnExit(procs);
function boot(name, file, env) {
  const p = spawn(process.execPath, [file], { env, stdio: ['ignore', 'pipe', 'pipe'], cwd: ROOT });
  const lg = fs.createWriteStream(path.join(TMP, `${name}.log`)); p.stdout.pipe(lg); p.stderr.pipe(lg);   // 관 비우기(안 읽으면 존이 쓰다 멈춘다)
  procs.push(p); return p;
}
const stop = async (p) => { if (!p) return; try { p.kill('SIGKILL'); } catch (e) { } await new Promise((r) => { if (p.exitCode !== null || p.signalCode) r(); else p.once('exit', r); }); };

// ── 달력 — 정본이 말한다(날짜를 박지 않는다) ────────────────────────────────────────
const cal = (d) => Ev.calendarOf(d);
function firstOf(season, from) { for (let d = Math.max(1, from); d < from + 800; d++) if (cal(d).season === season && cal(d - 1).season !== season) return d; return -1; }
function midOf(season, from) { const c = cal(from); const b = c.season === season ? from - c.dayOfSeason + 1 : firstOf(season, from); return b + Math.floor(cal(b).seasonDays / 2); }
const B_AUT = firstOf('autumn', 1), B_WIN = firstOf('winter', B_AUT), B_SPR2 = firstOf('spring', B_WIN);
const SP1 = midOf('spring', 0), S_MID = midOf('summer', 0), A_MID = midOf('autumn', 0), W_MID = midOf('winter', 0), SP2 = midOf('spring', B_SPR2);
const YEAR = []; for (let d = 0; d <= SP2; d++) YEAR.push(d);   // 첫 해 봄 첫날 → 둘째 해 봄 한가운데(봄에 잎이 돌아오는 것까지)
// 서버 시계 — 서리 아침(그날 강수 0 · 서리가 낀 아침 · e2e-frost 문법)과 한겨울 영하 밤(e2e-snow 문법) · 세계 식이 고른다
const ANC = FX.anchorDays();
let D_FROST = -1; for (let n = ANC.winter - 60; n < ANC.winter + 60 && D_FROST < 0; n++) if (Snow.frostOf(n) > 0 && !(Wx.precipAt(n + 1) > 0)) D_FROST = n + 1;
let D_COLD = ANC.winter; while (FX.expectAt(D_COLD, true).tempC >= 0 && D_COLD < ANC.winter + 60) D_COLD++;

// ── 자리 — 시더 정본이 고른다 ─────────────────────────────────────────────────────
//   화면(1400×900 · 배율 1) 한 장에 든 나무: 가을 판 활엽 ≥ 20 · 버들(겨울 판만) ≥ 2 · 침엽 ≥ 4 · 다 합쳐 45 ~ 90(빽빽하면 상자가 다 겹친다).
const Z = ZC.ZONES.hanbando, CS = CH.CHUNK_SIZE;
const kindOf = (sp) => { const e = TBL[sp]; return !e ? null : e.sprites_autumn ? 'aut' : e.sprites_winter ? 'win' : 'con'; };
const SEASON_NAMES = [...new Set(Object.values(TBL).flatMap((e) => [].concat(e.sprites_autumn || [], e.sprites_winter || [])))];   // 철 판 그림 이름 전부(표가 정본 — "철 판이 그려졌나"의 증인)
function pickSite() {
  const cache = new Map();
  const trees = (cx, cy) => { const k = cx + ',' + cy; if (!cache.has(k)) { let r = []; try { r = CH.generateChunkResources('hanbando', Z.biome, cx, cy, CS, new Set(), 0) || []; } catch (e) { r = []; } cache.set(k, r.filter((t) => t.type === 'tree' && t.sp)); } return cache.get(k); };
  const NX = Math.floor(Z.zoneWidth / CS), NY = Math.floor(Z.zoneHeight / CS);
  let best = null;
  for (let cx = 6; cx < NX - 6; cx += 2) for (let cy = 6; cy < NY - 6; cy += 2) {
    const X = cx * CS + CS / 2, Y = cy * CS + CS / 2; const n = { aut: 0, win: 0, con: 0, all: 0 }; let near = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of trees(cx + i, cy + j)) {
      const ix = (t.x - t.y) - (X - Y), iy = ((t.x + t.y) - (X + Y)) / 2;
      if (Math.hypot(t.x - X, t.y - Y) < 40) near++;
      if (Math.abs(ix) > 640 || iy < -380 || iy > 420) continue;
      n.all++; const k = kindOf(t.sp); if (k) n[k]++;
    }
    if (near || n.aut < 20 || n.win < 2 || n.con < 4 || n.all < 45 || n.all > 90) continue;
    const score = n.aut + 2 * n.con + 2 * n.win;
    if (!best || score > best.score) best = { cx, cy, X, Y, n, score };
  }
  return best;
}

// ── 화소 도구 — 본 캔버스(`#canvas`)의 그린 판 그대로(DOM HUD · 몸 비네트 0) ─────────────────
async function frame(page) {
  const u = await page.evaluate(() => { const c = document.getElementById('canvas'); return c ? c.toDataURL('image/png') : null; }).catch(() => null);
  return u ? PNG.sync.read(Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')) : null;
}
const differs = (a, b, i) => { const j = i * 4; return a.data[j] !== b.data[j] || a.data[j + 1] !== b.data[j + 1] || a.data[j + 2] !== b.data[j + 2]; };
function markDiff(a, b, U) { if (!a || !b) return; for (let i = 0; i < U.length; i++) if (differs(a, b, i)) U[i] = 1; }
// 두 장의 바뀐 화소 — U(흔들리는 화소)와 X(뺄 상자 표)를 뺀 자리에서. inM 이 있으면 그 안 · 밖을 따로 센다.
function diffCount(a, b, U, X, inM) {
  let n = 0, nIn = 0, nOut = 0, seen = 0;
  for (let i = 0; i < U.length; i++) {
    if (U[i] || (X && X[i])) continue;
    seen++;
    if (!differs(a, b, i)) continue;
    n++; if (inM) { if (inM[i]) nIn++; else nOut++; }
  }
  return { n, nIn, nOut, seen };
}
// 빨강일 때 그림 한 장 — 다른 화소를 빨갛게(흔들림 표 · 뺀 상자는 어둡게) · 판정 아님(까닭을 읽는 자리)
function dumpDiff(a, b, U, X, file) {
  const o = new PNG({ width: a.width, height: a.height });
  for (let i = 0; i < U.length; i++) { const j = i * 4, d = !U[i] && !(X && X[i]) && differs(a, b, i), dim = U[i] || (X && X[i]);
    o.data[j] = d ? 255 : (a.data[j] >> (dim ? 3 : 1)); o.data[j + 1] = d ? 0 : (a.data[j + 1] >> (dim ? 3 : 1)); o.data[j + 2] = d ? 0 : (a.data[j + 2] >> (dim ? 3 : 1)); o.data[j + 3] = 255; }
  try { fs.writeFileSync(file, PNG.sync.write(o)); } catch (e) { }
}
// 두 장에서 **티 나게** 다른 화소 수(채널 차 합 ≥ thr) — 두 창(두 클라) 견줌에서만 쓴다.
//   ★실측(이 카드 5 ~ 7판): 같은 날 두 창이 화면 아래 끝 수풀 한 자리에서 447 화소 갈렸는데 426 화소는 채널 합 차 4 아래 · 나머지도 16 아래
//   (평균 색 같음) — 먼 개체 비침(`vis` = 카메라에서 떨어진 거리의 연속 함수)이 클라마다 반올림을 달리 탄 몫이다. 잎 판이 갈리면
//   (성목 ↔ 가을 잎) 채널 합 차가 수십 ~ 수백이라 이 문턱이 가른다(같은 창 안 견줌은 문턱 없이 0 을 요구한다).
function diffCountT(a, b, U, X, thr) {
  let n = 0, faint = 0, seen = 0;
  for (let i = 0; i < U.length; i++) {
    if (U[i] || (X && X[i])) continue;
    seen++;
    const j = i * 4, d = Math.abs(a.data[j] - b.data[j]) + Math.abs(a.data[j + 1] - b.data[j + 1]) + Math.abs(a.data[j + 2] - b.data[j + 2]);
    if (d >= thr) n++; else if (d) faint++;
  }
  return { n, faint, seen };
}
function boxMask(W, H, boxes) { const M = new Uint8Array(W * H); for (const b of boxes) { const x0 = Math.max(0, Math.floor(b[0])), y0 = Math.max(0, Math.floor(b[1])), x1 = Math.min(W, Math.ceil(b[2])), y1 = Math.min(H, Math.ceil(b[3])); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) M[y * W + x] = 1; } return M; }
const countMask = (M, U) => { let n = 0; for (let i = 0; i < M.length; i++) if (M[i] && !U[i]) n++; return n; };
// 흔들림 표 — 같은 상태에서 여러 장을 찍어 다른 화소를 모은다(물 셰이더 · 숨쉬는 몸 · 그 밖 늘 움직이는 것)
async function learn(page, U, n) { let a = await frame(page); for (let k = 0; k < n; k++) { await sleep(300); const b = await frame(page); markDiff(a, b, U); a = b; } return a; }
// 설 때까지 — 잇단 장이 흔들리는 화소 밖에서 `need` 번 내리 같을 때까지(그림 받기 · 카메라 트윈) · 선 장을 낸다(못 서면 null).
//   ★판 머리는 먼저 `bakeWait`(산 띠 굽기가 멎을 때까지) → `learn`(늘 흔들리는 것) → 이것 — 차례가 바뀌면 흔들림 표가 굽는 산비탈을 먹는다(아래 실측).
async function settle(page, U, need) {
  let a = await frame(page), same = 0;
  for (let k = 0; k < 80; k++) {
    await sleep(400);
    const b = await frame(page);
    if (a && b && diffCount(a, b, U).n === 0) { if (++same >= (need || 2)) return b; } else same = 0;
    a = b;
  }
  return null;
}
// 날 주입 — 서버 방송(`sim_village_day`)과 같은 두 줄 · 그 뒤 **그날 고른 판의 그림이 다 받아질 때까지** 기다린다
//   (아직이면 그 판은 성목판으로 그려진다 — 빈 칸 번쩍임 0 규약). ★실측(이 카드 2판): 받기 전 두 장이 같아 "섰다"고 읽혀
//   가을 장이 반쯤 성목판이었다(넘어가는 첫날에 몰려 바뀌었다) ⇒ 그리는 그림(`__treeSpriteFor` · 받기 대체 포함) = 고른 판(`__leafPlates`)이 될 때까지.
async function feed(page, d) {
  const set = await page.evaluate((C) => { myCalendar = C; try { updateHud(); } catch (e) { } return !!(myCalendar && myCalendar.day === C.day); }, cal(d)).catch(() => false);
  for (let k = 0; k < 60; k++) {
    const miss = await page.evaluate(() => {
      const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; if (!P) return -1;
      let m = 0; P.trees.forEach((t, i) => { if ((window.__treeSpriteFor(t[0], t[1], t[2], false) || '') !== P.dict[P.rows[i].charCodeAt(0) - 48]) m++; });
      return m;
    }).catch(() => -1);
    if (miss <= 0) break;
    await sleep(300);
  }
  return set;
}
// 그날(들) 고르는 판 표 — 그리는 함수에 묻는다(`__leafPlates` · 없으면 null)
async function plates(page, days, list) {
  const r = await page.evaluate((a) => (window.__leafPlates ? window.__leafPlates(a[0], a[1]) : null), [days.map(cal), list || null]).catch(() => null);
  if (!r) return null;
  return { on: r.on, trees: r.trees, rows: r.rows.map((s) => Array.from(s, (ch) => r.dict[ch.charCodeAt(0) - 48])) };
}
// 나무 상자(화면 · 그리는 식 그대로: 줄기 밑면 앵커 · 높이 h × 1.3 · 폭 = 그림 비) — 판 이름으로 비를 읽는다(철 판은 짝 성목판과 틀이 같다 · test-snow ⑦l)
async function treeBoxes(page, trees, plate0) {
  const pts = await page.evaluate((T) => T.map((t) => { const s = window.__w2s(t[1], t[2]); const s1 = window.__w2s(t[1] + 1, t[2]); return [s.px, s.py, s1.px - s.px]; }), trees).catch(() => null);
  if (!pts) return null;
  return trees.map((t, i) => {
    const [px, py, z] = pts[i], a = ANCH[plate0[i]], asp = a && a.h ? a.w / a.h : 1;
    const dh = (t[3] || 60) * 1.3 * z, dw = dh * asp;
    return [px - dw / 2 - 3, py - dh - 3, px + dw / 2 + 3, py + (t[3] || 60) * 0.25 * z + 3];
  });
}
async function enter(browser, route) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  if (route) await ctx.route('**/client/40-r2-sprites.js*', route);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => say('  [클라 오류] ' + String(e.message).slice(0, 160)));
  await page.goto(`http://localhost:${CPORT}/`);
  await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) { }
  const w = await FX.waitInWorld(page);
  // 잡음 걷기 — 바람(풀 카펫)·하늘(비·눈 획). 재는 것은 수관이다(T98 §4-c · T104 ⑤d).
  await page.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; }).catch(() => {});
  await page.waitForFunction(() => typeof window.__rainForce === 'function', { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => { if (typeof window.__rainForce === 'function') window.__rainForce({ precip: 0 }); }).catch(() => {});
  await page.waitForFunction(() => !!(window.__treeSpeciesTable && window.__treeSpeciesTable()), { timeout: 60000 }).catch(() => {});
  return { ctx, page, inWorld: w.ok };
}
// (바) 접속 직후 첫 프레임 — **냉캐시**(새 창 = 빈 HTTP 캐시)가 접속 단추를 누른 순간부터 프레임마다 (고른 철 판 ↔ 그린 판)을 센다.
//   서버 시계를 그 철 한가운데에 세운 창(E)을 두고 새 창이 접속한다(날은 `fixture-clock` 이 주입 — 날짜를 박지 않는다).
//   분류(그린 나무가 있는 프레임만 · 세계 첫 그림을 미룬 판 `__leafHold` 는 아무것도 안 그렸으니 안 센다):
//     noTable = 종 표 전에 그려짐(옛 열두 장 해시 · 성목판) · miss = 표는 있고 고른 철 판 그림을 아직 못 받아 성목판으로 그려짐 · ok = 고른 철 판이 다 그려짐.
//   ★틀린 철 판으로 그려진 프레임 = noTable + miss(가을 · 겨울 접속에서 0 이어야 한다). 끔은 철 판을 안 고르니 종전 그대로(미룸 0 · 철 판 0).
const FF_HOOK = (names) => {
  const S = new Set(names); window.__ff = [];
  const o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => o((ts) => { cb(ts); try {
    const g = document.getElementById('game'); if (!(g && !g.classList.contains('hidden'))) return;
    const f = { t: performance.now(), w: !!(window.__inWorld && window.__inWorld()), tbl: !!(window.__treeSpeciesTable && window.__treeSpeciesTable()), ls: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) ? 1 : 0, n: 0, picked: 0, drawn: 0, h: 0 };
    const H = window.__leafHold ? window.__leafHold() : null; if (H && H.held > 0 && !H.done) f.h = 1;
    if (f.tbl && window.__leafPlates && typeof myCalendar !== 'undefined' && myCalendar) { const P = window.__leafPlates([myCalendar]); if (P) { f.n = P.trees.length; P.trees.forEach((t, i) => { const p = P.dict[P.rows[i].charCodeAt(0) - 48], d = window.__treeSpriteFor(t[0], t[1], t[2], false) || ''; if (S.has(p)) f.picked++; if (S.has(d)) f.drawn++; }); } }
    else { let n = 0; for (const c of conns.values()) if (c.resources) for (const r of c.resources.values()) if (r.type === 'tree') n++; f.n = n; }
    window.__ff.push(f);
  } catch (e) { } });
};
async function firstFrames(browser, E, day) {
  const fx = await FX.setClock(E.page, { day, night: false });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(FF_HOOK, SEASON_NAMES);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => say('  [클라 오류] ' + String(e.message).slice(0, 160)));
  await page.goto(`http://localhost:${CPORT}/`);
  await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
  const t0 = await page.evaluate(() => { const b = document.getElementById('enter'); const t = performance.now(); if (b) b.click(); return t; }).catch(() => null);
  let fr = [];
  for (let k = 0; k < 80; k++) {   // 철 판이 다 그려진 프레임이 20 개 쌓일 때까지(끔은 그린 나무가 있는 프레임 20 개) · 위 끝 40초
    await sleep(500);
    fr = await page.evaluate(() => window.__ff || []).catch(() => fr);
    if (fr.filter((f) => f.w && !f.h && f.n > 0 && (f.picked > 0 ? f.drawn >= f.picked : f.tbl && f.ls === 0)).length >= 20) break;
  }
  await ctx.close().catch(() => {});
  const T = fr.filter((f) => f.w && !f.h && f.n > 0), held = fr.filter((f) => f.w && f.h);
  const noTable = T.filter((f) => !f.tbl).length, miss = T.filter((f) => f.tbl && f.picked > 0 && f.drawn < f.picked).length;
  const okN = T.filter((f) => f.tbl && f.picked > 0 && f.drawn >= f.picked).length, firstOk = T.find((f) => f.tbl && f.picked > 0 && f.drawn >= f.picked);
  return { clock: fx.ok, drawn: T.length, held: held.length, heldMs: held.length ? Math.round(held[held.length - 1].t - held[0].t) : 0, noTable, miss, ok: okN,
    ls: T.filter((f) => f.ls).length, pickedAny: T.filter((f) => f.picked > 0).length, firstDrawnMs: T[0] && t0 != null ? Math.round(T[0].t - t0) : null, firstOkMs: firstOk && t0 != null ? Math.round(firstOk.t - t0) : null, maxPicked: Math.max(0, ...T.map((f) => f.picked)) };
}
// 자리로 옮기고 카메라가 설 때까지(서버 권위 자리가 그 칸에 닿을 때까지 · 그 뒤 화면이 설 때까지)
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
// 세계가 설 때까지 — 둘레 청크의 자원이 다 들어오고(개수) 서버가 열매 비트를 다시 정산해 보낸 것(열매 단 나무 수)이 멎을 때까지.
//   ★실측(이 카드 1판): 들어선 지 몇 초 안에 찍은 여름 장과 그 뒤 장이 34,520 화소 갈렸다 — 수관이 아니라 늦게 든 개체였다.
//   서버 시계를 옮기면(`__e2e_clock`) 철 쓸기가 열매 비트를 뒤집어 열매판이 갈린다(세계 일 · 잎 철과 무관) — 그것도 멎을 때까지 기다린다.
async function waitWorld(page) {
  const sig = () => page.evaluate(() => { let n = 0, f = 0; for (const c of conns.values()) if (c.resources) for (const r of c.resources.values()) { n++; if (r.fruitNow) f++; } return n + ':' + f; }).catch(() => null);
  let last = null, same = 0;
  for (let k = 0; k < 60 && same < 4; k++) { await sleep(700); const s = await sig(); if (s && s === last) same++; else same = 0; last = s; }
  return same >= 4 ? last : null;
}
// 산 띠 굽기가 멎을 때까지 — `__mtDbg.mt3bakeN`(구운 띠 수)이 다섯 번 내리 같을 때까지(0.5초 간격).
//   ★실측(이 카드 3 · 4판): 자리에 선 뒤 13초쯤 산 띠가 여러 판에 걸쳐 굽힌다(이 상자 · 소프트웨어 GL). 그 사이 두 장이 우연히 같아 "섰다"고 읽혔고
//   흔들림 표가 산비탈 62만 화소(화면 절반)를 먹어 그 위 수관을 못 쟀다(여름 → 가을 바뀐 화소 3.8만 ↔ 제대로 재면 14만).
//   굽기가 끝난 뒤에도 늘 움직이는 것(서 있는 몸의 숨 · 약 330 화소)은 남는다 — 그것은 `learn` 이 흔들림 표에 적는다.
async function bakeWait(page) {
  let last = null, same = 0;
  for (let k = 0; k < 120 && same < 5; k++) { await sleep(500); const n = await page.evaluate(() => (window.__mtDbg ? window.__mtDbg.mt3bakeN : null)).catch(() => null); if (n !== null && n === last) same++; else same = 0; last = n; }
  return same >= 5;
}
const plateIdx = (sp, nm) => (TBL[sp] && TBL[sp].sprites ? TBL[sp].sprites.indexOf(nm) : -1);
// 그날 그 그루가 골라야 할 판(철 한가운데 — 넘어가는 날 밖): 종 표의 칸 · 같은 그루 번호
const wantMid = (sp, i, season) => { const e = TBL[sp]; const k = season === 'autumn' ? 'sprites_autumn' : season === 'winter' ? 'sprites_winter' : null; return (k && e[k]) ? e[k][i] : e.sprites[i]; };
// (마) 이어짐 — 표에서: 날마다 넘어간 활엽 몫 · 넘어감 덩이(붙은 날끼리) · 그루마다 한 해 넘어감 수
function flow(P, days) {
  const dec = []; P.trees.forEach((t, i) => { if (kindOf(t[0]) === 'aut' || kindOf(t[0]) === 'win') dec.push(i); });
  let maxF = 0, maxAt = -1; const chDays = [];
  for (let j = 1; j < days.length; j++) {
    let c = 0; for (const i of dec) if (P.rows[i][j] !== P.rows[i][j - 1]) c++;
    const f = dec.length ? c / dec.length : 0;
    if (c) chDays.push(days[j]);
    if (f > maxF) { maxF = f; maxAt = days[j]; }
  }
  const runs = []; for (const d of chDays) { const L = runs[runs.length - 1]; if (L && d - L[L.length - 1] <= 2) L.push(d); else runs.push([d]); }
  const perTree = P.trees.map((t, i) => { let c = 0; for (let j = 1; j < days.length; j++) if (P.rows[i][j] !== P.rows[i][j - 1]) c++; return c; });
  return { dec: dec.length, maxF, maxAt, runs, perTree };
}
const rate = (a, b) => (b ? (a / b).toFixed(3) : '-');

// ── 판 하나(존 기동 → 입장 → 자리) ────────────────────────────────────────────────
function zoneEnv(extra) {
  const env = Object.assign({}, process.env);
  for (const k of ['T1629_LEAF_SEASON', 'T487_SNOW', 'T500_WINTER_FX', 'T492_SEASON_AMB']) delete env[k];   // 손잡이 넷은 이 하네스가 정한다(기본 = env 없음)
  env.T487_SNOW = '0';   // [T1980] 눈 켬 기본 — 이 하네스의 "기본 = env 없음" 판은 눈 끔이었다(마을 끈 존이라 켜면 눈 모형이 1970 부터 셈) · 켬 판은 extra 가 `=1` 로 덧씀
  env.T1653_LEAF_DATES = '0';   // [T1653] 이 하네스는 T1629 의 날짜(철 경계 앞 열흘)를 잰다 — 달력의 날 길(T1653 · 켬 기본)은 `test-leaf-dates.js` 가 잰다. 끔 = T1629 종전 · 화소 같음
  env.T1658_FRUIT_OVER = '0';   // [T1658] 열매 나무를 종전 `_a`(가을 잎 + 열매 한 장)로 재는 하네스 — 열매를 철 판 위에 얹는 길(켬 기본)은 `test-leaf-fruit.js` 가 잰다. 끔 = 종전 · 화소 같음
  return Object.assign(env, {
    PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
  }, extra || {});
}

(async () => {
  say('=== 잎 철 — 가을 물듦 · 겨울 빈 가지를 눈과 갈라 켬 기본으로(T1629) ===');
  say(`    달력(정본): 가을 첫날 ${B_AUT}(${cal(B_AUT).label}) · 겨울 첫날 ${B_WIN} · 둘째 봄 첫날 ${B_SPR2} · 한가운데 봄 ${SP1} · 여름 ${S_MID} · 가을 ${A_MID} · 겨울 ${W_MID} · 둘째 봄 ${SP2}`);
  ok(B_AUT > 0 && B_WIN > B_AUT && B_SPR2 > B_WIN && SP2 > B_SPR2 && D_FROST > 0 && D_COLD > 0,
    '전제: 달력 정본에서 철 경계 · 한가운데 · 서리 아침 · 영하 밤을 뽑았다', `서리 아침 ${D_FROST} · 영하 밤 ${D_COLD}`);
  const SITE = pickSite();
  ok(!!SITE, '전제: 시더 정본이 자리를 골랐다(화면 하나에 가을 판 활엽 · 버들 · 침엽)', SITE ? `청크 (${SITE.cx},${SITE.cy}) · 화면 안 활엽 ${SITE.n.aut} · 버들 ${SITE.n.win} · 침엽 ${SITE.n.con} · 다 ${SITE.n.all}` : '');
  if (!SITE) { say('\n=== 자리 없음 — 멈춤 ==='); process.exit(1); }
  const SPOT = [Math.floor(SITE.X / 32) * 32 + 16, Math.floor(SITE.Y / 32) * 32 + 16];
  // 하늘 시계를 한낮에 묶고(e2e-snow 래퍼 문법) 광장을 그 자리로 옮긴다(e2e-nature 래퍼 문법) — 판 둘이 같은 빛 · 같은 자리여야 한다
  const WRAP = path.join(TMP, 'zone-wrap.js');
  fs.writeFileSync(WRAP, `const path=require('path');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d; cfg.WORLD.worldEpoch=Date.now()-Math.round(d*0.25);
Object.assign(cfg.ZONES.hanbando,{ mainSquare: { x: ${SPOT[0]}, y: ${SPOT[1]}, name: '잎 철 프로브' } });
require(path.join(ROOT,'server','zone.js'));`);
  const cenv = Object.assign({}, process.env, { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const central = boot('central', path.join(ROOT, 'server', 'central.js'), cenv);
  const cu = await FB.waitUp(central, /central server up on/, { name: 'central' });
  if (!cu.ok) { say(cu.why); process.exit(1); }
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const R = {};   // 판 사이에 넘기는 잰 값

  // ══ 끔 판 — T1629_LEAF_SEASON=0 ═══════════════════════════════════════════════════
  say('\n[끔 판 — T1629_LEAF_SEASON=0]');
  let z = boot('zone-off', WRAP, zoneEnv({ T1629_LEAF_SEASON: '0' }));
  let zu = await FB.waitUp(z, /zone server up on/, { name: 'zone(끔)', capMs: 300000 });
  ok(zu.ok, '존 기동(끔)');
  if (!zu.ok) { say(zu.why); await browser.close(); process.exit(1); }
  let E = await enter(browser);
  ok(E.inWorld, '입장(끔)');
  let ABS = await warp(E.page, SPOT);
  ok(!!ABS, `자리에 섰다(끔) — 존 칸 (${SPOT[0]}, ${SPOT[1]})`);
  const U = new Uint8Array(1400 * 900);   // 흔들리는 화소(판 둘 · 창 둘 · 미끼 판이 같이 모은다)
  ok(!!(await waitWorld(E.page)) && await bakeWait(E.page), '전제: 세계가 섰다(끔) — 둘레 개체 · 열매 비트 · 산 띠 굽기가 멎었다');
  await feed(E.page, S_MID);
  await learn(E.page, U, 10); let f = await settle(E.page, U);
  const uFrac = () => { let n = 0; for (let i = 0; i < U.length; i++) n += U[i]; return n / U.length; };
  ok(!!f && uFrac() < 0.25, '전제: 화면이 섰다(끔) · 늘 흔들리는 화소(물 · 숨쉬는 몸 …)는 화면의 1/4 아래 — 잴 자리가 남았다', `흔들림 ${(uFrac() * 100).toFixed(1)}%`);
  const uiOff = await E.page.evaluate(() => (window.__uiCfg ? window.__uiCfg() : null)).catch(() => null);
  ok(!!uiOff && !('leafSeason' in uiOff), '★(가)ⓐ 끔 판 welcome `uiCfg` 에 `leafSeason` 칸이 **없다**(종전 글자)', uiOff ? `칸 ${Object.keys(uiOff).length}개` : '');
  const PA = await plates(E.page, YEAR);
  const nTrees = PA ? PA.trees.length : 0;
  const fixedA = PA ? PA.rows.filter((row, i) => row.every((nm) => nm === TBL[PA.trees[i][0]].sprites[plateIdx(PA.trees[i][0], row[0])])).length : -1;
  ok(!!PA && nTrees >= 100 && fixedA === nTrees,
    `★(가)ⓑ 끔 판 — 달력을 한 해(${YEAR.length}날) 돌려도 나무마다 **성목판 그대로**(철 판 0 · 종전 T487 끔 길)`, PA ? `${fixedA}/${nTrees}그루` : '훅 `__leafPlates` 없음');
  const FA = {};
  for (const [tag, d] of [['S', S_MID], ['A', A_MID], ['W', W_MID], ['SP2', SP2]]) {
    await feed(E.page, d); FA[tag] = await settle(E.page, U);
  }
  const offSame = ['A', 'W', 'SP2'].map((k) => (FA.S && FA[k] ? diffCount(FA.S, FA[k], U).n : -1));
  ok(offSame.every((n) => n === 0), '★(가)ⓒ 끔 판 — 여름 · 가을 · 겨울 · 둘째 봄 화소가 **한 톨도 안 다르다**(달력이 수관을 안 바꾼다 = 종전 화소)', `바뀐 화소 ${offSame.join(' · ')}`);
  await E.page.screenshot({ path: path.join(SHOTS, 'off-autumn.png') }).catch(() => {});
  // (나) 끔 판의 겨울 이펙트 장 — 한겨울 달력 · 서리 아침 서버 시계 · 적설 1(테스트 문) — 켬 판이 같은 것을 찍어 견준다
  const winterFx = async (page) => {
    await feed(page, W_MID);
    const fz = await FX.setClock(page, { day: D_FROST, night: false });
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_snow', snow: 1 })).catch(() => {});
    const ws = await waitWorld(page);
    const fr = await settle(page, U);
    const wk = await page.evaluate(() => (window.__wx ? Object.keys(window.__wx() || {}).sort().join(',') : null)).catch(() => null);
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_snow', snow: null })).catch(() => {});
    return { ok: fz.ok && !!ws && !!fr, fr, wk };
  };
  R.wfOff = await winterFx(E.page);
  ok(R.wfOff.ok, `전제: 끔 판 — 한겨울 달력 · 서리 아침(day ${D_FROST}) · 적설 1 을 세우고 화면이 섰다`, `스냅 칸 ${R.wfOff.wk}`);
  // (나) 끔 판의 문 — 켬 판과 견줄 값(같은 몸 · 같은 시계 · 같은 억지 눈발)
  const gates = async (page) => {
    await page.evaluate(() => window.__rainForce({ precip: 1, tempC: -6, wind: 0.6 })).catch(() => {});
    await sleep(700);
    const g = await page.evaluate(() => ({
      wx: window.__wx ? Object.keys(window.__wx() || {}).sort().join(',') : null,
      snow: typeof _gtSnowNow === 'function' ? _gtSnowNow() : null, frost: typeof _gtFrostNow === 'function' ? _gtFrostNow() : null,
      breath: window.__breathDbg ? (({ on, n }) => ({ on, n }))(window.__breathDbg()) : null,
      rain: window.__rainDbg ? (({ on, kind, tilt }) => ({ on, kind, tilt }))(window.__rainDbg()) : null,
      amb: typeof sfxSeasonOn === 'function' ? sfxSeasonOn() : null,
    })).catch(() => null);
    await page.evaluate(() => window.__rainForce({ precip: 0 })).catch(() => {});
    return g;
  };
  const fxA = await FX.setClock(E.page, { day: D_COLD, night: true });
  R.gOff = await gates(E.page);
  ok(fxA.ok && !!R.gOff, `전제: 끔 판 — 서버 시계를 한겨울 영하 밤에 세우고 문을 읽었다 (day ${D_COLD} · ${fxA.got && fxA.got.tempC}℃)`, JSON.stringify(R.gOff));
  // (바) 접속 직후 첫 프레임 — 끔: 철 판을 안 고르니 종전 그대로(세계 첫 그림을 미루지 않는다 · 철 판 0 · 달력 철에 상관없이)
  for (const [nm, dd] of [['가을', A_MID], ['겨울', W_MID]]) {
    const ff = await firstFrames(browser, E, dd);
    ok(ff.clock && ff.held === 0 && ff.ls === 0 && ff.pickedAny === 0 && ff.drawn >= 20,
      `★(바)ⓐ 끔 · ${nm} 접속 첫 프레임 — 그리기를 미루지 않고(미룬 판 0) 철 판을 안 고른다(종전 그대로)`, `그린 판 ${ff.drawn} · 미룬 판 ${ff.held} · 철 판 칸 ${ff.ls} · 철 판 고른 판 ${ff.pickedAny} · 첫 그린 ${ff.firstDrawnMs}ms`);
    R['ffOff' + dd] = ff;
  }
  await E.ctx.close().catch(() => {});
  await stop(z);

  // ══ 켬 판 — 기본(env 없음) ════════════════════════════════════════════════════════
  say('\n[켬 판 — 기본(env 없음)]');
  z = boot('zone-on', WRAP, zoneEnv());
  zu = await FB.waitUp(z, /zone server up on/, { name: 'zone(켬)', capMs: 300000 });
  ok(zu.ok, '존 기동(켬)');
  if (!zu.ok) { say(zu.why); await browser.close(); process.exit(1); }
  E = await enter(browser);
  ok(E.inWorld, '입장(켬)');
  ABS = await warp(E.page, SPOT);
  ok(!!ABS, '자리에 섰다(켬) — 끔 판과 같은 칸');
  ok(!!(await waitWorld(E.page)) && await bakeWait(E.page), '전제: 세계가 섰다(켬)');
  await feed(E.page, S_MID);
  await learn(E.page, U, 10); f = await settle(E.page, U);
  ok(!!f && uFrac() < 0.25, '전제: 화면이 섰다(켬) · 늘 흔들리는 화소는 화면의 1/4 아래', `흔들림(두 판 합) ${(uFrac() * 100).toFixed(1)}%`);
  const uiOn = await E.page.evaluate(() => (window.__uiCfg ? window.__uiCfg() : null)).catch(() => null);
  const DAYS = uiOn && uiOn.leafSeason && uiOn.leafSeason.days > 0 ? Math.floor(uiOn.leafSeason.days) : 0;
  const strip = (u) => { const o = Object.assign({}, u || {}); delete o.leafSeason; return JSON.stringify(o); };
  ok(DAYS >= 2, `★(가)ⓓ 켬 판 welcome \`uiCfg.leafSeason.days\` = ${DAYS}(넘어가는 날 수 — 서버 env 가 정본)`);
  ok(!!uiOff && !!uiOn && strip(uiOn) === JSON.stringify(uiOff), '★(가)ⓔ 켬 판 `uiCfg` 에서 `leafSeason` 칸 하나를 빼면 끔 판 글자와 **같다**(새 칸은 그 하나)');

  // (다) 고르는 판 — 철 한가운데마다 종 표의 그 칸 · 같은 그루 번호
  const PB = await plates(E.page, YEAR);
  const di = (d) => YEAR.indexOf(d);
  const midBad = [], kinds = { aut: 0, win: 0, con: 0 };
  if (PB) PB.trees.forEach((t, i) => {
    const sp = t[0], k = kindOf(sp), g = plateIdx(sp, PB.rows[i][di(S_MID)]);
    if (k) kinds[k]++;
    for (const [d, s] of [[SP1, 'spring'], [S_MID, 'summer'], [A_MID, 'autumn'], [W_MID, 'winter'], [SP2, 'spring']]) {
      if (g < 0 || PB.rows[i][di(d)] !== wantMid(sp, g, s)) { midBad.push(`${sp}@${d}=${PB.rows[i][di(d)]}`); break; }
    }
  });
  const dabCheck = (P) => {   // (다) 가을 한가운데 — 가을 판이 있는 활엽은 전부 가을 판 · 침엽은 성목판(미끼 ① 이 같은 자로 잰다)
    if (!P) return { ok: false, aut: 0, autOk: 0, con: 0, conOk: 0 };
    let aut = 0, autOk = 0, con = 0, conOk = 0;
    P.trees.forEach((t, i) => { const sp = t[0], g = plateIdx(sp, P.rows[i][0]), nm = P.rows[i][1];
      if (kindOf(sp) === 'aut') { aut++; if (g >= 0 && nm === TBL[sp].sprites_autumn[g]) autOk++; }
      if (kindOf(sp) === 'con') { con++; if (g >= 0 && nm === TBL[sp].sprites[g]) conOk++; } });
    return { ok: aut >= 20 && autOk === aut && con >= 3 && conOk === con, aut, autOk, con, conOk };
  };
  const PBd = await plates(E.page, [S_MID, A_MID]);
  R.dab = dabCheck(PBd);
  ok(!!PB && PB.trees.length >= 100 && kinds.aut >= 20 && kinds.win >= 1 && kinds.con >= 3,
    '전제: 켬 판 클라가 아는 나무에 가을 판 활엽 · 버들(겨울 판만) · 침엽이 다 있다', `${PB ? PB.trees.length : 0}그루 · 활엽 ${kinds.aut} · 버들 ${kinds.win} · 침엽 ${kinds.con}`);
  ok(!!PB && midBad.length === 0,
    '★★(다)ⓐ 철 한가운데마다 고르는 판 = 종 표의 그 칸 · **같은 그루 번호**(봄 · 여름 = 성목판 · 가을 = `sprites_autumn` · 겨울 = `sprites_winter` · 칸이 없는 종 = 성목판 · 둘째 해 봄 = 성목판)',
    midBad.slice(0, 4).join(' ') || `${PB ? PB.trees.length : 0}그루 × 철 다섯`);
  ok(R.dab.ok, '★★(다)ⓑ 가을 한가운데 — 가을 판이 있는 활엽은 **전부 가을 판** · 침엽은 성목판 그대로', `활엽 ${R.dab.autOk}/${R.dab.aut} · 침엽 ${R.dab.conOk}/${R.dab.con}`);

  // (마) 이어짐 — 표에서
  const fl = PB ? flow(PB, YEAR) : null;
  const marCheck = (F, W) => !!F && W > 0 && F.maxF <= 2 / W && F.runs.length === 3 && F.runs.every((r) => r.length >= W - 1);
  R.mar = fl;
  const wantN = (sp) => { const e = TBL[sp]; return (e.sprites_autumn && e.sprites_winter) ? 3 : (e.sprites_autumn || e.sprites_winter) ? 2 : 0; };   // 활엽 = 물듦 · 잎 짐 · 잎 돎(3) · 칸 하나뿐인 종(버들 = 잎 짐 · 잎 돎) 2 · 침엽 0
  const cntBad = PB ? PB.trees.filter((t, i) => fl.perTree[i] !== wantN(t[0])).length : -1;
  ok(marCheck(fl, DAYS),
    `★★(마)ⓐ 이어짐 — 하루에 넘어가는 활엽 몫의 위 끝 ≤ 2/days · 넘어감은 한 해 세 번(물듦 · 잎 짐 · 잎 돎) · 한 번에 ≥ days − 1 날`,
    fl ? `위 끝 ${fl.maxF.toFixed(3)}(${cal(fl.maxAt).label}) ≤ ${DAYS ? (2 / DAYS).toFixed(3) : '-'} · 덩이 ${fl.runs.map((r) => `${cal(r[0]).label}~${r.length}날`).join(' · ')}` : '');
  ok(cntBad === 0, '★(마)ⓑ 그루마다 한 해 넘어감 수 = 칸 수(활엽 3 · 버들 2 · 침엽 0) — 한 해 지나 봄에 잎이 돌아오고 사이에 되돌이 0', `어긋난 그루 ${cntBad}`);

  // 화소 — 철 한가운데 · 넘어가는 열하루 · 둘째 봄
  const FB2 = {};
  for (const [tag, d] of [['S', S_MID], ['A', A_MID], ['W', W_MID], ['SP2', SP2]]) { await feed(E.page, d); FB2[tag] = await settle(E.page, U); }
  ok(Object.values(FB2).every(Boolean), '전제: 켬 판 철마다 화면이 섰다');
  const vis = PB ? PB.trees.map((t, i) => i) : [];
  const plate0 = PB ? PB.rows.map((r) => r[di(S_MID)]) : [];
  const boxes = PB ? await treeBoxes(E.page, PB.trees, plate0) : null;
  const changedBox = (d0, d1) => (PB && boxes ? vis.filter((i) => PB.rows[i][di(d0)] !== PB.rows[i][di(d1)]).map((i) => boxes[i]) : []);
  // 사람 상자(내 몸 · 이름표) — 두 판 · 두 창은 사람(색 · 이름)이 다르다 ⇒ 판 사이 · 창 사이 견줌에서만 뺀다
  const me = await E.page.evaluate((a) => window.__w2s(a[0], a[1]), ABS).catch(() => null);
  const PBOX = me ? boxMask(1400, 900, [[me.px - 70, me.py - 150, me.px + 70, me.py + 40]]) : null;
  const pix = (k0, k1, d0, d1) => {
    const ch = boxMask(1400, 900, changedBox(d0, d1)), r = diffCount(FB2[k0], FB2[k1], U, null, ch);
    const conOnly = boxes ? boxMask(1400, 900, vis.filter((i) => kindOf(PB.trees[i][0]) === 'con').map((i) => boxes[i])) : null;
    let conPx = 0, conCh = 0; if (conOnly) for (let i = 0; i < ch.length; i++) if (conOnly[i] && !ch[i] && !U[i]) { conPx++; if (differs(FB2[k0], FB2[k1], i)) conCh++; }
    return Object.assign(r, { box: countMask(ch, U), conPx, conCh });
  };
  const pSA = FB2.S && FB2.A ? pix('S', 'A', S_MID, A_MID) : null, pAW = FB2.A && FB2.W ? pix('A', 'W', A_MID, W_MID) : null;
  for (const [nm, p] of [['여름 → 가을', pSA], ['가을 → 겨울', pAW]]) {
    ok(!!p && p.nIn >= 0.02 * p.box && p.nOut === 0 && p.conPx >= 200 && p.conCh === 0,
      `★★(다)ⓒ 화면 ${nm} — 바뀐 화소는 **바뀐다고 한 나무의 상자 안에만**(밖 0) · 그 상자는 실제로 바뀐다 · 침엽만 덮은 화소 0 바뀜`,
      p ? `안 ${p.nIn}/${p.box}(${rate(p.nIn, p.box)}) · 밖 ${p.nOut} · 침엽만 ${p.conCh}/${p.conPx}` : '');
  }
  const back = FB2.S && FB2.SP2 ? diffCount(FB2.S, FB2.SP2, U).n : -1;
  ok(back === 0, '★(마)ⓒ 화면 — 둘째 해 봄 한가운데 = 첫 해 여름 한가운데(잎이 다 돌아왔다 · 화소 한 톨도 안 다르다)', `바뀐 화소 ${back}`);
  // 넘어가는 날들(가을 첫날 앞 days 날 → 첫날) — 하루 사이 바뀐 화소 몫
  const seq = []; for (let d = B_AUT - DAYS; d <= B_AUT; d++) seq.push(d);
  const FS = [];
  for (const d of (DAYS ? seq : [])) {
    await feed(E.page, d); FS.push(await settle(E.page, U));
    if (d === seq[Math.floor(seq.length / 2)]) await E.page.screenshot({ path: path.join(SHOTS, `on-turning-${d}.png`) }).catch(() => {});
  }
  if (FS.length && FS.every(Boolean)) {
    const tot = diffCount(FS[0], FS[FS.length - 1], U).n, per = [];
    for (let j = 1; j < FS.length; j++) per.push(diffCount(FS[j - 1], FS[j], U).n);
    const mx = Math.max(...per), nz = per.filter((n) => n > 0).length, sum = per.reduce((a, b) => a + b, 0);
    R.flowPx = { tot, per };
    ok(tot >= 2000 && mx <= 0.5 * tot && nz >= Math.ceil(DAYS / 2) && sum >= tot,
      `★★(마)ⓓ 화면 — 넘어가는 ${DAYS + 1}날: 하루 사이 바뀐 화소 몫의 위 끝 ≤ 넘어감 전체의 절반 · 바뀐 날 ≥ days/2 · 날마다 바뀐 합 ≥ 전체(숨은 한 번 뜀 0)`,
      `전체 ${tot} · 하루 ${per.join(' ')} · 위 끝 몫 ${rate(mx, tot)} · 바뀐 날 ${nz}`);
  } else ok(false, '★★(마)ⓓ 화면 — 넘어가는 날들이 섰다', `days ${DAYS} · 선 장 ${FS.filter(Boolean).length}/${FS.length}`);
  // (가) 켬 판 여름 = 끔 판 여름 · (나) 켬 판 겨울 = 끔 판 겨울(넘어간 나무 상자 밖)
  const X = PBOX;
  const sSame = FA.S && FB2.S ? diffCount(FA.S, FB2.S, U, X).n : -1;
  ok(sSame === 0, '★★(가)ⓕ 켬 판 여름 한가운데 화소 = 끔 판 여름 한가운데 화소(철 안의 모습은 종전 그대로 · 사람 상자만 뺌)', `바뀐 화소 ${sSame}`);
  const wch = boxMask(1400, 900, changedBox(S_MID, W_MID)), wP = FA.W && FB2.W ? diffCount(FA.W, FB2.W, U, X, wch) : null;
  ok(!!wP && wP.nOut === 0 && wP.nIn > 0, '★★(나)ⓐ 켬 판 겨울 ↔ 끔 판 겨울 — 다른 화소는 **잎이 진 나무 상자 안에만**(땅 · 하늘 · 침엽 · 그 밖 0)', wP ? `상자 안 ${wP.nIn} · 밖 ${wP.nOut}` : '');
  await E.page.screenshot({ path: path.join(SHOTS, 'on-winter.png') }).catch(() => {});
  // ══ (라) 결정론 — 두 창 ═══════════════════════════════════════════════════════════
  say('\n[(라) 두 창 — 같은 날 같은 빛]');
  //   ★차례: 서버 시계를 옮기는 (나)ⓑ ⓒ **앞**에서 잰다 — 첫 창이 한겨울 밤 · 서리 아침 서버 시계를 지난 뒤엔 화면 아래 가장자리 한 그루 자리에서
  //     447 화소가 둘째 창과 갈렸다(이 카드 5판). 같은 차례로 새로 연 두 창은 여름 · 넘어가는 날 모두 0 이었다(진단 판 넷) — 잎 철 고르기와 무관 · 까닭은 회부.
  const E2 = await enter(browser);
  const ABS2 = E2.inWorld ? await warp(E2.page, SPOT) : null;
  ok(E2.inWorld && !!ABS2, '둘째 창 입장 · 같은 칸에 섰다');
  const TM = B_AUT - Math.ceil(DAYS / 2);   // 넘어가는 한가운데 날 — 나무마다 판이 갈려 있는 날
  const list = PB ? PB.trees : [];
  const T1 = await plates(E.page, [TM, B_AUT - DAYS, B_WIN - 2], list), T2 = await plates(E2.page, [TM, B_AUT - DAYS, B_WIN - 2], list);
  const split = T1 ? T1.rows.filter((r, i) => kindOf(list[i][0]) === 'aut' && r[0] !== r[1]).length : 0;
  ok(!!T1 && !!T2 && JSON.stringify(T1.rows) === JSON.stringify(T2.rows) && split > 0,
    '★★(라)ⓐ 두 창이 같은 날 같은 나무에 **같은 판**을 고른다(넘어가는 한가운데 날 · 그 앞 · 잎 지는 날)', `${list.length}그루 · 그날 넘어간 활엽 ${split}`);
  const st2 = [await waitWorld(E.page), await waitWorld(E2.page)];   // 둘레 개체 · 열매 비트가 두 창에 다 들어올 때까지
  ok(!!st2[0] && st2[0] === st2[1], '전제: 두 창이 같은 세계를 본다(개체 수 · 열매 단 나무 수가 같다)', st2.join(' ↔ '));
  for (const P of [E.page, E2.page]) { await feed(P, TM); }
  await bakeWait(E2.page);
  const U2 = new Uint8Array(U); await learn(E2.page, U2, 10); await learn(E.page, U2, 10);
  const G1 = await settle(E.page, U2), G2 = await settle(E2.page, U2);
  const me2 = await E2.page.evaluate((a) => window.__w2s(a[0], a[1]), ABS2).catch(() => null);
  const samePos = !!me && !!me2 && Math.abs(me.px - me2.px) < 0.5 && Math.abs(me.py - me2.py) < 0.5;
  const tw = G1 && G2 ? diffCountT(G1, G2, U2, PBOX, 24) : null;
  if (tw && (tw.n || tw.faint)) { dumpDiff(G1, G2, U2, PBOX, path.join(SHOTS, 'two-diff.png')); if (process.env.T1629_DUMP) { fs.writeFileSync(path.join(SHOTS, 'two-g1.png'), PNG.sync.write(G1)); fs.writeFileSync(path.join(SHOTS, 'two-g2.png'), PNG.sync.write(G2)); } }
  ok(samePos && !!tw && tw.n === 0 && tw.seen > 500000, '★★(라)ⓑ 두 창 · 같은 날(넘어가는 한가운데) — 화면에 **티 나게 다른 화소 0**(채널 합 차 ≥ 24 · 사람 상자만 뺌)', tw ? `견준 화소 ${tw.seen} · 티 나게 다른 ${tw.n} · 반올림 몫(1 ~ 23) ${tw.faint} · 같은 카메라 ${samePos}` : '');
  await E2.page.screenshot({ path: path.join(SHOTS, `two-${TM}.png`) }).catch(() => {});
  await E2.ctx.close().catch(() => {});

  // (나) 한겨울 달력 · 서리 아침 서버 시계 · 적설 1(테스트 문) — 끔 판과 같은 것을 찍어 견준다(서버 시계가 뒤집는 열매판은 두 판이 같다)
  R.wfOn = await winterFx(E.page);
  const wfP = R.wfOn.ok && R.wfOff.ok ? diffCount(R.wfOff.fr, R.wfOn.fr, U, X, wch) : null;
  ok(!!wfP && wfP.nOut === 0 && wfP.nIn > 0 && R.wfOn.wk === R.wfOff.wk && !/(^|,)(snow|frost)(,|$)/.test(R.wfOn.wk || 'snow'),
    '★★(나)ⓑ 서리 아침 · 적설 1(테스트 문) — 켬 판 ↔ 끔 판 다른 화소는 **잎이 진 나무 상자 안에만**(땅에 눈 · 서리 0) · 스냅 칸이 끔 판과 같고 `snow` · `frost` 칸 0',
    wfP ? `상자 안 ${wfP.nIn} · 밖 ${wfP.nOut} · 칸 ${R.wfOn.wk}` : '');
  const fxB = await FX.setClock(E.page, { day: D_COLD, night: true });
  R.gOn = await gates(E.page);
  ok(fxB.ok && !!R.gOn && !!R.gOff && JSON.stringify(R.gOn) === JSON.stringify(R.gOff) && R.gOn.snow === 0 && R.gOn.frost === 0
    && R.gOn.breath && R.gOn.breath.on === false && R.gOn.breath.n === 0 && R.gOn.amb === false,
    '★★(나)ⓒ 한겨울 영하 밤 · 억지 눈발 — 스냅 칸 · 적설 · 서리 · 입김 · 눈발(종류 · 기울기) · 계절 소리 문이 **끔 판과 같다**(다 끔)', JSON.stringify(R.gOn));

  // (바) 접속 직후 첫 프레임 — 켬 · 가을 · 겨울 냉캐시 접속: **틀린 철 판(성목판 = 여름 잎)으로 그려진 활엽 수관 프레임 0**
  for (const [nm, dd] of [['가을', A_MID], ['겨울', W_MID]]) {
    const ff = await firstFrames(browser, E, dd), fo = R['ffOff' + dd];
    ok(ff.clock && ff.ls > 0 && ff.maxPicked >= 100 && ff.ok >= 20 && ff.noTable === 0 && ff.miss === 0,
      `★★(바)ⓑ 켬 · ${nm} 냉캐시 접속 — 틀린 철 판으로 그려진 프레임(표 전 + 철 판 못 받음) **0** · 고른 철 판이 다 그려진 프레임 ≥ 20(활엽 ≥ 100그루)`,
      `표 전 ${ff.noTable} · 못 받음 ${ff.miss} · 그린 철 판 ${ff.ok} · 활엽 ${ff.maxPicked}그루 · 미룬 판 ${ff.held}(${ff.heldMs}ms) · 첫 그린 ${ff.firstDrawnMs}ms(끔 ${fo ? fo.firstDrawnMs : '-'}) · 첫 맞는 판 ${ff.firstOkMs}ms`);
  }
  await E.ctx.close().catch(() => {});

  // ══ 미끼 둘 — 클라 사본을 `route` 로 싣는다(파일 무접촉) ═══════════════════════════════
  say('\n[미끼]');
  const bait = async (from, to) => {
    let n = -1;
    const B = await enter(browser, async (route) => {
      const r = await route.fetch(); let t = await r.text();
      n = t.split(from).length - 1;
      if (n === 1) t = t.replace(from, to);
      const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];   // 글자는 풀어 받았다 — 압축 머리를 남기면 브라우저가 다시 풀려다 깨진다
      await route.fulfill({ response: r, body: t, headers: h });
    });
    const W = B.inWorld ? await warp(B.page, SPOT) : null;
    await sleep(1500);
    const out = { n, W: !!W, P: W ? await plates(B.page, [S_MID, A_MID]) : null, Y: W ? await plates(B.page, YEAR) : null };
    await B.ctx.close().catch(() => {});
    return out;
  };
  const b1 = await bait('    if (W > 0) {   // ★[T1629] 켬 — 달력에서(적설 칸 무관)',
    '    if (W > 0 && typeof myWeather !== \'undefined\' && myWeather && myWeather.snow !== undefined) {   // ★[T1629] 켬 — 달력에서(적설 칸 무관)');
  const d1 = dabCheck(b1.P);
  ok(b1.n === 1 && b1.W && !d1.ok && R.dab.ok,
    '★미끼 ① — 수관이 다시 적설 칸을 읽는 사본(켬 갈래 문에 `myWeather.snow` 조건 한 겹) → (다)ⓑ "가을 한가운데 활엽이 전부 가을 판" 빨강(정본은 초록)',
    `바꾼 자리 ${b1.n} · 사본 활엽 ${d1.autOk}/${d1.aut} · 정본 ${R.dab.autOk}/${R.dab.aut}`);
  const b2 = await bait('const k = Math.min(w - 1, (((hsh * n) % 1) * w) | 0);', 'const k = w - 1;');
  const f2 = b2.Y ? flow(b2.Y, YEAR) : null;
  ok(b2.n === 1 && b2.W && !!f2 && !marCheck(f2, DAYS) && marCheck(R.mar, DAYS),
    '★미끼 ② — 이어짐을 끊은 사본(모든 나무의 차례 = 맨 끝 ⇒ 철 첫날 한 번에) → (마)ⓐ "하루에 넘어가는 몫 ≤ 2/days" 빨강(정본은 초록)',
    `바꾼 자리 ${b2.n} · 사본 위 끝 ${f2 ? f2.maxF.toFixed(3) : '-'} · 정본 ${R.mar ? R.mar.maxF.toFixed(3) : '-'}`);

  await browser.close().catch(() => {});
  await stop(z); await stop(central);
  say(`\n=== 잎 철: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
