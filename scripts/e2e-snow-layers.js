#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly C   ← 야간 세 밤 분할(T238) · `run-regress.sh --list "nightly C"`
// @pixel    ← ★[T104] 프레임을 화소로 잰다(`page.screenshot` → `PNG.sync.read`) — 렌더 층을 만지는 카드는 이 표를 전수로 돌려라.
// @bait 5
// =============================================================================
// e2e-snow-layers — 눈이 땅 밖의 층에도 **같은 한 값으로** 얹히는가 [T1630 2026-12-04 · ★재민 판정 114]
//   T1614 그림: 실제 적설 0.25 에 풀밭만 바래고 흙 마당 · 지붕 · 판자길 · 밭 · 나뭇가지엔 눈이 없었다(시험 값 1 에서도) —
//   눈 칠이 지형 굽기 안에만 있었다. 카드 ① "층마다 같은 값 하나로 · 깊을수록 이어서 희어지게(문턱 0)" · ② 지붕 · 가지는 새 그림판 없이.
//
// ★판은 둘 — 존을 두 번 띄운다(손잡이 `T487_SNOW` 는 환경변수라 한 존 안에선 못 뒤집는다 · e2e-snow 문법):
//   끔 판(손잡이 없음) · 켬 판(`T487_SNOW=1` · 적설은 시험 문 `__e2e_snow` 로 세운다).
//   같은 날(서버 시계 = 기온 곡선의 겨울 봉우리 · `fixture-clock` · 달력 = 정본 `calendarOf` 의 겨울 한가운데 한 장을
//   서버 방송과 같은 두 줄로 주입 — e2e-leaf-season 문법 · 날짜 박음 0) · 같은 자리 셋:
//     ㉠ 마을 앞(첫 마을 가운데 + 5칸 남) — 흙 마당 · 큰집 지붕 · 벽 · 밭 · 나무(수관 · 빈 가지) · 풀 · 길(방송과 같은 입구 `__roadFeed` 로 깐 띠)
//     ㉡ 다리(존 설정 `bridges` 첫 덩이 가운데) — 판자 · 물 · 물가 · 바위 · 갈대
//     ㉢ 큰집 안(컷어웨이) — 실내 바닥 · 집 벽
//
// ★층 화소 = 클라가 **제 변환으로** 알려 준 그린 자리(`__snowLayers` 탐침 — 그림 · 상자 · 그린 차례)에 그 그림의 알파를 다시 찍어 만든
//   "맨 위 주인" 지도(하네스가 투영 · 그림 크기를 다시 쓰면 사본이다). 땅 · 물 · 물가 · 길 · 실내 바닥은 칸 가운데 다이아
//   (`__cellScreen` · `__tileStateAt` · `__getAllBuildings`) 가운데 주인 없는 화소. 잡음 — 사람 상자(`entBoxes`) · 같은 적설 두 장이 다른 화소는 모든 판에서 뺀다.
//
// ★판정(층마다 · **화소 수 > 0 이 먼저** — 그 층이 화면에 실제로 그려졌다):
//   (가) 적설 0 = 끔 — 켬 판 적설 0 과 끔 판이 층 화소에서 한 톨도 안 다르다
//   (나) 희어진다 — 적설 1 에서 층 휘도가 오른다(깔린 층 · 지붕: 얼음빛까지 절반 넘게 · 선 것: 윗면 띠가 선다) ·
//        단조 0 < 0.29 ≤ 0.30 ≤ 0.31 < 1 · 이어짐 0.29 ↔ 0.31 차 ≤ (0 ↔ 1 차) × 0.06(선형이면 0.02) ·
//        **같은 곡선** — 0.3 의 몫 = 0.30 ± 0.05(층마다 다른 문턱 · 곡선을 박으면 여기서 갈린다)
//   (다) 안 얹혀야 할 곳 — 물 · 길 · 실내 바닥(지붕 아래) · 집 벽(처마 아래)의 적설 1 − 0 차 ≈ 0
//   (라) 끔 — 끔 판에서 눈 층 그리기 0 · 마스크 굽기 0(훅 셈) · `SNOW_LAYERS_OLD=<ref>` 면 옛 클라(그 ref 의 `public/client`)와 화소 같음
// ★미끼 ① — 마당(`vtile`)이 다시 눈을 안 읽는 사본(바꾼 자리 1 · `route` 로 싣는다 — 파일 무접촉) → (나) 마당 줄이 빨강
// ★[T1630 ③ ④] 셋째 판 — 존 둘(한반도 · 닛폰) · 켬 + `T1565_FIRE_FUEL=1`: ③ 불 곁(단조 · 이어짐 · 화소 고리 · 꺼지면 0 차) · ④ 이음매(평균 · 제 존 값 · 이어짐 · 걸어 넘기 · 넘은 뒤 그대로)
// ★[T1648 ⑤] 넷째 묶음 — 깊이 판(`phase1648` · 켬 판 존 그대로): 면마다 덮인 몫 · 거친 면이 늦게 · 깊이 0 · 두 창 · 걸어도 · mm ↔ cm · 미끼 ③ ④(아래 그 함수 머리)
//   (나) 의 "같은 곡선"(0.3 몫 = 0.30 ± 0.05)은 T1648 로 걷었다 — 깊이 판에서는 면마다 덮이는 빠르기가 다르다(거친 면이 늦게 · ⓑ 가 본다).
// ★[T1673 할 일 1] 덤불 · 약초는 **제 그림의 키**로 덮인다(서버 `SURF_H.bush` 126 · `.herb` 95 cm) — 층을 `bush` · `herb` · `ore` 로 가르고,
//   (나) 의 덤불 · 약초 줄은 **그 면의 h 에 맞는 깊이**에서 본다: 적설 눈금 v(0 · 0.29 · 0.3 · 0.31 · 1)를 그 면의 깊이 `depthOfCover(v, h)` 로 세운
//   판(`snowCm`)을 따로 찍는다(㉧ 덤불 · 약초 자리 · ㉣ 나무 자리). 문턱은 그대로(선 것 윗면 띠) + 같은 곡선(0.3 몫 = 0.30 ± 0.05 — 제 키 판이라 면이 같다).
// ★[T1686 ③ PM 결정] ㉧ 덤불 · 약초는 **그 식물의 화소만**(끔 판 그 그림의 알파 불투명 화소 ∩ 켬 판 주인) 잰다 · 기준 "같은 곡선 0.30 ± 0.05" 그대로 ·
//   켬 판은 끔 판과 **같은 시작 DB 의 새 사본**에서 띄운다(이어 띄우면 덤불이 따여 없어졌다) · 첫 눈 계단(0.05 · 0.1 · 0.2)을 재서 적는다(판정 아님).
// ★[T1972] ㉧ 의 "같은 곡선 0.30 ± 0.05" → "제 키 0.3 은 덜 덮임(0 < 몫 ≤ 0.7)"('cap' 그리기는 f < 1 에서 윗가장자리만 희어져 몫이 그림마다 다르다 · `plantJudge` 주석) · ㉧ 선 칸은 식물에서 4 ~ 9칸(내 몸 상자 밖)
// ★미끼 ⑤(@bait) — 덤불을 짧은 풀 면으로 읽는 사본(`bush: 'bush'` → `'sgrass'` · 바꾼 자리 1) → ㉧ 덤불 줄 빨강(같은 곡선이 갈린다)
// ★미끼 ② — 이음매 섞기를 끊은 사본(제 존 값만 · 바꾼 자리 1 · `route`) → ④ "이음매 이어짐" 줄이 빨강 · `SNOW_SEAM_SHOTS=1` 이면 이음매 그림 두 장을 계측 폴더에 쓴다
//
// 사용: node scripts/e2e-snow-layers.js
//       SNOW_LAYERS_OLD=<ref> SNOW_LAYERS_OUT=<json> node scripts/e2e-snow-layers.js   (옛 클라 대조 + 층 표 재료 — 카드 표 `표-눈층.md`)
// =============================================================================
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020, 3021);   // [T1288] 제품 고정 포트 — 띄우는 동안 이 기계에서 혼자 쥔다
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, execFileSync } = require('child_process');
const FB = require('./fixture-boot');
const FX = require('./fixture-clock');
const { PNG } = require('pngjs');
const SH = require('./lib-shot');   // ★[T2335] 그림과 몸 자리를 한 틱에 · 흉내 짐승(`T2335_RUNNER=<m/s>` · 종전 꼴 `T2335_OLD=1`)
const ROOT = path.join(__dirname, '..');
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const CPORT = 3010, ZPORT = 3020;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-snow-layers-'));
const ZDB = path.join(TMP, 'zone.db');
const OLD = process.env.SNOW_LAYERS_OLD || '';
const OUT = process.env.SNOW_LAYERS_OUT || '';
const SHOTS = process.env.SNOW_LAYERS_SHOTS || '';   // 있으면 판마다 그림 · (가) 어긋난 화소 그림을 거기 쓴다(판정 아님 · 사람 눈용)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const dump = (name, png) => { if (SHOTS) fs.writeFileSync(path.join(SHOTS, name + '.png'), PNG.sync.write(png)); };

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, x) => { if (c) pass++; else fail++; say((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
FB.reapOnExit(procs);
function boot(name, file, env) {
  const p = spawn(process.execPath, [file], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], cwd: ROOT });
  const lg = fs.createWriteStream(path.join(TMP, `${name}.log`)); p.stdout.pipe(lg); p.stderr.pipe(lg);
  procs.push(p); return p;
}
const stop = async (p) => { if (!p) return; try { p.kill('SIGKILL'); } catch (e) { } await new Promise((r) => { if (p.exitCode !== null || p.signalCode) r(); else p.once('exit', r); }); };
// ★하늘 시계를 한 자리에 묶는다(e2e-snow 래퍼와 같은 문법) — 두 판 사이에 해가 기울면 0 판 비교가 거짓말을 한다.
const WRAP = path.join(TMP, 'zone-wrap.js');
fs.writeFileSync(WRAP, `const path=require('path');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d; cfg.WORLD.worldEpoch=Date.now()-Math.round(d*0.25);
require(path.join(ROOT,'server','zone.js'));`);
const ZENV = { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
  VILLAGE_MAX: '2', VILLAGE_LIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', T487_SNOW: '0' };   // ★[T1980] 눈 켬 기본 — 끔 판은 `=0` 으로 박는다(켬 판은 `=1` 을 덧씀)

// ── 날 — 정본이 말한다(박음 0) ─────────────────────────────────────────────────
const cal = (d) => Ev.calendarOf(d);
function midOf(season) { for (let d = 1; d < 800; d++) if (cal(d).season === season && cal(d - 1).season !== season) return d + Math.floor(cal(d).seasonDays / 2); return -1; }
const W_MID = midOf('winter');
const DAY = FX.anchorDays().winter;

// ── 화소 ──────────────────────────────────────────────────────────────────────
const lum = (d, i) => d[i] * 0.30 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
const ICE = (() => { const m = fs.readFileSync(path.join(ROOT, 'public', 'client', '00-const.js'), 'utf8').match(/const ICE_COLOR = '#([0-9a-f]{6})'/i);
  return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; })();
const LICE = ICE ? ICE[0] * 0.30 + ICE[1] * 0.59 + ICE[2] * 0.11 : 0;
// 층 이름 — 탐침의 층(`L`)을 그림 이름으로 가른다(나무 = 빈 가지 `_w` · 수관 / 자연물 = 바위 · 갈대 · 풀)
const KIND = { yard: '흙 마당', farm: '밭 칸', bridge: '판자길', roof: '지붕', wall: '집 벽(처마 아래)', granary: '곳간 통짜(물매)', furniture: '가구', prop: '가구(마당 소품)',
  canopy: '나무 수관', branch: '빈 가지', rock: '바위', reed: '물가 갈대', grass: '풀 · 꽃', plant: '덤불 · 약초', bush: '덤불', herb: '약초', ore: '광맥', site: '터 · 노', ditch: '도랑',
  ground: '땅', shore: '물가 땅', road: '길 등급', water: '물', floor: '실내 바닥' };
const FLAT = new Set(['yard', 'farm', 'bridge', 'roof', 'ground', 'shore', 'ditch', 'road']);   // ★[T1686] 길(이름표)도 땅이다 — 발길 0 이면 옆 풀밭과 같은 깊이(서버 발길 상자 · 켬)   // 윗면이 통째로 눈을 입는 층(얼음빛까지 절반 넘게)
const CAP = new Set(['furniture', 'prop', 'canopy', 'branch', 'rock', 'reed', 'grass', 'plant', 'bush', 'herb', 'ore', 'site']);
const SNOWM = require(path.join(ROOT, 'server', 'snow.js'));
const PLANTS = ['bush', 'herb'];   // ★[T1673] 제 키 판을 따로 찍는 층(면 열쇠 = 층 이름 · h = 서버 `SURF_H`)
//   제 키 판을 찍는 자리 = 끔 판 지도에 그 층이 선 자리(`opts.plantAt` — 자리마다 층 이름 · 첫 판이 고르고 둘째 판이 그대로 쓴다)   // 선 것 — 윗면 띠
const PART = new Set(['granary']);   // 지붕 + 벽 + 기둥 통짜 — 물매만 희어진다(층 화소의 4 분의 1 넘게)
const NOSNOW = new Set(['water', 'floor', 'wall']);   // ★[T1686] 길 칸은 뺐다(위 FLAT — 길 이름표로 벗기지 않는다 · 카드 T1686 할 일 4)   // (다) — 이 판 자리의 벽은 다 큰집 벽(바닥 칸에 닿는다 = 처마 아래)
// 페이지 안 — "맨 위 주인" 지도(그린 차례대로 그림 알파를 다시 찍는다) + 칸 다이아(땅 · 물 · 물가 · 길 · 실내 바닥)
//   주인 번호: 0.. = 층(names) · −1 = 주인 없음 · −2 = 반투명 겹침(안 잰다)
const OWN_FN = (cellR) => {
  const R = (window.__snowLayers && window.__snowLayers({ raw: true })) || [];
  const W = window.innerWidth, H = window.innerHeight, own = new Int8Array(W * H).fill(-1), opq = new Uint8Array(W * H), names = [];
  const idx = (k) => { let i = names.indexOf(k); if (i < 0) { i = names.length; names.push(k); } return i; };
  const key = (r) => {
    const src = String((r.img && r.img.src) || '').replace(/[?#].*$/, '').replace(/^.*\//, '');
    if (r.L === 'tree') return /_w\.(png|webp)$/.test(src) ? 'branch' : 'canopy';
    if (r.L === 'nature') return /rock/.test(src) ? 'rock' : /reed|cattail/.test(src) ? 'reed' : 'grass';
    if (r.L === 'bush' || r.L === 'herb' || r.L === 'ore') return r.L;   // ★[T1673] 덤불 · 약초 · 광맥은 면이 다르다(제 키 · 바위 면)
    return r.L;
  };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  for (const r of R) {
    if (!r.g || !r.img) continue;
    const ga = r.ga >= 0 ? Math.min(1, r.ga) : 1;   // 그린 때의 globalAlpha(먼 나무 흐림 · 컷어웨이 벽) — 실제 불투명 = 그림 알파 × 이것
    const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), x1 = Math.min(W, Math.ceil(r.x + r.w)), y1 = Math.min(H, Math.ceil(r.y + r.h));
    if (x1 <= x0 || y1 <= y0) continue;
    const k = idx(key(r)), bw = x1 - x0;
    g.clearRect(x0, y0, bw, y1 - y0); g.drawImage(r.img, r.x, r.y, r.w, r.h);
    const d = g.getImageData(x0, y0, bw, y1 - y0).data;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {   // α ≥ 0.9 = 그 층(마당 질감은 0.92 로 깔린다) · 그보다 옅으면 겹침(안 잰다) · opq = α ≥ 0.98(뒤가 거의 안 비친다)
      const a = d[((y - y0) * bw + (x - x0)) * 4 + 3], p = y * W + x;
      const ae = a * ga;   // 실제 불투명(0..255) — 0.9 넘게면 그 층(뒤 땅 눈이 비쳐 드는 몫 ≤ 10 % — 아래 "희어진 화소" 문턱 20 단계보다 작다)
      if (ae >= 230) { own[p] = k; opq[p] = ae >= 250 ? 1 : 0; } else if (a > 8) { own[p] = -2; opq[p] = 0; }
    }
  }
  // 칸 다이아 — 카메라 둘레 칸마다 가운데 둘레(반폭 24 · 반높이 12)의 주인 없는 화소에 칸 종류를 적는다
  //   ★칸 다이아의 종류는 탐침이 없어도 선다(옛 클라 — 옛 코드 빨강이 "훅이 없다"만이 아니라 **마당 · 밭 · 판자가 안 희어진다**로 빨갛게):
  //     바닥 칸 = 실내 · 마당(`vtile`) 칸 = 흙 마당 · 밭(`farmland`) 칸 = 밭 · 다리 칸 = 판자 — 탐침 화소(그 그림)가 먼저고 이것은 주인 없는 화소만.
  const cam = window.__camCellLocal(), floors = new Set(), bk = new Map(), pm = conns.get(primaryZoneId).meta, zx = pm.worldOffsetX || 0, zy = pm.worldOffsetY || 0;
  //   실내 바닥 = 내가 들어선 집(컷어웨이 — 지붕을 걷은 상자 `__cutawayDbg.rects` roofOn false) 안의 바닥 칸만 — 곳간 바닥처럼 안 그리는 바닥 칸(그 자리엔 땅이 보인다)은 빼야 한다(표 재료 판 실측).
  const open = ((window.__cutawayDbg && window.__cutawayDbg.rects) || []).filter((h) => !h.roofOn).map((h) => h.r);
  for (const b of (window.__getAllBuildings ? window.__getAllBuildings() : [])) {
    const lx = Math.floor((b.wx - zx) / 32), ly = Math.floor((b.wy - zy) / 32), ck = lx + ',' + ly;
    if (b.type === 'floor') { if (open.some((r) => lx >= r[0] && lx <= r[2] && ly >= r[1] && ly <= r[3])) floors.add(ck); }
    else if (b.type === 'vtile') bk.set(ck, 'yard'); else if (b.type === 'farmland') bk.set(ck, 'farm');
  }
  const at = (x, y) => window.__tileStateAt(x, y);
  for (let dy = -cellR; dy <= cellR; dy++) for (let dx = -cellR; dx <= cellR; dx++) {
    const cx = cam[0] + dx, cy = cam[1] + dy, t = at(cx, cy); if (!t) continue;
    const s = window.__cellScreen(cx, cy); if (!s || s.x < 30 || s.y < 20 || s.x > W - 30 || s.y > H - 20) continue;
    let k;
    if (floors.has(cx + ',' + cy)) k = 'floor';
    else if (bk.has(cx + ',' + cy)) k = bk.get(cx + ',' + cy);
    else if (t.kind === 'water') { let br = false; for (const c of conns.values()) if (c.bridges && c.bridges.has(cx + ',' + cy)) br = true; k = br ? 'bridge' : 'water'; }
    else if (t.kind !== 'land') continue;
    else if (t.road > 0) k = 'road';
    else { const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const u = at(cx + a, cy + b); return u && u.kind === 'water'; }); k = n4 ? 'shore' : 'ground'; }
    const ki = idx(k);
    for (let y = Math.ceil(s.y - 12); y <= s.y + 12; y++) for (let x = Math.ceil(s.x - 24); x <= s.x + 24; x++) {
      if (Math.abs(x - s.x) / 24 + Math.abs(y - s.y) / 12 > 1) continue;
      const p = y * W + x; if (own[p] === -1) { own[p] = ki; opq[p] = 1; }
    }
  }
  // 화면 위 DOM(HUD · 미니맵 · 채팅 · 도구줄 …) 상자 — 캔버스 밖 글자 · 판은 안 잰다(감춰도 자리는 뺀다)
  const cvs = document.querySelector('canvas'), ui = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el === cvs || el.contains(cvs)) continue;
    const st = getComputedStyle(el); if (st.display === 'none' || !(st.position === 'fixed' || st.position === 'absolute')) continue;
    const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.width * r.height < 0.4 * W * H) ui.push([Math.floor(r.left), Math.floor(r.top), Math.ceil(r.right), Math.ceil(r.bottom)]);   // 화면을 덮는 틀(투명 판)은 빼지 않는다
  }
  const b64 = (arr) => { let s2 = ''; const u = new Uint8Array(arr.buffer); for (let i = 0; i < u.length; i += 0x8000) s2 += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s2); };
  return { W, H, names, own: b64(own), opq: b64(opq), ui, recs: R.length };
};

