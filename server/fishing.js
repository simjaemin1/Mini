// === server/fishing.js — 낚시 v2: 판단·위험·손맛 ================================
//
// ★[재민 확정 2026-08-26] 재미 층 첫 시제품. 설계 근거: `설계_게임성_사건레이어_TODO.md` §2·§10.1.
//   원칙: **"입력이 매번 같고 결과가 확실하면 게임이 아니라 진행바다."**
//
// ★종전(v1)이 무엇이었나 — 없애기 전에 적어 둔다:
//   `tryGather` 안에 세 줄. 물 옆에서 E 를 누르면 목 축이고 `Math.random() < 0.5` 로 어종 하나.
//   자리도 시간도 기술도 고갈도 없다. 어디서 눌러도 같은 동전이었다.
//
// ★★이 모듈의 제1 규약 — **없는 물고기를 주사위로 만들어내지 않는다.**
//   이 레포엔 이미 어장의 정본 물리가 있다: `server/sustain.js` 의
//     fishSustain = 물셀수 × (L_FISHR/4) × FISH_ECON_PER_STOCK        (로지스틱 MSY = r·K/4)
//   그 파일이 스스로 남긴 한계가 이것이었다:
//     "(그래서 '이 어장이 지금 몇 마리 남았나'는 아직 랩만 안다 — 상한은 물리되고 재고는 미이식.)"
//   ⇒ 이 모듈은 **그 미이식분을 채운다.** 새 물리를 발명하는 게 아니라, 같은 로지스틱의
//     **셀 단위 재고 s** 를 서버에 들여놓는다. 모든 셀이 만땅(s=K)일 때 이 모델은
//     기존 `fishSustain` 식과 **정확히 같은 값**을 낸다 — 기존 식이 이 모델의 s=K 특수해다.
//   그래서 플레이어가 긁어 가면 그 수역의 `land.fishSustain` 이 실제로 내려가고,
//   **NPC 어부가 같은 물을 쓴다**(econ 은 한 줄도 안 고친다 — 이미 그 키를 읽고 있다).
//
// ★자리 차등의 근거도 **꾸며낸 보너스가 아니라 세계의 실제 데이터**다:
//   `hanbando-terrain.json` 의 rivers path(마디마다 width) · lakes(center/radius). 클라 물 셰이더가
//   흐름을 그릴 때 쓰는 바로 그 자료이고, 여기서도 **같은 판정식**(폭 단위 거리 u = 중심선거리/반폭,
//   동률은 구간 번호가 작은 쪽)을 쓴다. 그래서 **화면의 물살이 곧 힌트**다 —
//   힌트를 따로 그리지 않는다. 물을 읽는 눈이 곧 실력이다.
//   ⚠클라(`client.js _flowAtCell`)와 서버(여기)가 갈리면 **화면이 거짓말을 한다.**
//     `scripts/e2e-fishing.js` 가 같은 칸에서 둘을 맞대 본다(하네스가 식을 베끼지 않고 둘 다 물어본다).
'use strict';

const S = require('./sustain');   // ★어장 상수의 정본 — 여기서 다시 쓰지 않는다(사본 금지)

// ── 손잡이(전부 env · 기본값이 채택값) ────────────────────────────────────────
const _num = (k, d) => { const v = parseFloat(process.env[k]); return Number.isFinite(v) ? v : d; };
const CFG = {
  // 자리
  DEPTH_W:    _num('FISH_DEPTH_W', 0.85),   // 수심이 **크기**에 주는 가중(깊을수록 큰 놈)
  SEAM_W:     _num('FISH_SEAM_W', 0.90),    // 흐름 경계·합류부가 **입질 빈도**에 주는 가중
  SEAM_BAND:  _num('FISH_SEAM_BAND', 0.30), // u=1(물길 가장자리) 둘레 이 폭이 '경계'
  LAKE_FLOW:  _num('FISH_LAKE_FLOW', 0.0),  // 호수는 흐름 0 — 잔잔한 물은 명당이 아니다
  // 시간
  WAIT_BASE_MS: _num('FISH_WAIT_BASE_MS', 6000),   // 입질 대기 기준(명당일수록 짧다)
  WAIT_JIT:     _num('FISH_WAIT_JIT', 0.75),       // 대기 산포(지수분포 계수) — 기다림이 예측되면 안 된다
  WAIT_MIN_MS:  _num('FISH_WAIT_MIN_MS', 1200),
  WAIT_MAX_MS:  _num('FISH_WAIT_MAX_MS', 26000),
  WIN_BASE_MS:  _num('FISH_WIN_BASE_MS', 900),     // 잔챙이의 창 **상한**(이보다 후하게는 안 준다)
  WIN_MIN_MS:   _num('FISH_WIN_MIN_MS', 90),       // 월척의 창 **하한**(짧다 — 놓친 대어가 기억에 남는다)
  WIN_AT_1KG:   _num('FISH_WIN_AT_1KG', 350),      // ★1kg 물고기의 창. 창 곡선의 기준점
  WIN_POW:      _num('FISH_WIN_POW', 1.25),        // ★창 = WIN_AT_1KG × kg^(−이 값). 클수록 대어가 급격히 어렵다
  WIN_LAT_MS:   _num('FISH_WIN_LAT_MS', 150),      // 레이턴시 여유(서버가 후하게 봐 준다 — 넷코드 공정성)
  // 크기 — 로그정규(광맥 등급 산포 선례)
  SIZE_MU:    _num('FISH_SIZE_MU', -0.55),   // ln(kg) 평균 → 중앙값 exp(μ) ≈ 0.58kg
  SIZE_SIGMA: _num('FISH_SIZE_SIGMA', 0.62),
  SIZE_MAX:   _num('FISH_SIZE_MAX', 12),     // 꼬리 절단(월척의 상한)
  KG_PER_ITEM: _num('FISH_KG_PER_ITEM', 0.8),// 이 무게마다 아이템 1 — 대어는 실제로 더 준다
  BIG_KG:     _num('FISH_BIG_KG', 2.0),      // 이 이상이면 '월척' 취급(HUD 한 줄)
  // 재고 — ★재생률은 sustain.js 정본(L_FISHR)을 쓴다. 여기서 새 값을 만들지 않는다.
  CELL_K:     _num('FISH_CELL_K', 1),        // 셀 수용력 = 1 stock (sustain 식의 K 와 같은 단위)
  KG_PER_STOCK: _num('FISH_KG_PER_STOCK', 1.2), // 1 stock = 이만큼의 물고기(kg). 어획 → 재고 차감의 환산
  DIFF_PER_DAY: _num('FISH_DIFF_PER_DAY', 18),// **결손 확산율**(하루당) — 아래 diffuse() 주석 참조
  //   ★채택 근거(실측): 6/일이면 30분 뒤에도 그 자리가 27% 밖에 안 돌아와 "옮길까"가 판단이 아니라
  //   일방통행이 된다. 18/일이면 10분에 절반쯤 돌아온다 — **돌아갈 수는 있는데 아까보다 못한**
  //   자리가 되어, 옮길지 버틸지가 매번 저울질이 된다.
  DRAW_R:     _num('FISH_DRAW_R', 3),        // 한 번의 어획이 훑는 셀 반경(자리 하나가 점이 아니다)
  //   ★DRAW_R 채택 근거(실측): 반경 2(13셀)면 한 자리가 **13마리에 바닥난다** — 2분이면 끝이라
  //   "옮길까"가 판단이 아니라 강제 이동이 된다. 반경 3(29셀) = 29 stock × 1.2kg ÷ 중앙 1.09kg
  //   ≈ **32마리 · 대략 4분**. 평균 대기(6초)와 맞물려 "이 자리 슬슬 죽는데" 가 손에 잡히는 길이다.
  REACH_PX:   _num('FISH_REACH_PX', 96),     // 물가에서 이만큼 안이면 던질 수 있다
};

// ★★[T593 2026-10-03] **바다낚시 손잡이** — 기본 켬 · 되돌림 `T593_SEA=0`(바다 갈래·물마다 종·철 거름·NPC 바다 표 전부 닫힘 = T593 전 그대로).
//   켜면: 존이 `spotAt` 에 바다 술어를 넘기고(바다 칸 = `kind: 'sea'`) · 낚은 종을 **물이 고른다**(민물 `freshfish` · 바다 `seafish` ·
//   철은 두 표의 `seasons` 를 달력으로) · NPC 어부도 바다 칸 물가면 바다 표(`villages.js _t340Try`) · 말리기 입력에 두 표의 종이 든다.
//   ⚠econ 무접촉 — 종은 몸 층(손에 든 낱개)이고 econ 은 여전히 `fish` 단위와 `fishSustain` 만 본다.
const T593_SEA = process.env.T593_SEA !== '0';
//   ★[T593 ②] 곁가지 손잡이 `T593_KG`(기본 켬 · 켬은 `T593_SEA` 안에서만) — 플레이어 물고기 무게의 중앙값을 **그 종의 kg**(표)로 둔다
//     (`plan` 다섯째 인자 · NPC T340 "창 = 그 종의 kg" 와 같은 결 · 미꾸라지 2kg 이 안 나온다). 큰 종이 많은 물은 창이 짧아진다(보고 T593 §2 표).
//     `T593_KG=0` 이면 종은 물이 고르되 무게는 종전 전체 중앙값(`SIZE_MU`)이다 — 창의 어려움이 T593 전과 같다(재민 판정 몫).
const T593_KG = T593_SEA && process.env.T593_KG !== '0';