async function enter(browser, route) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  if (route) await ctx.route(route.glob, route.fn);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => say('  [클라 오류] ' + String(e.message).slice(0, 160)));
  await page.goto(`http://localhost:${CPORT}/`);
  await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) { }
  const w = await FX.waitInWorld(page);
  await page.evaluate(() => { const t = window.__terrain19; if (t) { t.windOff = true; t.waterOff = true; t.entBoxes = true; } }).catch(() => {});   // 잡음 걷기 — 바람 · 물결(물은 굽기의 평탄색) · 사람 상자
  await page.waitForFunction(() => typeof window.__rainForce === 'function', { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => { if (typeof window.__rainForce === 'function') window.__rainForce({ precip: 0 }); }).catch(() => {});
  const fx = w.ok ? await FX.setClock(page, { day: DAY, night: false }) : { ok: false };
  await page.waitForFunction(() => !!(window.__treeSpeciesTable && window.__treeSpeciesTable()), { timeout: 60000 }).catch(() => {});
  return { ctx, page, inWorld: w.ok, clock: fx.ok };
}
// 달력 주입 — 서버 방송(`sim_village_day`)과 같은 두 줄 · 그 뒤 그날 고른 판의 그림이 다 받아질 때까지(e2e-leaf-season `feed` 문법)
async function feed(page) {
  const set = await page.evaluate((C) => { myCalendar = C; try { updateHud(); } catch (e) { } return !!(myCalendar && myCalendar.season === C.season); }, cal(W_MID)).catch(() => false);
  for (let k = 0; k < 60; k++) {
    const miss = await page.evaluate(() => {
      const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; if (!P) return -1;
      let m = 0; P.trees.forEach((t, i) => { if ((window.__treeSpriteFor(t[0], t[1], t[2], false) || '') !== P.dict[P.rows[i].charCodeAt(0) - 48]) m++; });
      return m;
    }).catch(() => -1);
    if (miss === 0) break;
    await sleep(300);
  }
  return set;
}
const warp = async (page, x, y) => { await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(1500); };
async function setSnow(page, v) {
  await page.evaluate((x) => window.__sendPrimary({ type: '__e2e_snow', snow: x }), v);
  for (let i = 0; i < 40; i++) {
    const w = await page.evaluate(() => (window.__wx ? window.__wx() : null));
    if (w && w.snow === v) return true;
    await sleep(400);
    if (i % 6 === 5) await page.evaluate((x) => window.__sendPrimary({ type: '__e2e_snow', snow: x }), v);
  }
  return false;
}
// UI 숨김 — 캔버스를 품지 않은 고정 DOM(HUD · 미니맵 · 채팅 · 도구줄)을 찍는 동안만 감춘다(T1614 v2 문법 · 제품 코드 0)
const UI = (hide) => {
  const cv = document.querySelector('canvas');
  for (const el of document.body.querySelectorAll('*')) {
    if (hide) { const st = getComputedStyle(el); if ((st.position === 'fixed' || st.position === 'absolute') && !el.contains(cv) && st.visibility !== 'hidden') { el.dataset.t1630 = '1'; el.style.visibility = 'hidden'; } }
    else if (el.dataset.t1630) { el.style.visibility = ''; delete el.dataset.t1630; }
  }
};
// ㉣ 가구 — 마을 동쪽 풀밭(마을 가운데 + 동 n칸 · 남 520 px)에 사유지를 세우고 상자 · 작업대 · 건조대 · 울타리를 놓는다(t1614-mesh `items.furn` 문법)
async function furnish(page) {
  const send = (m) => page.evaluate((o) => window.__sendPrimary(o), m);
  await send({ type: '__e2e_give', items: { item_chest: 2, item_workbench: 2, item_drying_rack: 2, item_fence: 4, wood: 40, plank: 20, stone: 40, fiber: 20 }, tools: ['hammer'] });
  await sleep(1500);
  const claims = () => page.evaluate(() => { let n = 0; for (const c of conns.values()) n += c.claims ? c.claims.size : 0; return n; });
  const Vv = furnish.V;
  //   빈 풀밭이어야 한다 — 나무가 앞에 서면 가구 화소를 가린다(표 재료 판 실측: 숲 한가운데 놓여 가구 화소 82)
  for (const [dxs, dys] of [[44, 520], [24, 520], [54, 520], [62, 520], [30, -480], [-30, 520], [-44, -480], [70, 0], [-70, 0], [0, 900], [0, -900]]) {
    const x0 = Vv.cx * 32 + 16 + dxs * 32, y0 = Vv.cy * 32 + 16 + dys;
    await warp(page, x0, y0); await sleep(3000);
    const nTree = await page.evaluate(([x, y]) => { const pm = conns.get(primaryZoneId).meta, zx = pm.worldOffsetX || 0, zy = pm.worldOffsetY || 0; let n = 0;
      for (const c of conns.values()) { const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; for (const r of c.resources.values()) if (Math.hypot(ox + r.x - zx - x, oy + r.y - zy - y) < 200) n++; } return n; }, [x0, y0]);
    if (nTree > 0) continue;
    const c0 = await claims(); await send({ type: 'claim', kind: 'personal' }); await sleep(3000);
    if (!((await claims()) > c0)) continue;
    const me = await page.evaluate(() => window.__camCellLocal());
    const before = await page.evaluate(() => window.__getAllBuildings().length);
    for (const [t, dx, dy] of [['item_chest', -1, -1], ['item_workbench', 1, -1], ['item_drying_rack', -1, 1], ['item_fence', 1, 1]]) {
      await send({ type: 'place_building', itemType: t, atX: (me[0] + dx) * 32 + 16, atY: (me[1] + dy) * 32 + 16, floor: 0, dir: 'N' }); await sleep(900);
    }
    await sleep(1500);
    const placed = (await page.evaluate(() => window.__getAllBuildings().length)) - before;
    return { x: x0, y: y0, placed };
  }
  return null;
}
async function shot(page) { const b = await page.screenshot(); return PNG.sync.read(b); }
//   ★[T2335] 몸 자리는 그 그림과 한 틱에 읽는다(`lib-shot` · 뿌리는 T2332) — 종전엔 둘째 장 뒤에 한 번만 읽어, 스샷이 늘어지면 달린 몸이 상자 밖이었다.
function entMask(E, W, H) {
  const m = new Uint8Array(W * H);
  for (const [, x, y] of E) for (let yy = Math.max(0, y - 100); yy < Math.min(H, y + 20); yy++) for (let xx = Math.max(0, x - 75); xx < Math.min(W, x + 75); xx++) m[yy * W + xx] = 1;   // 몸 + 이름표
  return m;
}
// 선다 — 두 장(0.6 초 사이)이 사람 상자 밖에서 거의 같을 때까지(마스크 굽기 · 땅 다시 굽기가 끝날 틈) · 돌려주는 것: 둘째 장 + 그 둘이 다른 화소(잡음)
//   ⚠DOM(HUD · 시계 · 짐 칸)은 늘 바뀐다 — 그 상자는 셈에서 뺀다(표 재료 판 실측: 짐을 받은 몸은 짐 칸이 움직여 "안 선다"가 났다).
const UI_RECTS = () => {
  const cvs = document.querySelector('canvas'), W = window.innerWidth, H = window.innerHeight, out = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el === cvs || el.contains(cvs)) continue;
    const st = getComputedStyle(el); if (st.display === 'none' || !(st.position === 'fixed' || st.position === 'absolute')) continue;
    const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.width * r.height < 0.4 * W * H) out.push([Math.floor(r.left), Math.floor(r.top), Math.ceil(r.right), Math.ceil(r.bottom)]);
  }
  return out;
};
async function settle(page) {
  let a = await SH.grab(page), last = null, prevW = -1;
  const uiR = await page.evaluate(UI_RECTS).catch(() => []);
  for (let i = 0; i < 30; i++) {
    await sleep(600);
    const b = await SH.grab(page), W = b.width, H = b.height, em = entMask([...a._ents, ...b._ents], W, H);
    for (const [x0, y0, x1, y1] of uiR) for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) em.fill(1, y * W + Math.max(0, x0), y * W + Math.min(W, x1));
    const noise = new Uint8Array(W * H); let n = 0;
    for (let p = 0, j = 0; p < W * H; p++, j += 4) if (a.data[j] !== b.data[j] || a.data[j + 1] !== b.data[j + 1] || a.data[j + 2] !== b.data[j + 2]) { noise[p] = 1; if (!em[p]) n++; }
    for (let p = 0; p < W * H; p++) if (em[p]) noise[p] = 1;
    const w = await page.evaluate(() => (window.__snowLayers ? window.__snowLayers().wait : 0)).catch(() => 0);
    last = { png: b, noise, n };
    if (n <= 300 && (prevW === w || i > 25)) return { ...last, still: true };
    prevW = w; a = b;
  }
  return { ...last, still: false };
}
// 한 판 — 적설 v 를 세우고 선 그림 한 장(+ 잡음)
async function capture(page, v) {
  const set = v === null ? true : await setSnow(page, v);
  await page.evaluate(UI, false); await sleep(200);
  const s = await settle(page);
  await page.evaluate(UI, true); await sleep(250);
  const b = await SH.grab(page), c = await SH.grab(page), em = entMask([...b._ents, ...c._ents], c.width, c.height);   // [T2335] 쓰는 그림의 몸 자리도 뺀다
  for (let p = 0; p < em.length; p++) if (em[p]) s.noise[p] = 1;
  await page.evaluate(UI, false);
  for (let p = 0, j = 0; p < b.width * b.height; p++, j += 4) if (b.data[j] !== c.data[j] || b.data[j + 1] !== c.data[j + 1] || b.data[j + 2] !== c.data[j + 2]) s.noise[p] = 1;
  const hk = await page.evaluate(() => (window.__snowLayers ? window.__snowLayers().n : null)).catch(() => null);   // 그 판 프레임에 눈 층을 그린 수
  return { set, still: s.still, png: c, noise: s.noise, hk };
}
const decode = (o) => { const b = Buffer.from(o.own, 'base64'); return new Int8Array(b.buffer, b.byteOffset, b.length); };
// 층마다 평균 휘도(주인 = 그 층 · 잡음 아님) — 화소 수와 같이
function stats(map, caps, bad) {
  const own = map.ownA, out = {}, c0 = caps[0].png.data, top = caps[Math.min(4, caps.length - 1)].png.data;   // ★[T1686] 맨 위 = 적설 1 판(다섯째) — 첫 눈 눈금은 그 뒤에 붙는다
  map.names.forEach((nm, k) => {
    let n = 0, up = 0; const s = caps.map(() => 0), strict = NOSNOW.has(nm);
    for (let p = 0; p < own.length; p++) {
      if (own[p] !== k || bad[p] || (strict && !map.opqA[p]) || lum(top, p * 4) < 30) continue;   // 안 본 곳(안개 — 까맣다)은 잴 것이 없다 · 안 얹혀야 할 층은 뒤가 안 비치는 화소만
      n++; const j = p * 4; for (let c = 0; c < caps.length; c++) s[c] += lum(caps[c].png.data, j);
      if (lum(top, j) - lum(c0, j) >= 20) up++;
    }
    out[nm] = { n, up, L: s.map((x) => (n ? x / n : NaN)) };
  });
  return out;
}
// (가) 두 판 견주기 — 존을 두 번 띄운 판이라 그림판의 소수 자리 놓임이 1 ~ 6 단계 흔들린다(1 · 2판 실측 — 나무 줄기 · 밭 가장자리) ⇒ 8 단계 넘게 다른 화소 0 ·
//   안 본 곳 가장자리(한 판은 까맣고 한 판은 보인 칸 — 텔레포트 길이 같아도 청크 오는 때가 다르다)와 DOM 자리는 뺀다.
//   ★그래서 화소 하나하나가 아니라 **층 평균 휘도**로 견준다(소수 자리 흔들림은 평균에서 지워진다 · 눈이 조금이라도 칠해지면 평균이 오른다) —
//     같은 판 안의 "적설 0 에서 눈 층 그리기 0"(훅 셈 · (가)ⓐ)이 짝이다. 8 단계 넘게 다른 화소 수는 같이 적는다(판정 밖).
//   ★견주는 곳은 화면 가운데 상자(±400 × ±250 px)뿐 — 가장자리는 판마다 "본 곳" 경계(안개 3단계)가 다르게 선다(4 · 5판 실측: 한 판은 까맣고 한 판은 보인 칸 · 흐린 칸).
const diffCount = (A, B, map, k, bad) => {
  let n = 0, t = 0, sa = 0, sb = 0; const own = map.ownA, W = map.W, H = map.H;
  for (let p = 0; p < own.length; p++) {
    if (own[p] !== k || bad[p] || map.uiA[p]) continue;
    const px = p % W, py = (p / W) | 0; if (Math.abs(px - W / 2) > 400 || Math.abs(py - H / 2) > 250) continue;
    const j = p * 4, la = lum(A.data, j), lb = lum(B.data, j); if (Math.min(la, lb) < 40) continue;
    t++; sa += la; sb += lb;
    if (Math.max(Math.abs(A.data[j] - B.data[j]), Math.abs(A.data[j + 1] - B.data[j + 1]), Math.abs(A.data[j + 2] - B.data[j + 2])) > 8) n++;
  }
  return { n, t, dL: t ? (sb - sa) / t : NaN };
};
// (나) 희어지는 판정 — 미끼가 같은 자로 잰다
function whiten(nm, st) {
  const [L0, L29, L30, L31, L1] = st.L, d = L1 - L0;
  const big = FLAT.has(nm) ? d >= 0.5 * (LICE - L0) : PART.has(nm) ? (st.up >= 0.25 * st.n && d > 0) : (st.up >= 0.01 * st.n && d > 0);   // 선 것은 윗면 띠만 — 층 화소의 1 % 넘게가 20 단계 넘게 희어진다
  const mono = L29 > L0 && L30 >= L29 - 0.02 && L31 >= L30 - 0.02 && L1 >= L31 - 0.02;   // ★[T1648] 매끈한 면(판자 h 1 cm)은 0.29 에서 이미 다 덮인다 — 위 끝은 줄지만 않으면
  const cont = (L31 - L29) <= 0.06 * d;
  const frac = d > 0 ? (L30 - L0) / d : NaN;
  return { ok: big && mono && cont, big, mono, cont, frac, d };   // ★[T1648] "같은 곡선" 걷음 — 면마다 h 가 다르다(ⓑ)
}
// ★[T1673] 덤불 · 약초 제 키 판 — 잡음 = 눈금 판 잡음 + 제 키 판 잡음 · (나) 문턱 그대로 + 같은 곡선(제 키 판은 면이 같다 — 0.3 몫 = 0.30 ± 0.05)
//   ★[T1686 ③] **그 식물의 화소만** — 끔 판 지도(`offMap`)에서 그 식물 그림의 알파 가림(주인 = α ≥ 0.9)과 켬 판 주인이 겹치는 곳만 잰다
//     (T1673 약초 0.405 — 재는 화소에 둘레 땅이 섞였을 수 있다). 기준 "같은 곡선 0.30 ± 0.05"는 그대로다.
function plantJudge(map, caps, pc, bad0, nm, offMap) {
  const bad = Uint8Array.from(bad0);
  for (const c of pc) for (let p = 0; p < bad.length; p++) if (c.noise[p]) bad[p] = 1;
  if (offMap && offMap.ownA) { const ko = offMap.names.indexOf(nm); for (let p = 0; p < bad.length; p++) if (!(ko >= 0 && offMap.ownA[p] === ko)) bad[p] = 1; }   // 끔 판 주인 = 그 그림 알파 × 그린 알파 ≥ 0.9(위 `OWN_FN` — 불투명 0.98 은 덤불 · 약초가 거의 0 화소였다: 그 판 실측 194 → 1)
  const s = stats(map, pc, bad)[nm];
  if (!s || s.n < 150) return null;
  const w = whiten(nm, s);
  //   ★[T1972] "같은 곡선 0.30 ± 0.05" → "제 키 0.3 은 덜 덮임(0 < 몫 ≤ 0.7)": 식물은 'cap' 그리기라 덮인 몫 f < 1 에서는 윗가장자리 화소(e = 1)만 t < f 로 희어지고 f = 1 에서 다 희어진다
  //     (T1686 보고 덧붙임 5 · 문턱 th = 1 − e(1 − t)) ⇒ 0.3 의 휘도 몫은 그 그림의 윗가장자리 몫이 정하지 0.30 이 아니다(약초 0.405 · T1648 이 다른 층에서 "같은 곡선"을 걷은 까닭과 같다).
  //     제 키를 잘못 읽으면(미끼 ⑤ 덤불 h 10) 0.3 깊이에서 이미 다 덮여 몫이 1 언저리 → 이 줄이 가른다.
  return { s, w, same: w.frac > 0 && w.frac <= 0.7, masked: !!(offMap && offMap.ownA) };
}

// ══ ★[T1648 ⑤ 2026-12-05] 깊이 판 — 덮인 화소 = 눈 빛 · 세계 자리 무늬(켬 판 존을 그대로 쓴다 · `T487_SNOW=1` 이면 서버가 `snowCm` 을 싣는다) ══
//   ⓐ 깊이 ↑ → 모든 면의 덮인 몫 ↑(0 ~ 20 cm · 0.05 cm 걸음 — 뒤로 가는 자리 0 · 한 걸음 차 ≤ 식의 기울기 위 끝 4·Δd/h) · ⓑ 거친 면이 매끈한 면보다 늦게(h 차례 그대로)
//   ⓒ 화소: 깊이 0 · 0.3 · 1 · 2 · 4 · 8 cm 에서 눈 화소 수가 줄지 않는다 · 깊이 0 = 눈 화소 0 차(끔 = (가) 가 본다) · ⓓ 같은 자리 두 창 = 같은 눈 화소
//   ⓔ 걸어도 무늬가 안 움직인다(한 칸 옮긴 두 장을 iso 거리만큼 밀어 견줌) · ⓕ mm ↔ cm — 물 3 mm(`snowMm`)와 눈 3 cm(`snowCm`, 밀도 100)가 같은 그림
//   재생 = 한 걸음씩(비트)은 서버 값 — `test-snow` ①e(0 ~ 1100 날 30곳) · 끔 = 종전 바이트는 (라) · `pm-old-code-red`.
// ★미끼 ③(@bait) — 덮인 몫이 면을 안 가리는 사본(`_snowCoverOf` 가 늘 기준 면 h) → ⓑ 빨강
// ★미끼 ④(@bait) — 땅 무늬를 세계 자리가 아니라 굽는 때의 난수로 미는 사본 → ⓓ 빨강
const T1648_SURFS = ['plank', 'yard', 'thatch', 'sgrass', 'furrow', 'rock', 'tgrass', 'herb', 'bush'];   // ★[T1673] + 약초 · 덤불(제 키 — h 차례 그대로)
function snowMask(png) {   // 눈 빛 화소 — 밝고 푸른 쪽(ICE_COLOR 그늘 포함) · 풀(초록) · 흙(주황)은 아니다
  const m = new Uint8Array(png.width * png.height);
  for (let p = 0, j = 0; p < m.length; p++, j += 4) { const r = png.data[j], g = png.data[j + 1], b = png.data[j + 2]; m[p] = (b >= r + 4 && g >= r && b >= g - 6 && r >= 140) ? 1 : 0; }
  return m;
}
function maskDiff(A, B, w, h, sx, sy, box) {   // A(x, y) ↔ B(x − sx, y − sy) · box 안 · 다른 화소 몫
  let n = 0, d = 0;
  for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) { const x2 = x - sx, y2 = y - sy; if (x2 < 0 || y2 < 0 || x2 >= w || y2 >= h) continue; n++; if (A[y * w + x] !== B[y2 * w + x2]) d++; }
  return n ? d / n : 1;
}
async function setDepth(page, o) {   // o = { snowCm } | { snowMm } | null
  const msg = Object.assign({ type: '__e2e_snow', snow: null, snowCm: null }, o || {});
  const want = o ? (o.snowCm != null ? o.snowCm : o.snowMm) : null;
  for (let i = 0; i < 40; i++) {
    if (i % 6 === 0) await page.evaluate((m) => window.__sendPrimary(m), msg);
    const w = await page.evaluate(() => (window.__wx ? window.__wx() : null)).catch(() => null);
    if (w && (want === null || Math.abs(w.snowCm - want) < 1e-3)) { await sleep(1200); await page.evaluate(() => (window.__bakeWait ? window.__bakeWait() : null)).catch(() => {}); await sleep(1500); return w; }
    await sleep(400);
  }
  return null;
}
async function phase1648(browser, spot) {
  say('\n[T1648 깊이 판 — 켬]');
  const curve = async (page) => page.evaluate((S) => {
    if (typeof window.__snowCoverOf !== 'function') return null;
    const out = { back: 0, jump: 0, order: 0, n: 0, h: (uiCfg && uiCfg.snowSurf) ? uiCfg.snowSurf.h : null };
    const prev = {};
    for (let i = 0; i <= 400; i++) {
      const d = i * 0.05, f = S.map((s) => window.__snowCoverOf(d, s));
      S.forEach((s, k) => { if (prev[s] !== undefined) { if (f[k] < prev[s] - 1e-12) out.back++; if (f[k] - prev[s] > 4 * 0.05 / out.h[s] + 1e-9) out.jump++; } prev[s] = f[k]; });
      for (let k = 1; k < S.length; k++) if (out.h[S[k]] > out.h[S[k - 1]] && f[k] > f[k - 1] + 1e-12) out.order++;   // 거친 면(h 큼)이 앞질러 덮이면 셈
      if (d > 0) { const fr = window.__snowCoverOf(d, 'plank') - window.__snowCoverOf(d, 'tgrass'); if (!(fr > 0) && window.__snowCoverOf(d, 'plank') < 1) out.order++; }
      out.n++;
    }
    out.f2 = S.map((s) => +window.__snowCoverOf(2, s).toFixed(3));
    return out;
  }, T1648_SURFS);
  const E1 = await enter(browser), E2 = await enter(browser);
  ok(E1.inWorld && E2.inWorld, 'T1648 전제: 창 둘 입장(켬)');
  const C = await curve(E1.page);
  ok(!!C && C.back === 0 && C.jump === 0, '★T1648 ⓐ 깊이 ↑ → 모든 면의 덮인 몫 ↑(뒤로 0 · 튐 0)', C ? `면 ${T1648_SURFS.length} × ${C.n} 걸음 · 뒤로 ${C.back} · 튐 ${C.jump}` : '훅 없음');
  ok(!!C && C.order === 0, '★T1648 ⓑ 거친 면이 매끈한 면보다 늦게 덮인다(h 차례)', C ? `어긋남 ${C.order} · 2 cm 에서 ${T1648_SURFS.map((s, i) => s + ' ' + C.f2[i]).join(' · ')}` : '');
  for (const E of [E1, E2]) { await warp(E.page, spot.x, spot.y); }
  await sleep(2500);
  const box = [200, 150, 1200, 750];
  const counts = [];
  let m1 = null;
  for (const d of [0, 0.3, 1, 2, 4, 8]) {
    await setDepth(E1.page, { snowCm: d });
    const m = snowMask(await shot(E1.page)); let c = 0; for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) c += m[y * 1400 + x];
    counts.push([d, c]);
    if (d === 1) m1 = m;
  }
  const mono = counts.every((c, i) => i === 0 || c[1] >= counts[i - 1][1] * 0.995);
  ok(mono && counts[counts.length - 1][1] > counts[0][1] + 20000, '★T1648 ⓒ 화소 — 깊이 ↑ → 눈 화소 ↑(0 · 0.3 · 1 · 2 · 4 · 8 cm)', counts.map((c) => `${c[0]} cm ${c[1]}`).join(' → '));
  // ⓓ 두 창 같은 화소(깊이 1 cm — 덮인 몫이 반쯤인 면이 많다)
  await setDepth(E2.page, { snowCm: 1 }); await setDepth(E1.page, { snowCm: 1 });
  const a1 = snowMask(await shot(E1.page)), a2 = snowMask(await shot(E2.page));
  const dd = maskDiff(a1, a2, 1400, 900, 0, 0, box);
  ok(dd <= 0.01, '★T1648 ⓓ 같은 자리 · 같은 깊이 — 두 창의 눈 화소가 같다', `다른 화소 ${(dd * 100).toFixed(3)} %(사람 · 몸 몫 포함)`);
  // ⓔ 걸어도 무늬가 안 움직인다 — 세계 x 로 한 칸(32 px) = iso (32, 16)
  await warp(E1.page, spot.x + 32, spot.y); await sleep(2000);
  const b1 = snowMask(await shot(E1.page));
  let best = 1, at = null;
  for (let sy = 12; sy <= 20; sy++) for (let sx = 28; sx <= 36; sx++) { const v = maskDiff(a1, b1, 1400, 900, sx, sy, box); if (v < best) { best = v; at = [sx, sy]; } }
  const still = maskDiff(a1, b1, 1400, 900, 0, 0, box);
  ok(best <= 0.02 && still > best * 3, '★T1648 ⓔ 걸어도 무늬가 안 움직인다(한 칸 옮긴 두 장 — iso 거리만큼 밀면 같다)', `민 자리 ${at} 에서 다른 화소 ${(best * 100).toFixed(2)} % · 안 밀면 ${(still * 100).toFixed(2)} %`);
  await warp(E1.page, spot.x, spot.y); await sleep(1500);
  // ⓕ mm ↔ cm
  const wc = await setDepth(E1.page, { snowCm: 3 }); const c3 = snowMask(await shot(E1.page));
  const wm = await setDepth(E1.page, { snowCm: null, snowMm: 3 }); const m3 = snowMask(await shot(E1.page));
  const dm = maskDiff(c3, m3, 1400, 900, 0, 0, box);
  ok(!!wc && !!wm && wc.snowCm === wm.snowCm && wc.snow === wm.snow && dm <= 0.01, '★T1648 ⓕ 단위 — 물 3 mm(밀도 100) ↔ 눈 3 cm 같은 그림(같은 스냅 · 화소는 ⓓ 와 같은 잡음 폭)', `스냅 ${wc && wc.snowCm} ↔ ${wm && wm.snowCm} cm · 다른 화소 ${(dm * 100).toFixed(3)} %`);
  await setDepth(E1.page, null);
  await E2.ctx.close().catch(() => {});
  // 미끼 ③ — 면을 안 가리는 사본
  {
    let n = -1;
    const from = 'function _snowCoverOf(dCm, surf) { const h = _snowSurfH(surf);';
    const B = await enter(browser, { glob: '**/client/10-r1-terrain.js*', fn: async (route) => {
      const r = await route.fetch(); let t = await r.text(); n = t.split(from).length - 1;
      if (n === 1) t = t.replace(from, 'function _snowCoverOf(dCm, surf) { const h = _snowSurfH(null);');
      const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];
      await route.fulfill({ response: r, body: t, headers: h });
    } });
    const CB = await curve(B.page);
    ok(n === 1 && !!CB && CB.order > 0 && !!C && C.order === 0, '★미끼 ③ — 덮인 몫이 면을 안 가리는 사본 → ⓑ 빨강(정본 초록)', `바꾼 자리 ${n} · 사본 어긋남 ${CB ? CB.order : '-'} · 정본 ${C ? C.order : '-'}`);
    await B.ctx.close().catch(() => {});
  }
  // 미끼 ④ — 땅 무늬가 세계 자리에 안 박힌 사본(굽는 때의 난수로 민다) → ⓓ 빨강
  {
    let n = -1;
    const from = 'm.e = -(((X0 % P) + P) % P); m.f = -(((Y0 % P) + P) % P);';
    const B = await enter(browser, { glob: '**/client/10-r1-terrain.js*', fn: async (route) => {
      const r = await route.fetch(); let t = await r.text(); n = t.split(from).length - 1;
      if (n === 1) t = t.replace(from, 'm.e = -(((X0 % P) + P) % P) + ((Math.random() * 64) | 0); m.f = -(((Y0 % P) + P) % P) + ((Math.random() * 64) | 0);');
      const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];
      await route.fulfill({ response: r, body: t, headers: h });
    } });
    await warp(B.page, spot.x, spot.y); await sleep(2500);
    await setDepth(B.page, { snowCm: 1 }); await setDepth(E1.page, { snowCm: 1 });
    const x1 = snowMask(await shot(E1.page)), x2 = snowMask(await shot(B.page));
    const db = maskDiff(x1, x2, 1400, 900, 0, 0, box);
    ok(n === 1 && db > 0.01 && dd <= 0.01, '★미끼 ④ — 땅 무늬가 세계 자리에 안 박힌 사본 → ⓓ 빨강(정본 초록)', `바꾼 자리 ${n} · 사본 두 창 다른 화소 ${(db * 100).toFixed(2)} % · 정본 ${(dd * 100).toFixed(3)} %`);
    await setDepth(E1.page, null);
    await B.ctx.close().catch(() => {});
  }
  await E1.ctx.close().catch(() => {});
}