// ══ ★★[T1218 2026-11-08] **어장 고증 — 한 칸에 사는 물고기 kg · 해마다 돌아오는 몫 · 어부 한 시간**(보고/T1218 §1 · 출처 한 줄씩) ══
//   손잡이 `T1218_FISH_CANON`(끔 기본 · `=1` 만 켬). 끔 = 종전 글자 그대로(한 칸 1.2 kg · r 0.02/날 · econ 2.5 단위 · 마을 어부 입질 = 플레이어 손맛 6초).
//   왜(T1217 회부 ①): 같은 물셀 하나를 낚시 장부는 1.2 kg(`KG_PER_STOCK`) · econ 은 2.5 단위 ≈ 12.4 kg(`FISH_ECON_PER_STOCK` × 2,450 ÷ 495)으로 셌다 —
//     두 눈금이 10배 어긋났고 r 0.02/날(한 해 7.3)은 랩 상수였다(출처 없음 · 아래 고증 위 끝 1.5 의 5배).
//   켬 = **한 정본**(새 수 0 — 아래 넷은 출처 범위의 위 끝 · 칸 넓이는 T1215 캐논 `crops.FIELD_CELL_M2` · 열량은 `kcal.js` · 한 해는 달력):
//     ① 생물량(kg/ha) — 민물 302 = 오대호 다섯 만 연안 얕은 물 120 ~ 302(Randall · Minns · Cairns · Moore 1993 Can. Tech. Rep. Fish. Aquat. Sci. 1941)의 위 끝
//          (큰 강 Warta 80 ~ 116 — Penczak 1992 Hydrobiologia 237 · 강 ≈ 호수의 2배 — Randall · Kelso · Minns 1995 CJFAS 52 · 민물 범위 전체의 위 끝도 302).
//        바다 1,040 = 무어로(멀리 떨어져 안 잡힌) 아열대 암초 950(860 ~ 1,040 · McClanahan et al. 2019 MEPS 612)의 위 끝 — 한반도 온대 연안 값은 미확인(가장 가까운 이웃 값).
//     ② r(한 해) 0.8 = FishBase 회복력 '중간'(잉어 · 붕어 — 개체군 배가 1.4 ~ 4.4년)의 CMSY 사전 범위 0.2 ~ 0.8(Froese CMSY 안내 2021 표 2)의 위 끝.
//     ③ 어부 한 시간(가득 찬 물 · 가장 좋은 자리) 7.0 kg = 아마존 원주민 어로 0.2 ~ 7.0 kg/시간(Gragson 1992 Am. Anthropol. 94 · 가운데 ≈ 0.5 — Beckerman 1989)의 위 끝.
//   한 칸 kg = 생물량 × 칸 넓이 ÷ 10,000(민물 7.55 · 바다 26.0) · econ 단위/칸 = 그 kg × 통마리 열량 ÷ 하루치 · r(날) = r(한 해) ÷ 달력 한 해 평균 날수(400년 평균).
//   ⚠플레이어 손맛(입질 대기 `WAIT_BASE_MS`)은 그대로다 — 켬이 바꾸는 입질은 **마을 어부**(몸 · 일괄 · `villageWaitMs`)뿐이다(회부 — 재민).
const T1218_FISH_CANON = process.env.T1218_FISH_CANON === '1';
const T1218_SRC = Object.freeze({ KG_HA_FRESH: 302, KG_HA_SEA: 1040, R_YEAR: 0.8, KG_HOUR: 7.0 });
function _t1218Derive() {
  const M2 = require('./crops').FIELD_CELL_M2, Cal = require('./calendar'), Kc = require('./kcal');
  let yd = 0; for (let y = 1; y <= 400; y++) yd += Cal.yearLen(y);
  const kgFresh = T1218_SRC.KG_HA_FRESH * M2 / 10000, kgSea = T1218_SRC.KG_HA_SEA * M2 / 10000, e = Kc.kcalPerKg('fish') / Kc.DAY_KCAL;
  return Object.freeze({ cellM2: M2, yearDays: yd / 400, kgFresh, kgSea, econFresh: kgFresh * e, econSea: kgSea * e, rDay: T1218_SRC.R_YEAR / (yd / 400), kgHour: T1218_SRC.KG_HOUR });
}
//   처음 쓸 때 한 번 유도한다(모듈을 읽는 때 `crops` · `kcal` 을 부르면 그쪽이 이 모듈을 되부르는 고리 — 읽기 순서 무변 · 끔은 안 부른다)
let _T1218c;
function _t1218() { return T1218_FISH_CANON ? (_T1218c || (_T1218c = _t1218Derive())) : null; }
//   재생률(날) — 켬 = 고증 · 끔 = 랩 정본 `L_FISHR`(종전 글자)
function fishR() { const c = _t1218(); return c ? c.rDay : (T1610_FISH_R ? (_T1610r || (_T1610r = _t1218Derive().rDay)) : S.L_FISHR); }   // ★[T1610] `T1610_FISH_R=fishbase` = 재생률만 고증(끔 = 종전 글자)
//   재고 1(= 물셀 하나가 가득 찬 몫) = 몇 kg · 몇 econ 단위 — 켬은 물 종류(`spotAt` 의 kind — 'sea' = 바다 · 그 밖 = 민물)를 본다
function kgPerStock(kind) { const c = _t1218(); return c ? (kind === 'sea' ? c.kgSea : c.kgFresh) : CFG.KG_PER_STOCK; }
function econPerStock(kind) { const c = _t1218(); return c ? (kind === 'sea' ? c.econSea : c.econFresh) : S.FISH_ECON_PER_STOCK; }

// ── 게임일(재생 적분의 시간축) — 호출자가 주입한다(존마다 다를 수 있다) ─────────
let DAY_MS = 24 * 60 * 1000;
function setDayMs(ms) { if (ms > 0) DAY_MS = ms; }

// ★★[T1596 2026-12-03] 손잡이 `T1596_FISH_DAY`(끔 기본 · `'1'` 켬) — **어장은 물 칸에만 있다.**
//   왜(T1581 실측): 원판(반경 `DRAW_R` · 29칸)이 물인지 안 보고 칸을 세고 깎았다 — 물가에 선 몸의 원판은 절반쯤 뭍이라 몸이 낚은 물고기의 약 ⅓ 이 뭍 칸에서 나왔다.
//   켬: 존이 꽂는 물 술어(`setWaterFn` — 칸 (cx, cy) → 물인가 · 존의 `isWaterTileLocal` 칸 가운데)로 ⓐ 원판의 재고 합 · 평균 · 깎기가 물 칸만 센다
//     ⓑ 결손 번짐이 물 칸 사이로만 흐른다(뭍 이웃 쪽 몫은 안 나간다 — 벽 · 총합 보존 그대로). 물 칸이 하나도 없는 원판은 비율 1 · 깎을 것 0(종전 빈 원판과 같은 꼴).
//   끔: 술어를 안 꽂는다 ⇒ 아래 `_t1596W` 는 늘 참 · 칸 차례 · 글자 · 값 그대로(바이트 같음).
const T1596_FISH_DAY = typeof process !== 'undefined' && !!process.env && process.env.T1596_FISH_DAY === '1';
let _t1596Water = null;
function setWaterFn(fn) { _t1596Water = (T1596_FISH_DAY && typeof fn === 'function') ? fn : null; _t1219Pos.clear(); }
function _t1596W(x, y) { return _t1596Water === null || !!_t1596Water(x, y); }
// ★★[T1610 2026-12-04] 손잡이 셋(끔 기본 · 끔 = 종전 글자 · 값 그대로) — 정본 보고 `보고/T1610_*.md`
//   ⓐ `T1610_FISH_ONCE='1'` — **재생은 한 번만 센다.** 종전 `diffuse` ⓑ 는 흐른 날만큼 재생하고 칸의 `t` 를 안 옮겨, 나중에 `rec` 이 그 칸의 `t` 부터
//     같은 날을 또 재생했다(이웃 없는 칸 · s 0.5 · 10날: 한 번 0.5498 ↔ 번짐 뒤 rec 0.5987 — 보고/T1596 회부 ③ · 라이브에도 있던 결함).
//     켬: ⓑ 가 `rec` 꼴로 따라잡는다(그 칸의 `t` 부터 `now` 까지 · `t = now`) ⇒ 번짐을 몇 번 부르든 닫힌 해 한 번과 같다.
//     번짐이 처음 짓는 칸(암묵 만땅)은 `t = now − 흐른 날` — ⓑ 가 종전처럼 그 흐른 날만큼 한 번 재생한다(새 수 0).
//     저장(할 일 3 · 값 무변): 재생만 바뀐 칸은 다시 저장하지 않는다 — 로지스틱 닫힌 해는 반군(regen(regen(s, a), b) = regen(s, a + b))이라
//     장부에 남은 (s, t) 에서 `rec` 이 같은 값을 낸다. 번짐이 값을 바꾼 칸 · 새로 지은 칸만 저장한다.
//   ⓑ `T1610_FISH_R='fishbase'` — 재생률만 고증(T1218 유도 r(날) = 0.8/해 ÷ 평균 해 길이 — FishBase 회복력 '중간'의 위 끝) · 다른 T1218 수(kg/재고 · econ/재고 · 입질)는 종전.
//     표의 팔 ⓓ 를 재는 손잡이다(어느 쪽으로 갈지는 재민 판정 — 보고 §회부).
//   ⓒ `T1610_FISH_BATCH='1'`(villages.js `_t1202FishBatch`) — 일괄 어획이 그 일꾼이 던진 물 칸을 가운데로 한 원판의 **물 칸**에서 재고 비례로 빠진다
//     (`discStock` · `drawProp`) · 재고보다 많이 못 뺀다 — 모자라면 그만큼 덜 잡는다(온전한 마리만).
const T1610_FISH_ONCE = typeof process !== 'undefined' && !!process.env && process.env.T1610_FISH_ONCE === '1';
const T1610_FISH_R = typeof process !== 'undefined' && !!process.env && process.env.T1610_FISH_R === 'fishbase';
let _T1610r;

// =============================================================================
// ① 자리 — 세계의 실제 지형에서 읽는다
// =============================================================================
// 점 → 선분 최근접(t 는 0..1 로 잘린 매개변수). 클라 `_flowAtCell` 의 `_one` 과 같은 형태다.
function _seg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / L2; t = t < 0 ? 0 : (t > 1 ? 1 : t);
  const qx = ax + t * dx - px, qy = ay + t * dy - py;
  return { t, d2: qx * qx + qy * qy };
}
const _pt = (p) => (p.pos ? [p.pos[0], p.pos[1]] : [p[0], p[1]]);

// 강 하나에 대한 **폭 단위 거리** u = 중심선까지 거리 / 반폭.
//   u ≤ 1 = 물길 안. 작을수록 한복판(깊고 빠르다). 클라와 같은 규칙(동률은 구간 번호 작은 쪽).
function _riverU(x, y, river) {
  const path = river.path || [];
  if (path.length < 2) return null;
  let best = Infinity, bhw = 1, bd2 = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = _pt(path[i]), [bx, by] = _pt(path[i + 1]);
    const w1 = (path[i].width != null) ? path[i].width : (river.width || 200);
    const w2 = (path[i + 1].width != null) ? path[i + 1].width : (river.width || 200);
    const r = _seg(x, y, ax, ay, bx, by);
    const hw = Math.max(48, ((w1 + (w2 - w1) * r.t) || 96) * 0.5);
    const sc = r.d2 / (hw * hw);
    if (sc < best) { best = sc; bhw = hw; bd2 = r.d2; }
  }
  if (!Number.isFinite(best)) return null;
  return { u: Math.sqrt(bd2) / bhw, halfWidth: bhw };
}