// ③ 불 곁 · ④ 이음매 판(셋째 판) — `SNOW_LAYERS_ONLY=34` 면 이 판만 돈다(앞 두 판 · 미끼 ① 을 건너뛴다 · 손질용)
async function phase34(browser, z, central) {
  // ══ ③ 불 곁 · ④ 존 이음매 판 [T1630 ③ ④ 2026-12-05] — 존 둘(한반도 · 닛폰 · 지금 기후 꼴 그대로: 한반도 apply false · 닛폰 true) · `T487_SNOW=1` · `T1565_FIRE_FUEL=1` ══
  //   ③ 불 곁: 마을 밖 빈 땅에 모닥불(T1565 — 서버가 덩이로 태운다)을 놓고 · 서버 건물 칸(`data.fire.lit · s`)으로 **실제로 탄다**를 먼저 본다 →
  //     `__snowAt` 수: 불에서 멀어질수록 단조로 짙어진다 · 8 px 사이 차 ≤ 식의 기울기 위 끝(2/(R√s) × 적설 × 8) · 불 자리 0 · 먼 곳 = 존 값 ·
  //     화소: 불 둘레 땅 고리(아래 반쪽 — 불 그림 · 몸 밖)가 어두워진다(눈이 덜 덮인다) · 꺼지면(서버 시계를 사흘 넘겨 덩이를 다 태운다) 그 고리가 불 놓기 전과 같다(0 차).
  //   ④ 이음매: 한반도 동쪽 이음매(닛폰) — 걸을 수 있는 가로줄(정본 술어 · 물 · 바위 · 개체 없음 — e2e-zone-cross 문법)에 선다 · 서버 권위 자리가 이음매 w 안 ·
  //     이웃 존 값을 실제로 안다(관측 소켓) · 두 값이 다르다(헛통과 금지) → `__snowAt` 수: 이음매 위 = 두 값 평균 · w 밖 = 제 존 값 · 4 px 사이 차 ≤ |차| × 4 ÷ 2w ·
  //     키보드로 걸어 넘는다(주 존이 닛폰으로) — 한 걸음(표본 사이) 차 ≤ |차| × 걸음 ÷ 2w · 넘기 전에 잰 고정 자리 셋의 값이 넘은 뒤에도 같다(넘을 때 화면 전체가 안 바뀐다).
  //   ★미끼 ② — 이음매 섞기를 끊은 사본(이웃 값을 안 읽고 제 존 값만 · 바꾼 자리 1 · `route`) → ④ "이어짐" 줄이 빨강.
  say('\n[③ 불 곁 · ④ 이음매 판 — 존 둘 · T487_SNOW=1 · T1565_FIRE_FUEL=1]');
  await stop(z); await stop(central);
  const NPORT = 3021, NDB = path.join(TMP, 'nippon.db'), ZDB2 = path.join(TMP, 'zone2.db');
  const central2 = boot('central2', path.join(ROOT, 'server', 'central.js'), { PORT: String(CPORT), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando,nippon' });
  const cu2 = await FB.waitUp(central2, /central server up on/, { name: 'central2' });
  const FENV = { T487_SNOW: '1', T1565_FIRE_FUEL: '1' };
  const hz = boot('zone-h', WRAP, { ...ZENV, ...FENV, DB_PATH: ZDB2 });
  const nz = boot('zone-n', WRAP, { ...ZENV, ...FENV, ZONE_ID: 'nippon', PORT: String(NPORT), DB_PATH: NDB });
  //   ★두 존은 같이 뜬다 — 기다리는 귀를 **같이** 단다(하나를 기다리는 동안 다른 하나가 먼저 "up" 을 찍으면 늦게 단 귀는 못 듣는다 · 1판 실측)
  const [uh, un] = await Promise.all([FB.waitUp(hz, /zone server up on/, { name: 'zone(한반도)', capMs: 400000 }), FB.waitUp(nz, /zone server up on/, { name: 'zone(닛폰)', capMs: 400000 })]);
  ok(cu2.ok && uh.ok && un.ok, '전제: central · 한반도 · 닛폰 기동(존 둘)', [cu2, uh, un].map((u) => (u.ok ? 'o' : (u.why || 'x'))).join(' · '));
  const ZC = require(path.join(ROOT, 'server', 'zone-config')).ZONES, HB = ZC.hanbando, NB = ZC.nippon;
  const TT = require(path.join(ROOT, 'server', 'terrain')); if (TT.setZonesMeta) TT.setZonesMeta(ZC);
  const CHK = require(path.join(ROOT, 'server', 'chunk')), CS = CHK.CHUNK_SIZE;
  const SEAM = HB.worldOffsetX + HB.zoneWidth, W2 = 256;   // 섞는 폭 = 핸드오프 겹침 띠(zone-config HANDOFF_COMMIT · 아래 클라 값과 대조)
  const own = (wx, wy) => [['hanbando', HB], ['nippon', NB]].find(([, Z]) => wx >= Z.worldOffsetX && wy >= (Z.worldOffsetY || 0) && wx < Z.worldOffsetX + Z.zoneWidth && wy < (Z.worldOffsetY || 0) + Z.zoneHeight);
  const blk = (wx, wy) => { const o = own(wx, wy); if (!o) return true; const x = wx - o[1].worldOffsetX, y = wy - (o[1].worldOffsetY || 0); return !!(TT.isWaterCellLocal(o[0], x, y) || TT.isRockCellLocal(o[0], x, y)); };
  const ents = (wx0, wy0, wx1, wy1) => { let n = 0; for (const [zid, Z] of [['hanbando', HB], ['nippon', NB]]) { const ox = Z.worldOffsetX, oy = Z.worldOffsetY || 0;
    for (let cx = Math.floor((wx0 - ox) / CS); cx <= Math.floor((wx1 - ox) / CS); cx++) for (let cy = Math.floor((wy0 - oy) / CS); cy <= Math.floor((wy1 - oy) / CS); cy++) {
      if (cx < 0 || cy < 0 || cx * CS >= Z.zoneWidth || cy * CS >= Z.zoneHeight) continue;
      let a = []; try { a = (CHK.generateChunkResources(zid, Z.biome, cx, cy, CS, null, 0) || []).concat(CHK.overflowInto(zid, Z.biome, cx, cy, CS, null, 0) || []); } catch (e) { a = []; }
      for (const r of a) { const x = ox + r.x, y = oy + r.y; if (x >= wx0 && x <= wx1 && y >= wy0 && y <= wy1) n++; } } } return n; };
  let WY = null;   // 걸을 가로줄 — 이음매 양쪽 700 px 가 물 · 바위 · 개체 없이 열린 줄(불 자리도 이 줄 서쪽 끝)
  for (let k = 0; k < 160 && WY === null; k++) {
    const wy = (HB.worldOffsetY || 0) + Math.floor(HB.zoneHeight / 2) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 512;
    let clean = true;
    for (let x = SEAM - 760; x <= SEAM + 420 && clean; x += 16) for (let dy = -64; dy <= 64; dy += 16) if (blk(x, wy + dy)) { clean = false; break; }
    if (clean && ents(SEAM - 800, wy - 160, SEAM + 460, wy + 160) === 0) WY = wy;
  }
  ok(WY !== null, '전제: 이음매를 걸어 넘을 열린 가로줄(물 · 바위 · 개체 0 — 정본 술어)', WY === null ? '없음' : `y ${WY}`);
  const Snow = require(path.join(ROOT, 'server', 'snow'));
  let SMAX = 0; for (let d = 1; d <= 3 * 365; d++) SMAX = Math.max(SMAX, Snow.snowAt(d));   // 한반도(기후 끔 = 이 프로세스의 econ 기본 기후) 세 해 가장 깊은 값
  if (WY !== null && uh.ok && un.ok) {
    const G = await enter(browser);
    ok(G.inWorld && G.clock, '입장(존 둘) · 같은 날');
    const P = G.page, HX = (wx) => wx - HB.worldOffsetX, HY = (wy) => wy - (HB.worldOffsetY || 0);
    const cfg = await P.evaluate(() => ({ R: window.__snowFire ? window.__snowFire().R : 0, w: window.__snowZones ? window.__snowZones().w : 0 }));
    ok(cfg.R === 100 && cfg.w === W2, '전제: 클라가 서버 값을 받았다 — 따뜻함 R(`fire-fuel R_PX`) · 섞는 폭(`HANDOFF_COMMIT`)', `R ${cfg.R} · w ${cfg.w}`);
    // ── ③ 불 곁 ──
    const FX0 = SEAM - 640, FY0 = WY;
    await setSnow(P, 1);
    await warp(P, HX(FX0), HY(FY0)); await sleep(2500);
    const ringPx = (png, cxy, r0, r1) => { const out = []; const W = png.width; for (let y = Math.ceil(cxy[1] + 6); y <= cxy[1] + r1 / 2; y++) for (let x = Math.floor(cxy[0] - r1); x <= cxy[0] + r1; x++) {
      const u = (x - cxy[0]) / Math.SQRT2, v = (y - cxy[1]) * Math.SQRT2, d = Math.hypot(u, v); if (d >= r0 && d <= r1) out.push((y * W + x) * 4); } return out; };   // 세계 고리(r0..r1 px) → iso 화면 타원 아래 반쪽
    const scr = (wx, wy) => P.evaluate(([a, b]) => { const pm = conns.get(primaryZoneId).meta; return window.__cellScreen(Math.floor((a - pm.worldOffsetX) / 32), Math.floor((b - (pm.worldOffsetY || 0)) / 32)); }, [wx, wy]);
    await settle(P); const P0png = await shot(P);
    await P.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { wood: 30, stone: 30 } })); await sleep(1200);
    await P.evaluate(() => window.__sendPrimary({ type: 'build', buildType: 'campfire', floor: 0 })); await sleep(2500);
    const fire = await P.evaluate(() => { const me = window.__getSrvAbs ? window.__getSrvAbs() : window.__getMyAbs(); let best = null;
      for (const c of conns.values()) { const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; for (const b of c.buildings.values()) if (b.type === 'campfire') { const wx = ox + b.x, wy = oy + b.y, d = Math.hypot(wx - me.x, wy - me.y); if (!best || d < best.d) best = { id: b.id, wx, wy, d, fire: b.data && b.data.fire ? { lit: b.data.fire.lit, s: b.data.fire.s, hrs: b.data.fire.hrs } : null }; } }
      return best; });
    ok(!!(fire && fire.d < 64 && fire.fire && fire.fire.lit === true && fire.fire.s > 0), '★③ 전제: 불이 실제로 탄다(서버 건물 칸 `data.fire.lit` · 세기 s > 0)', fire ? `거리 ${Math.round(fire.d)} · ${JSON.stringify(fire.fire)}` : '불 없음');
    if (fire && fire.fire && fire.fire.lit) {
      for (let i = 0; i < 40; i++) { const f = await P.evaluate(() => window.__snowFire()); if (f.fires.length && f.st.melt > 0) break; await sleep(300); }
      //   서쪽으로 잰다(동쪽은 이음매 띠 — ④ 가 잰다) · 끝 = 셈을 끊는 거리 r = R√(s/ε) 너머 한 마디(거기선 존 값 그대로여야 한다)
      const sF = fire.fire.s, RC = 100 * Math.sqrt(sF * 510), SAMP = await P.evaluate(([x, y, r]) => { const a = []; for (let d = 0; d <= r + 16; d += 8) a.push(window.__snowAt(x - d, y).cover); return a; }, [fire.wx, fire.wy, RC]);
      let mono = true, mx = 0; for (let i = 1; i < SAMP.length; i++) { if (SAMP[i] < SAMP[i - 1] - 1e-12) mono = false; mx = Math.max(mx, Math.abs(SAMP[i] - SAMP[i - 1])); }
      const lim = 2 / (100 * Math.sqrt(sF)) * 1 * 8 / (1 - 1 / 510) + 1e-9;
      ok(SAMP[0] === 0 && mono && SAMP[SAMP.length - 1] === 1 && mx <= lim, '★③ 불 곁 — 불에서 멀어질수록 눈이 이어서 짙어진다(단조 · 8 px 사이 차 ≤ 식 기울기 위 끝 · 불 자리 0 · 먼 곳 = 존 값)',
        `s ${sF} · 0/96/200/400/800 px ${[0, 96, 200, 400, 800].map((d) => SAMP[Math.round(d / 8)].toFixed(3)).join(' · ')} · 8 px 차 위 끝 ${mx.toFixed(4)} ≤ ${lim.toFixed(4)}`);
      const fs0 = await scr(fire.wx, fire.wy); await settle(P); const P1 = await shot(P);
      const ring = fs0 ? ringPx(P1, [fs0.x, fs0.y], 70, 150) : [];
      const meanL = (png) => ring.reduce((a, j) => a + lum(png.data, j), 0) / Math.max(1, ring.length);
      const d1 = meanL(P1) - meanL(P0png);
      ok(ring.length > 400 && d1 < -3, '★③ 화소 — 불 둘레 땅 고리(70~150 px · 아래 반쪽)가 어두워진다(눈이 덜 덮인다 · 쌍둥이 땅)', `화소 ${ring.length} · 휘도 차 ${d1.toFixed(2)}`);
      dump('t1630-fire-lit', P1);
      await warp(P, HX(FX0 - 400), HY(FY0));   // 불 곁(시설 창 거리)을 비킨다 — 곁에 서 있으면 시설 창 셈(`_ffView`)이 꺼짐을 방송 없이 적는다(회부)
      await FX.setClock(P, { day: DAY + 3, night: false });   // 서버 불 시계를 사흘 넘긴다 → 5초 쓸기가 덩이를 다 태워 끈다(꺼짐 방송)
      let out = null; for (let i = 0; i < 40; i++) { out = await P.evaluate((id) => { for (const c of conns.values()) { const b = c.buildings.get(id); if (b) return b.data && b.data.fire ? b.data.fire.lit : null; } return null; }, fire.id); if (out === false) break; await sleep(500); }
      let nf = -1; for (let i = 0; i < 40; i++) { nf = await P.evaluate(() => window.__snowFire().fires.length / 4); if (nf === 0) break; await sleep(500); }
      await FX.setClock(P, { day: DAY, night: false }); await feed(P);
      await warp(P, HX(FX0), HY(FY0));
      await settle(P); const P2 = await shot(P);
      let dn = 0, dsum = 0; for (const j of ring) { const dd = Math.abs(lum(P2.data, j) - lum(P0png.data, j)); dsum += dd; if (dd > 8) dn++; }
      const kp = await P.evaluate(([x, y]) => window.__snowAt(x + 100, y).keep, [fire.wx, fire.wy]);
      ok(out === false && nf === 0 && kp === 1 && dsum / Math.max(1, ring.length) <= 0.5, '★③ 불 끔 = 0 차 — 꺼진 불(서버 `lit` false) 둘레 고리가 불 놓기 전과 같다(남는 몫 1)',
        `lit ${out} · 타는 불 ${nf} · 남는 몫 ${kp} · 고리 평균 |차| ${(dsum / Math.max(1, ring.length)).toFixed(3)} · 8 단계 넘게 ${dn}`);
    }
    // ── ④ 이음매 ──
    await setSnow(P, +SMAX.toFixed(3));
    await warp(P, HX(SEAM - 120), HY(WY));
    let zs = null; for (let i = 0; i < 60; i++) { zs = await P.evaluate(() => window.__snowZones()); if (zs.live.some(([z]) => z === 'nippon')) break; await sleep(500); }
    const sA = zs ? zs.own : null, sB = zs ? ((zs.live.find(([z]) => z === 'nippon') || [])[1]) : undefined;
    const srv = await P.evaluate(() => window.__getSrvAbs ? window.__getSrvAbs() : null);
    ok(!!srv && Math.abs(srv.x - SEAM) <= W2 && typeof sB === 'number' && Math.abs(sA - sB) > 0.05, '★④ 전제: 이음매 w 안에 섰다(서버 권위 자리) · 이웃 존 값을 안다 · 두 값이 다르다',
      `서버 자리 x−이음매 ${srv ? Math.round(srv.x - SEAM) : '-'} · 한반도 ${sA} · 닛폰 ${sB}`);
    const seamCheck = async (page) => page.evaluate(([S, y, w]) => { const a = []; for (let dx = -600; dx <= 600; dx += 4) a.push(window.__snowAt(S + dx, y).zone); let mx = 0; for (let i = 1; i < a.length; i++) mx = Math.max(mx, Math.abs(a[i] - a[i - 1]));
      return { far0: a[0], far1: a[a.length - 1], mid: a[150], mx }; }, [SEAM, WY, W2]);
    const SC4 = await seamCheck(P), dAB = Math.abs((sA || 0) - (sB || 0)), lim4 = dAB * 4 / (2 * W2) + 1e-9;
    const seamOk = (r) => r.far0 === sA && r.far1 === sB && Math.abs(r.mid - (sA + sB) / 2) < 1e-9 && r.mx <= lim4;
    ok(seamOk(SC4), '★④ 이음매 이어짐 — 이음매 위 = 두 값 평균 · w 밖 = 제 존 값 · 4 px 사이 차 ≤ |차| × 4 ÷ 2w', `${JSON.stringify(SC4)} · 위 끝 ${lim4.toFixed(5)}`);
    const fixed = [SEAM - 100, SEAM, SEAM + 100], fv0 = await P.evaluate(([F, y]) => F.map((x) => window.__snowAt(x, y).zone), [fixed, WY]);
    const half = (buf) => { const a = PNG.sync.read(buf), o = new PNG({ width: a.width >> 1, height: a.height >> 1 });   // 2×2 평균으로 반 — 그림 한 장 300 KB 아래
      for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) for (let c = 0; c < 4; c++) { let t = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) t += a.data[((2 * y + v) * a.width + 2 * x + u) * 4 + c]; o.data[(y * o.width + x) * 4 + c] = Math.round(t / 4); }
      return PNG.sync.write(o); };
    await settle(P); const SH1 = half(await P.screenshot({ clip: { x: 220, y: 140, width: 960, height: 620 } }));
    const walk = []; await P.keyboard.down('s'); await P.keyboard.down('d');
    for (let t0 = Date.now(); Date.now() - t0 < 30000;) { await sleep(100); const q = await P.evaluate(() => { const p = window.__getSrvAbs ? window.__getSrvAbs() : window.__getMyAbs(); return { x: p.x, y: p.y, z: window.__getPrimaryZoneId(), c: window.__snowAt(p.x, p.y).zone }; }); walk.push(q); if (q.z === 'nippon' && q.x > SEAM + W2 + 64) break; }
    await P.keyboard.up('s'); await P.keyboard.up('d'); await sleep(2500);
    let wmx = 0, wst = 0; for (let i = 1; i < walk.length; i++) { const st = Math.hypot(walk[i].x - walk[i - 1].x, walk[i].y - walk[i - 1].y); wst = Math.max(wst, st); const allow = dAB * st / (2 * W2) + 1e-9; wmx = Math.max(wmx, Math.abs(walk[i].c - walk[i - 1].c) - allow); }
    const crossed = walk.length && walk[walk.length - 1].z === 'nippon' && walk.some((q) => q.x < SEAM) && walk.some((q) => q.x > SEAM + W2);
    ok(crossed && wmx <= 0, '★④ 걸어 넘기 — 주 존이 닛폰으로 바뀌고(서버 권위 자리 이음매 양쪽) · 한 걸음 사이 차 ≤ |차| × 걸음 ÷ 2w', `표본 ${walk.length} · 걸음 위 끝 ${wst.toFixed(1)} px · 넘친 몫 ${wmx.toExponential(2)} · 마지막 ${walk.length ? walk[walk.length - 1].z : '-'}`);
    const fv1 = await P.evaluate(([F, y]) => F.map((x) => window.__snowAt(x, y).zone), [fixed, WY]);
    ok(crossed && fv1.every((v, i) => v === fv0[i]), '★④ 넘은 뒤에도 자리 값 그대로(넘을 때 화면 전체가 새 존 값으로 안 바뀐다)', `${fv0.map((v) => v.toFixed(4)).join(',')} → ${fv1.map((v) => v.toFixed(4)).join(',')}`);
    await settle(P); const SH2 = half(await P.screenshot({ clip: { x: 220, y: 140, width: 960, height: 620 } }));
    const SDIR = path.join(ROOT, '계측', 'T1630_2026-12-04');
    if (process.env.SNOW_SEAM_SHOTS === '1') { fs.writeFileSync(path.join(SDIR, '이음매-한반도.png'), SH1); fs.writeFileSync(path.join(SDIR, '이음매-닛폰.png'), SH2); say(`    그림: 이음매-한반도.png ${(SH1.length / 1024).toFixed(0)} KB · 이음매-닛폰.png ${(SH2.length / 1024).toFixed(0)} KB`); }
    await G.ctx.close().catch(() => {});
    // ★미끼 ② — 이음매 섞기를 끊은 사본(제 존 값만 · 바꾼 자리 1) → ④ "이어짐" 줄 빨강
    let n2 = -1;
    const from2 = "if (!(w > 0) || !_t1630Z.live.size || typeof zonesMeta === 'undefined') return own;";
    const B2 = await enter(browser, { glob: '**/client/10-r1-terrain.js*', fn: async (route) => {
      const r = await route.fetch(); let t = await r.text();
      n2 = t.split(from2).length - 1;
      if (n2 === 1) t = t.replace(from2, 'return own;');
      const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];
      await route.fulfill({ response: r, body: t, headers: h });
    } });
    await setSnow(B2.page, +SMAX.toFixed(3));
    await warp(B2.page, HX(SEAM - 120), HY(WY));
    for (let i = 0; i < 60; i++) { const q = await B2.page.evaluate(() => window.__snowZones()); if (q.live.some(([zz]) => zz === 'nippon')) break; await sleep(500); }
    const SCb = await seamCheck(B2.page);
    ok(n2 === 1 && !seamOk(SCb) && seamOk(SC4), '★미끼 ② — 이음매 섞기를 끊은 사본(제 존 값만) → ④ "이음매 이어짐" 줄 빨강(정본은 초록)', `바꾼 자리 ${n2} · 사본 ${JSON.stringify(SCb)}`);
    await B2.ctx.close().catch(() => {});
  }
  await stop(hz); await stop(nz); await stop(central2);
}
(async () => {
  say('=== 눈 층 — 땅 밖의 층도 같은 한 값으로 희어지는가 (T1630) ===');
  const central = boot('central', path.join(ROOT, 'server', 'central.js'), { PORT: String(CPORT), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = await FB.waitUp(central, /central server up on/, { name: 'central' });
  if (!cu.ok) { say(cu.why); process.exit(1); }
  ok(W_MID > 0 && cal(W_MID).season === 'winter', `전제: 달력 정본의 겨울 한가운데 (날 ${W_MID})`);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  if (process.env.SNOW_LAYERS_ONLY === '34') {   // 손질용 — 셋째 판만
    await phase34(browser, null, central);
    await browser.close().catch(() => {});
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { }
    say(`\n=== 눈 층(셋째 판만): 통과 ${pass} · 실패 ${fail} ===`); process.exit(fail ? 1 : 0);
  }
  if (process.env.SNOW_LAYERS_ONLY === '1648') {   // 손질용 — 깊이 판만(켬 존 하나 · 첫 마을 앞)
    const zz = boot('zone-on', WRAP, { ...ZENV, T487_SNOW: '1' });
    const uu = await FB.waitUp(zz, /zone server up on/, { name: 'zone(켬)', capMs: 300000 }); ok(uu.ok, '존 기동(켬)');
    const { rows: R0 } = await FX.waitVillages(ZDB);
    await phase1648(browser, { x: R0[0].cx * 32 + 16, y: R0[0].cy * 32 + 16 + 160 });
    await browser.close().catch(() => {}); await stop(zz); await stop(central);
    say(`\n=== 눈 층(깊이 판만): 통과 ${pass} · 실패 ${fail} ===`); process.exit(fail ? 1 : 0);
  }
  const BR = require(path.join(ROOT, 'server', 'zone-config')).ZONES.hanbando.bridges || [];
  const brCells = []; for (let i = 0; i + 1 < BR.length; i += 2) brCells.push([BR[i], BR[i + 1]]);
  const brMid = brCells.length ? brCells[Math.min(brCells.length - 1, 2)] : null;
  let V = null, SC = null;
  const ROAD = [];   // 길 띠(같은 칸 · 두 판 같게)
  // 자리 셋을 다니며 그 자리의 그림을 모은다 — levels 마다 capture · 끝에 탐침 지도
  const tour = async (E, levels, tag, opts) => {
    const out = {};
    for (const sc of SC) {
      if (opts && opts.only && !opts.only.includes(sc.id)) continue;
      await warp(E.page, sc.x, sc.y);
      // ★둘레 여덟 점을 잠깐씩 지나 "본 곳"을 넓힌다(t1614 문법) — 본 곳(안개 · 개체 문)은 창마다 그동안 지나온 시선의 합이라
      //   한 자리에만 서면 판마다 다르게 선다(표 재료 판 실측: 숲에서 한 판은 넓게 · 한 판은 나무 그늘에 잘린 부챗살만 보였다).
      for (const [ox, oy] of [[-288, 0], [288, 0], [0, -224], [0, 224], [-224, -160], [224, 160], [224, -160], [-224, 160]]) {
        await E.page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [sc.x + ox, sc.y + oy]); await sleep(800);
      }
      await warp(E.page, sc.x, sc.y);
      for (let k = 0; sc.abs && k < 3; k++) {   // 닿았나 — 서버 권위 자리(예측 아님 · durango-warp-authority)
        const a = await E.page.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null)).catch(() => null);
        if (a && Math.hypot(a.x - sc.abs[0], a.y - sc.abs[1]) < 48) break;
        await warp(E.page, sc.x, sc.y); await sleep(1500);
      }
      await feed(E.page);
      if (sc.id === 'v' && ROAD.length) await E.page.evaluate((f) => window.__roadFeed(f), ROAD);
      await E.page.evaluate(() => window.__snowLayers && window.__snowLayers({ probe: true })).catch(() => {});
      const caps = [];
      for (const v of levels) { const c = await capture(E.page, v); caps.push(c); dump(`${tag}-${sc.id}-${v === null ? 'off' : v}`, c.png); }
      //   ★[T1673] 제 키 판 — 덤불 · 약초마다 적설 눈금을 그 면의 깊이로 세워 찍는다(맨 끝 적설 0 판 뒤 · 지도는 같은 자리 그대로)
      const px = {};
      if (opts && opts.plant) for (const P of opts.plant.filter((q) => !opts.plantAt || (opts.plantAt[sc.id] || []).includes(q))) {
        px[P] = [];
        for (const v of levels.slice(0, levels.length - 1)) {   // ★[T1686] 첫 눈 눈금(0.05 · 0.1 · 0.2)도 — 판정은 앞 다섯
          const cm = +SNOWM.depthOfCover(v, SNOWM.SURF_H[P]).toFixed(4);
          const w = await setDepth(E.page, { snowCm: cm });
          const c = await capture(E.page, null); c.set = !!w; c.cm = cm; px[P].push(c); dump(`${tag}-${sc.id}-${P}-${cm}cm`, c.png);
        }
        await setSnow(E.page, 0);
      }
      const map = (opts && opts.noMap) ? null : await E.page.evaluate(OWN_FN, 14).catch((e) => ({ err: String(e) }));
      if (map && map.own) {
        map.ownA = decode(map); map.opqA = new Uint8Array(Buffer.from(map.opq, 'base64'));
        map.uiA = new Uint8Array(map.W * map.H);
        for (const [x0, y0, x1, y1] of map.ui) for (let y = Math.max(0, y0); y < Math.min(map.H, y1); y++) map.uiA.fill(1, y * map.W + Math.max(0, x0), y * map.W + Math.min(map.W, x1));
      }
      const hk = await E.page.evaluate(() => (window.__snowLayers ? window.__snowLayers() : null)).catch(() => null);
      out[sc.id] = { caps, map, hk, px };
      say(`    [${tag} · ${sc.id}] 판 ${levels.join(' · ')} · 선 판 ${caps.filter((c) => c.still).length}/${caps.length}` + (map && map.names ? ` · 층 ${map.names.join(',')} · 탐침 ${map.recs}` : ''));
    }
    return out;
  };

  // ── 끔 판 ────────────────────────────────────────────────────────────────
  say('\n[끔 판 — 손잡이 없음]');
  let z = boot('zone-off', WRAP, ZENV);
  const u1 = await FB.waitUp(z, /zone server up on/, { name: 'zone(끔)', capMs: 300000 });
  ok(u1.ok, '존 기동(끔)');
  if (!u1.ok) { say(u1.why); await browser.close(); process.exit(1); }
  const { rows } = await FX.waitVillages(ZDB);
  //   ★[T1686 ③] 켬 판은 끔 판과 **같은 시작 DB 의 새 사본**에서 띄운다(T1673 — 끔 판이 돌던 DB 를 이어 띄우다 마을 곁 덤불이 따여 없어졌다 · 제품 코드로 따기를 끄지 않는다).
  //     마을이 선 첫 순간(입장 · 순회 전)의 DB 를 `VACUUM INTO` 로 한 장 떠 둔다(WAL 이 돌아도 한 시점의 일관 사본).
  const ZDB_ON = path.join(TMP, 'zone-on.db');
  { const { DatabaseSync } = require('node:sqlite'); const d0 = new DatabaseSync(ZDB); d0.exec(`VACUUM INTO '${ZDB_ON.replace(/'/g, "''")}'`); d0.close(); }
  ok(fs.existsSync(ZDB_ON) && fs.statSync(ZDB_ON).size > 0, '전제: 켬 판 시작 DB = 끔 판 시작 DB 의 새 사본(VACUUM INTO)', `${fs.existsSync(ZDB_ON) ? fs.statSync(ZDB_ON).size : 0} B`);
  let E = await enter(browser);
  ok(E.inWorld && E.clock, `입장 · 서버 시계를 겨울 낮에 세웠다(날 ${DAY})`);
  V = rows[0]; furnish.V = V;
  ok(!!V && !!brMid, `전제: 마을(${V ? V.name : '-'}) · 다리 칸(${brMid ? brMid.join(',') : '-'})이 있다`);
  if (!V || !brMid) { await browser.close(); process.exit(1); }
  SC = [{ id: 'v', x: V.cx * 32 + 16, y: V.cy * 32 + 16 + 160 }, { id: 'b', x: brMid[0] * 32 + 16, y: brMid[1] * 32 + 32 }, { id: 'h', x: V.cx * 32 + 16, y: V.cy * 32 + 16 }];
  // 길 띠 — ㉠ 자리 카메라 칸 둘레 땅 칸 다섯(첫 판이 고르고 둘째 판이 그대로 쓴다)
  await warp(E.page, SC[0].x, SC[0].y); await sleep(4000);
  const road = await E.page.evaluate(() => {
    const c = window.__camCellLocal(), o = [], pm = conns.get(primaryZoneId).meta, zx = pm.worldOffsetX || 0, zy = pm.worldOffsetY || 0;
    const B = new Set(window.__getAllBuildings().map((b) => Math.floor((b.wx - zx) / 32) + ',' + Math.floor((b.wy - zy) / 32)));
    for (let dy = 3; dy <= 9 && o.length < 15; dy++) for (let dx = -9; dx <= 9 && o.length < 15; dx++) {
      const t = window.__tileStateAt(c[0] + dx, c[1] + dy); if (!t || t.kind !== 'land' || t.road) continue;
      if (B.has((c[0] + dx) + ',' + (c[1] + dy))) continue;
      o.push(c[0] + dx, c[1] + dy, 2);
    }
    return o;
  });
  ROAD.push(...road);
  // ㉣ 나무 — 마을 둘레 나무 가운데 반경 220 px 안 활엽 · 침엽이 가장 많이 섞인 그루에 선다(먼 나무는 흐리게 그려져 — 거리 흐림 — 안 잰다).
  //   알려진 나무 = 클라가 받은 자원(`conns` · 존 시더가 낸 것 — 좌표를 지어내지 않는다) · 첫 판이 고르고 둘째 판이 그대로 쓴다.
  //   마을 가운데에서 1,400 px 안 나무만 본다 · 선 자리 = 그 그루 둘레 가장 가까운 빈 땅 칸(나무 28 px 밖 · 건물 없음 — 나무 몸에 텔레포트하면 안 선다 · 3판 실측)
  const TS = await E.page.evaluate(([vx, vy]) => {
    const dec = new Set(['oak', 'chestnut', 'willow', 'hazel', 'mulberry', 'grape']), pts = [], pm = conns.get(primaryZoneId).meta, zx = pm.worldOffsetX || 0, zy = pm.worldOffsetY || 0;
    for (const c of conns.values()) { const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; for (const r of c.resources.values()) if (r.type === 'tree' && Math.hypot(ox + r.x - zx - vx, oy + r.y - zy - vy) <= 1400) pts.push([ox + r.x, oy + r.y, dec.has(r.sp) ? 1 : 0]); }
    let best = null, bs = -1;
    for (const p of pts) {
      let d = 0, e = 0; for (const q of pts) if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= 220) { if (q[2]) d++; else e++; }
      const sc = Math.min(d, 3) + Math.min(e, 3) + 0.01 * (d + e);
      if (sc > bs) { bs = sc; best = { x: p[0], y: p[1], dec: d, ever: e }; }
    }
    if (!best) return null;
    const B = new Set(window.__getAllBuildings().map((b) => Math.floor((b.wx - zx) / 32) + ',' + Math.floor((b.wy - zy) / 32)));
    const c0 = [Math.floor((best.x - zx) / 32), Math.floor((best.y - zy) / 32)];
    for (let r = 0; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const cx = c0[0] + dx, cy = c0[1] + dy, t = window.__tileStateAt(cx, cy);
      if (!t || t.kind !== 'land' || t.road || B.has(cx + ',' + cy)) continue;
      if (pts.some((q) => Math.hypot(q[0] - (zx + cx * 32 + 16), q[1] - (zy + cy * 32 + 16)) < 28)) continue;
      return Object.assign(best, { all: pts.length, lx: cx * 32 + 16, ly: cy * 32 + 16, zx, zy });
    }
    return Object.assign(best, { all: pts.length });
  }, [V.cx * 32 + 16, V.cy * 32 + 16]);
  ok(!!TS && TS.dec > 0 && TS.ever > 0 && TS.lx != null, '전제: 나무 자리 — 활엽(빈 가지) · 침엽(수관)이 같이 선 그루 곁 빈 땅', TS ? `마을 둘레 나무 ${TS.all} · 둘레 활엽 ${TS.dec} · 침엽 ${TS.ever} · 선 칸 ${TS.lx != null ? [TS.lx, TS.ly].join(',') : '없음'}` : '없음');
  if (TS && TS.lx != null) SC.push({ id: 't', x: TS.lx, y: TS.ly, abs: [TS.zx + TS.lx, TS.zy + TS.ly] });
  // ㉧ 덤불 · 약초 — 마을 둘레(1,400 px 안) 덤불 · 약초 자원 가운데 반경 220 px 안에 둘이 가장 많이 섞인 자리 곁 빈 땅(나무 자리와 같은 문법 · 좌표 지어냄 0)
  const PS = await E.page.evaluate(([vx, vy]) => {
    const pm = conns.get(primaryZoneId).meta, zx = pm.worldOffsetX || 0, zy = pm.worldOffsetY || 0, pts = [], all = [];
    for (const c of conns.values()) { const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; for (const r of c.resources.values()) {
      if (Math.hypot(ox + r.x - zx - vx, oy + r.y - zy - vy) > 1400) continue; all.push([ox + r.x - zx, oy + r.y - zy]);
      if (r.type === 'berry_bush' || r.type === 'herb') pts.push([ox + r.x - zx, oy + r.y - zy, r.type === 'herb' ? 1 : 0]); } }
    let best = null, bs = -1;
    //   ★[T1972] 앞을 가리는 것이 없는 덤불 · 약초만 — 그보다 아래(앞에 그려지는) 다른 자원(나무 · 바위)이 가로 96 px · 아래 160 px 안에 있으면 그 식물이 가려진다(T1972 첫 판 p 덤불 화소 3)
    const hid = (p) => all.some((q) => (q[0] !== p[0] || q[1] !== p[1]) && Math.abs(q[0] - p[0]) < 96 && q[1] > p[1] - 8 && q[1] - p[1] < 160);
    //   ★[T1972] 건물 곁(192 px 안) 덤불은 뺀다 — 둘째 판 p 덤불은 곳간 사다리 밑이라 마을 몸이 오가며 판마다 화소가 바뀌어(잡음) 185 화소가 다 셈 밖이었다
    const BL = window.__getAllBuildings().map((b) => [b.wx - zx, b.wy - zy]), busy = (p) => BL.some((b) => Math.hypot(b[0] - p[0], b[1] - p[1]) < 192);
    const cand = pts.filter((p) => !hid(p) && !busy(p)), use = cand.length ? cand : pts.filter((p) => !hid(p)).length ? pts.filter((p) => !hid(p)) : pts;
    for (const p of use) { let b = 0, h = 0; for (const q of pts) if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= 220) { if (q[2]) h++; else b++; } const sc = Math.min(b, 4) + Math.min(h, 4) + 0.01 * (b + h); if (sc > bs) { bs = sc; best = { x: p[0], y: p[1], bush: b, herb: h, open: cand.length }; } }
    if (!best) return { all: pts.length };
    const B = new Set(window.__getAllBuildings().map((b) => Math.floor((b.wx - zx) / 32) + ',' + Math.floor((b.wy - zy) / 32)));
    const c0 = [Math.floor(best.x / 32), Math.floor(best.y / 32)];
    //   ★[T1972] 선 칸은 덤불 · 약초에서 4 ~ 9칸 — 1 ~ 3칸이면 식물이 화면 가운데 내 몸 상자(±75 × −100 ~ +20 px · `entMask`)에 들어가 잡음으로 다 빠졌다(T1963 p 덤불 겹침 188 → 잴 화소 0)
    for (let r = 4; r <= 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const cx = c0[0] + dx, cy = c0[1] + dy, t = window.__tileStateAt(cx, cy);
      if (!t || t.kind !== 'land' || t.road || B.has(cx + ',' + cy)) continue;
      if (all.some((q) => Math.hypot(q[0] - (cx * 32 + 16), q[1] - (cy * 32 + 16)) < 28)) continue;
      return Object.assign(best, { all: pts.length, lx: cx * 32 + 16, ly: cy * 32 + 16, zx, zy });
    }
    return Object.assign(best, { all: pts.length });
  }, [V.cx * 32 + 16, V.cy * 32 + 16]);
  ok(!!PS && PS.bush + PS.herb > 0 && PS.lx != null, '전제: ㉧ 덤불 · 약초 자리 — 덤불 · 약초가 선 곳 곁 빈 땅(제 키 판은 끔 지도에 그 층이 선 자리마다)', PS ? `마을 둘레 덤불 · 약초 ${PS.all} · 둘레 덤불 ${PS.bush} · 약초 ${PS.herb} · 선 칸 ${PS.lx != null ? [PS.lx, PS.ly].join(',') : '없음'} · 안 가린 덤불 · 약초 ${PS.open}` : '없음');
  //   ★[T1972] p 자리는 덤불 · 약초 판정만 — 마을 밖 덤불로 옮기니 화면 가장자리에 걸친 나무 수관 · 풀(윗면 띠가 화면 밖)이 (나) 에 들어와 빨강이 됐다. 다른 층은 v · b · h · t 가 본다(p 는 표 재료로만)
  if (PS && PS.lx != null) SC.push({ id: 'p', x: PS.lx, y: PS.ly, abs: [PS.zx + PS.lx, PS.zy + PS.ly], plantOnly: true });
  ok(ROAD.length === 15, '전제: 길 띠 다섯 칸을 골랐다(땅 · 건물 없음)', `${ROAD.length / 3}칸`);
  const OFF = await tour(E, [null], '끔');
  const hkOff = Object.values(OFF).map((o) => o.hk).filter(Boolean);
  ok(hkOff.length === SC.length && hkOff.every((h) => Object.keys(h.n).length === 0 && h.made === 0),
    `★(라)ⓐ 끔 판 — 눈 층 그리기 0 · 마스크 굽기 0(자리 ${SC.length})`, hkOff.map((h) => `n ${JSON.stringify(h.n)} · made ${h.made}`).join(' | '));
  await E.ctx.close().catch(() => {});   // 창은 하나씩(2 코어 상자 — 두 창이 같이 그리면 둘 다 안 선다 · 표 재료 판 실측)
  if (OLD) {
    // ★(라)ⓑ 옛 클라 — 그 ref 의 `public/client/*.js` 를 `route` 로 싣는다(같은 존 · 같은 자리 · 같은 날) → 화소가 한 톨도 안 다르다
    const oldSrc = (f) => { try { return execFileSync('git', ['show', `${OLD}:public/client/${f}`], { cwd: ROOT, maxBuffer: 64 << 20 }).toString('utf8'); } catch (e) { return null; } };
    const OE = await enter(browser, { glob: '**/client/*.js*', fn: async (route) => {
      const f = new URL(route.request().url()).pathname.replace(/^.*\//, ''); const t = oldSrc(f);
      if (t == null) return route.continue();
      await route.fulfill({ status: 200, contentType: 'application/javascript', body: t });
    } });
    const OO = await tour(OE, [null], '끔 · 옛 클라', { noMap: true });
    for (const sc of SC) {
      const A = OFF[sc.id].caps[0], B = OO[sc.id].caps[0], m = OFF[sc.id].map;
      if (!m || !m.ownA) continue;
      const bad = new Uint8Array(m.ownA.length); for (let p = 0; p < bad.length; p++) if (A.noise[p] || B.noise[p]) bad[p] = 1;
      let worst = 0, wn = '', tot = 0, nx = 0;
      m.names.forEach((nm, k) => { const dc = diffCount(A.png, B.png, m, k, bad); if (!dc.t) return; tot += dc.t; nx += dc.n; if (Math.abs(dc.dL) >= Math.abs(worst)) { worst = dc.dL; wn = nm; } });
      ok(tot > 100000 && Math.abs(worst) <= 0.5, `★(라)ⓑ 끔 판 ${sc.id} — 옛 클라(${OLD})와 층마다 평균 휘도가 같다(≤ 0.5)`, `가장 큰 차 ${worst.toFixed(3)}(${KIND[wn] || wn}) · 화소 ${tot} · 8 단계 넘게 다른 화소 ${nx}(두 창 소수 자리 흔들림)`);
    }
    await OE.ctx.close().catch(() => {});
  }
  await E.ctx.close().catch(() => {});
  await stop(z);

  // ── 켬 판 ────────────────────────────────────────────────────────────────
  say('\n[켬 판 — T487_SNOW=1]');
  z = boot('zone-on', WRAP, { ...ZENV, DB_PATH: ZDB_ON, T487_SNOW: '1' });   // ★[T1686 ③] 같은 시작 DB 의 새 사본
  const u2 = await FB.waitUp(z, /zone server up on/, { name: 'zone(켬)', capMs: 300000 });
  ok(u2.ok, '존 기동(켬)');
  if (!u2.ok) { say(u2.why); await browser.close(); process.exit(1); }
  E = await enter(browser);
  ok(E.inWorld && E.clock, '입장(켬) · 같은 날');
  const LV = [0, 0.29, 0.3, 0.31, 1];
  const FIRST = [0.05, 0.1, 0.2];   // ★[T1686 ③] 첫 눈 계단 — 0 → 0.29 의 +5 가 한 번에 뛰나(판정 아님 · 수를 적는다)
  const plantAt = {}; for (const sc of SC) { const m = OFF[sc.id] && OFF[sc.id].map; plantAt[sc.id] = m && m.names ? PLANTS.filter((P) => m.names.includes(P)) : []; }
  say(`    [제 키 판 자리] ${Object.entries(plantAt).map(([k, v]) => `${k}: ${v.join(',') || '-'}`).join(' · ')}`);
  const ON = await tour(E, [...LV, ...FIRST, 0], '켬', { plant: PLANTS, plantAt });
  if (OUT) {   // 표 재료 모드만 — 자리 둘을 더한다(판정은 (가) 없이 · 표에 적을 층): ㉤ 가구(사유지에 놓는다 — t1614-mesh 문법) · ㉥ 둘째 마을(바위 · 나무)
    //   기본 자리 넷을 다 돈 **뒤**에 한다 — 앞에서 하면 그 몸이 지나온 곳이 끔 판과 달라 (가) 가 흔들린다(표 재료 판 실측).
    const F = await furnish(E.page);
    say(`    [가구] ${F ? `놓음 ${F.placed}개 · 자리 ${F.x},${F.y}` : '못 놓음(사유지가 안 섰다)'}`);
    const more = [];
    if (F) more.push({ id: 'f', x: F.x, y: F.y });
    if (rows[1]) more.push({ id: 'x', x: rows[1].cx * 32 + 16, y: rows[1].cy * 32 + 16 + 160 });
    // ㉦ 바위 — 두 마을 둘레 바위 자원 가운데 반경 220 px 안 바위가 가장 많은 자리 곁 빈 땅(나무 자리와 같은 문법)
    for (const R of rows.slice(0, 2)) {
      await warp(E.page, R.cx * 32 + 16, R.cy * 32 + 16); await sleep(3000);
      const RS = await E.page.evaluate(([vx, vy]) => {
        const pm = conns.get(primaryZoneId).meta, zx = pm.worldOffsetX || 0, zy = pm.worldOffsetY || 0, pts = [];
        for (const c of conns.values()) { const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; for (const r of c.resources.values()) if (r.type === 'rock' && Math.hypot(ox + r.x - zx - vx, oy + r.y - zy - vy) <= 1400) pts.push([ox + r.x - zx, oy + r.y - zy]); }
        let best = null, bn = 0; for (const p of pts) { let n = 0; for (const q of pts) if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= 220) n++; if (n > bn) { bn = n; best = p; } }
        if (!best) return null;
        const c0 = [Math.floor(best[0] / 32), Math.floor(best[1] / 32)];
        for (let r = 1; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const cx = c0[0] + dx, cy = c0[1] + dy, t = window.__tileStateAt(cx, cy);
          if (t && t.kind === 'land' && !t.road && !pts.some((q) => Math.hypot(q[0] - (cx * 32 + 16), q[1] - (cy * 32 + 16)) < 28)) return { x: cx * 32 + 16, y: cy * 32 + 16, n: bn };
        }
        return null;
      }, [R.cx * 32 + 16, R.cy * 32 + 16]);
      if (RS) { more.push({ id: 'r', x: RS.x, y: RS.y }); say(`    [바위] ${R.name} 둘레 · 반경 220 px 바위 ${RS.n}`); break; }
    }
    SC.push(...more);
    Object.assign(ON, await tour(E, [...LV, 0], '켬', { only: more.map((m) => m.id) }));
  }
  {   // ★[T1686] 덤불 · 약초 화소 — 끔 판 지도(그 식물 알파 불투명) · 켬 판 지도 · 둘 다(판정 밖 · 빨강의 까닭을 가르는 수)
    const cnt = (m, nm, opq) => { if (!m || !m.ownA) return '-'; const k = m.names.indexOf(nm); if (k < 0) return 0; let n = 0; for (let p = 0; p < m.ownA.length; p++) if (m.ownA[p] === k && (!opq || m.opqA[p])) n++; return n; };
    const both = (a, b, nm) => { if (!a || !a.ownA || !b || !b.ownA) return '-'; const ka = a.names.indexOf(nm), kb = b.names.indexOf(nm); if (ka < 0 || kb < 0) return 0; let n = 0; for (let p = 0; p < a.ownA.length; p++) if (a.ownA[p] === ka && b.ownA[p] === kb) n++; return n; };
    for (const sc of SC) for (const P of PLANTS) { const om = OFF[sc.id] && OFF[sc.id].map, nm = ON[sc.id] && ON[sc.id].map; if ((om && om.names && om.names.includes(P)) || (nm && nm.names && nm.names.includes(P)))
      say(`    [식물 화소] ${sc.id} ${KIND[P]}: 끔 ${cnt(om, P, false)}(불투명 ${cnt(om, P, true)}) · 켬 ${cnt(nm, P, false)} · 겹침 ${both(om, nm, P)}`); }
  }
  await E.ctx.close().catch(() => {});   // 그림은 다 모았다 — 미끼 · 옛 클라 창을 열기 전에 닫는다(창은 하나씩)
  const hk0 = SC.filter((sc) => OFF[sc.id]).map((sc) => [sc.id, ON[sc.id].caps[0].hk, ON[sc.id].caps[4].hk]);
  ok(hk0.every(([, a, b]) => a && Object.keys(a).length === 0 && b && Object.keys(b).length > 0),
    '★(가)ⓐ 켬 · 적설 0 판 프레임에 눈 층 그리기 0(적설 1 판엔 있다 — 훅이 산다)', hk0.map(([i, a, b]) => `${i}: 0→${JSON.stringify(a)} · 1→${b ? Object.keys(b).length : '-'}층`).join(' | '));
  for (const sc of SC) {   // 끝의 적설 0 한 장 = 처음 0 과 견줘 그 사이 움직인 것(사람)을 잡음에 더하고 판 목록에선 뺀다
    const cs = ON[sc.id].caps, a0 = cs[0], z0 = cs.pop();
    for (let p = 0, j = 0; p < a0.noise.length; p++, j += 4) if (a0.png.data[j] !== z0.png.data[j] || a0.png.data[j + 1] !== z0.png.data[j + 1] || a0.png.data[j + 2] !== z0.png.data[j + 2]) a0.noise[p] = 1;
  }
  const table = {}, plantSeen = {};
  for (const sc of SC) {
    const on = ON[sc.id], map = on.map;
    if (!ok(!!(map && map.ownA), `전제: ${sc.id} 주인 지도`, map && map.err ? map.err : '')) continue;
    ok(on.caps.every((c) => c.set && c.still), `전제: ${sc.id} 적설 ${LV.join(' · ')} 을 세웠고 그림이 섰다`, on.caps.map((c) => (c.set ? 's' : '-') + (c.still ? '+' : '-')).join(' '));
    const bad = new Uint8Array(map.ownA.length), offc = OFF[sc.id] ? OFF[sc.id].caps : [];
    for (const c of [...on.caps, ...offc]) for (let p = 0; p < bad.length; p++) if (c.noise[p]) bad[p] = 1;
    const st = stats(map, on.caps, bad);
    for (const [nm, s] of Object.entries(st)) {
      (table[nm] = table[nm] || []).push({ at: sc.id, n: s.n, up: s.up, L: s.L.map((x) => +x.toFixed(2)) });
      if (s.n < 150) { say(`    · ${sc.id} ${KIND[nm] || nm}: 잴 화소 ${s.n} — 셈 밖`); continue; }
      if (sc.plantOnly && !PLANTS.includes(nm)) { say(`    · ${sc.id} ${KIND[nm] || nm}: 덤불 · 약초 자리 — 표 재료(판정 밖 · 다른 자리가 본다) · 휘도 ${s.L.map((x) => x.toFixed(1)).join(' → ')}`); continue; }
      const k = map.names.indexOf(nm);
      if (!OFF[sc.id]) { say(`    · ${sc.id} ${KIND[nm] || nm}: 표 재료(판정 밖) — 휘도 ${s.L.map((x) => x.toFixed(1)).join(' → ')} · 희어진 화소 ${s.up}/${s.n}`); continue; }
      // (가) 적설 0 = 끔 — 같은 화소(두 판 잡음 밖)
      const dc = diffCount(OFF[sc.id].caps[0].png, on.caps[0].png, map, k, bad);
      if (dc.n && SHOTS) {   // 어긋난 화소를 빨갛게(사람 눈용)
        const A = OFF[sc.id].caps[0].png, Bp = on.caps[0].png, D = new PNG({ width: Bp.width, height: Bp.height }); Bp.data.copy(D.data);
        for (let p = 0; p < map.ownA.length; p++) { if (map.ownA[p] !== k || bad[p]) continue; const j = p * 4; if (A.data[j] !== Bp.data[j] || A.data[j + 1] !== Bp.data[j + 1] || A.data[j + 2] !== Bp.data[j + 2]) { D.data[j] = 255; D.data[j + 1] = 0; D.data[j + 2] = 0; } }
        dump(`diff-${sc.id}-${nm}`, D);
      }
      if (dc.t < 150) say(`    · ${sc.id} ${KIND[nm] || nm}: (가) 견줄 화소 ${dc.t}(가운데 상자 밖 · 안 본 곳) — 셈 밖`);
      else ok(Math.abs(dc.dL) <= 0.5, `★(가) ${sc.id} ${KIND[nm] || nm} — 켬 · 적설 0 = 끔(층 평균 휘도 차 ≤ 0.5)`, `차 ${dc.dL.toFixed(3)} · 화소 ${dc.t} · 8 단계 넘게 다른 화소 ${dc.n}(두 판 소수 자리 흔들림)`);
      if (NOSNOW.has(nm)) {
        const d = s.L[4] - s.L[0];
        ok(Math.abs(d) <= 0.5, `★(다) ${sc.id} ${KIND[nm]} — 눈이 안 얹힌다(적설 1 − 0 휘도 ${d.toFixed(2)})`, `화소 ${s.n}`);
        continue;
      }
      if (!FLAT.has(nm) && !CAP.has(nm) && !PART.has(nm)) continue;
      if (PLANTS.includes(nm)) {   // ★[T1673] 덤불 · 약초 — 제 키 판에서만 본다(눈금 판은 기준 면 깊이라 면이 다르다)
        const pc = on.px && on.px[nm];
        if (!pc || pc.length < 5) { say(`    · ${sc.id} ${KIND[nm]}: 제 키 판 없는 자리 — 셈 밖(화소 ${s.n})`); continue; }
        const r = plantJudge(map, on.caps, pc, bad, nm, OFF[sc.id] && OFF[sc.id].map);
        if (!r) { say(`    · ${sc.id} ${KIND[nm]}: 제 키 판 잴 화소 150 아래 — 셈 밖`); continue; }
        (plantSeen[nm] = plantSeen[nm] || []).push(sc.id);
        ok(r.masked && r.w.ok && r.same && pc.every((c) => c.set && c.still), `★(나) ${sc.id} ${KIND[nm]} — 제 키(h ${SNOWM.SURF_H[nm]} cm) 깊이에서 희어진다 · 단조 · 이어짐 · 0.3 은 덜 덮임(그 식물 화소만 — 끔 판 알파)`,
          `깊이 ${pc.map((c) => c.cm).join(' · ')} cm · 화소 ${r.s.n} · 휘도 ${r.s.L.map((x) => x.toFixed(1)).join(' → ')} · 몫(0.3) ${r.w.frac.toFixed(3)} · 큰가 ${r.w.big} 단조 ${r.w.mono} 이어짐 ${r.w.cont} 덜 덮임 ${r.same}`);
        continue;
      }
      const w = whiten(nm, s);
      ok(w.ok, `★(나) ${sc.id} ${KIND[nm] || nm} — 희어진다 · 단조 · 이어짐 · 같은 곡선`,
        `화소 ${s.n} · 휘도 ${s.L.map((x) => x.toFixed(1)).join(' → ')} · 몫(0.3) ${w.frac.toFixed(3)} · 큰가 ${w.big} 단조 ${w.mono} 이어짐 ${w.cont}`);
    }
  }
  // 층이 실제로 다 잡혔나(헛통과 금지) — 카드의 층 가운데 이 자리 셋이 품는 것
  const MUSTL = ['ground', 'yard', 'farm', 'roof', 'bridge', 'canopy', 'branch', 'grass', 'road', 'water', 'floor', 'wall'];
  ok(PLANTS.every((P) => (plantSeen[P] || []).length > 0), '★전제: 덤불 · 약초 줄이 제 키 판에서 섰다(헛통과 0)', PLANTS.map((P) => `${KIND[P]} ${(plantSeen[P] || []).join(',') || '없음'}`).join(' · '));
  // ★[T1686 ③] 첫 눈 계단 — 눈금 0 · 0.05 · 0.1 · 0.2 · 0.29 · 1 휘도(판정 아님 · 보고 표 재료). 계단 = 0 → 0.05 오름이 0.05 → 0.29 오름의 몫(선형이면 0.05/0.24 ≈ 0.21 · 곡선 tanh 면 그보다 조금 큼)보다 훨씬 큰가
  say('\n[첫 눈 계단 — 휘도 0 · 0.05 · 0.1 · 0.2 · 0.29 · 1]');
  for (const sc of SC) {
    const on = ON[sc.id]; if (!on || !on.map || !on.map.ownA) continue;
    const bad = new Uint8Array(on.map.ownA.length); for (const c of on.caps) for (let p = 0; p < bad.length; p++) if (c.noise[p]) bad[p] = 1;
    const st = stats(on.map, on.caps, bad);
    const rowOf = (nm, s) => { const L = [s.L[0], s.L[5], s.L[6], s.L[7], s.L[1], s.L[4]]; const j1 = L[1] - L[0], j4 = L[4] - L[0];
      say(`    첫눈 ${sc.id} ${KIND[nm] || nm}: ${L.map((x) => x.toFixed(1)).join(' · ')} · 0→0.05 ${j1.toFixed(2)} / 0→0.29 ${j4.toFixed(2)} = ${(j4 > 0 ? j1 / j4 : NaN).toFixed(2)}(화소 ${s.n})`); };
    for (const [nm, s] of Object.entries(st)) if (s.n >= 150 && s.L.length >= 8 && !PLANTS.includes(nm) && !NOSNOW.has(nm)) rowOf(nm, s);
    for (const P of PLANTS) { const pc = on.px && on.px[P]; if (!pc || pc.length < 8) continue;
      const r = plantJudge(on.map, on.caps, pc, bad, P, OFF[sc.id] && OFF[sc.id].map); if (r) { const s = r.s; const L = [s.L[0], s.L[5], s.L[6], s.L[7], s.L[1], s.L[4]], j1 = L[1] - L[0], j4 = L[4] - L[0];
        say(`    첫눈 ${sc.id} ${KIND[P]}(제 키 깊이 ${pc.map((c) => c.cm).join(' · ')} cm): ${L.map((x) => x.toFixed(1)).join(' · ')} · 0→0.05 ${j1.toFixed(2)} / 0→0.29 ${j4.toFixed(2)} = ${(j4 > 0 ? j1 / j4 : NaN).toFixed(2)}(화소 ${s.n})`); } }
  }
  const seen = MUSTL.filter((nm) => (table[nm] || []).some((r) => r.n >= 150));
  ok(seen.length === MUSTL.length, '★전제: 잴 층이 다 화면에 그려졌다(화소 150 넘게)', `${seen.length}/${MUSTL.length} · 빠짐 ${MUSTL.filter((x) => !seen.includes(x)).join(',') || '0'}`);

  // ★미끼 ① — 마당이 다시 눈을 안 읽는 사본(`route` · 바꾼 자리 1) → (나) 마당 줄 빨강
  say('\n[미끼]');
  {
    let n = -1;
    const from = "_snowOver(ctx, _yc, x - 32, y - 16, 64, 32, _t1630BA, 'flat', 'yard', _t1630BX, _t1630BY);";
    const B = await enter(browser, { glob: '**/client/36-r2-building.js*', fn: async (route) => {
      const r = await route.fetch(); let t = await r.text();
      n = t.split(from).length - 1;
      if (n === 1) t = t.replace(from, "_snowOver(ctx, _yc, x - 32, y - 16, 64, 32, 0, 'flat', 'yard', _t1630BX, _t1630BY);");
      const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];
      await route.fulfill({ response: r, body: t, headers: h });
    } });
    const BB = await tour(B, LV, '미끼 ①', { only: ['v'] });
    const real = ON.v.map, bm = BB.v.map, k = bm && bm.names ? bm.names.indexOf('yard') : -1;
    let wb = null;
    if (k >= 0 && real && real.ownA) {
      const bad = new Uint8Array(bm.ownA.length);
      for (const c of BB.v.caps) for (let p = 0; p < bad.length; p++) if (c.noise[p]) bad[p] = 1;
      const sb = stats(bm, BB.v.caps, bad).yard;
      wb = sb && sb.n >= 150 ? whiten('yard', sb) : null;
    }
    const wr = (table.yard || []).find((r) => r.at === 'v');
    const wReal = wr ? whiten('yard', { L: wr.L }) : null;
    ok(n === 1 && !!wb && !wb.ok && !!wReal && wReal.ok,   // ★[T1648] 사본 줄도 새 꼴(세계 자리 둘을 더 넘긴다)
      '★미끼 ① — 마당(`vtile`)이 다시 눈을 안 읽는 사본 → (나) ㉠ 흙 마당 "희어진다" 줄 빨강(정본은 초록)',
      `바꾼 자리 ${n} · 사본 적설 1 − 0 휘도 ${wb ? wb.d.toFixed(1) : '-'} · 정본 ${wReal ? wReal.d.toFixed(1) : '-'}`);
    await B.ctx.close().catch(() => {});
  }
  // ★미끼 ⑤ — 덤불을 짧은 풀 면으로 읽는 사본(`route` · 바꾼 자리 1) → ㉧ 덤불 줄 빨강(정본 초록)
  {
    let n = -1;
    const from = "nature: 'tgrass', bush: 'bush', herb: 'herb',";
    const B = await enter(browser, { glob: '**/client/10-r1-terrain.js*', fn: async (route) => {
      const r = await route.fetch(); let t = await r.text(); n = t.split(from).length - 1;
      if (n === 1) t = t.replace(from, "nature: 'tgrass', bush: 'sgrass', herb: 'herb',");
      const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding'];
      await route.fulfill({ response: r, body: t, headers: h });
    } });
    const at = (plantSeen.bush || [])[0];
    let rb = null, rr = null;
    if (at) {
      const BB = await tour(B, [...LV, 0], '미끼 ⑤', { only: [at], plant: ['bush'] });
      const bm = BB[at] && BB[at].map;
      if (bm && bm.ownA && bm.names.includes('bush')) {
        const cs = BB[at].caps; cs.pop();
        const bad = new Uint8Array(bm.ownA.length); for (const c of cs) for (let p = 0; p < bad.length; p++) if (c.noise[p]) bad[p] = 1;
        rb = plantJudge(bm, cs, BB[at].px.bush, bad, 'bush', OFF[at] && OFF[at].map);
      }
      const om = ON[at].map, ocs = ON[at].caps; const bad = new Uint8Array(om.ownA.length); for (const c of ocs) for (let p = 0; p < bad.length; p++) if (c.noise[p]) bad[p] = 1;
      rr = plantJudge(om, ocs, ON[at].px.bush.slice(0, 5), bad, 'bush', OFF[at] && OFF[at].map);
    }
    ok(n === 1 && !!rb && !(rb.w.ok && rb.same) && !!rr && rr.w.ok && rr.same,
      '★미끼 ⑤ — 덤불을 짧은 풀 면(h 10)으로 읽는 사본 → 덤불 "제 키에서 희어진다" 줄 빨강(정본 초록)',
      `바꾼 자리 ${n} · 자리 ${at || '-'} · 사본 몫(0.3) ${rb ? rb.w.frac.toFixed(3) : '-'} · 정본 ${rr ? rr.w.frac.toFixed(3) : '-'}`);
    await B.ctx.close().catch(() => {});
  }
  // 옛 클라 — 층 표의 "앞" 칸(SNOW_LAYERS_OLD 일 때만 · 판정 아님)
  if (OLD && OUT) {
    const oldSrc = (f) => { try { return execFileSync('git', ['show', `${OLD}:public/client/${f}`], { cwd: ROOT, maxBuffer: 64 << 20 }).toString('utf8'); } catch (e) { return null; } };
    const OE = await enter(browser, { glob: '**/client/*.js*', fn: async (route) => {
      const f = new URL(route.request().url()).pathname.replace(/^.*\//, ''); const t = oldSrc(f);
      if (t == null) return route.continue();
      await route.fulfill({ status: 200, contentType: 'application/javascript', body: t });
    } });
    const OO = await tour(OE, LV, '켬 · 옛 클라', { noMap: true });
    const before = {};
    for (const sc of SC) {
      const map = ON[sc.id].map; if (!map || !map.ownA) continue;
      const bad = new Uint8Array(map.ownA.length);
      for (const c of [...OO[sc.id].caps, ...ON[sc.id].caps]) for (let p = 0; p < bad.length; p++) if (c.noise[p]) bad[p] = 1;
      for (const [nm, s] of Object.entries(stats(map, OO[sc.id].caps, bad))) (before[nm] = before[nm] || []).push({ at: sc.id, n: s.n, up: s.up, L: s.L.map((x) => +x.toFixed(2)) });
    }
    fs.writeFileSync(OUT, JSON.stringify({ old: OLD, lice: LICE, levels: LV, after: table, before }, null, 1));
    say(`    층 표 재료: ${OUT}`);
    await OE.ctx.close().catch(() => {});
  }
  await phase1648(browser, SC[0]);   // ★[T1648 ⑤]
  await phase34(browser, z, central);
  await E.ctx.close().catch(() => {});
  await browser.close().catch(() => {});
  await stop(z); await stop(central);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { }
  say(`\n=== 눈 층: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