// 호수 — 중심에서의 정규화 반경(0=한복판, 1=물가). 타원/원 둘 다 지원(terrain.js 와 같은 형태).
function _lakeR(x, y, lake) {
  if (lake.shape === 'ellipse' && lake.a && lake.b) {
    const ang = (lake.angle || 0), c = Math.cos(-ang), s = Math.sin(-ang);
    const dx = x - lake.center[0], dy = y - lake.center[1];
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    return Math.sqrt((lx * lx) / (lake.a * lake.a) + (ly * ly) / (lake.b * lake.b));
  }
  const dx = x - lake.center[0], dy = y - lake.center[1];
  return Math.hypot(dx, dy) / Math.max(1, lake.radius);
}

// 자리 판정 — 이 배치의 **판단**이 걸린 자료. 전부 지형에서 읽는다.
//   반환: { water, kind, u, depth01, flow01, seam01, conflu, halfWidth }
//     depth01 물길 한복판/호수 한복판일수록 1  → **크기**
//     flow01  물길 안 1, 반폭 2배에서 0        → 흐름의 세기(클라 셰이더와 같은 식)
//     seam01  u≈1 둘레(흐름 경계)에서 1        → **입질 빈도**
//     conflu  물길 안(u≤1.2)인 강이 둘 이상    → 합류부. 최고의 명당.
//   ★★[T593] 다섯째 인자 `sea` = 바다 갈래 술어(존이 넘긴다 · 손잡이 `T593_SEA` 켬일 때만) — 주면 바다 칸이 `kind: 'sea'` 다(아래 `_seaSpot`).
//     안 주면(끔 · 하네스의 네 인자 호출) 이 함수는 **한 글자도 안 바뀐다** — 바다 칸은 종전대로 `water: false`(강·호수 술어가 바다를 모른다).
function spotAt(T, zoneId, x, y, sea) {
  if (sea && sea.isSea(x, y)) return _seaSpot(sea, x, y);
  const t = (T.ZONE_TERRAIN || {})[zoneId];
  const out = { water: false, kind: 'none', u: Infinity, depth01: 0, flow01: 0, seam01: 0, conflu: 0, halfWidth: 0 };
  if (!t) return out;
  let inLake = false, lakeR = Infinity;
  for (const lake of t.lakes || []) {
    const r = _lakeR(x, y, lake);
    if (r < lakeR) lakeR = r;
    if (T.isWaterCellLocal(zoneId, x, y) && r <= 1.35) inLake = true;
  }
  let bestU = Infinity, bestHW = 0, inCount = 0;
  for (const river of t.rivers || []) {
    const r = _riverU(x, y, river);
    if (!r) continue;
    if (r.u <= 1.2) inCount++;
    if (r.u < bestU) { bestU = r.u; bestHW = r.halfWidth; }
  }
  const isWater = !!T.isWaterCellLocal(zoneId, x, y);
  if (!isWater) return out;
  out.water = true; out.halfWidth = bestHW; out.u = bestU; out.conflu = inCount >= 2 ? 1 : 0;
  const inRiver = bestU <= 1.2;
  if (inRiver) {
    out.kind = inLake ? 'mouth' : 'river';                       // 하구(강×호수)도 합류부다
    out.flow01 = bestU <= 1 ? 1 : Math.max(0, 2 - bestU);
    out.depth01 = Math.max(0, Math.min(1, 1 - bestU));
    // 흐름 경계 — u=1 둘레 BAND 폭에서 1, 멀어지면 0
    out.seam01 = Math.max(0, 1 - Math.abs(bestU - 1) / Math.max(1e-6, CFG.SEAM_BAND));
    if (inLake) out.conflu = 1;
    // ★[T593] 강어귀 — 강 칸 둘레 사거리 원 안에 바다 칸이 있으면 민물이 바다에 드는 자리다(바다 갈래 'mouth' 의 거울 ·
    //   강×호수 하구가 합류부인 것과 같은 규칙). 민물 표는 여기서 **하류** 갈래를 쓴다(존 `_t593Water`). 술어가 없으면(끔) 안 본다.
    if (sea && _nearSea(sea, x, y)) { out.estuary = 1; out.conflu = 1; }
  } else {
    out.kind = 'lake';
    out.flow01 = CFG.LAKE_FLOW;
    out.depth01 = Math.max(0, Math.min(1, 1 - Math.min(1, lakeR)));
    out.seam01 = 0;
  }
  return out;
}

// ★★[T593 ①] **바다 자리** — 바다도 지형에서 읽는다(새 층 0 · 새 수 0). 술어 셋은 존이 넘긴다(사본 0):
//     `isSea`   = 존 `isSeaTileLocal`(해안선 띠 ∖ 강·호수 — `look`·자염·갯벌이 이미 쓰는 그 술어)
//     `isWater` = 존 `isWaterTileLocal`(바다 ∪ 강·호수) — 그 부정이 뭍(바위 벼랑도 뭍이다)
//     `cell`    = 셀 한 변(존 `BUILDING_SIZE`)
//   ⓐ **깊이** = 가장 가까운 뭍 칸까지의 거리(셀 중심 사이 유클리드 × 셀) — 마을 `seaDistPx`(뭍 → 바다)와 **같은 자를 거꾸로** 댄 것.
//      배가 없으니 던질 수 있는 바다는 **해안에서 사거리 안**뿐이다(`_castTargetFor` 가 사람 둘레 `REACH_PX` 만 훑는다 — 사거리 무변).
//      그래서 눈금도 사거리다: 뭍에 붙은 칸 ≈ 1/3 · 사거리 끝 = 1(그보다 먼 바다는 애초에 못 닿는다).
//   ⓑ **흐름 경계** = 해안 굴곡 — 가장 가까운 뭍 칸 둘레 사거리 원 안의 **뭍 몫**. 곧은 해안이면 절반(반평면 · 기하)이고,
//      곶 끝·만 입구의 갑(岬)이면 절반보다 적다(물이 둘러싼다 — 조류가 서는 자리). 경계 = 1 − 2 × 뭍 몫(0..1 로 자른다).
//      만 안쪽(뭍이 감싼다)은 절반보다 많아 0 이다 — 잔잔한 물(호수와 같은 자리).
//      해안선 술어에서 읽으므로 **해안 꼴이 바뀌면(T588) 같이 바뀐다**.
//   ⓒ **합류** = 사거리 원 안에 민물 칸(강·호수)이 있으면 강어귀 — 민물이 바다에 드는 자리(강의 합류부와 같은 명당 · 자리 'mouth').
//   ⚠흐름(`flow01`)은 경계와 같은 값을 싣는다 — 곶 끝에서 물살이 선다(점수는 `seam01` 만 읽는다 · 힌트 글자는 `kind`·`spot`).
const _reachCells = (C) => Math.max(1, Math.round(CFG.REACH_PX / C));   // 사거리를 셀로(96px ÷ 32 = 3) — 새 수 0 · 바다 자리·강어귀가 같이 쓴다
// 사거리 원 안에 바다 칸이 있나(강 칸 → 강어귀). 원은 `_seaSpot` 과 같은 원이다.
function _nearSea(sea, x, y) {
  const C = sea.cell, R = _reachCells(C);
  const cx = Math.floor(x / C), cy = Math.floor(y / C);
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R) continue;
      if (sea.isSea((cx + dx) * C + C / 2, (cy + dy) * C + C / 2)) return true;
    }
  }
  return false;
}
function _seaSpot(sea, x, y) {
  const C = sea.cell;
  const R = _reachCells(C);
  const cx = Math.floor(x / C), cy = Math.floor(y / C);
  const at = (ix, iy) => [ix * C + C / 2, iy * C + C / 2];
  let d2 = Infinity, lx = 0, ly = 0, fresh = false;
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const q = dx * dx + dy * dy;
      if (q > R * R) continue;
      const [px, py] = at(cx + dx, cy + dy);
      if (!sea.isWater(px, py)) { if (q < d2) { d2 = q; lx = cx + dx; ly = cy + dy; } }
      else if (!fresh && !sea.isSea(px, py)) fresh = true;
    }
  }
  const out = { water: true, kind: 'sea', spot: fresh ? 'mouth' : 'coast', u: Infinity,
                depth01: 1, flow01: 0, seam01: 0, conflu: fresh ? 1 : 0, halfWidth: 0, shorePx: Infinity };
  if (!Number.isFinite(d2)) return out;                   // 사거리 안에 뭍이 없다 = 사거리보다 깊다(눈금 끝)
  out.shorePx = Math.sqrt(d2) * C;
  out.depth01 = Math.min(1, out.shorePx / CFG.REACH_PX);
  let land = 0, n = 0;
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R) continue;
      n++;
      const [px, py] = at(lx + dx, ly + dy);
      if (!sea.isWater(px, py)) land++;
    }
  }
  out.seam01 = Math.max(0, Math.min(1, 1 - 2 * land / n));
  out.flow01 = out.seam01;
  return out;
}

// 자리 점수 두 갈래 — **빈도**와 **크기**를 따로 매긴다(같은 수 하나로 뭉치면 판단이 납작해진다).
//   rate  : 합류부·흐름 경계일수록 자주 문다
//   size  : 깊을수록 큰 놈
function spotScore(sp) {
  const seam = Math.max(sp.seam01, sp.conflu ? 1 : 0);
  return {
    rate: 1 + CFG.SEAM_W * seam,
    size: 1 + CFG.DEPTH_W * sp.depth01,
  };
}

// =============================================================================
// ② 재고 — 셀별 로지스틱(sustain.js 의 r·K 를 그대로 쓴다)
// =============================================================================
//   "cx_cy" → { s: 잔여(0..CELL_K), t: 마지막 갱신 ms }
//   ★안 판 셀은 저장하지 않는다(암묵적 만땅) — `minedCells` 와 같은 문법.
const fishCells = new Map();

// 로지스틱 닫힌 해 — s(t) = K / (1 + ((K-s0)/s0)·e^(−r·t)). dt 가 몇 달이어도 오차 0.
function regen(s0, days, K) {
  if (!(days > 0)) return s0;
  if (s0 <= 0) return 0;                       // ★씨가 마르면 안 돌아온다(로지스틱의 성질 — 0은 흡수상태)
  if (s0 >= K) return K;
  const A = (K - s0) / s0;
  return K / (1 + A * Math.exp(-fishR() * days));   // ★[T1218] 켬 = 고증 r · 끔 = `L_FISHR`(글자 그대로의 값)
}

// ★★[T1219 µs 줄기 2026-11-08] 손잡이 `T1219_STEP_FAST`(끔 기본 · `'1'` 켬 · `'verify'` = 두 길을 다 재고 견줌 · 답은 종전 길).
//   어장 칸 읽기 — `stockRatioAt` · `drawWholeStock` · `drawWholeFish` 가 원판(반경 `DRAW_R` · 기본 29칸)마다 칸 열쇠 글자(`x + '_' + y`)를
//   새로 짓고(수 → 글자 둘 · 잇기) `rec()` 로 읽는다(Map 은 새 글자마다 해시를 다시 센다 · 빈 칸이면 새 객체). T1214 판의 깊은 줄 1위(`rec` 264).
//   켬: 자리(정수 원판 가운데)마다 원판 칸 열쇠 글자 배열을 한 번 지어 두고(`_t1219DiscKeys` — 자리 수(Smi) → 배열 · 종전 고리 차례 · 종전 글자)
//   재고 수만 읽는 셈(`_t1219RecS`)으로 돈다. 열쇠 글자는 해시를 품고 있어 다시 세지 않는다.
//   ★같은 값: ⓐ 열쇠 글자가 같다 — 종전 고리(dy 바깥 · dx 안 · 같은 거르개 · 같은 식 `(cx + dx) + '_' + (cy + dy)`)로 처음 한 번 짓고 둔다 ⇒ 같은 Map 칸.
//     ⓑ 있는 칸의 되살림(regen · `t` 고침)은 같은 칸을 같은 차례로 · 같은 `now` 로 고친다(종전 `rec` 몸 그대로) · 더하는 차례 · 나누는 식도 종전 그대로.
//     ⓒ 빈 칸은 종전에도 `CFG.CELL_K` 만 읽혔다(새 객체는 버려졌다) — 켬은 그 객체를 안 짓는다.
//     ⓓ 가운데가 정수가 아니거나(문자열 · NaN · ∞ · 소수) ±2^14 밖이면 배열 없이 종전 식 열쇠로 돈다. 반경(`CFG.DRAW_R`)이 바뀌면 표를 비운다.
//     같은 `now` 에서 두 번 읽으면 둘째는 고칠 것이 없다(되살림이 `t = now` 로 끝난다) ⇒ verify 가 두 길을 다 잰다.
//   (첫 글자 `79e3d8e2` 는 칸마다 열쇠 표를 두었다 — 정수 좌표 → 2^42 수 열쇠 Map 이라 칸마다 힙 수 해시가 글자 잇기보다 비쌌다 · 판 C1 몫 ↑ · 보고 §2.)
const T1219_STEP_FAST = typeof process !== 'undefined' && !!process.env && process.env.T1219_STEP_FAST !== '0';
const T1219_VERIFY = T1219_STEP_FAST && process.env.T1219_STEP_FAST === 'verify';
const _t1219Stat = { q: 0, keys: 0, vq: 0, bad: 0 };   // 계측 전용(keys = 지은 자리 배열 수)
const _t1219Pos = new Map();   // 자리 수(Smi) → 원판 칸 열쇠 글자 배열
let _t1219PosR = null;         // 표를 지은 반경
const _T1219_P = 16384;        // 2^14 — 자리 수 = (x + 2^14) · 2^15 + (y + 2^14) < 2^30(Smi)
function _t1219DiscKeys(cx, cy) {
  if ((cx | 0) === cx && (cy | 0) === cy && cx > -_T1219_P && cx < _T1219_P && cy > -_T1219_P && cy < _T1219_P) {
    const R = CFG.DRAW_R;
    if (R !== _t1219PosR) { _t1219Pos.clear(); _t1219PosR = R; }
    const id = (cx + _T1219_P) * 32768 + (cy + _T1219_P);
    let a = _t1219Pos.get(id);
    if (a === undefined) {
      a = [];
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue; a.push((cx + dx) + '_' + (cy + dy)); }   // ★[T1596] 켬 = 물 칸만
      _t1219Pos.set(id, a); _t1219Stat.keys++;
    }
    return a;
  }
  return null;
}
function _t1219RecS(key, now) {   // = `rec(key, now).s` — 같은 고침(있는 칸만 되살린다) · 빈 칸에 새 객체를 안 짓는다
  const r = fishCells.get(key);
  if (!r) return CFG.CELL_K;
  const days = (now - r.t) / DAY_MS;
  if (days > 0) { r.s = regen(r.s, days, CFG.CELL_K); r.t = now; }
  return r.s;
}
function _t1219Bad(what, a, b) { _t1219Stat.bad++; if (_t1219Stat.bad <= 5) console.error(`[T1219] verify 어긋남 ${what} ${a} ≠ ${b}`); }
function _t1219Tick() { if ((++_t1219Stat.vq & 8191) === 0) console.error(`[T1219] verify fish 견줌 ${_t1219Stat.vq} · 어긋남 ${_t1219Stat.bad} · 자리 표 ${_t1219Pos.size}`); }
let _t1219N = 0;   // 마지막 원판 칸 수
function _t1219Disc(cx, cy, now) {   // 원판 칸 재고 합(칸 수 = `_t1219N`) — 종전 이중 고리와 같은 차례
  const a = _t1219DiscKeys(cx, cy);
  let sum = 0;
  if (a !== null) { for (let i = 0; i < a.length; i++) sum += _t1219RecS(a[i], now); _t1219N = a.length; return sum; }
  let n = 0;
  for (let dy = -CFG.DRAW_R; dy <= CFG.DRAW_R; dy++) {
    for (let dx = -CFG.DRAW_R; dx <= CFG.DRAW_R; dx++) {
      if (dx * dx + dy * dy > CFG.DRAW_R * CFG.DRAW_R) continue;
      if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue;   // ★[T1596] 켬 = 물 칸만
      sum += _t1219RecS(cx + dx + '_' + (cy + dy), now); n++;
    }
  }
  _t1219N = n;
  return sum;
}
function rec(key, now) {
  const r = fishCells.get(key);
  if (!r) return { s: CFG.CELL_K, t: now, fresh: true };
  const days = (now - r.t) / DAY_MS;
  if (days > 0) { r.s = regen(r.s, days, CFG.CELL_K); r.t = now; }
  return r;
}

// 이 자리의 재고 비율(0..1) — 반경 DRAW_R 셀의 평균. 자리 하나는 점이 아니다.
function stockRatioAt(cx, cy, now) {
  if (T1219_STEP_FAST && typeof cx === 'number' && typeof cy === 'number') {   // ★[T1219] 켬 = 열쇠 글자 표 · 재고 수만 읽기(머리 주석)
    _t1219Stat.q++;
    const s1 = _t1219Disc(cx, cy, now), n1 = _t1219N, v1 = n1 ? (s1 / n1) / CFG.CELL_K : 1;
    if (!T1219_VERIFY) return v1;
    const v0 = _stockRatioAt0(cx, cy, now); _t1219Tick(); if (!Object.is(v0, v1)) _t1219Bad('stockRatioAt', v0, v1);
    return v0;
  }
  return _stockRatioAt0(cx, cy, now);
}
function _stockRatioAt0(cx, cy, now) {   // 종전 글자
  let sum = 0, n = 0;
  for (let dy = -CFG.DRAW_R; dy <= CFG.DRAW_R; dy++) {
    for (let dx = -CFG.DRAW_R; dx <= CFG.DRAW_R; dx++) {
      if (dx * dx + dy * dy > CFG.DRAW_R * CFG.DRAW_R) continue;
      if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue;   // ★[T1596] 켬 = 물 칸만
      sum += rec(cx + dx + '_' + (cy + dy), now).s; n++;
    }
  }
  return n ? (sum / n) / CFG.CELL_K : 1;
}

// 어획 — 그 자리의 셀들에서 stock 을 뺀다. 반환: 실제로 뺀 stock 총량.
//   onSave(key, r) 로 영속을 호출자에 맡긴다(이 모듈은 DB 를 모른다).
// T1180: 한 마리를 대는 재고가 있을 때만 같은 어장 장부에서 뺀다. 부족하면 손·재고를 바꾸지 않는다.
function drawWholeStock(cx, cy, stock, now, onSave) {
  if (!(stock>0) || !Number.isFinite(stock) || !Number.isInteger(cx) || !Number.isInteger(cy)) return 0;
  let available=0;
  if (T1219_STEP_FAST) { _t1219Stat.q++; available = _t1219Disc(cx, cy, now); }   // ★[T1219] 켬 = 같은 원판 합(머리 주석)
  if (!T1219_STEP_FAST || T1219_VERIFY) { const a1 = available; available = 0;
  for(let dy=-CFG.DRAW_R;dy<=CFG.DRAW_R;dy++)for(let dx=-CFG.DRAW_R;dx<=CFG.DRAW_R;dx++){
    if(dx*dx+dy*dy>CFG.DRAW_R*CFG.DRAW_R)continue;
    if(_t1596Water!==null&&!_t1596W(cx+dx,cy+dy))continue;   // ★[T1596] 켬 = 물 칸만
    available+=rec((cx+dx)+'_'+(cy+dy),now).s;
  }
  if (T1219_VERIFY) { _t1219Tick(); if (!Object.is(a1, available)) _t1219Bad('drawWholeStock', available, a1); } }
  return available+1e-12>=stock ? drawStock(cx,cy,stock,now,onSave) : 0;
}
function drawStock(cx, cy, stock, now, onSave) {
  const cells = [];
  for (let dy = -CFG.DRAW_R; dy <= CFG.DRAW_R; dy++) {
    for (let dx = -CFG.DRAW_R; dx <= CFG.DRAW_R; dx++) {
      if (dx * dx + dy * dy > CFG.DRAW_R * CFG.DRAW_R) continue;
      if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue;   // ★[T1596] 켬 = 물 칸만 깎는다
      cells.push([cx + dx, cy + dy]);
    }
  }
  let left = stock, took = 0;
  // 가운데부터 — 던진 자리가 가장 많이 준다
  cells.sort((a, b) => ((a[0] - cx) ** 2 + (a[1] - cy) ** 2) - ((b[0] - cx) ** 2 + (b[1] - cy) ** 2));
  for (const [x, y] of cells) {
    if (left <= 1e-9) break;
    const key = x + '_' + y, r = rec(key, now);
    const t = Math.min(r.s, left);
    if (t <= 0) continue;
    r.s -= t; r.t = now; left -= t; took += t;
    delete r.fresh; fishCells.set(key, r);
    if (onSave) onSave(key, r);
  }
  return took;
}

// ★[T1610 ⓒ] 원판(반경 `DRAW_R`)의 물 칸 재고 합(stock) — 일괄 어획이 낼 수 있는 상한. 칸 차례 · 물 술어는 `_stockRatioAt0` 그대로.
function discStock(cx, cy, now) {
  let sum = 0;
  for (let dy = -CFG.DRAW_R; dy <= CFG.DRAW_R; dy++) for (let dx = -CFG.DRAW_R; dx <= CFG.DRAW_R; dx++) {
    if (dx * dx + dy * dy > CFG.DRAW_R * CFG.DRAW_R) continue;
    if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue;
    sum += rec(cx + dx + '_' + (cy + dy), now).s;
  }
  return sum;
}
// ★[T1610 ⓒ] 원판의 물 칸에서 **재고 비례로** 뺀다 — 칸 i 가 내는 몫 = 뺄 양 × sᵢ / Σs(재고 많은 칸이 많이 · 빈 칸 0 · 어느 칸도 음수가 안 된다).
//   뺄 양 > Σs 면 Σs 까지만(반환 = 실제로 뺀 양). 칸 차례(dy 바깥 · dx 안)가 정해져 있어 결정론이다.
function drawProp(cx, cy, stock, now, onSave) {
  if (!(stock > 0) || !Number.isFinite(stock)) return 0;
  const cells = [];
  let sum = 0;
  for (let dy = -CFG.DRAW_R; dy <= CFG.DRAW_R; dy++) for (let dx = -CFG.DRAW_R; dx <= CFG.DRAW_R; dx++) {
    if (dx * dx + dy * dy > CFG.DRAW_R * CFG.DRAW_R) continue;
    if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue;
    const key = cx + dx + '_' + (cy + dy), r = rec(key, now);
    if (r.s > 0) { cells.push([key, r]); sum += r.s; }
  }
  if (!(sum > 0)) return 0;
  const take = Math.min(stock, sum);
  let took = 0;
  for (const [key, r] of cells) {
    const t = Math.min(r.s, take * r.s / sum);
    r.s = Math.max(0, r.s - t); r.t = now; took += t;
    delete r.fresh; fishCells.set(key, r);
    if (onSave) onSave(key, r);
  }
  return took;
}

// ★[T1659] 열쇠 목록판 — `discStock` · `drawProp` 와 같은 일을 원판 대신 **부르는 쪽이 준 칸 열쇠 목록**(`x + '_' + y`)에 한다(villages.js `_t1202FishBatch` 의
//   `T1610_FISH_BATCH='reach'` 팔 — 어부가 하루에 다녀올 물 가운데 한 띠). 칸 차례 = 목록 차례(결정론) · 빈 칸(장부에 없음) = 가득 찬 재고 `CELL_K` · 같은 장부 · 같은 저장 문.
//   물 술어(`_t1596W`)는 안 본다 — 목록은 부르는 쪽이 물 칸으로 지었다.
function keysStock(keys, now) {
  let sum = 0;
  for (let i = 0; i < keys.length; i++) sum += _t1219RecS(keys[i], now);
  return sum;
}
//   목록 칸에서 **재고 비례로** 뺀다(칸 i 몫 = 뺄 양 × sᵢ / Σs · `drawProp` 와 같은 식) · Σs 넘게는 못 뺀다 · 반환 = 실제로 뺀 재고.
function drawPropKeys(keys, stock, now, onSave) {
  if (!(stock > 0) || !Number.isFinite(stock)) return 0;
  const cells = [];
  let sum = 0;
  for (let i = 0; i < keys.length; i++) { const key = keys[i], r = rec(key, now); if (r.s > 0) { cells.push([key, r]); sum += r.s; } }
  if (!(sum > 0)) return 0;
  const take = Math.min(stock, sum);
  let took = 0;
  for (const [key, r] of cells) {
    const dt = Math.min(r.s, take * r.s / sum);
    r.s = Math.max(0, r.s - dt); r.t = now; took += dt;
    delete r.fresh; fishCells.set(key, r);
    if (onSave) onSave(key, r);
  }
  return took;
}

// 이 셀 집합이 만땅 대비 얼마나 비었나 — **econ 어장 상한의 결손**(stock 단위).
//   호출자(villages.js)가 `land.fishSustain = base − 결손×(L_FISHR/4)×FISH_ECON_PER_STOCK` 로 물린다.
function deficitStock() {
  let d = 0;
  for (const [, r] of fishCells) d += Math.max(0, CFG.CELL_K - r.s);
  return d;
}

// ★★**결손 확산** — 이 모듈에서 가장 조심해서 읽어야 할 함수다.
//   문제: 어장 재생률은 랩 정본이 r=L_FISHR=0.02/일 이다. 그 값만 쓰면 한 자리를 비운 뒤
//   **게임 두어 달**을 기다려야 돌아온다 — "자리를 옮겨 다니는 판단"이 아니라 일방통행 소각이 된다.
//   그렇다고 재생률을 게임 편하자고 올리면 그건 **econ 계수 임의 보정**이고, 마을 어장 물리가
//   플레이어 편의로 휘는 것이다(그 길은 닫혀 있다).
//
//   실제 자연에서 작은 웅덩이 하나가 금방 회복하는 이유는 번식이 아니라 **옆에서 물고기가 들어오기**
//   때문이다. 그건 총량을 늘리지 않는다 — **자리를 옮길 뿐**이다. 그래서 여기서는
//   결손 d = K − s 를 하나의 장으로 보고 **총합을 보존한 채** 이웃으로 번지게 한다:
//     · 내가 판 구멍은 얕아지고 넓어진다      → 그 자리 입질이 몇 분 만에 어느 정도 돌아온다
//     · 마을 전체 결손(=econ 어장 상한 감소)은 **줄지 않는다** → NPC 어부는 여전히 같은 물을 쓴다
//   총량이 줄어드는 유일한 길은 로지스틱 재생(r)뿐이고, 그건 정본 상수 그대로다.
//   ⇒ `test-fishing ③` 이 "자리는 회복하는데 마을 결손 총합은 r 만큼만 준다"를 둘 다 assert 한다.
function diffuse(dtDays, onSave, now) {
  if (!(dtDays > 0) || fishCells.size === 0) return { moved: 0, regen: 0 };
  const K = CFG.CELL_K;
  const once = T1610_FISH_ONCE && Number.isFinite(now), dirty = once ? new Set() : null, t0 = once ? now - dtDays * DAY_MS : 0;   // ★[T1610 ⓐ] 켬만
  // ⓐ 확산 — 결손을 4이웃으로 번지게 한다(총합 보존).
  // ★★[2026-08-26 수리] **하위 걸음으로 쪼갠다.** 1차 판은 dt 를 통째로 한 번에 밀었는데,
  //   그러면 번짐이 흐른 시간이 아니라 **틱 주기**에 따라 달라진다(한 번 호출 = 격자 한 칸만 번진다).
  //   실측에서 그 티가 났다 — 30분을 한 번에 밀면 자리 재고 27%, 잘게 나눠 밀면 훨씬 많이 돌아온다.
  //   확산은 명시적 풀이라 한 걸음의 비율이 0.5 를 넘으면 불안정하기도 하다. ⇒ a ≤ 0.4 로 쪼갠다.
  const STEP_A = 0.4;
  const dtStep = -Math.log(1 - STEP_A) / CFG.DIFF_PER_DAY;
  const kSteps = Math.max(1, Math.min(96, Math.ceil(dtDays / dtStep)));
  const aStep = 1 - Math.exp(-CFG.DIFF_PER_DAY * (dtDays / kSteps));
  const share = aStep / 5;                    // 자기 몫 포함 5칸으로 나눈다
  let moved = 0;
  for (let step = 0; step < kSteps; step++) {
    const delta = new Map();
    const bump = (k, v) => delta.set(k, (delta.get(k) || 0) + v);
    for (const [key, r] of fishCells) {
      const d = Math.max(0, K - r.s);
      if (d <= 1e-9) continue;
      const i = key.indexOf('_'); if (i < 0) continue;
      const x = +key.slice(0, i), y = +key.slice(i + 1);
      if (_t1596Water !== null) {   // ★[T1596] 켬 = 물 이웃으로만(뭍 쪽 변은 벽 — 한 변의 몫 `d·share` 는 종전과 같다 · 총합 보존)
        let nw = 0; const nb = [];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (_t1596W(x + dx, y + dy)) { nb.push((x + dx) + '_' + (y + dy)); nw++; }
        const outW = d * share * nw;
        if (outW <= 1e-12) continue;
        bump(key, -outW); moved += outW;
        for (const k of nb) bump(k, outW / nw);
        continue;
      }
      const out = d * share * 4;
      if (out <= 1e-12) continue;
      bump(key, -out); moved += out;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) bump((x + dx) + '_' + (y + dy), out / 4);
    }
    for (const [key, dv] of delta) {
      const r = fishCells.get(key) || { s: K, t: once ? t0 : Date.now() };   // ★[T1610 ⓐ] 켬 = 새 칸은 흐른 날의 처음부터(ⓑ 가 한 번 재생)
      r.s = Math.max(0, Math.min(K, r.s - dv));
      fishCells.set(key, r);
      if (once) dirty.add(key);
    }
  }
  // ⓑ 재생 — 정본 로지스틱. **여기서만** 총 결손이 줄어든다.
  let before = 0, after = 0;
  if (once) {   // ★[T1610 ⓐ] `rec` 꼴 — 그 칸의 `t` 부터 지금까지 한 번 · 값이 번짐으로 바뀐 칸만 저장(재생만 바뀐 칸은 장부의 (s, t) 가 같은 값을 낸다)
    for (const [key, r] of fishCells) {
      before += Math.max(0, K - r.s);
      const days = (now - r.t) / DAY_MS;
      if (days > 0) { r.s = regen(r.s, days, K); r.t = now; }
      after += Math.max(0, K - r.s);
      if (onSave && dirty.has(key)) onSave(key, r);
    }
    return { moved: +moved.toFixed(6), regen: +(before - after).toFixed(6), saved: dirty.size };
  }
  for (const [key, r] of fishCells) {
    before += Math.max(0, K - r.s);
    r.s = regen(r.s, dtDays, K);
    after += Math.max(0, K - r.s);
    if (onSave) onSave(key, r);
  }
  return { moved: +moved.toFixed(6), regen: +(before - after).toFixed(6) };
}
function deficitBy(keyPred, now) {
  let d = 0;
  for (const [key, r0] of fishCells) {
    if (!keyPred(key)) continue;
    const r = rec(key, now);
    d += Math.max(0, CFG.CELL_K - r.s);
  }
  return d;
}
// 결손 stock → econ 어장 상한 감소분. **환산 계수는 sustain.js 정본 그대로**(사본 금지).
const stockToEcon = (stock, kind) => stock * (fishR() / 4) * econPerStock(kind);   // ★[T1218] 켬 = 고증 r · 그 물 종류의 econ 단위/재고(끔 = 종전 두 상수 · kind 무시)

// =============================================================================
// ②-b ★★[T1217 2026-11-07] **마을 어부의 어장 장부 — 랩의 어장 단위(버킷)**
// =============================================================================
//   왜: 위 셀 장부(`fishCells`)는 **플레이어 몇 사람의 자리**를 담는 그릇이다(T60 ② 머리말 그대로) — 51마을 어부의 하루를 부으면 결손이 번져
//     그릇이 지도 전체가 된다(T60 실측 30날 40만 칸 · ★T1217 실측: 일괄이 셀 장부를 깎으면 판 자 하루가 2.8초 → 40 ~ 55초 · 14날에 결손 8,300 재고 ·
//     틱마다 셀 1만 4천 개가 나고 진다 · 셀 10만 개 번짐 한 번 400ms — 정본 하루 24분 판에서도 분마다 0.4초 멈춤).
//   ⇒ 마을 어부(몸 · 일괄)는 **랩의 단위**로 깎는다 — 버킷 = `FISH_BK`(랩 `L_FISHBK` · 24 셀 한 변 · `villages.js` T60 줄과 같은 값) ·
//     K = 그 버킷의 물셀 수(셀당 `CELL_K` — `sustain.js` fishSustain 의 그 K) · 재생 = 같은 로지스틱(`regen` · r = `L_FISHR` · 버킷 비율에) ·
//     버킷 사이 번짐 = 셀 번짐률(`DIFF_PER_DAY`) ÷ 버킷 한 변²(같은 확산 계수를 굵은 격자에서 — 새 수 0 · 물이 있는 버킷끼리만).
//   입질 비율(CPUE) = 셀 원판 비율(위 `stockRatioAt` — 플레이어가 판 자리) × 버킷 비율(마을 어부가 판 물) — 플레이어도 마을이 비운 물에서는 덜 문다.
//   한 마리는 **한 장부에서만** 빠진다(플레이어 = 셀 · 마을 어부 = 버킷) — 두 번 세지 않는다.
//   K 는 부르는 쪽이 준다(`kFn(bx, by)` — 이 모듈은 지형을 모른다 · 처음 만질 때 한 번 세어 기록에 둔다).
//   기록 { s: 재고 비율(0 ~ 1) · t: 마지막 갱신 ms · K: 물셀 수 } — 안 판 버킷은 저장하지 않는다(셀 장부와 같은 문법 · 만땅 = 없음).
const FISH_BK = 24;   // 랩 `L_FISHBK`(villages.js `FISH_BK` 와 같은 수 · T60 이 그 이름으로 적었다)
const fishBuckets = new Map();
const bucketKey = (bx, by) => bx + '_' + by;
function bucketOf(cx, cy) { return [Math.floor(cx / FISH_BK), Math.floor(cy / FISH_BK)]; }
function bucketRec(bx, by, now, kFn) {
  const key = bucketKey(bx, by);
  let r = fishBuckets.get(key);
  if (!r) return { s: 1, t: now, K: null, fresh: true, key };
  if (r.K == null && kFn) r.K = Math.max(0, kFn(bx, by) | 0);
  const days = (now - r.t) / DAY_MS;
  if (days > 0) { r.s = regen(r.s, days, 1); r.t = now; }
  return r;
}
//   그 셀이 든 버킷의 재고 비율(0 ~ 1 · 안 판 버킷 = 1)
function bucketRatioAt(cx, cy, now, kFn) { const [bx, by] = bucketOf(cx, cy); return bucketRec(bx, by, now, kFn).s; }
//   마을 어부 한 사람의 마리 n 까지 — 그 셀이 든 버킷에서 온전한 마리(`perStock` = 한 마리 kg ÷ `KG_PER_STOCK`)만. 반환 = 뺀 마리 수.
function drawBucketFish(cx, cy, perStock, n, now, kFn, onSave) {
  if (!(perStock > 0) || !(n >= 1) || !Number.isFinite(perStock) || !Number.isInteger(cx) || !Number.isInteger(cy)) return 0;
  const [bx, by] = bucketOf(cx, cy);
  const r = bucketRec(bx, by, now, kFn);
  if (r.K == null) r.K = kFn ? Math.max(0, kFn(bx, by) | 0) : 0;
  const K = r.K * CFG.CELL_K;
  if (!(K > 0)) return 0;
  const k = Math.min(Math.floor(n), Math.floor((r.s * K + 1e-12) / perStock));
  if (!(k >= 1)) return 0;
  r.s = Math.max(0, r.s - k * perStock / K); r.t = now;
  const key = r.key || bucketKey(bx, by); delete r.fresh; delete r.key;
  fishBuckets.set(key, r);
  if (onSave) onSave('B:' + key, r);
  return k;
}
//   그 버킷에 남은 온전한 마리(한 마리 몫 `perStock`)
function bucketWholeFish(cx, cy, perStock, now, kFn) {
  const [bx, by] = bucketOf(cx, cy), r = bucketRec(bx, by, now, kFn);
  const K = (r.K != null ? r.K : (kFn ? Math.max(0, kFn(bx, by) | 0) : 0)) * CFG.CELL_K;
  return perStock > 0 && K > 0 ? Math.floor((r.s * K + 1e-12) / perStock) : 0;
}
//   번짐 + 재생 — 셀 장부의 `diffuse` 와 같은 꼴(결손 총합 보존 · 재생은 로지스틱만) · 계수 = DIFF_PER_DAY ÷ FISH_BK² · 물셀이 없는 버킷으로는 안 번진다.
function bucketDiffuse(dtDays, kFn, onSave) {
  if (!(dtDays > 0) || fishBuckets.size === 0) return { moved: 0, regen: 0 };
  const a = 1 - Math.exp(-(CFG.DIFF_PER_DAY / (FISH_BK * FISH_BK)) * dtDays), share = a / 5;
  const delta = new Map();
  const Kof = (key) => { const r = fishBuckets.get(key); if (r && r.K != null) return r.K; const i = key.indexOf('_'); return kFn ? Math.max(0, kFn(+key.slice(0, i), +key.slice(i + 1)) | 0) : 0; };
  let moved = 0;
  for (const [key, r] of fishBuckets) {
    if (r.K == null && kFn) { const i = key.indexOf('_'); r.K = Math.max(0, kFn(+key.slice(0, i), +key.slice(i + 1)) | 0); }
    const K = r.K || 0, m = Math.max(0, 1 - r.s) * K;   // 결손(물셀 단위)
    if (!(m > 1e-9)) continue;
    const i = key.indexOf('_'), x = +key.slice(0, i), y = +key.slice(i + 1);
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => bucketKey(x + dx, y + dy)).filter((k) => Kof(k) > 0);
    if (!nb.length) continue;
    const out = m * share * nb.length;
    delta.set(key, (delta.get(key) || 0) - out); moved += out;
    for (const k of nb) delta.set(k, (delta.get(k) || 0) + out / nb.length);
  }
  for (const [key, dm] of delta) {
    let r = fishBuckets.get(key);
    if (!r) { const i = key.indexOf('_'); r = { s: 1, t: Date.now(), K: kFn ? Math.max(0, kFn(+key.slice(0, i), +key.slice(i + 1)) | 0) : 0 }; }
    if (!(r.K > 0)) continue;
    r.s = Math.max(0, Math.min(1, r.s - dm / r.K));
    fishBuckets.set(key, r);
  }
  let before = 0, after = 0;
  for (const [key, r] of [...fishBuckets]) {
    const K = r.K || 0;
    before += Math.max(0, 1 - r.s) * K;
    r.s = regen(r.s, dtDays, 1);
    after += Math.max(0, 1 - r.s) * K;
    if (r.s >= 1 - 1e-4) { fishBuckets.delete(key); r.s = 1; }
    if (onSave) onSave('B:' + key, r);
  }
  return { moved: +moved.toFixed(6), regen: +(before - after).toFixed(6) };
}
//   마을 반경 안 버킷의 결손(물셀 단위 · 셀 장부 `deficitBy` 와 같은 단위) — econ 어장 상한(`fishSustain`)이 셀 장부 결손과 더해 읽는다.
function bucketDeficitBy(pred, now) {
  let d = 0;
  for (const [key, r0] of fishBuckets) {
    const i = key.indexOf('_'), bx = +key.slice(0, i), by = +key.slice(i + 1);
    if (!pred(bx * FISH_BK + FISH_BK / 2, by * FISH_BK + FISH_BK / 2)) continue;
    const r = bucketRec(bx, by, now, null);
    d += Math.max(0, 1 - r.s) * (r.K || 0) * CFG.CELL_K;
  }
  return d;
}

// =============================================================================
// ③ 한 번의 던짐 — 입질 시각·크기·챔질 창을 **서버가** 정한다
// =============================================================================
// 로그정규 표본(Box–Muller). 큰 놈이 드물고 잔챙이가 흔한 자연의 산포.
function _lognormal(rng, mu, sigma) {
  let u1 = rng(), u2 = rng();
  if (u1 <= 1e-12) u1 = 1e-12;
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.exp(mu + sigma * z);
}

// 챔질 창 — **큰 놈일수록 짧다.** 대어가 더 어렵고, 놓친 대어가 기억에 남는다(§2 위험).
//   창(kg) = WIN_AT_1KG × kg^(−WIN_POW),  [WIN_MIN, WIN_BASE] 로 자른다.
//
// ★★채택 근거(실측 · `scripts/fish-metrics.js`): 1차 판은 1/√kg 였는데 너무 완만해서
//   **놓침율이 반응 500ms 에서도 0~2%** 였다 — 재민이 준 시작점 20~30% 와 한참 멀고,
//   무엇보다 "놓치는 대어"가 아예 안 생겨 §2 의 **위험**이 빈칸이 된다.
//   지수를 1.25 로 세우면 대략 이렇게 된다(+레이턴시 여유 150ms 가 실효 창):
//     0.3kg → 900ms(상한)   0.58kg → 695ms   1.0kg → 350ms   2.0kg → 147ms   3kg↑ → 90ms(하한)
//   즉 **잔챙이는 여유롭고, 월척은 반사신경 싸움**이다. 자리를 깊은 데로 옮기면
//   큰 놈이 오는 대신 놓침이 는다 — 그 맞바꿈이 이 동사의 판단이다.
function windowMsFor(kg) {
  const w = CFG.WIN_AT_1KG * Math.pow(Math.max(0.05, kg), -CFG.WIN_POW);
  return Math.max(CFG.WIN_MIN_MS, Math.min(CFG.WIN_BASE_MS, Math.round(w)));
}

// 던짐 한 번의 대본. rng 는 주입(하네스가 씨를 고정해 분포를 잰다).
//   stock01 = 그 자리 재고 비율 → 빈 자리는 **덜 문다**(고갈이 손에 잡힌다).
//   ★[T593 ②] 다섯째 인자 `kg0` = **그 종의 kg**(표 정본 — 민물 `freshfish` · 바다 `seafish`) — 주면 로그정규의 중앙값이 그 종이다
//     (전체 중앙값 `SIZE_MU` 자리에 ln(kg0) — 산포 σ·자리 크기 배수·상한은 그대로 · 새 수 0). 미꾸라지(15g)가 2kg 으로 낚이지 않는다.
//     NPC 어부(T340 "창 = 그 종의 kg")와 같은 결이다. 안 주면(끔 · 하네스) 이 함수는 한 글자도 안 바뀐다.
// ══ ★★[T609 ②] 큰 종 창 — 손잡이 `T609_BIG_WINDOW`(기본 **끔** = 위 지금 식) · 값 `a` | `b` | `c`(고르는 안은 재민) ══════════
//   지금 식(위)은 큰 고기일수록 채기 창이 하한(90ms)으로 간다 — T602 표: 연어 81% · 참돔·농어 60.6% · 잉어 50.8% 가 하한에 붙어
//   반응 300ms 부터 거의 놓치기만 한다. 실제 낚시는 큰 고기일수록 **채기 창은 비슷하고 끌어올리는 싸움이 길다**(카드 T609).
//   세 안 — 전부 **지금 상수의 재배치**(`WIN_AT_1KG` 350 · `WIN_POW` 1.25 · 종 kg 표 · 새 수 0):
//   `a` 1kg 기준점에서 창이 멈춘다 — 1kg 아래는 지금 식 그대로 · 1kg 위는 `WIN_AT_1KG`(창 곡선의 기준점) · 넘는 무게는 **싸움**
//       `WIN_AT_1KG × (kg^WIN_POW − 1)` ms(창이 줄던 그 곡선을 뒤집어 싸움 길이로 — 1kg 에서 0 으로 이어진다)
//   `b` 창은 무게와 무관한 한 값 `WIN_AT_1KG`(T602 표 KG=0 판 중앙 346ms 곁의 지금 상수 — 표본 통계는 상수로 안 박는다) ·
//       무게는 싸움에만 `WIN_AT_1KG × kg^WIN_POW` ms
//   `c` 창은 **그 종의 보통 크기에 견준 몸집**(kg ÷ 종 kg — `plan` 다섯째 인자)으로 지금 식 그대로 — 그 종의 월척일수록 짧다 · 싸움 없음.
//       종 kg 가 없으면(`T593_KG=0` · 하네스의 네 인자) 지금 식.
//   ⚠싸움 단계는 존이 돈다(`zone.tryFishStrike` → `_fishPoll`): 건 뒤 `fightMs` 동안 끌어올리고 그 뒤 손에 든다 · 그 사이 줄을 거두면 놓친다.
//   ⚠NPC 어부의 창은 그대로다(어부의 놓침은 반사신경이 아니라 자리 비움 — T340 · 보고 회부).
// ★[T1214 ③ µs 줄기] 손잡이 `T1214_STEP_FAST`(끔 기본 · `'1'` 켬 · `'verify'` = 매번 `require` 도 받아 같은 객체인가 견줌 · 답은 `require` 쪽 · 머리 주석 = villages.js `T1214`).
//   `plan` 이 던짐마다 하던 `require('./fish-goods')` 를 한 번 받은 모듈 칸으로(다 실린 모듈 — `bodyKg` 함수가 선 객체만). 끔 = 종전 글자.
const T1214_STEP_FAST = typeof process !== 'undefined' && !!process.env && process.env.T1214_STEP_FAST !== '0';
const T1214_VERIFY = T1214_STEP_FAST && process.env.T1214_STEP_FAST === 'verify';
const _t1214Stat = { vq: 0, bad: 0 };   // 계측 전용
let _t1214FGM = null;
function _t1214FG() {
  const m = _t1214FGM;
  if (!m) { const b = require('./fish-goods'); if (b && typeof b.bodyKg === 'function') _t1214FGM = b; return b; }
  if (T1214_VERIFY) { const b = require('./fish-goods'); _t1214Stat.vq++; if (b !== m) { if (++_t1214Stat.bad <= 5) console.error('[T1214] verify 어긋남 fishing → fish-goods'); return b; } }
  return m;
}
const T609_BIG_WINDOW = (() => { const v = process.env.T609_BIG_WINDOW; return (v === 'a' || v === 'b' || v === 'c') ? v : null; })();
function windowFor(kg, kg0, mode) {
  const m = mode === undefined ? T609_BIG_WINDOW : mode;
  if (m === 'a') return windowMsFor(Math.min(kg, 1));
  if (m === 'b') return Math.max(CFG.WIN_MIN_MS, Math.min(CFG.WIN_BASE_MS, CFG.WIN_AT_1KG));
  if (m === 'c') return windowMsFor(kg0 > 0 ? kg / kg0 : kg);
  return windowMsFor(kg);
}
function fightMsFor(kg, mode) {
  const m = mode === undefined ? T609_BIG_WINDOW : mode;
  const k = Math.max(0, +kg || 0);
  if (m === 'a') return k > 1 ? Math.round(CFG.WIN_AT_1KG * (Math.pow(k, CFG.WIN_POW) - 1)) : 0;
  if (m === 'b') return Math.round(CFG.WIN_AT_1KG * Math.pow(k, CFG.WIN_POW));
  return 0;
}
//   입질 빈도 — 자리(흐름 경계 · 합류부) × 그 자리 재고 비율(빈 자리는 덜 문다 · CPUE ∝ 재고). `plan`(한 번의 던짐)과
//   `expectedWaitMs`(★[T1217] 몸이 없는 어부의 한 시간 · 같은 식)가 이 한 줄을 같이 쓴다(사본 0).
function _biteRate(sc, stock01) { return Math.max(0.08, sc.rate * Math.max(0.05, stock01)); }
// ★[T1217] 한 번 던져 입질까지 걸리는 시간의 기댓값(ms) — `plan` 의 대기(지수분포 · 산포 `WAIT_JIT`)의 평균 = `WAIT_BASE_MS ÷ 빈도` 를 같은 두 끝으로 자른다.
//   주사위 0 — 몸이 없는 어부(일괄)는 기댓값으로 그 시간을 보낸다(몸은 `plan` 이 굴린다 · 두 길의 평균이 같다).
function expectedWaitMs(sp, stock01) {
  const w = CFG.WAIT_BASE_MS / _biteRate(spotScore(sp), stock01);
  return Math.max(CFG.WAIT_MIN_MS, Math.min(CFG.WAIT_MAX_MS, w));
}
// ★★[T1225 덧붙임 ① · ★재민 11-08] **어부 한 시간 효율 = 자리의 성질** — 손잡이 `T1225_SITE_EFF`(끔 기본 · `'1'` 만 켬 · `T1218_FISH_CANON` 켬일 때만 뜻이 있다).
//   평형(반쯤 찬 물 · 물속 자본 T1225 의 황금률 재고)에서 좋은 어장(합류부 · 흐름 경계 — 큰 강어귀 · 물고기 몰리는 물)은 손농사 한 시간의 절반 가까이,
//   평범한 물가는 고증 가운데 값: 좋은 어장 **2.2 kg/시간**(≈ 1,090 kcal — 조 · 기장 손농사 0.5 ~ 0.8 kg ≈ 1,800 ~ 2,900 kcal 의 절반 쪽 · 재민 11-08) ·
//   평범한 물가 **0.5 kg/시간**(남미 저지 원주민 어로 가운데 ≈ 0.5 · Beckerman 1989 — Gragson 1992 · 보고 T1218 §1 · 농사의 1/8 ~ 1/10).
//   어장 좋음 q = 그 자리의 흐름 경계 · 합류부(`spotScore` 의 seam 과 같은 값 · 0 ~ 1 — 밭 비옥도와 따로 · 지형에서 정해진다).
//   한 시간 kg = (0.5 + (2.2 − 0.5) × q) × 재고 비율 ÷ 0.5(반쯤 찬 물 기준 · 가득 찬 물 = 두 배 · 빈 물은 그만큼 덜 — CPUE ∝ 재고 · 바닥 0.05 는 `_biteRate` 와 같다).
const T1225_SITE_EFF = process.env.T1225_SITE_EFF === '1';
const T1225_SITE_SRC = Object.freeze({ KG_H_GOOD_EQ: 2.2, KG_H_ORD_EQ: 0.5, S_EQ: 0.5 });
function siteQuality(sp) { return sp ? Math.max(Math.min(1, Math.max(0, sp.seam01 || 0)), sp.conflu ? 1 : 0) : 0; }
function t1225KgHour(sp, stock01) {
  const S = T1225_SITE_SRC, q = siteQuality(sp);
  return (S.KG_H_ORD_EQ + (S.KG_H_GOOD_EQ - S.KG_H_ORD_EQ) * q) * Math.max(0.05, +stock01 || 0) / S.S_EQ;
}
// ★[T1218 ③] **마을 어부**(몸 · 일괄)의 입질 기댓값(ms) — 켬일 때만(끔 = 위 `expectedWaitMs` 플레이어 손맛 그대로).
//   가장 좋은 자리(빈도 최대 1 + `SEAM_W` · 합류부 · 흐름 경계)의 가득 찬 물에서 한 시간 `KG_HOUR` kg(고증 위 끝 — 그 위로는 안 준다) ·
//   보통 자리는 빈도 비만큼 · 빈 물은 재고 비율만큼 덜 문다(같은 `_biteRate` 한 줄 · CPUE ∝ 재고). 한 마리 kg 이 클수록 그 한 마리를 오래 기다린다(kg 당 시간이 같다).
//   `hourMs` = 부르는 쪽 게임 1시간(ms — 사람의 정본 하루 ÷ 24 · 플레이어 손맛 6초가 게임 6분인 그 시계).
function villageWaitMs(sp, stock01, kgF, hourMs) {
  const c = _t1218();
  if (!c || !(kgF > 0) || !(hourMs > 0)) return expectedWaitMs(sp, stock01);
  if (T1225_SITE_EFF) return kgF / t1225KgHour(sp, stock01) * hourMs;   // ★[T1225 덧붙임 ①] 켬 = 자리 효율(아래)
  return kgF / c.kgHour * hourMs * (1 + CFG.SEAM_W) / _biteRate(spotScore(sp), stock01);
}
// ★[T1217] 한 자리(반경 `DRAW_R` 원판)의 셀 수 — `stockRatioAt` 의 분모(남은 재고 = 비율 × 이 수 × `CELL_K`). 새 수 0(반경에서 센다).
function discN() { let n = 0; for (let dy = -CFG.DRAW_R; dy <= CFG.DRAW_R; dy++) for (let dx = -CFG.DRAW_R; dx <= CFG.DRAW_R; dx++) if (dx * dx + dy * dy <= CFG.DRAW_R * CFG.DRAW_R) n++; return n; }
// ★[T1217] 온전한 마리 n 까지 — 그 자리(반경 `DRAW_R`)에 한 마리 몫(`perStock`)이 남는 만큼만 같은 어장 장부에서 뺀다(`drawWholeStock` 을 n 번 부른 것과 같다 · 가운데부터).
//   반환: 실제로 뺀 마리 수(0 ~ n). 한 마리 몫도 없으면 0(재고 · 장부를 안 건드린다).
function drawWholeFish(cx, cy, perStock, n, now, onSave) {
  if (!(perStock > 0) || !(n >= 1) || !Number.isFinite(perStock) || !Number.isInteger(cx) || !Number.isInteger(cy)) return 0;
  let available = 0;
  if (T1219_STEP_FAST) { _t1219Stat.q++; available = _t1219Disc(cx, cy, now); }   // ★[T1219] 켬 = 같은 원판 합(머리 주석)
  if (!T1219_STEP_FAST || T1219_VERIFY) { const a1 = available; available = 0;
  for (let dy = -CFG.DRAW_R; dy <= CFG.DRAW_R; dy++) for (let dx = -CFG.DRAW_R; dx <= CFG.DRAW_R; dx++) {
    if (dx * dx + dy * dy > CFG.DRAW_R * CFG.DRAW_R) continue;
    if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue;   // ★[T1596] 켬 = 물 칸만
    available += rec((cx + dx) + '_' + (cy + dy), now).s;
  }
  if (T1219_VERIFY) { _t1219Tick(); if (!Object.is(a1, available)) _t1219Bad('drawWholeFish', available, a1); } }
  const k = Math.min(Math.floor(n), Math.floor((available + 1e-12) / perStock));
  if (!(k >= 1)) return 0;
  drawStock(cx, cy, k * perStock, now, onSave);
  return k;
}
function plan(sp, stock01, now, rng, kg0) {
  const sc = spotScore(sp);
  const rate = _biteRate(sc, stock01);
  // 대기 = 지수분포(무기억) — "이제 슬슬 올 때가 됐다"가 성립하지 않는다.
  const raw = CFG.WAIT_BASE_MS / rate * (-Math.log(Math.max(1e-9, rng())) * CFG.WAIT_JIT + (1 - CFG.WAIT_JIT));
  const waitMs = Math.max(CFG.WAIT_MIN_MS, Math.min(CFG.WAIT_MAX_MS, Math.round(raw)));
  let kg = _lognormal(rng, (kg0 > 0 ? Math.log(kg0) : CFG.SIZE_MU) + Math.log(sc.size), CFG.SIZE_SIGMA);
  kg = Math.min(CFG.SIZE_MAX, +kg.toFixed(3));
  if((T1214_STEP_FAST?_t1214FG():require('./fish-goods')).ON&&kg0>0)kg=kg0;   // ★[T1214 ③]
  if (!T609_BIG_WINDOW) return { biteAt: now + waitMs, waitMs, kg, windowMs: windowMsFor(kg) };
  return { biteAt: now + waitMs, waitMs, kg, windowMs: windowFor(kg, kg0), fightMs: fightMsFor(kg) };   // ★[T609 ②] 켬만
}

// ── ★★[T59 2026-09-03] **어종 표는 여기가 정본이다.** ─────────────────────────
//   왜 옮겼나: 표가 `zone.js` 안에 있어서 **다른 모듈이 물어볼 수가 없었다.**
//   그 결과 `spoil.PRESERVE` 의 건어물 입력이 `'fish'` 라는 **아무도 안 주는 품목**이었고,
//   플레이어는 정상 경로로 건어물을 만들 길이 없었다(T17 이 회부로 남긴 결함).
//   ⇒ 낚시가 무엇을 내주는지는 낚시가 안다. zone 은 이제 이 표를 **부른다**(사본 0).
//   ⚠품목 id 는 전부 **econ 재화 그대로**다(새 품목 0 — 자염·갯벌과 같은 규약).
const SPECIES_BY_BIOME = {
  taiga:       ['salmon', 'cod', 'herring', 'trout', 'pollock'],
  tundra:      ['salmon', 'cod', 'herring', 'trout', 'pollock'],
  forest:      ['trout', 'carp', 'pollock'],
  plains:      ['trout', 'carp', 'pollock'],
  jungle:      ['carp', 'shrimp', 'crab'],
  savanna:     ['carp', 'shrimp', 'crab'],
  desert:      ['carp'],
  archipelago: ['cod', 'herring', 'sardine', 'anchovy', 'shrimp', 'crab', 'oyster', 'octopus', 'squid', 'seaweed'],
  ocean:       ['cod', 'herring', 'sardine', 'anchovy', 'shrimp', 'crab', 'oyster', 'octopus', 'squid', 'seaweed'],
  mountain:    ['trout'],
};
const SPECIES_DEFAULT = ['carp', 'trout'];
function speciesFor(biome) { return SPECIES_BY_BIOME[biome] || SPECIES_DEFAULT; }
// 낚시로 손에 들어올 수 있는 것 전부(중복 없음 · 결정론 순서).
const ALL_SPECIES = (() => {
  const set = new Set(SPECIES_DEFAULT);
  for (const arr of Object.values(SPECIES_BY_BIOME)) for (const k of arr) set.add(k);
  return [...set].sort();
})();
// ★**말리기·절임의 입력**은 이것이다 — 옛 `'fish'`(econ 재화 · 아무도 안 주는 품목)도 남긴다.
//   왜 남기나: 곳간에서 꺼내거나 게시판 보상으로 받으면 진짜로 `fish` 가 손에 온다.
//   ⚠갯벌 산출(굴·해조)은 뺀다 — 그건 T54 의 제 레시피가 따로 있다(같은 것을 두 줄로 만들지 않는다).
const _NOT_FISH = new Set(['oyster', 'seaweed']);
// ★[T593] 켜면 낚시가 두 표(민물 `freshfish` · 바다 `seafish`)에서 종을 낸다 ⇒ 말리기 입력도 그 종을 안다(뒤에 붙인다 — 끔이면 빈 배열 = 종전 목록 그대로).
//   ⚠목록 정본은 두 표다(여기 옮겨 적지 않는다 — `ids()` 를 부른다). 바다 표 열 종은 이미 위 목록에 있어 실제로 붙는 것은 민물 아홉이다.
//   ★[T602] 바다 표는 이제 해안 표(배 필요 뺀 8종 — 전부 위 목록에 있다)다 · 새 해안 어종 일곱(`T602_NEW_FISH=1`)이면 그 일곱도 여기 붙는다.
const T593_EXTRA = T593_SEA
  ? [...new Set([...require('./freshfish').ids(), ...require('./seafish').ids()])].filter((k) => ALL_SPECIES.indexOf(k) < 0 && !_NOT_FISH.has(k)).sort()
  : [];
const FISH_ITEMS = ['fish', ...ALL_SPECIES.filter((k) => !_NOT_FISH.has(k)), ...T593_EXTRA];
function isFish(item) { return FISH_ITEMS.indexOf(item) >= 0; }

module.exports = {
  CFG, fishCells, setDayMs, T593_SEA, T593_KG,
  T1596_FISH_DAY, setWaterFn, _t1596W, t1596Stat: { ticks: 0, moved: 0, regen: 0, dtDays: 0 },
  T1610_FISH_ONCE, T1610_FISH_R, discStock, drawProp, keysStock, drawPropKeys, t1610Stat: { draws: 0, want: 0, took: 0, short: 0, saved: 0 },   // ★[T1610] 재생 한 번 · 재생률 팔 · 일괄 원판 깎기(계측은 호출자가 센다)   // ★[T1596] 물 칸 술어 · 존 틱 계측(존이 센다 · 켬만)
  SPECIES_BY_BIOME, ALL_SPECIES, FISH_ITEMS, speciesFor, isFish,
  spotAt, spotScore, _riverU, _lakeR, _seaSpot,
  regen, rec, stockRatioAt, drawStock, drawWholeStock, deficitStock, deficitBy, stockToEcon, diffuse,
  plan, windowMsFor, _lognormal,
  t1214Stat: () => Object.assign({ on: T1214_STEP_FAST, verify: T1214_VERIFY }, _t1214Stat),   // ★[T1214] 계측
  t1219Stat: () => Object.assign({ on: T1219_STEP_FAST, verify: T1219_VERIFY, posN: _t1219Pos.size }, _t1219Stat), _t1219DiscKeys, _t1219RecS, _stockRatioAt0,   // ★[T1219] 계측 · 하네스 문
  expectedWaitMs, drawWholeFish, discN,   // ★[T1217]
  T1225_SITE_EFF, T1225_SITE_SRC, siteQuality, t1225KgHour,   // ★[T1225 덧붙임 ①] 자리 효율
  T1218_FISH_CANON, T1218_SRC, t1218Canon: () => _t1218(), t1218Derive: _t1218Derive, fishR, kgPerStock, econPerStock, villageWaitMs,   // ★[T1218] 어장 고증 한 정본
  FISH_BK, fishBuckets, bucketOf, bucketRec, bucketRatioAt, drawBucketFish, bucketWholeFish, bucketDiffuse, bucketDeficitBy,   // ★[T1217 ②-b] 마을 어부의 어장 장부(랩 버킷) 몸이 없는 어부의 한 시간(입질 기댓값 · 온전한 마리 n 까지 같은 어장 장부)
  T609_BIG_WINDOW, windowFor, fightMsFor,   // ★[T609 ②] 큰 종 창 안 셋 — 표 기계(`t602-windows.js`)가 같은 함수로 잰다
};
// ★[T818 ②] 접근자 하나가 리터럴에 있으면 V8 이 내보내기 객체를 통째로 사전 모드로 짓는다(T806 ② 와 같은 까닭) — 같은 이름 · 같은 몸통 · 열거 · 고칠 수 있음으로 리터럴 밖에 단다(값 무변 · 키 차례만 이 하나가 끝)
Object.defineProperty(module.exports, 'DAY_MS', { get() { return DAY_MS; }, enumerable: true, configurable: true });
