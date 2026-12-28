// @@split:00-const — 기초 상수·줌·캔버스
// 클라이언트 — 아이소메트릭 렌더링 + 다중 존 동시 구독 + 끊김 없는 핸드오프
// 핵심: 절대 월드 좌표를 사용해서 존 경계를 시각적으로 안 보이게.
//      현재 존에 primary 연결, 인접 존에는 observer 연결로 미리 보기.
// === CLIENT BUILD: Phase 5-G (한반도 강·호수 hardcoded + observer storm fix) ===
console.log('%c[durango-mini] client build = Phase 5-K26 (길드 영토 셀 집합 렌더 — 격자 단위)', 'color:#5a9ae0;font-weight:bold;font-size:14px');

// ★★[T1193 2026-11-06] 주소 `lag=<초>`(재민 Safari 링크) 일 때만 — 만든 캔버스를 약하게 쥐어(WeakRef) 렉 보고에 **살아 있는 캔버스 넓이**를 싣는다(T926 계측 자의 갈고리와 같은 셈).
//   주소에 `lag` 이 없으면 이 줄은 아무 일도 안 한다(종전 그대로).
const _t1193Cv = (() => { try { if (!/[?&]lag=\d/.test(location.search) || typeof WeakRef !== 'function') return null;
  const live = new Set(), mk = document.createElement.bind(document);
  document.createElement = function (tag, o) { const el = mk(tag, o); if (String(tag).toLowerCase() === 'canvas') live.add(new WeakRef(el)); return el; };
  return { live, sum() { let n = 0, px = 0; for (const r of live) { const c = r.deref(); if (!c) { live.delete(r); continue; } n++; px += (c.width | 0) * (c.height | 0); }
    for (const c of document.getElementsByTagName('canvas')) { let seen = false; for (const r of live) if (r.deref() === c) { seen = true; break; } if (!seen) { n++; px += (c.width | 0) * (c.height | 0); } }
    return { n, mpx: +(px / 1e6).toFixed(1) }; } }; } catch (e) { return null; } })();

// ★★[부패·보존 배치 2026-08-31] 신선도 3단계의 **표시**(값은 서버가 준다 — 여기 문턱을 적지 않는다).
//   `server/spoil.js` 의 STAGE_KO/STAGE_EMO 와 짝이다. 클라는 곡선을 계산하지 않는다.
const PRESERVE_STAGE_KO = { fresh: '신선', wilt: '시듦', spoiled: '상함' };
// ★[T66] 이모지 0 — 신선도는 **글자와 색**으로 말한다(`PRESERVE_STAGE_KO` + `PRESERVE_STAGE_COLOR`).
// ★[T66 2차] 보존 단계 이모지 표(🥬·🥀·🤢) 삭제 — 단계는 **글자**(`PRESERVE_STAGE_KO`)와 색이 말한다.
const PRESERVE_STAGE_COLOR = { fresh: 'var(--stam)', wilt: 'var(--accent)', spoiled: 'var(--hp)' };

// Phase 4d-16-c: facility 종류별 emoji
// ★★[T66 · 재민 확정 5] **가구·시설도 그림이 하나다.** 이모지 표를 지웠다 —
//   스프라이트가 있으면 그것, 없으면 **점선 빈 칸**(캔버스에선 점선 네모)이다.
//   ⇒ 무엇을 구워야 하는지 화면이 스스로 말한다. 굽는 것은 ART 카드(§6).
// Phase 4d-16-d: farmland stage별 emoji (0=씨, 1=어린싹, 2=자람, 3=익음)
// === 밭 스프라이트 — **8군 × 4단계** (Blender `scripts/fields_render.py` · 자연물·아이콘과 동일 씬) ===
//   ★★[T79c 2026-09-04] 종전엔 계열을 **셀 좌표 해시 홀짝**으로 골랐다 — 밭이 무엇이 심겼는지
//     보지 않았다는 뜻이고, 그래서 **벼밭이 채소로 그려질 수 있었다**(T79 §0-ⓑ 실측).
//     이제 `crops.json` 의 **`group`** 으로 고른다. 해시는 지웠다.
//   ⓘ `_of` 는 서버 정본에서 채운다(`43-i-icon.js` 의 `applyCropPayload` — `Crops.payload()` 가
//     이미 `group` 을 싣고 있었다). 여기 작물표 사본은 없다(족보 79).
//   ⓘ 심긴 것을 모르면(빈 밭 · 마을 칸) **곡물**이다 — 주곡이 기본값이고, 그건 규약이지 주사위가 아니다.
const CROP_SPR = {
  _slug: { '곡물': 'grain', '콩류': 'bean', '채소': 'veg', '양념': 'spice',
           '박과': 'gourd', '특용': 'special', '유료': 'oil', '구황': 'tuber' },
  _of: {},                       // 작물 id → group(서버가 준 한글 그대로)
  grain: [], bean: [], veg: [], spice: [], gourd: [], special: [], oil: [], tuber: [],
};
//   ★★[T101 2026-09-05] **밭 타일이 이제 세계 패스로 구워진다.** 종전엔 아이콘 패스(시선
//     `ISO_DIR` · z 압축 없음)라 나온 그림이 **정사각**이었고, 64×32 셀 다이아에 절대 안 맞았다
//     (T97 §0-ⓒ 실측 — 크기 문제가 아니라 투영 문제였다). 이제 바닥이 곧 셀 다이아다.
//   ⇒ 그리는 자리는 **앵커 JSON 이 정본**이다(`/assets/crops/crops_anchors.json`).
//     가구 스프라이트와 **같은 규약**이다(`36-r2-building.js:24`): 부르는 쪽엔 델타 계산이 0 이고
//     `drawImage(im, x - im._ox, y - im._oy)` 한 줄뿐이다. 48/64 같은 눈대중 수를 다시 적지 않는다.
//   ⓘ 앵커가 아직 안 왔으면 `cropSprite()` 가 **null** 을 준다 — 부르는 쪽은 이미 점선 빈 칸을
//     그린다(T66 "렌더 없음"). 폴백 좌표를 지어내면 그게 두 번째 정본이 된다.
// ★★[T1123 2026-11-03] **게임 그림 문** — 로비는 로비에 드는 것만 받는다(재민 11-03 Safari "첫 화면 렉" · 로비 하나에 요청 322개 · 20.8 MB · PM 잼).
//   손잡이 `T1123_LOBBY_LAZY`(central `/zones` 칸 `lobbyLazy` · `!== '0'` 켬 기본 · 되돌림 `=0` = 칸 없음 = /zones 받는 즉시 다 받는다 — 종전 꼴 · 때만 /zones 뒤).
//   게임 그림(나무 · 산 · 자연물 · 지면 · 밭 · 건물 · 다리 · 아이콘)과 그 앵커 json · `terrain.json` 이 이 문을 지난다:
//     `_gsrc(im, url)` = 문이 열렸으면 곧바로 `im.src = url` · 아니면 줄에 선다 · `_gfetch(url)` = 문이 열린 뒤 fetch.
//   문이 열리는 때(먼저 오는 하나): ⓐ /zones 에 칸이 없다(끔) · ⓑ 로비가 다 떴다(오른쪽 판 마을 카드가 그려짐 · 70-lobby `onbRefresh`) ·
//     ⓒ 시작 화면 정보를 못 받음(같은 자리 — 오른쪽 판이 비어도 문은 연다) · ⓓ 「나루터로 간다」 눌림(30-n-net).
//   켬이면 줄에 섰던 그림은 낮은 차례(`fetchPriority = 'low'`)로 건다. 그림 · 차례 · 새 수 0. 보는 법: 콘솔 `__gimg()`.
// ★★[T1131 2026-11-04] **그림 주소는 매니페스트가 정한다** — 손잡이 `T1131_WEBP`(central `/zones` 칸 `gimgMap` · `!== '0'` 켬 기본 후보 · 되돌림 `=0` = 칸 없음 = 아래 전부 종전).
//   칸이 있으면 문은 그 표(`/gimg-map.json?v=…` · immutable)를 받은 **뒤에** 열린다(표가 오기 전에 문 열 때가 오면 그 까닭을 들고 기다린다 · 표를 못 받으면 표 없이 연다 = 종전 png 주소).
//   부르는 쪽은 종전 주소(`/assets/trees/tree01.png` …)를 그대로 짓고, 문(`_gurl`)이 표에서 내는 주소로 바꾼다 —
//   png 옆 같은 화소 webp 쌍둥이(`scripts/webp_twins.py` · 잠금 자 같음) + `?v=<그 파일 내용 sha1 앞 10자>`(둘째 방문 왕복 0 · server/gimg-map.js).
//   ⇒ 확장자 · 해시를 클라가 짐작하지 않는다(산 앵커 `ext` 와 같은 뜻 · 정본 한 자리). 표에 없는 주소는 그대로 간다.
const _gimg = { open: false, q: [], w: [], why: null, at: null, lazy: null, map: null, mapSt: null, mapAt: null, pend: null };
function _gurl(u) { const m = _gimg.map; return (m && typeof m[u] === 'string') ? m[u] : u; }   // [T1131] 표에 있으면 내는 주소(webp · ?v=) · 없거나 표가 없으면 그대로
function _gsrc(im, url) { if (_gimg.open) im.src = _gurl(url); else _gimg.q.push([im, url]); }
function _gwait() { return _gimg.open ? Promise.resolve() : new Promise((r) => _gimg.w.push(r)); }
function _gfetch(url, opt) { return _gwait().then(() => fetch(_gurl(url), opt)); }
function _gimgOpen(why) {
  if (_gimg.open) return;
  if (_gimg.mapSt === 'wait') { if (_gimg.pend == null) _gimg.pend = why; return; }   // [T1131] 표를 기다린다 — 오면(또는 못 받으면) 이 까닭으로 연다
  _gimg.open = true; _gimg.why = why; _gimg.at = performance.now(); window.__gimg = _gimgReport;
  const low = _gimg.lazy === true, q = _gimg.q, w = _gimg.w;
  _gimg.q = []; _gimg.w = [];
  for (const [im, u] of q) { if (low) { try { im.fetchPriority = 'low'; } catch (e) {} } im.src = _gurl(u); }
  for (const r of w) r();
}
function _gimgMapGot(m) {   // [T1131] 표가 왔다(못 받으면 null) — 기다리던 문을 연다
  _gimg.map = (m && typeof m === 'object' && !Array.isArray(m)) ? m : null;
  _gimg.mapSt = _gimg.map ? 'ok' : 'fail'; _gimg.mapAt = performance.now();
  const p = _gimg.pend; _gimg.pend = null;
  if (p != null) _gimgOpen(p);
}
function _gimgCfg(lazy, mapUrl) {
  window.__gimg = _gimgReport; if (_gimg.lazy !== null) return; _gimg.lazy = !!lazy;
  if (typeof mapUrl === 'string' && mapUrl && typeof fetch === 'function') {   // [T1131] 칸이 있으면 표부터(문이 열리기 전에 받는다 · 그림 0)
    _gimg.mapSt = 'wait';
    fetch(mapUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null).then(_gimgMapGot);
  }
  if (!_gimg.lazy) _gimgOpen('끔(/zones 칸 없음)');
}
function _gimgReport() { return { open: _gimg.open, why: _gimg.why, at: _gimg.at == null ? null : Math.round(_gimg.at), queued: _gimg.q.length, lazy: _gimg.lazy,
  map: _gimg.mapSt, mapN: _gimg.map ? Object.keys(_gimg.map).length : 0, mapAt: _gimg.mapAt == null ? null : Math.round(_gimg.mapAt) }; }   // 훅(읽기 전용) — `_gimgCfg` 가 건다(최상위 실행문 0 · test-client-globals)

let _cropSprLoaded = 0;
(function preloadCropSprites() {
  if (typeof Image !== 'function') return;
  for (const ser of Object.keys(CROP_SPR._slug).map((k) => CROP_SPR._slug[k])) {
    for (let i = 0; i < 4; i++) {
      const im = new Image();
      im.onload = () => { _cropSprLoaded++; };
      _gsrc(im, '/assets/crops/' + ser + '_' + i + '.png');   // ★[T1123] 게임 그림 문
      CROP_SPR[ser][i] = im;
    }
  }
  if (typeof fetch !== 'function') return;
  _gfetch('/assets/crops/crops_anchors.json').then((r) => (r.ok ? r.json() : null)).then((a) => {
    if (!a) return;
    CROP_SPR._anch = a;
    for (const k in a) {                       // 키는 JSON 이 준다 — 손으로 적은 목록이 없다
      const m = /^(\w+)_(\d)$/.exec(k); if (!m) continue;
      // ★★[T205] **종별 판**(`lettuce_3` …)도 같은 표로 온다 — 종 목록을 여기 안 적는다.
      //   군 여덟 말고 다른 이름이 표에 있으면 그것이 종별 판이고, 그때 실어 온다(없으면 안 실린다).
      if (!CROP_SPR[m[1]]) {
        CROP_SPR[m[1]] = [];
        if (typeof Image === 'function') {
          const si = new Image();
          si.onload = () => { _cropSprLoaded++; };
          _gsrc(si, '/assets/crops/' + m[1] + '_' + m[2] + '.png');   // ★[T1131] 문을 지난다(문은 이미 열렸다 — 앵커 뒤 · 표대로 주소)
          CROP_SPR[m[1]][+m[2]] = si;
        }
      } else if (CROP_SPR[m[1]][+m[2]] === undefined && !CROP_SPR._slug[m[1]] && typeof Image === 'function') {
        const si = new Image();
        si.onload = () => { _cropSprLoaded++; };
        _gsrc(si, '/assets/crops/' + m[1] + '_' + m[2] + '.png');   // ★[T1131] 문을 지난다
        CROP_SPR[m[1]][+m[2]] = si;
      }
      const im = CROP_SPR[m[1]] && CROP_SPR[m[1]][+m[2]];
      if (im) { im._ox = a[k].ox; im._oy = a[k].oy; }
    }
  }).catch(() => {});
})();
function cropSprite(stage, crop) {
  const st = Math.max(0, Math.min(3, stage | 0));
  // ★★[T205] **종별 판이 있으면 종, 없으면 군**(폴백). 어느 종이 종별인지는 **표가 안다** —
  //   목록을 여기 안 적는다(굽기가 낸 앵커 JSON 에 그 키가 있으면 그림도 실려 있다).
  //   ⓘ 종별로 구운 단계는 2·3 뿐이다 — 0·1 은 종을 안 묻고, 그때는 군 판으로 떨어진다.
  const ser = (crop && CROP_SPR[crop] && CROP_SPR[crop][st]) ? crop
            : (CROP_SPR._slug[CROP_SPR._of[crop]] || 'grain');
  const im = CROP_SPR[ser] && CROP_SPR[ser][st];
  // 그림과 앵커가 **둘 다** 와야 그린다 — 하나만으로는 자리를 모른다.
  return (im && im.complete && im.naturalWidth > 0 && im._ox != null) ? im : null;
}
// §4-4 Stage 4A: 마을 시뮬 NPC 직업(p.simJob — economy-sim JOBS 12종) → 이름 옆 이모지
// ★[T66] 이모지 0 — NPC 이름 옆 직업 꼬리표를 뗐다. 직업 **이름**이 필요하면
//   서버 정본(`welcome.uiLabels.jobs` · `jobKo()`)을 부른다(클라 표 0 · T66 ⓪).
// ★[T66 2차] NPC 직업 이모지 접두 표 삭제 — 이름 앞에 붙던 그림은 없어지고 **직업 이름**은 상태창이 말한다.

  const canvas = document.getElementById('canvas');
  // ★`let` 이다 — 줌이 켜지면 월드 패스 동안만 오프스크린 컨텍스트로 갈아 끼운다(아래 zoomBegin).
  let ctx = canvas.getContext('2d');
  const _mainCtx = ctx;
  let W = canvas.width, H = canvas.height;      // ★월드 패스 중에는 **가상 뷰포트** 크기가 된다
  let W0 = W, H0 = H;                           // 실제 캔버스 크기(HUD·마우스는 이걸 쓴다)
  // ★★[T1193 2026-11-06 · ★재민 11-06 "그래픽 좀 상향시킬까"] **레티나 2배** — 손잡이 `T1193_HIDPI`(끔 기본 · 끔 = 종전 코드 경로 그대로).
  //   종전: 뒤판 = 창 크기(CSS px) — 화면 배율 2(레티나)에서는 브라우저가 이 그림을 2배로 늘려 보인다(`#canvas` image-rendering: pixelated).
  //   켬: 뒤판 = CSS 크기 × D(D = 화면 배율을 정수로 — 1 또는 2 · 상한 2 · 맥 화면은 2배 넘게 못 보인다) · 그리기 변환에 배율 한 번(본 문맥 `setTransform(D…)`) ·
  //     W0 · H0 · W · H 는 CSS px 그대로 ⇒ 그리기 코드 · HUD · 마우스 · 컬링이 한 줄도 안 바뀐다 · 보이는 범위 그대로(셀 64px) · 화면 크기는 CSS(`100vw · 100vh`)가 그대로 잡는다.
  //     ⓘ D 를 정수로 — 배율이 정수가 아니면 지면 512×256 판이 반화소에 걸려 이음새가 선다(아래 줌 머리말) · 1.5 → 2(브라우저가 줄인다) · 1.25 → 1(종전).
  //     확대(`ZOOM_STEPS`)는 켬이면 오프스크린을 안 만든다 — 본 캔버스에 배율 D·z(2 · 3 · 4 — 정수)로 바로 그린다(확대도 실제 픽셀로).
  //   켜는 길: 주소 `?T1193_HIDPI=1`(짧게 `?t1193=1` · `=0` 은 끔 강제) · 서버 env `T1193_HIDPI=1`(welcome `uiCfg.hidpi` — 주소가 이긴다).
  //   ⓘ 그림 파일(사람 시트 · 나무 · 아이콘 · 지면 결)과 구워 두는 판(산 청크 · 지면 타일 · 자연물 청크)은 1배 그대로 — 그리기 변환이 늘린다(보고 T1193 표).
  //     켬이면 산 청크 · 지면 타일 캐시 상한을 D 로 나눈다(같은 손잡이 — 본 판 · 산 흐림 겹이 D² 배로 는 몫을 덜어 낸다).
  const _t1193Q = (() => { try { const q = new URLSearchParams(location.search); const v = q.has('T1193_HIDPI') ? q.get('T1193_HIDPI') : q.get('t1193');
    return v === '1' ? true : v === '0' ? false : null; } catch (e) { return null; } })();
  let HIDPI = 1;                                // 지금 뒤판 배율(1 = 종전 · 켬이면 2)
  function _t1193Want() { if (_t1193Q != null) return _t1193Q; try { return !!(uiCfg && uiCfg.hidpi === true); } catch (e) { return false; } }   // uiCfg 는 아래(369)에서 선다 — 그 전엔 주소만
  function _t1193D() { const r = window.devicePixelRatio || 1; return Math.max(1, Math.min(2, Math.round(r))); }
  function cvW() { return HIDPI > 1 ? W0 : canvas.width; }    // ★[T1193] 본 캔버스 CSS 폭 · 높이(끔 = 종전 `canvas.width` · `canvas.height` 그대로)
  function cvH() { return HIDPI > 1 ? H0 : canvas.height; }
  // ★[T1193] 켬 — **1배 그림은 종전처럼 큰 화소로**: 본 문맥 drawImage 중 논리 크기 그대로(그린 폭 = 원본 폭 ±1%) 그리는 것은 그 한 번만 보간을 끈다.
  //   종전 줌 계약(인계 R2 ② "확대는 보간 끔(큰 화소가 계약) · 축소는 켬")을 배율 D 에 그대로 건 것 — 1배 그림이 화면에서 D 배로 커지는 것도 확대다.
  //   ⇒ 1배 시트 · 구운 판(지면 · 산 · 마을 바닥)은 종전 화면과 같은 큰 화소(마름모 바닥 판의 보간 이음새 0 — 첫 켬 판 실측 · 보고 T1193 §4) ·
  //     원본보다 작게 그리는 그림(나무 · 풀 · 바위 — 원본이 그린 크기보다 크다)과 원본보다 크게 그리는 그림(물 층 ½ 판)은 부른 쪽 보간 그대로(또렷 · 부드럽게).
  //   끔이면 이 감싸기가 없다(본 문맥 drawImage = 원형 그대로).
  const _t1193DI = CanvasRenderingContext2D.prototype.drawImage;
  let _t1193NN = 0;                             // 보간을 끄고 그린 수(누적 · `__hidpiDbg().nn`)
  function _t1193Draw(img) {
    const n = arguments.length, sw = n >= 9 ? arguments[3] : (img && (img.naturalWidth || img.width)), dw = n >= 9 ? arguments[7] : n >= 5 ? arguments[3] : sw;
    if (this.imageSmoothingEnabled && sw > 0 && Math.abs(Math.abs(dw) - sw) <= sw * 0.01) {
      _t1193NN++; this.imageSmoothingEnabled = false;
      try { return _t1193DI.apply(this, arguments); } finally { this.imageSmoothingEnabled = true; }
    }
    return _t1193DI.apply(this, arguments);
  }
  // Phase 14.19: 전체화면 — viewport 가득. resize 시 동적 재조정.
  function resizeCanvas() {
    if (_t1193Want() && _t1193D() > 1) {          // ★[T1193] 켬 — 뒤판 × D · 본 문맥 배율 D · 논리 크기(W0 · H0)는 CSS 그대로
      const D = _t1193D(), cw = window.innerWidth, ch = window.innerHeight;
      HIDPI = D;
      canvas.width = cw * D; canvas.height = ch * D;
      W0 = cw; H0 = ch; W = W0; H = H0;
      _mainCtx.setTransform(D, 0, 0, D, 0, 0);
      _mainCtx.drawImage = _t1193Draw;              //   1배 그림 = 큰 화소(위 머리말)
      return;
    }
    if (HIDPI > 1) { HIDPI = 1; delete _mainCtx.drawImage; }   // ★[T1193] 켬 → 끔(뒤판을 아래에서 새로 잡으면 문맥 배율도 1 로 · drawImage 원형으로)
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    W0 = canvas.width; H0 = canvas.height;
    W = W0; H = H0;
  }
  // ★[T1193] 손잡이 · 화면 배율이 바뀌면 뒤판을 다시 잡는다 — welcome(uiCfg) 뒤 한 번(30-n-net) · 켬인 동안 화면 배율 바뀜(창을 다른 화면으로 옮김 · 확대/축소)
  let _t1193Mq = null;
  function _t1193Apply() {
    const want = (_t1193Want() && _t1193D() > 1) ? _t1193D() : 1;
    if (want !== HIDPI) resizeCanvas();
    if (HIDPI > 1 && !_t1193Mq && typeof matchMedia === 'function') {
      try { _t1193Mq = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
        _t1193Mq.addEventListener('change', () => { _t1193Mq = null; resizeCanvas(); _t1193Apply(); }, { once: true }); } catch (e) { _t1193Mq = null; }
    }
  }
  // ★★[T1446 2026-11-22 · ★재민 11-22 밤 "아직도 핑이 심한데 왜 그러냐고.."] **화면 안 것만 훑는 색인** — 손잡이 `T1446_VIEW_INDEX`(켬 기본 · 끔 = 종전 글자).
  //   종전: 렌더 모으기(`34-m-renderloop`)가 프레임마다 존 전체 길(라이브 456,479칸 — 칸마다 글자 키를 쪼갰다)과 건물(5,806)을 다 돌고 화면 밖을 버렸다.
  //   켬: 길 · 건물 목록이 바뀔 때(welcome · road_cells · `__roadFeed` · buildings_* · building_*) 상자(32칸 = 1,024px) 색인을 **같이** 고치고,
  //     프레임은 화면 상자에 걸친 상자만 돈다(화면 상자 ±1,500px = 94칸 ⇒ 상자 4×4 남짓).
  //     ⓐ 목록은 그대로 Map 이다(Map 을 이은 갈래 — `get` · `has` · `size` · 순회를 쓰는 다른 자리 무변) · 칸 키는 넣을 때 한 번만 쪼갠다(프레임 글자 쪼개기 0).
  //     ⓑ 그리는 집합 · 차례 · 값이 종전과 같다 — 상자에서 꺼낸 것도 종전 고리 몸통(같은 컬링 식)을 그대로 지나고, 넣은 차례(`seq` = Map 순회 차례 —
  //        있던 키를 다시 넣으면 자리 그대로 · 지웠다 다시 넣으면 맨 뒤)로 줄 세워 민다 ⇒ z 가 같은 것끼리의 그리는 차례까지 같다.
  //     ⓒ 색인이 못 담는 값(정수 아닌 칸 · 등급 1~7 밖 · ±16,384칸 밖 · 색인과 목록이 어긋남)이 한 번이라도 오면 그 목록은 `_bad` —
  //        비울(clear · welcome) 때까지 종전 고리로 돈다(같음이 먼저). 건물 자리가 수가 아니거나 범위 밖이면 그 건물만 늘 꺼내는 상자(`_t1446Odd`)에 둔다.
  //   켜는 길: 주소 `?T1446_VIEW_INDEX=0`(짧게 `?t1446=0`) = 끔(목록이 맨 Map — 종전 그대로) · 없거나 `=1` = 켬.
  //     같은 판 대조는 시험 손잡이 `__t1446.set(false|true)`(99-main 이 건다) — 색인은 그대로 고치고 그리는 길만 바꾼다(끔으로 띄운 판은 다시 접속해야 색인이 선다).
  const _t1446Q = (() => { try { const q = new URLSearchParams(location.search); const v = q.has('T1446_VIEW_INDEX') ? q.get('T1446_VIEW_INDEX') : q.get('t1446');
    return v === '0' ? false : v === '1' ? true : null; } catch (e) { return null; } })();
  let T1446_ON = _t1446Q !== false;
  const T1446_BOX = 32;                             // 상자 한 변(칸) = 1,024px
  //   건물 여유(px) — 건물 고리가 화면 상자(VIEW_RADIUS) 밖 건물로 하는 일의 가장 먼 자리(큰집 지붕 캐리어 +300 · 곳간 · 움집 지붕 +200 ·
  //   마당 소품 +144 · 계단 +64 · 벽 +32 · 실내 NPC 가림 = 화면 안 NPC 를 품은 발자국 8칸 +256)보다 넉넉히.
  const T1446_BPAD = 400;
  const _t1446Odd = -1;                             // 늘 꺼내는 건물 상자(자리가 수가 아니거나 범위 밖)
  function _t1446Bk(bx, by) { return (bx + 512) * 1024 + (by + 512); }   // 상자 열쇠(작은 정수) — bx · by ∈ [−512, 511](존 로컬 ±16,384칸 · 가장 큰 존이 4,063칸)
  function _t1446Ok(v) { return v > -16384 && v < 16384 && v === Math.floor(v); }   // 칸이 색인 범위 안 정수인가
  // 길 — 키 'cx,cy'(존 로컬 칸 — 클라가 수 둘로 짓는다) → 등급(1 · 2). 상자마다 두 배열 { k: 상자 안 자리 (cx&31)·32 + (cy&31) · s: seq·8 + 등급 } — 넣은 차례(seq 차례).
  class _T1446CellMap extends Map {
    constructor() { super(); this._ix = new Map(); this._seq = 0; this._bad = false; }
    set(k, v) {
      if (!this._bad) {
        const ci = k.indexOf(','), cx = +k.slice(0, ci), cy = +k.slice(ci + 1);
        if (ci < 0 || !_t1446Ok(cx) || !_t1446Ok(cy) || !(v >= 1 && v <= 7 && v === Math.floor(v))) this._bad = true;
        else {
          const bk = _t1446Bk(Math.floor(cx / T1446_BOX), Math.floor(cy / T1446_BOX)), ik = (cx & 31) * 32 + (cy & 31);
          let B = this._ix.get(bk);
          if (!B) this._ix.set(bk, (B = { k: [], s: [], m: new Uint8Array(1024) }));
          if (super.has(k)) { const i = B.k.indexOf(ik); if (i < 0) this._bad = true; else B.s[i] = B.s[i] - (B.s[i] % 8) + v; }   // 있던 칸 — 자리(seq) 그대로 · 등급만
          else { B.k.push(ik); B.s.push(++this._seq * 8 + v); B.m[ik] = 1; }
        }
      }
      return super.set(k, v);
    }
    delete(k) {
      if (!this._bad && super.has(k)) {
        const ci = k.indexOf(','), cx = +k.slice(0, ci), cy = +k.slice(ci + 1);
        const bk = _t1446Bk(Math.floor(cx / T1446_BOX), Math.floor(cy / T1446_BOX)), B = this._ix.get(bk);
        const i = B ? B.k.indexOf((cx & 31) * 32 + (cy & 31)) : -1;
        if (i >= 0) B.m[B.k[i]] = 0;   // ★[T1453] 자리표 — 지운 칸(아래 종전 줄 그대로 — T1446 하네스 미끼 ② 자리)
        if (i < 0) this._bad = true;
        else { B.k.splice(i, 1); B.s.splice(i, 1); if (!B.k.length) this._ix.delete(bk); }
      }
      return super.delete(k);
    }
    clear() { this._ix.clear(); this._bad = false; return super.clear(); }
    //   ★[T1529] 칸 상자 [cx0, cx0 + n) × [cy0, cy0 + n) 의 길을 다 버린다(서버 `road_drop` — 서버 청크 = 32칸 = 이 상자 하나) · 버린 칸을 out 에 [cx, cy, 0, …](지면 타일 무효화)
    //     상자와 꼭 맞으면 그 상자 칸 목록으로 한 번에(칸마다 자리 찾기 0) · 아니면 칸마다 종전 `delete`(색인 같이 고침)
    _dropBox(cx0, cy0, n, out) {
      if (!this._bad && n === T1446_BOX && _t1446Ok(cx0) && _t1446Ok(cy0) && cx0 % T1446_BOX === 0 && cy0 % T1446_BOX === 0) {
        const bk = _t1446Bk(cx0 / T1446_BOX, cy0 / T1446_BOX), B = this._ix.get(bk);
        if (!B) return out;
        for (const ik of B.k) { const cx = cx0 + (ik >> 5), cy = cy0 + (ik & 31); super.delete(cx + ',' + cy); out.push(cx, cy, 0); }
        this._ix.delete(bk);
        return out;
      }
      for (let cy = cy0; cy < cy0 + n; cy++) for (let cx = cx0; cx < cx0 + n; cx++) { const k = cx + ',' + cy; if (super.has(k)) { this.delete(k); out.push(cx, cy, 0); } }
      return out;
    }
    //   ★[T1453] 칸 (cx, cy) 에 길이 있나 — 상자 하나 · 자리표(`m` — 상자 안 1,024칸 · 넣고 지울 때 같이 고친다) 한 칸(글자 0)
    _has(cx, cy) {
      if (!(cx > -16384 && cx < 16384 && cy > -16384 && cy < 16384)) return false;
      const B = this._ix.get(_t1446Bk(Math.floor(cx / T1446_BOX), Math.floor(cy / T1446_BOX)));
      return !!B && B.m[(cx & 31) * 32 + (cy & 31)] === 1;
    }
    //   welcome 한 번에 — flat [cx, cy, lv, …] 를 종전 고리와 **같은 키 · 같은 차례**로 넣고 색인은 수로 바로 세운다(키를 다시 쪼개지 않는다).
    //   같은 칸이 두 번 온 판(Map 은 첫 자리 · 끝 값)은 다 넣은 뒤 Map 차례로 색인을 다시 세운다(`_rebuild` — 서버는 칸마다 한 번 보낸다).
    _load(flat) {
      if (this.size || this._bad) { for (let i = 0; i < flat.length; i += 3) this.set(flat[i] + ',' + flat[i + 1], flat[i + 2]); return this; }
      let n = 0;
      for (let i = 0; i < flat.length; i += 3) {
        const cx = flat[i], cy = flat[i + 1], v = flat[i + 2];
        super.set(cx + ',' + cy, v);
        if (this._bad) continue;
        if (!(_t1446Ok(cx) && _t1446Ok(cy) && v >= 1 && v <= 7 && v === Math.floor(v))) { this._bad = true; continue; }
        const bk = _t1446Bk(Math.floor(cx / T1446_BOX), Math.floor(cy / T1446_BOX));
        let B = this._ix.get(bk);
        if (!B) this._ix.set(bk, (B = { k: [], s: [], m: new Uint8Array(1024) }));
        const ik = (cx & 31) * 32 + (cy & 31); B.k.push(ik); B.s.push(++this._seq * 8 + v); B.m[ik] = 1; n++;
      }
      if (!this._bad && n !== this.size) this._rebuild();
      return this;
    }
    _rebuild() {
      this._ix.clear(); this._bad = false;
      for (const [k, v] of super.entries()) {
        const ci = k.indexOf(','), cx = +k.slice(0, ci), cy = +k.slice(ci + 1);
        if (ci < 0 || !_t1446Ok(cx) || !_t1446Ok(cy) || !(v >= 1 && v <= 7 && v === Math.floor(v))) { this._bad = true; return; }
        const bk = _t1446Bk(Math.floor(cx / T1446_BOX), Math.floor(cy / T1446_BOX));
        let B = this._ix.get(bk);
        if (!B) this._ix.set(bk, (B = { k: [], s: [], m: new Uint8Array(1024) }));
        const ik = (cx & 31) * 32 + (cy & 31); B.k.push(ik); B.s.push(++this._seq * 8 + v); B.m[ik] = 1;
      }
    }
  }
  // 건물 — 키 id → 건물(자리 b.x · b.y = 존 로컬 px). 상자마다 세 배열 { s: seq · b: 건물 · id }(seq 차례) · `_at`(id → 상자 열쇠).
  //   ★[T1453] 막음 칸 셈표 `_cc` — **종전 Set 과 같은 식**으로 월드 칸을 센다: 건물마다 floor((ox + b.x)/32) ± 1 × floor((oy + b.y)/32) ± 1 아홉 칸 → 그 칸을 덮는 건물 수.
  //     ox · oy(존 원점)는 목록이 모르므로 처음 물을 때 받아 통째로 한 번 세우고(`_ccBuild` — 존마다 한 번) 그 뒤로는 넣고 지울 때 아홉 칸씩 고친다.
  //     `_cell` = id → 가운데 칸 [bx, by] · 칸이 수가 아니면(종전 Set 도 'NaN' 열쇠라 수인 칸은 안 막았다) 안 센다 · 건물이 객체가 아니거나 범위 밖이면 `_ccBad`(종전 Set 길).
  function _t1453Ck(cx, cy) { return (cx + 16384) * 32768 + (cy + 16384); }   // 칸 열쇠(작은 정수) — |cx| · |cy| < 16,384
  class _T1446BldMap extends Map {
    constructor() { super(); this._ix = new Map(); this._at = new Map(); this._seq = 0; this._bad = false; this._cc = null; this._cell = null; this._ccOx = 0; this._ccOy = 0; this._ccBad = false; }
    _ccBuild(ox, oy) {
      this._cc = new Map(); this._cell = new Map(); this._ccOx = ox; this._ccOy = oy; this._ccBad = false;
      for (const [id, b] of super.entries()) this._ccAdd(id, b);
    }
    _ccBump(bx, by, d) {
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const k = _t1453Ck(bx + i, by + j), n = (this._cc.get(k) || 0) + d;
        if (n > 0) this._cc.set(k, n); else this._cc.delete(k);
      }
    }
    _ccAdd(id, b) {
      if (!this._cc) return;
      this._ccDel(id);
      if (b == null) { this._ccBad = true; return; }
      const bx = Math.floor((this._ccOx + b.x) / 32), by = Math.floor((this._ccOy + b.y) / 32);   // 종전 `_natBlocked` 와 같은 식
      if (!Number.isFinite(bx) || !Number.isFinite(by)) return;
      if (!(bx > -16380 && bx < 16380 && by > -16380 && by < 16380)) { this._ccBad = true; return; }
      this._cell.set(id, [bx, by]); this._ccBump(bx, by, 1);
    }
    _ccDel(id) {
      if (!this._cc) return;
      const o = this._cell.get(id);
      if (o) { this._cell.delete(id); this._ccBump(o[0], o[1], -1); }
    }
    //   월드 칸 (acx, acy) 가 어느 건물의 3×3 안인가(종전 Set 의 건물 몫과 같은 답 · 칸 하나)
    _near(acx, acy) { return acx > -16384 && acx < 16384 && acy > -16384 && acy < 16384 && this._cc.has(_t1453Ck(acx, acy)); }
    set(id, b) {
      this._ccAdd(id, b);
      if (!this._bad) {
        const P = T1446_BOX * 32, bx = Math.floor((b ? b.x : NaN) / P), by = Math.floor((b ? b.y : NaN) / P);
        const bk = (bx >= -512 && bx < 512 && by >= -512 && by < 512) ? _t1446Bk(bx, by) : _t1446Odd;
        const ok = this._at.get(id);
        if (ok === undefined) {
          if (super.has(id)) this._bad = true;
          else { let B = this._ix.get(bk); if (!B) this._ix.set(bk, (B = { s: [], b: [], id: [] })); B.s.push(++this._seq); B.b.push(b); B.id.push(id); this._at.set(id, bk); }
        } else {
          const O = this._ix.get(ok), i = O ? O.id.indexOf(id) : -1;
          if (i < 0) this._bad = true;
          else if (ok === bk) O.b[i] = b;                // 같은 상자 — 그 자리 그대로(종전 Map 도 있던 키는 자리 그대로)
          else {                                         // 다른 상자로 — seq 그대로, 새 상자 안 seq 차례 자리에
            const sq = O.s[i]; O.s.splice(i, 1); O.b.splice(i, 1); O.id.splice(i, 1); if (!O.s.length) this._ix.delete(ok);
            let B = this._ix.get(bk); if (!B) this._ix.set(bk, (B = { s: [], b: [], id: [] }));
            let j = B.s.length; while (j > 0 && B.s[j - 1] > sq) j--;
            B.s.splice(j, 0, sq); B.b.splice(j, 0, b); B.id.splice(j, 0, id); this._at.set(id, bk);
          }
        }
      }
      return super.set(id, b);
    }
    delete(id) {
      this._ccDel(id);
      if (!this._bad) {
        const ok = this._at.get(id);
        if (ok !== undefined) {
          const O = this._ix.get(ok), i = O ? O.id.indexOf(id) : -1;
          if (i < 0) this._bad = true;
          else { O.s.splice(i, 1); O.b.splice(i, 1); O.id.splice(i, 1); if (!O.s.length) this._ix.delete(ok); this._at.delete(id); }
        } else if (super.has(id)) this._bad = true;
      }
      return super.delete(id);
    }
    clear() { this._ix.clear(); this._at.clear(); this._bad = false; this._cc = null; this._cell = null; this._ccBad = false; return super.clear(); }
  }
  function _t1446NewRoads() { return T1446_ON ? new _T1446CellMap() : new Map(); }
  function _t1446NewBlds() { return T1446_ON ? new _T1446BldMap() : new Map(); }
  //   그리는 길이 색인을 쓰나 — 켬이고 색인 갈래이고 어긋남이 없을 때만(아니면 종전 고리)
  function _t1446Use(m) { return T1446_ON && !!m && !!m._ix && !m._bad; }
  // ★★[T1453 2026-11-23 · ★재민 11-22 "핑이 너무 심한데..?" · 판정 68] **자연물 막음을 칸으로 묻는다** — 손잡이 `T1453_NAT_QUERY`(켬 기본 · 끔 = 종전 글자).
  //   종전 `_natBlocked`(11-r1-mountain): 길 · 건물 수 서명이 바뀔 때마다 존 전체 길(라이브 456,479칸) + 건물 3×3 을 글자 Set 으로 통째로 다시 굽고
  //   (WebKit 248 ms · Chromium 166 ms 한 판 — T1446 §5), 소품 하나 물을 때마다 서명 글자를 새로 지었다.
  //   켬: 그 Set 대신 T1446 색인에 그 칸을 묻는다 — 길 = 상자 자리표 한 칸(`_has`) · 건물 3×3 = 칸 셈표 아홉 칸(`_near`). 다시 굽기 0 · 서명 0.
  //     ⓐ 같은 뜻 — 종전 Set 열쇠는 길 = (round(ox/32) + 칸) · 건물 = floor((ox + b.x)/32) ± 1 이다. 같은 식을 그대로 쓴다(길은 거꾸로 빼고 · 건물은 같은 식으로 센다).
  //        색인 없는 목록(T1446 끔) · 어긋남(`_bad`) · 칸 범위 밖 · 자리가 수가 아닌 물음은 null — 부른 쪽이 종전 Set 길로 간다(같음이 먼저).
  //     ⓑ 종전 Set 은 수 서명이 안 바뀌면(같은 수만큼 생기고 사라진 판) 옛 길을 그대로 썼다 — 켬은 늘 지금 길을 본다(그 판만 다르다 · 보고 T1453).
  //   주소 `?T1453_NAT_QUERY=0`(짧게 `?t1453n=0`) = 끔 · 시험 손잡이 `__t1453.setNat(false|true)`(99-main).
  const _t1453Q = (() => { try { const q = new URLSearchParams(location.search); const v = q.has('T1453_NAT_QUERY') ? q.get('T1453_NAT_QUERY') : q.get('t1453n');
    return v === '0' ? false : v === '1' ? true : null; } catch (e) { return null; } })();
  let T1453_NAT_ON = _t1453Q !== false;
  let _t1453NatN = 0;                               // 물은 칸 수(누적 · `__t1453.stat()`)
  function _t1453NatCells(ax, ay) {   // true = 길 칸이거나 건물 3×3 안 · false = 아님 · null = 못 묻는다(종전 Set 길)
    const acx = Math.floor(ax / 32), acy = Math.floor(ay / 32);
    if (!Number.isFinite(acx) || !Number.isFinite(acy)) return null;
    let hit = false;
    for (const c of conns.values()) {
      if (!c.meta) continue;
      const ox = c.meta.worldOffsetX, oy = c.meta.worldOffsetY || 0;
      if (!Number.isFinite(ox) || !Number.isFinite(oy)) return null;
      const R = c.roads, B = c.buildings;
      if (R && R.size && !(R._ix && !R._bad)) return null;
      if (B && B.size) {
        if (!B._ix) return null;
        if (!B._cc || B._ccOx !== ox || B._ccOy !== oy) B._ccBuild(ox, oy);   // 존마다 처음 한 번(건물 수 × 아홉)
        if (B._ccBad) return null;
      }
      if (hit) continue;
      //   길 — 종전 열쇠 (round(ox/32) + cx) 를 거꾸로: 로컬 칸 = 월드 칸 − round(ox/32)
      if (R && R.size && R._has(acx - Math.round(ox / 32), acy - Math.round(oy / 32))) hit = true;
      else if (B && B.size && B._near(acx, acy)) hit = true;
    }
    _t1453NatN++;
    return hit;
  }
  // 화면 상자 안 길 — 칸 가운데(ax = ox + cx·32 + 16)가 화면 상자 안인 칸(**종전 컬링 식 그대로**: `Math.abs(ax − wcx) > R` 면 버린다)을
  //   **넣은 차례**로 `_t1446RQ` 에 담는다. 훑는 상자는 화면 상자 ± 1px(부동소수 여유)에 걸친 것만 · 넘치면 null(부른 쪽이 종전 고리).
  const _t1446RQ = { n: 0, cx: new Int32Array(1 << 14), cy: new Int32Array(1 << 14), lv: new Int8Array(1 << 14), sk: new Float64Array(1 << 14) };
  function _t1446Cells(m, ox, oy, wcx, wcy, R) {
    const Q = _t1446RQ, P = T1446_BOX * 32, CAP = 1 << 14;
    const bx0 = Math.max(-512, Math.floor((wcx - R - ox - 17) / P)), bx1 = Math.min(511, Math.floor((wcx + R - ox - 15) / P));
    const by0 = Math.max(-512, Math.floor((wcy - R - oy - 17) / P)), by1 = Math.min(511, Math.floor((wcy + R - oy - 15) / P));
    let n = 0;
    for (let bx = bx0; bx <= bx1; bx++) {
      const cx0 = bx * T1446_BOX;
      for (let by = by0; by <= by1; by++) {
        const B = m._ix.get(_t1446Bk(bx, by)); if (!B) continue;
        const cy0 = by * T1446_BOX, K = B.k, S = B.s;
        for (let i = 0; i < K.length; i++) {
          const cx = cx0 + (K[i] >> 5), cy = cy0 + (K[i] & 31);
          const ax = ox + cx * 32 + 16, ay = oy + cy * 32 + 16;
          if (Math.abs(ax - wcx) > R || Math.abs(ay - wcy) > R) continue;
          if (n >= CAP) return null;
          const sv = S[i], lv = sv % 8;
          Q.cx[n] = cx; Q.cy[n] = cy; Q.lv[n] = lv; Q.sk[n] = ((sv - lv) / 8) * CAP + n; n++;
        }
      }
    }
    Q.sk.subarray(0, n).sort();
    Q.n = n; return Q;
  }
  // 화면 상자 안 건물 — 자리(ox + b.x, oy + b.y)가 [x0, x1] × [y0, y1](여유 `T1446_BPAD` 는 부른 쪽이 넣는다)에 든 건물 + 늘 꺼내는 상자를 **넣은 차례**로
  //   (종전 고리 몸통이 그대로 컬링 · 움집 렉트 · 실내 NPC 가림을 한다 · 넘치면 null = 종전 고리).
  const _t1446BS = new Float64Array(1 << 16), _t1446BC = [], _t1446BQ = [];
  function _t1446Blds(m, ox, oy, x0, x1, y0, y1) {
    const P = T1446_BOX * 32, CAP = 1 << 16, C = _t1446BC; C.length = 0;
    const bx0 = Math.max(-512, Math.floor((x0 - ox) / P)), bx1 = Math.min(511, Math.floor((x1 - ox) / P));
    const by0 = Math.max(-512, Math.floor((y0 - oy) / P)), by1 = Math.min(511, Math.floor((y1 - oy) / P));
    let n = 0;
    for (let bx = bx0; bx <= bx1; bx++) for (let by = by0; by <= by1; by++) {
      const B = m._ix.get(_t1446Bk(bx, by)); if (!B) continue;
      for (let i = 0; i < B.s.length; i++) {
        const b = B.b[i], ax = ox + b.x, ay = oy + b.y;
        if (ax < x0 || ax > x1 || ay < y0 || ay > y1) continue;
        if (n >= CAP) return null;
        _t1446BS[n] = B.s[i] * CAP + n; C.push(b); n++;
      }
    }
    const O = m._ix.get(_t1446Odd);
    if (O) for (let i = 0; i < O.s.length; i++) { if (n >= CAP) return null; _t1446BS[n] = O.s[i] * CAP + n; C.push(O.b[i]); n++; }
    const S = _t1446BS.subarray(0, n); S.sort();
    const out = _t1446BQ; out.length = n;
    for (let i = 0; i < n; i++) out[i] = C[S[i] % CAP];
    C.length = 0;
    return out;
  }
  // 시험 손잡이 몫(99-main 의 `__t1446` 가 부른다) — 다음 프레임의 정렬된 목록 서명(`cap`) · 목록 · 색인 크기(`stat`)
  let _t1446CapReq = 0, _t1446CapOut = null;
  function _t1446Sig(list) {
    const out = [];
    for (const it of list) out.push(it.kind + '|' + it.wx + '|' + it.wy + '|' + it.z + '|' + (it.lv === undefined ? '' : it.lv) + '|' + (it.b ? it.b.id : '')
      + '|' + (it.key === undefined ? '' : it.key) + '|' + (it.cellN === undefined ? '' : it.cellN) + '|' + (it.pid === undefined ? '' : it.pid));
    return out;
  }
  function _t1446Stat() {
    const out = [];
    for (const [zid, c] of conns) {
      const R = c.roads, B = c.buildings;
      let rMax = 0, bMax = 0;
      if (R && R._ix) for (const x of R._ix.values()) if (x.k.length > rMax) rMax = x.k.length;
      if (B && B._ix) for (const x of B._ix.values()) if (x.s.length > bMax) bMax = x.s.length;
      out.push({ zone: zid, ox: c.meta ? c.meta.worldOffsetX : null, oy: c.meta ? (c.meta.worldOffsetY || 0) : null,
        roads: R ? R.size : 0, roadIx: !!(R && R._ix), roadBad: !!(R && R._bad), roadBoxes: R && R._ix ? R._ix.size : 0, roadBoxMax: rMax,
        blds: B ? B.size : 0, bldIx: !!(B && B._ix), bldBad: !!(B && B._bad), bldBoxes: B && B._ix ? B._ix.size : 0, bldBoxMax: bMax,
        bldOdd: B && B._ix && B._ix.get(_t1446Odd) ? B._ix.get(_t1446Odd).s.length : 0 });
    }
    return { on: T1446_ON, q: _t1446Q, conns: out };
  }
  //   색인이 목록을 그대로 비추나 — 길: 칸 · 등급 · 차례(seq 차례 = Map 차례) · 건물: id · 같은 건물 · 상자 · 차례(하네스 `__t1446.check()`)
  function _t1446Check() {
    const out = [];
    for (const [zid, c] of conns) {
      const R = c.roads, B = c.buildings;
      if (R && R._ix && !R._bad) {
        const all = [];
        for (const [bk, X] of R._ix) { const bx = Math.floor(bk / 1024) - 512, by = (bk % 1024) - 512;
          for (let i = 0; i < X.k.length; i++) all.push([(X.s[i] - X.s[i] % 8) / 8, bx * 32 + (X.k[i] >> 5), by * 32 + (X.k[i] & 31), X.s[i] % 8]); }
        all.sort((a, b) => a[0] - b[0]);
        let i = 0, why = all.length !== R.size ? `수 ${all.length} ≠ ${R.size}` : '';
        if (!why) for (const [k, v] of R) { const e = all[i++]; if (k !== e[1] + ',' + e[2] || v !== e[3]) { why = `${i - 1}번째 ${k}=${v} ≠ ${e[1]},${e[2]}=${e[3]}`; break; } }
        out.push({ zone: zid, list: 'roads', n: R.size, ok: !why, why });
      }
      if (B && B._ix && !B._bad) {
        const all = [];
        for (const [bk, X] of B._ix) for (let i = 0; i < X.s.length; i++) all.push([X.s[i], X.id[i], X.b[i], bk]);
        all.sort((a, b) => a[0] - b[0]);
        let i = 0, why = all.length !== B.size ? `수 ${all.length} ≠ ${B.size}` : '';
        if (!why) for (const [id, b] of B) {
          const e = all[i++], bx = Math.floor(b.x / 1024), by = Math.floor(b.y / 1024);
          const bk = (bx >= -512 && bx < 512 && by >= -512 && by < 512) ? _t1446Bk(bx, by) : _t1446Odd;
          if (id !== e[1] || b !== e[2] || bk !== e[3]) { why = `${i - 1}번째 ${id} ≠ ${e[1]}`; break; }
        }
        out.push({ zone: zid, list: 'buildings', n: B.size, ok: !why, why });
      }
    }
    return out;
  }
  function _hidpiDbg() {   // ★[T1193] 시험 손잡이 `window.__hidpiDbg()`(99-main 이 건다) — 손잡이 · 화면 배율 · 뒤판 · CSS 크기 · 뒤판 넓이
    return { on: HIDPI > 1, d: HIDPI, want: _t1193Want(), q: _t1193Q, dpr: window.devicePixelRatio, back: [canvas.width, canvas.height], css: [W0, H0],
             mpx: +((canvas.width * canvas.height) / 1e6).toFixed(2), nn: _t1193NN };
  }

  // ═══════════════ 줌 [재민 확정 2026-08-31 · 갈래 A "큰 화소"] ═══════════════
  //   ★계약: **ZOOM === 1 이면 종전과 코드 경로가 같다.** 오프스크린을 만들지도 않는다.
  //     (`__zoomDbg().off === null` 로 하네스가 그걸 센다 — 회귀 위험 0 을 말이 아니라 수치로.)
  //   ★방식: 세계를 **1:1 로 오프스크린에 그린 뒤 화면 전체를 통째로 늘리거나 줄인다.**
  //     - 확대(z>1): 오프스크린이 화면보다 **작다**(W0/z). 늘리면 화소가 정직하게 커진다.
  //       보간을 끈다 — 이게 좀보이드의 `IsoSprite > ForceNearestMagFilter` 와 같은 선택이다.
  //     - 축소(z<1): 오프스크린이 화면보다 **크다**(W0/z). 줄이며 보간을 켠다(계단 방지).
  //   ★왜 `ctx.setTransform(z,...)` 이 아닌가: 그 방식은 타일을 배율 좌표에 그려서 정수가 아닌
  //     배율에서 **반화소 이음새**가 생긴다(지형이 512×256 패턴 블릿이라 특히). 통째 확대는
  //     이음새가 원리적으로 안 생긴다. 대신 자연물이 가진 3~9배 해상도 여유는 못 쓴다 —
  //     그건 "확대하면 더 선명" 을 택할 때의 값이고, 재민은 "큰 화소" 를 택했다.
  //   ★그리기 코드 95군데의 W/H 를 한 줄도 안 건드린다 — W/H 자체를 가상 크기로 바꾸므로
  //     컬링·중심 계산이 저절로 맞는다.
  //   ★[재민 확정 2026-08-31 · 2차] **축소를 뺐다.** 세계 화소가 1/z² 로 늘어 0.5배가 4배 그리기이고
  //     (실측 1배 260ms → 0.5배 943ms, ×3.6) 이름표 글자도 같이 줄어 안 읽혔다.
  //     확대만 남기면 오프스크린이 늘 화면보다 **작아** 확대가 1배보다 오히려 싸다(실측 70ms).
  //     되돌리려면 이 표에 0.75·0.5 를 넣기만 하면 된다 — 아래 코드는 배율이 1 미만이어도 맞다.
  const ZOOM_STEPS = [1, 1.5, 2];
  const ZOOM_KEY = 'durango_zoom';
  let ZOOM = 1;
  try { const _z = parseFloat(localStorage.getItem(ZOOM_KEY)); if (ZOOM_STEPS.includes(_z)) ZOOM = _z; } catch (_) {}
  let _zoomCv = null, _zoomCtx = null;

  function zoomBegin() {
    if (HIDPI > 1) {                                    // ★[T1193] 켬 — 오프스크린 없이 본 캔버스에 배율 D·z(정수 — 2 · 3 · 4)로 바로(확대도 실제 픽셀)
      ctx = _mainCtx; W = W0 / ZOOM; H = H0 / ZOOM;    //   가상 뷰포트 = 화면 ÷ z(마우스 투영 `(px − W0/2)/ZOOM` 과 같은 가운데)
      _mainCtx.setTransform(HIDPI * ZOOM, 0, 0, HIDPI * ZOOM, 0, 0);
      return false;
    }
    if (ZOOM === 1) return false;                       // ★종전 경로 그대로
    const vw = Math.max(1, Math.ceil(W0 / ZOOM)), vh = Math.max(1, Math.ceil(H0 / ZOOM));
    if (!_zoomCv) { _zoomCv = document.createElement('canvas'); _zoomCtx = _zoomCv.getContext('2d'); }
    if (_zoomCv.width !== vw || _zoomCv.height !== vh) { _zoomCv.width = vw; _zoomCv.height = vh; }
    _zoomCtx.setTransform(1, 0, 0, 1, 0, 0);
    _zoomCtx.globalAlpha = 1; _zoomCtx.globalCompositeOperation = 'source-over';
    _zoomCtx.clearRect(0, 0, vw, vh);
    ctx = _zoomCtx; W = vw; H = vh;
    return true;
  }

  function zoomEnd(on) {
    if (HIDPI > 1) { _mainCtx.setTransform(HIDPI, 0, 0, HIDPI, 0, 0); W = W0; H = H0; return; }   // ★[T1193] 켬 — 월드 패스 끝 · 본 문맥 배율 D 로
    if (!on) return;
    ctx = _mainCtx; W = W0; H = H0;
    const prev = ctx.imageSmoothingEnabled;
    // 확대는 보간 끔(큰 화소가 계약) · 축소는 켬. 지금 표엔 1 미만이 없어 늘 꺼지지만,
    // 조건을 남겨 둔다 — 표에 축소를 되돌리면 이 줄이 저절로 맞는다(하드코딩 false 는 그때 틀린다).
    ctx.imageSmoothingEnabled = (ZOOM < 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(_zoomCv, 0, 0, _zoomCv.width, _zoomCv.height, 0, 0, W0, H0);
    ctx.imageSmoothingEnabled = prev;
  }

  function setZoom(z) {
    const i = ZOOM_STEPS.indexOf(z);
    if (i < 0) return false;
    if (z === ZOOM) return false;
    ZOOM = z;
    try { localStorage.setItem(ZOOM_KEY, String(z)); } catch (_) {}
    if (ZOOM === 1 && _zoomCv) { _zoomCv = null; _zoomCtx = null; }   // 계약: z=1 이면 오프스크린이 없다
    return true;
  }
  function stepZoom(dir) {                              // dir +1 = 확대, -1 = 축소
    const i = ZOOM_STEPS.indexOf(ZOOM);
    return setZoom(ZOOM_STEPS[Math.max(0, Math.min(ZOOM_STEPS.length - 1, i + dir))]);
  }
  window.__zoomDbg = () => ({ zoom: ZOOM, steps: ZOOM_STEPS.slice(), off: _zoomCv ? [_zoomCv.width, _zoomCv.height] : null,
                              screen: [W0, H0] });
  window.__setZoom = (z) => stepZoom(0) || setZoom(z);
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // === 아이소메트릭 투영 (2:1 다이아몬드) — 2.5D ===
  // worldX,worldY (픽셀) → 화면상 iso 픽셀. z(높이)는 화면 y에서 빼서 위로 올림.
  // (1,0,0) → (1, 0.5), (0,1,0) → (-1, 0.5), (0,0,1) → (0, -1) 형태.
  // 모든 호출자는 z=0 기본 — Phase 13.2에서 건물/계단에 z>0 도입.
  const FLOOR_HEIGHT = 64; // 14.49-e2: 32 → 64 (한 층 2배)
  // === 화면(canvas px) → 월드 절대 좌표 ==========================================
  //   ★렌더가 실제로 쓴 **카메라 iso 원점**(`_lastCamIso`)을 쓴다. 종전엔 `myAbsPredicted` 로 따로
  //   투영해서 보간 한 스텝만큼(수 px) 어긋나 있었고, 조준 시야 밀기가 들어오면 그 어긋남이
  //   오프셋(최대 180px)만큼 커진다 — 커서가 가리키는 곳과 실제 조준선이 갈린다.
  //   ★[T813 2026-10-19] `camAt` — 부른 쪽이 붙잡아 둔 원점(우클릭을 **누른 순간**의 `_lastCamIso` · 46-h-verbs 손잡이 `T813_RMB_PRESS`).
  //     안 주면(`undefined`·`null`) 종전 그대로 직전 프레임 원점이다 — 다른 부르는 자리는 한 글자도 안 바뀐다.
  function screenToWorldAbs(px, py, camAt) {
    const cam = camAt || _lastCamIso || w2i(myAbsPredicted.x, myAbsPredicted.y);
    // ★줌: 실제 화면에서 중심으로부터의 거리를 배율로 나눠 **가상 공간**으로 옮긴다.
    //   ZOOM=1 이면 아래 두 줄은 종전 식과 대수적으로 완전히 같다(층 항은 월드 양이라 나누지 않는다).
    const ix = (px - W0 / 2) / ZOOM + cam.x;
    const iy = (py - H0 / 2) / ZOOM + (myFloor || 0) * FLOOR_HEIGHT + cam.y;
    return { wx: ix * 0.5 + iy, wy: iy - ix * 0.5 };
  }
  // ★역방향(월드 → 실제 화면 px) — 하네스가 왕복을 재려면 이게 있어야 한다(족보: 계약은 양쪽으로 센다).
  function worldAbsToScreen(wx, wy) {
    const cam = _lastCamIso || w2i(myAbsPredicted.x, myAbsPredicted.y);
    const iso = w2i(wx, wy);
    return { px: (iso.x - cam.x) * ZOOM + W0 / 2,
             py: (iso.y - (myFloor || 0) * FLOOR_HEIGHT - cam.y) * ZOOM + H0 / 2 };
  }
  window.__s2w = (px, py) => screenToWorldAbs(px, py);
  window.__w2s = (wx, wy) => worldAbsToScreen(wx, wy);
  function w2i(wx, wy, wz = 0) {
    return { x: (wx - wy), y: (wx + wy) * 0.5 - wz };
  }

  // === 상태 ===
  let zonesMeta = {};
  // Phase 5-2-mini: 미니맵 IIFE에서 access 가능하게 노출
  window.__getZonesMeta = () => zonesMeta;
  let marketplaceUrl = '';
  let handoffCommit = 0;   // ★[T604 추신3] 핸드오프 겹침 띠(px) — `/zones` 의 `handoffCommit`(서버 zone-config 정본) · 해안 평행이동의 경계 앞 바다 지킴이 읽는다(0 = 지킴 없음)
  let myName = '여행자';
  let myUsername = '';
  // ★★[2026-08-03f 배치 13] **내 영속 신원.** 서버가 welcome 으로 알려 준다(등록 계정이면 username,
  //   게스트면 `anon_<고정 접미사>`). 종전엔 클라가 제 playerId 를 몰라서 소유 표시를 `myUsername`
  //   과 대조했고, 게스트는 그게 빈 문자열이라 **제 사유지도 남의 것으로 보였다.**
  let myPlayerId = '';
  // ★게스트 영속 신원 토큰 — localStorage 에만 산다. **화면·알림·로그 어디에도 그리지 않는다**
  //   (토큰 유출 = 계정 탈취). 값 자체를 UI 로 흘리는 코드가 생기면 그게 곧 결함이다.
  const GUEST_TOKEN_KEY = 'durango_guest_token';
  let myGuestToken = '';
  let myHp = 100, myMaxHp = 100; // 로그인 시 username (= server의 player_id). 게스트면 ''
  let myPassword = ''; // 로그인 시 password
  let myColor = '#f0c674';
  let myAbsPos = { x: 0, y: 0 };
  let myAbsPosAt = 0;        // ★권위 위치를 **마지막으로 받은** 시각(0 = 아직 못 받음)
  let myAbsPredicted = { x: 0, y: 0 };
  // Phase 5-2-mini: 미니맵에서 access
  window.__getMyAbs = () => myAbsPredicted;
  // ★★[핫픽스 2026-08-31] **서버 권위 위치** 훅(읽기 전용).
  //   `__getMyAbs()` 는 **클라 예측**이다. 재접속·orphan 복구 직후엔 권위와 수만 px 갈릴 수 있다 —
  //   실측: 서버가 텔레포트를 7번 다 받아들였는데(공지 증거) 예측은 3만px 밖에 머물렀다.
  //   그걸 **도착 판정**으로 쓴 하네스는 멀쩡한 워프를 "미도달"로 찍고, 그 뒤 판정이 통째로 헛것이 된다.
  //   ⇒ 족보 ㊹("예측 vs 권위를 둘 다 찍어라")의 훅 판. `__evDbg` 가 이미 쓰던 그 짝을 밖에 낸다.
  //   ★null 은 "아직 내 몸의 틱을 못 받았다"는 뜻이다 — 0,0 으로 **자명 통과**시키지 않는다.
  window.__getSrvAbs = () => (myAbsPosAt
    ? { x: myAbsPos.x, y: myAbsPos.y, at: myAbsPosAt } : null);
  // ★[이동 모델 2026-08-30] 진단 훅(읽기 전용) — `e2e-move` 가 이걸로 잰다.
  //   속도는 **모델 상태**를 그대로 읽는다(화면 미분이 아니라) — 계측기가 렌더 보간을 재는 함정 회피.
// @@moved:199
  // ★★[접속 진단 배치 2026-08-30] **입장했는가**를 정직하게 답하는 훅.
  //   `__getMyAbs()` 는 `{x:0,y:0}` 로 시작해 **언제나 truthy** 다 — 그걸 입장 게이트로 쓴
  //   하네스들(`!!(window.__getMyAbs && window.__getMyAbs())`)은 **자명 통과**였다.
  //   (이번 배치의 `e2e-conn` 이 실패를 만들어 보다가 잡았다: 접속이 확정 오류인데도 true 였다.)
  //   여기서는 **welcome 을 받았는가**(=서버가 나를 들였는가)를 그대로 답한다.
// @@moved:212
  // ★[10차 T4] 장마당 진단 훅 — 클라가 서버 markets 플래그를 실제로 받았는지 확인용(읽기 전용, 기존 __get* 관례).
// @@moved:214
  // ★[11차 T3] 환호 진단 훅 — 클라가 도랑 페이로드를 받아 미러(_ditchAbs)에 실었는지(읽기 전용).
// @@moved:216
  // ★[2026-08-03e 배치 12] 건립 E2E 진단 훅 — 클라가 받은 건물·사유지를 **월드 절대좌표**로(읽기 전용).
  //   `__getAllWalls` 와 같은 관례. 실클라 E2E 가 "회관이 실제로 완공됐는가"를 화면 상태로 확인한다.
// @@moved:219
  // ★[2026-08-04c 배치 17 ②] 낚시터 방황 진단 훅 — 클라가 **화면에 그리는 바로 그 좌표**를 월드 절대좌표로
  //   (읽기 전용). 서버 /lifedbg 와 달리 "플레이어 눈에 보이는 것"을 재는 층이라, 수리 전/후 실화면 비교의
  //   계측기가 된다. 좌표는 보간 전 권위값(c.others 의 x·y) — 렌더러가 쓰는 원본과 같다(사본 금지).
// @@moved:230
// @@moved:238
  // Phase 5-G debug: 미니맵에서 wall 위치 검증용
// @@moved:247
  let primaryZoneId = null;
  let myPid = null;
  // Phase 4d-3: 캐나디아 캐러밴 (행상) 시각화 cache
  let _canadiaCaravans = [];
  // Phase 4d-4: 캐나디아 마을 데이터 (작업장 시각화용) — { name, coord, jobs }
  let _canadiaVillages = [];
  // 직업별 작업장 offset — server JOB_WORK_OFFSET과 동기화
  const CANADIA_JOB = {
    farmer:     { angle: 0,                  dist: 280, color: '#7a5a30', label: '농지' },
    fisher:     { angle: Math.PI * 0.5,      dist: 280, color: '#3a6a90', label: '낚시터' },
    hunter:     { angle: Math.PI,            dist: 280, color: '#4a6030', label: '사냥터' },
    forager:    { angle: Math.PI * 1.5,      dist: 280, color: '#5a8038', label: '채집장' },
    lumberjack: { angle: Math.PI * 0.25,     dist: 280, color: '#5a3a1c', label: '벌목장' },
    miner:      { angle: Math.PI * 0.75,     dist: 280, color: '#5a5a5a', label: '광산' },
    prospector: { angle: Math.PI * 1.25,     dist: 280, color: '#7a7a78', label: '광맥' },
    smith:      { angle: Math.PI * 1.75,     dist: 100, color: '#a04020', label: '대장간' },
    cook:       { angle: Math.PI * 0.125,    dist: 100, color: '#c04040', label: '주방' },
    // merchant는 거래소 자체에 머무름 — 별도 patch 안 그림 (skip)
    warrior:    { angle: Math.PI * 1.625,    dist: 100, color: '#703040', label: '훈련장' },
  };
  let inventory = { wood: 0, stone: 0 };
  let tools = {};     // 14.52 옛 호환 (사용 X)
  // 14.53: 도구 instance 리스트 + equipped는 toolItemId + hotkey1 슬롯
  let toolItems = [];   // [{id, type, d, max}]
  let equipped = null;  // toolItemId (null = 맨손)
  let hotkey1 = null;   // 1번 슬롯 toolItemId
  // 14.53 helpers
  function findToolInstance(id) {
    return toolItems.find(t => t.id === id) || null;
  }
  function hasToolTypeAlive(type) {
    return toolItems.some(t => t.type === type && t.d > 0);
  }
  function getEquippedInstance() {
    return equipped ? findToolInstance(equipped) : null;
  }
  // 옛 API 호환 (renderCraftPanel 등 옛 코드용)
  function hasToolAlive(name) { return hasToolTypeAlive(name); }
  // ★[T2437] 도구 내구 글 — 곡괭이는 깎은 kg 만큼 소수로 닳는다(99.996111). 올림이라 아직 안 깨진 도구가 0 으로 보이지 않는다
  function toolDurTxt(t) { return `${Math.ceil(+(Number(t.d) || 0).toFixed(6))}/${t.max}`; }
  function toolDurStr(name) {
    // type 이름일 수도, instance id일 수도
    let inst = findToolInstance(name);
    if (!inst) inst = toolItems.find(t => t.type === name && t.d > 0);
    if (!inst) return '';
    return toolDurTxt(inst);
  }
  let recipes = {};   // 서버에서 받은 도구 레시피
  let itemRecipes = {}; // 14.50: 아이템 가공 레시피 (plank 등)
  let buildingRecipes = {}; // 14.51: 건축물 제작 레시피 (제작창에서 만들면 인벤 아이템)
  // ★★[시설 제작창 2026-08-29 · §8.5] "제작창 = 시설의 창" — 내 곁의 시설이 자기 레시피만 편다.
  let myFacility = null;      // { near:{bid,btype,ko,kind,mine,craftMs}|null, recipes:[], queue:[] }
  let facilityPick = {};      // 레시피별로 **무엇으로 만들지**(재료 선택 = 판단)
  let _facAutoOpened = null;  // 자동 개방은 시설에 **들어설 때 한 번**만 — 닫아 놓은 걸 다시 열지 않는다
  let _facAskAt = 0;
  let cookRecipes = {}; // 서버에서 받은 요리 레시피
  let foodEffects = {}; // 서버에서 받은 음식 효과 정보 (표시용)
  // 플레이어 장비(품질·속성·내구 인스턴스) — econ 무접촉·본체 서버층
  let equipmentRecipes = {}, equipmentMeta = null; // 장비 제작 레시피·미리보기 메타(서버 공식 단일진실)
  let equipment = [], equipSlots = {}, craftSkill = {}; // 장비 인스턴스·장착 슬롯·제작 숙련 xp
  // ★★[정비 배치 2026-08-30] 개체 원장·식품 로트 — **서버가 준 것만** 쓴다(클라가 표를 들면 사본이다).
  //   `myLedger[item] = [{id, kg, d?}, …]` · `myLots[item] = [{day, n, ageDays, coalesced}, …]`
  let myLedger = {}, myLots = {};
  // 펼침 상태 — 인벤 메시지마다 패널이 다시 그려지므로 **재렌더를 넘어 살아남아야** 한다.
  const ulOpen = new Set();
  // ★[정비 배치] 클라 손잡이 — welcome 의 `uiCfg` 가 덮어쓴다(정본은 서버 env · `carryCfg` 와 같은 규약).
  let uiCfg = { vignetteTint: true, moodleShowMax: 3, ghostStallMs: 5000, ghostReconnectMs: 10000,
                charSprite: true, charWalkMin: 4, charRunMin: 102,      // ★[캐릭 시트 · ★T1068 기본 켬] 서버 기본과 같다(welcome 이 덮어쓴다 · 끔 = 서버 `CHAR_SPRITE=off`)
                charMocap2: false,   // ★[T155] 모션 둘째 판 — 기본 OFF · 서버 env 키는 아직 없다(회부)
                coast588: 'b' };     // ★[T604 추신3] 해안 기본 b — 서버 기본과 같게(부트 `/zones` 굽기가 welcome 전에 돈다 · 다르면 welcome 에서 다시 굽는다)
  // ★비네트 색조 — **축 계열**. 새 아트를 만들지 않고 색만 바꾼다(§8.3 아날로그 채널은 최소로).
  //   갈증=청 · 허기=황 · 추위=창백한 하늘색 · 피로=보라 · 부상=적 · 과적=흙빛.
  const VIGNETTE_RGB = {
    thirst: '90,150,220', hunger: '210,170,60', cold: '150,190,225',
    fatigue: '140,110,190', injury: '200,60,50', carry: '150,120,80',
    _: '120,20,14',   // 기본(옛 색) — 축을 모를 때·색조를 껐을 때
  };
  let craftEquipSel = {}; // UI: 유형별 선택 재료 {clothes:'hide',...}
  // ★주조(합금) UI — 유형별 배합 가중치 {weapon:{copper:83,tin:17}}, 켬/끔, 서버 미리보기 캐시.
  //   합금 물성은 **서버(server/specialty.js)가 단독 계산**한다. 클라에 복제하지 않는다 —
  //   복제본은 반드시 어긋나고, 어긋나면 미리보기와 실제 제작품이 달라진다.
  let castMix = {}, castOn = {}, castPv = {};
  let dishes = []; // 요리 인스턴스(신선도·버프) — [{id,label,q,nutrition,buff,freshness,stale?}] · stale = 상한 재료로 지어 독을 품음(T2359)
  let shopVillage = null; // 거래: 가까운 마을 품질 EMA(shop_info 응답)
  let myHunger = 100, myThirst = 100, myVp = 0;
  // ★★[신체 3층 재배선 2026-08-30] 스태미나 — **달리기 관문의 정본은 서버**다.
  //   클라는 서버가 준 `canSprint` 를 그대로 쓴다(허기로 다시 판정하면 그게 사본이고,
  //   두 판정이 갈리는 순간 러버밴딩이다 — 이속 배율에서 이미 배운 그것).
  let myStam = 1, myStamLock = false, myCanSprint = true, myRecover = 1;
  // ★★[달력 2026-08-30 재민 확정] 연·계절·일 — **서버가 econ 정본에서 유도해 준 것**을 그대로 그린다.
  //   클라가 day→계절 매핑을 갖는 순간 그게 사본이고, 엔진이 계절 경계를 바꾸면 화면만 거짓말한다.
  let myCalendar = null;
  let myCalNext = null, myCalAt = 0;   // ★[T728 ④] 서버가 실을 때만(켬) — 다음 날짜와 그 경계 시각(서버 ms). 경계가 오면 클라가 넘긴다(`_t728CalTick`)
  // ★★[온도 곡선 2026-08-31] 바깥 날씨 { cold, ko, emo, night, shelter } — **서버가 준 그대로** 그린다.
  //   클라가 게임일→온도 매핑을 갖는 순간 그게 사본이고, 곡선을 고치면 화면만 거짓말한다(달력과 같은 규약).
  let myWeather = null;
  let myCold = false; // 밤 추위(방한 부족) — HUD 표시
  const VP_THRESHOLD = 50; // 클라 표시용 — 서버와 동일해야 함
  let myTribeId = null, myTribeName = null;
  let myPvpEnabled = false;
  let myBuildFloor = 0; // 2.5D — 현재 건축 층 (Z=위, X=아래)
  let myFloor = 0;      // 캐릭터가 현재 있는 층 (계단으로 이동)
  let myStairZ = 0;     // 14.49-c: 계단 위 z 보간 (서버 발 z, 0~32)
  // Phase 14.30: 건축 placement mode
  // 14.51: placementMode = { itemType, floor, dir } — itemType 'item_wall' 등 (제작창에서 만든 아이템).
  //        옛 호환: { type, floor } — 직접 빌드용 (deprecated). itemType이 있으면 place_building 송신.
  let placementMode = null;
  let placementCursor = { wx: 0, wy: 0 }; // 마우스 따라가는 abs 좌표
  // 14.51: 건축 모드 (B 토글)
  let buildMode = false;
  // 14.51: placement 회전 (wall/door = N/E, fence = NS/EW, stair = N/E/S/W)
  let placingDir = 'N';
  // 14.51: 진행 중 작업 (3초). { kind:'place'|'dismantle', startedAt, durationMs, payload }
  let buildAction = null;
  // 14.51 + 14.53-g: 건축 모드 hover (분해 대상 건축물). cell에 여러 개면 휠로 cycle.
  let hoverBuildingId = null;
  let hoverList = [];        // 마우스 근처 building id list (가까운 순)
  let hoverIndex = 0;        // hoverList 안 현재 선택 index
  let lastMouseSx = 0, lastMouseSy = 0; // 캔버스 좌표 (px)
  let myLastAttackAt = 0; // Phase 14.35: 공격 모션
  let myFacingVx = 1, myFacingVy = 0; // Phase 14.37: 본인 마지막 facing (기본 동쪽)
  // === [조준 모드 2026-08-30 재민 확정] 우클릭 홀드 = 조준 ======================
  //   ⓐ 조준 방향이 이동과 **분리**된다(커서 방향) → 옆걸음·뒷걸음이 자연 발생
  //   ⓑ 이속이 `MOVE_AIM_SPEED_FRAC` 로 준다 (서버 권위와 같은 수 — 입력에 aim 을 실어 보낸다)
  //   ⓒ 시야 밀기 — **카메라만** 커서 쪽으로 밀린다
  //   ★★안개 계약: 시야(안개) 계산 원점은 **캐릭터 그대로**다. 오프셋은 화면 변환(camX/camY)에만
  //     더한다 — `_camAbs`(월드)는 손대지 않으므로 안개 원점·내 스프라이트 위치가 불변이다.
  //     (커서로 안개를 걷으면 정찰이 공짜가 된다. 시야 확장은 나중에 **설계할 일**이지
  //      카메라의 부작용이면 안 된다 — 회부.)
  let _aiming = false;
  const AIM_LOOK_PX = 180;      // 시야 밀기 최대 오프셋(화면 px). 손잡이는 튜닝 배치에서.
  const AIM_LOOK_TAU = 0.12;    // 이징 시정수(초) — 뚝 이동 금지
  let _aimLookX = 0, _aimLookY = 0;      // 현재(이징된) 화면 오프셋
  // ★[안개 정렬 2026-09-01] 하네스가 "밀기가 실제로 걸렸는지" 먼저 세게 하는 훅(족보 57).
  //   이게 없으면 밀기가 0인 채로 "안개가 안 어긋났다"는 **자명 통과**를 하게 된다.
  window.__aimDbg = () => ({ aiming: _aiming, x: _aimLookX, y: _aimLookY,
                             maskAx: window._shadowMaskAx || 0, maskAy: window._shadowMaskAy || 0 });
  let _lastCamIso = null;                // 직전 프레임 카메라 iso 원점 — 커서→월드 투영이 이걸 쓴다
  // ★[T1059] 직전 프레임에 **그린** 사람들(나 포함) — 렌더 목록의 그 항목 그대로(`wx`·`wy` = 그린 자리 · `z` = 그리는 차례의 정렬 키).
  //   안개 · 위층 · 시야로 안 그린 사람은 없다. 고르기(46-h-verbs `pickAt`)가 겹친 사람 중 "그림에서 위에 그려진 사람"을 이 `z` 로 가린다(정본 = 렌더 · 셈 사본 0).
  //   프레임마다 새 배열이라 붙잡아 둔 값은 그대로다(`_lastCamIso` 와 같은 꼴 · T813 누른 순간).
  let _lastPeopleDrawn = null;
  let _aimDirX = 1, _aimDirY = 0;        // 조준 월드 방향(정규화)
  let _aimT = 0;                         // 이징용 직전 프레임 시각
  // Phase 14.40: Shift 달리기
  let mySprint = false;
  // ★유령 클라 fix: 서버에 내 플레이어 실체가 없는 구간(사망 제거·orphan 판정·재연결 대기) 플래그.
  //   true 동안 클라 예측(predictStep)을 정지시켜, 실체 없는 좌표로 계속 걸어가는 "유령 클라"를 원천 차단.
  //   해제는 오직 primary welcome 앵커에서만(= 서버 권위 좌표를 받은 순간).
  let _selfGone = false;
  // ★[정비 배치] 유령 클라 — 서버 틱이 안 오는 동안은 **예측을 멈추고** 그 사실을 화면에 적는다.
  let netStalled = false;
  let _ghostCutAt = 0;          // 강제 close 를 한 번만 하기 위한 빗장(회복하면 풀린다)
  // ★★[접속 진단 배치 2026-08-30 재민 확정] **기다리면 되는 건지 진짜 에러인지 화면이 말한다.**
  //
  //   재민 원문: *"자꾸 언제는 기다리면 됐다가 언제는 안 됐다 그래.. 이게 기다리면 되는 건지,
  //   진짜 에러인지 사용자한테 구분 가게 해야 하는 거 아냐?"*
  //
  //   구분의 재료는 **서버가 준다**(클라가 추측하지 않는다):
  //     · `conn_hello`  접속 즉시 — "받았다"
  //     · `pong{stage}` 입장 처리 중에도 답한다 — "살아 있고, 지금 이 단계다"
  //     · `conn_error`  던졌다 — "확정 오류. 기다려도 안 된다"
  //   그래서 세 갈래가 **증거로** 갈린다:
  //     hello·pong 도 없음 → 서버/망이 죽었다(기다림)   hello 는 오는데 welcome 이 없음 → 입장이 막혔다
  //     conn_error → 확정 오류
  let connPhase = 'idle';        // idle | connecting | entering | ready | error
  let connAttempts = 0, connStartedAt = 0, connHelloAt = 0, connEverReady = false;
  // ★★시계는 **이번 끊김 전체**를 잰다(시도마다 리셋하면 안 된다).
  //   1차 실장이 `connStartedAt`(시도 시작)으로 쟀더니, 백오프로 재시도할 때마다 0초로 돌아가
  //   **6번째 시도인데 "0초 경과"** 가 떴다 — 영원히 노랑에 머물러 "오래됐다"를 말할 수가 없었다.
  let connOutageAt = 0;
  let _reconnAt = 0;             // 재연결 백오프 시계(성공하면 푼다)
  let _firstWait = false;        // ★[T1024] central `/zones` 칸 `firstWait`(손잡이 `T1024_FIRST_WAIT` · 켬 기본) — 첫 재시도도 백오프 간격을 기다린다(33-m-conn)
  let connReason = '', connStage = '', connRef = '';
  // ★★[T1077 2026-11-02 · ★재민 11-02 실기 "경계에서 연결 끊김으로 멈춘다"] **넘겨받을 존에 못 붙으면 그 까닭을 한 줄로 말한다.**
  //   서버끼리 인계(`/handoff_prepare`)는 되는데 브라우저가 옮겨 붙을 주소(central `/zones` 의 `wsUrl`)가 그 존이 없는 자리면(central env 에 `ZONE_HOST_<ID>` 가 없다 ·
  //   보고/T1077) 새 소켓이 못 열리고, 보낸 존은 ACK 3초 시한에 몸을 지운다 — 사람에겐 "서버 응답을 기다리는 중" 배너뿐이었다(까닭 0).
  //   `_hoTo` · `_hoFrom` = 30-n-net `handoff` 가 적는 넘김의 두 끝 · `_hoFail` = 받는 존이 welcome 전에 닫혔거나(접속 실패) 보낸 존이 먼저 닫혔을 때 선다 ·
  //   welcome 이 오면 셋 다 걷는다. 배너(`paintConnBanner`)가 `why` 줄 맨 앞에 싣는다(새 수 0 · 배너 유예 `CONN_QUIET_MS` 그대로).
  let _hoTo = null, _hoFrom = null, _hoFail = '';
  function connMark(phase, extra) {
    connPhase = phase;
    if (extra) { if (extra.reason !== undefined) connReason = extra.reason;
                 if (extra.stage !== undefined) connStage = extra.stage;
                 if (extra.ref !== undefined) connRef = extra.ref; }
    paintConnBanner();
  }
  // 문턱 — 여기 넘으면 "기다림"이 아니라 "오류일 수 있음"으로 말이 바뀐다.
  const CONN_WAIT_WARN_MS = 25000;   // hello 도 못 받은 채 이만큼
  const CONN_ENTER_WARN_MS = 20000;  // hello 는 받았는데 welcome 이 이만큼 안 옴
  // ★유예 — 정상 접속·존 핸드오프는 1초 안에 끝난다. 그 사이에도 배너를 띄우면
  //   **문 하나 지날 때마다 경고가 번쩍인다**(늑대 소년). 이만큼 지나서도 못 들어갔을 때만 말한다.
  const CONN_QUIET_MS = 2000;
  function paintConnBanner() {
    const el = document.getElementById('netLost');
    if (!el) return;
    const now = performance.now();
    const el2 = (cls) => el.querySelector(cls);
    let state = null, title = '', why = '', hard = false;

    if (connPhase === 'error') {
      state = 'error'; hard = true;
      title = '서버에 들어가지 못했습니다. 기다려도 풀리지 않습니다.';
      why = `까닭: ${connReason || '알 수 없음'}${connStage ? ` · 단계 ${connStage}` : ''}${connRef ? ` · ref ${connRef}` : ''}`;
    } else if (connPhase === 'entering') {
      const el3 = now - (connOutageAt || connHelloAt || now);
      if (el3 < CONN_QUIET_MS) { el.classList.remove('on'); return; }   // ★유예 — 번쩍임 방지
      hard = el3 > CONN_ENTER_WARN_MS;
      state = hard ? 'error' : 'entering';
      title = hard ? '서버가 들어오는 일을 끝내지 못하고 있습니다. 오류일 수 있습니다.'
                   : '서버가 받았습니다. 입장을 처리하는 중입니다.';
      why = `${(el3 / 1000).toFixed(0)}초 경과${connStage ? ` · 단계 ${connStage}` : ''}${connRef ? ` · ref ${connRef}` : ''}`;
    } else if (connPhase === 'connecting') {
      const el3 = now - (connOutageAt || connStartedAt || now);
      if (el3 < CONN_QUIET_MS) { el.classList.remove('on'); return; }   // ★유예 — 번쩍임 방지
      hard = el3 > CONN_WAIT_WARN_MS;
      state = hard ? 'error' : 'waiting';
      title = hard ? '서버가 대답하지 않습니다. 계속 다시 시도하는 중이지만 오류일 수 있습니다.'
                   : '서버의 대답을 기다리는 중입니다. 잠시 기다리면 대개 들어가집니다.';
      why = `${_hoFail ? _hoFail + ' · ' : ''}${(el3 / 1000).toFixed(0)}초 경과 · ${connAttempts}번째 시도`;   // ★[T1077] 넘겨받을 존에 못 붙었으면 그 까닭이 맨 앞
    } else if (netStalled) {
      // ★[T1125 ③] 주 소켓이 큰 welcome 을 받는 중(서버 머리 `welcome_head` 뒤)이면 끊긴 것이 아니다 — 노랑 "기다리는 중" · 바이트 · 경과(새로고침 단추 없음).
      //   받는 중이 아니면(머리 없음 · 서버 끔) 종전 그대로.
      let _h = null; try { _h = _t1125Hold(conns.get(primaryZoneId)); } catch (e) { _h = null; }   // 30-n-net · 20-r2 가 아직 안 실렸으면 종전
      if (_h) {
        state = 'waiting'; hard = false;
        title = '지역 자료를 받는 중입니다. 잠시 기다리면 들어가집니다.';
        why = `${Math.round(_h.bytes / 1024)} KB · ${((now - _h.at) / 1000).toFixed(0)}초째`;
      } else {
        state = 'lost'; hard = true;
        title = '연결 끊김 — 재접속 중';
        why = _hoFail || connReason || '서버 응답 없음';   // ★[T1077] 넘겨받을 존에 못 붙었으면 그 까닭
      }
    }

    if (!state) { el.classList.remove('on'); if (el.dataset.state) { el.dataset.state = ''; el.dataset.hard = '0'; } return; }   // ★[T2263 덧] 띠가 꺼지면 남은 상태 값도 지움(다시 붙은 뒤 `state lost · hard` 가 남았다)
    el.classList.add('on');
    el.dataset.state = state;
    el.dataset.hard = hard ? '1' : '0';
    const t = el2('.nl-txt'); if (t) t.textContent = title;
    const w = el2('.nl-why'); if (w) w.textContent = why;
    const b = el2('.nl-reload'); if (b) b.hidden = !hard;
  }
  setInterval(paintConnBanner, 500);
  window.__connState = () => ({ phase: connPhase, attempts: connAttempts, hello: !!connHelloAt, hoFail: _hoFail,   // ★[T1077] 넘김 실패 까닭(없으면 '')
    reason: connReason, stage: connStage, ref: connRef, everReady: connEverReady,
    state: (document.getElementById('netLost') || {}).dataset?.state || '',
    hard: ((document.getElementById('netLost') || {}).dataset?.hard === '1') });
  function setNetStalled(on, why) {
    if (netStalled === !!on) return;
    netStalled = !!on;
    if (netStalled) connReason = why || '서버 응답 없음';
    paintConnBanner();   // ★배너는 한 곳에서만 그린다(상태 넷을 한 함수가 판정 — 두 벌 금지)
    // 쌓인 미ack 입력을 버린다(재접속 뒤 순간이동 방지) + ★관성도 끊는다(이동 모델 — 병행 배치)
    if (netStalled) { pendingInputs.length = 0; _predAccum = 0; myVel.vx = 0; myVel.vy = 0; }
    else console.log('[recover] 서버 틱 복구 — 예측 재개');
  }
  window.__netStalled = () => netStalled;
  // ★★[T486 ③ 2026-09-28] **프레임 캡처** — 렉이 클라(프레임)인가 서버(틱)인가 망인가를 **같은 60초**에 나란히 본다.
  //   쓰는 법(재민 · 브라우저 콘솔 한 줄): `__frameCapture()` — 60초 뒤 표를 콘솔에 찍고 JSON 을 내려받는다
  //   (`frame_<월일-시분>.json` → `~/Mini/_lag/` 에 둔다). 인자 = 초(`__frameCapture(30)`).
  //   ⓐ 프레임 = 이 함수가 따로 거는 `requestAnimationFrame` 사이 간격(dt) · 그 사이에 쌓인 몫:
  //      렌더(`render()` · 31-m-move) · 메시지 처리(ws onmessage · 30-n-net) · 층 넷(지면 `_tileAcc` · 물 `_waterAcc` · 산 `_mtAcc` · 자연물 `_natAcc` — 이미 있는 누계)
  //      · 나머지(dt − 렌더 − 메시지 = 브라우저 몫: 그리기·GC·타이머 · vsync 대기 포함)
  //   ⓑ 같은 60초의 pong — 서버가 pong 셋(`T486_PONG_SPLIT`)을 실으면 망 · 서버 체류 · 서버 루프 p95 까지
  //   ⓒ 핑 하나마다 세 몫(클라 막힘 · 서버 · 망 — 아래 `blockOf`)을 내고, 튄 핑(rtt > 2×중앙 이고 +30ms 넘음)은
  //      세 몫 중 **가장 큰 것**이 주인이다 · pong 셋이 없으면 클라 막힘이 반을 넘을 때만 "클라" · 아니면 "미상"
  //   ⚠켜져 있는 동안만 두 곳에서 performance.now() 를 한 번 더 읽는다(`window.__fcOn`) — 끄면 종전 그대로.
  //   ⚠Safari 는 뒤 탭에서 rAF 를 멈춘다 — 캡처 동안 탭을 앞에 둔다(가려지면 표에 `hidden` 칸이 선다).
  //   ★[T913] `opt.save === false` 면 JSON 을 내려받지 않는다(`__lagReport` 가 쓴다 · 기본 = 종전 그대로 내려받음).
  //     층에 몸(`_entAcc` · 엔티티 그리기) · HUD(`_hudAcc` · render 밖 겹그림 · 미니맵)를 더했고, 받은 틱(`__fcTick`) · 힙(크롬만)을 같이 적는다.
  window.__frameCapture = (sec = 60, opt) => new Promise((resolve) => {
    if (window.__fcOn) { console.warn('[frame] 이미 도는 중'); resolve(null); return; }
    const L = [['tile', '_tileAcc'], ['water', '_waterAcc'], ['mt', '_mtAcc'], ['nat', '_natAcc'], ['ent', '_entAcc'], ['hud', '_hudAcc']];
    //   ★[T1446] "그 밖 렌더" 쪼갬 — 길 훑기 · 건물 훑기 · 그 밖 목록(모으기의 나머지) · 방·지붕 · 정렬 · 그리기 앞(자연물 그림 · 원경 · 안개 판 얹기) · 안개(시야 다각형 · 본 칸) ·
    //     몸 뒤(안개 밖 나머지 — 말풍선 · 화살 · 날씨 · 밤 · 화살표) · 개울. `34-m-renderloop` 가 `__fcOn` 일 때만 쌓는다(끄면 종전 그대로).
    const L2 = [['rd', '_rdAcc'], ['bd', '_bdAcc'], ['ls', '_lsAcc'], ['rm', '_rmAcc'], ['so', '_soAcc'], ['pre', '_preAcc'], ['fog', '_fogAcc'], ['post', '_postAcc'], ['strm', '_strmAcc']];
    const PM = (typeof performance !== 'undefined' && performance.memory) ? performance.memory : null;   // 크롬만 — Safari 는 없다(GC 추정 칸이 null)
    const snap = () => { const o = { r: window.__fcRenderMs, m: window.__fcMsgMs, mn: window.__fcMsgN, heap: PM ? PM.usedJSHeapSize : null }; for (const [k, g] of L) o[k] = +(window[g] || 0); for (const [k, g] of L2) o[k] = +(window[g] || 0); return o; };
    window.__fcRenderMs = 0; window.__fcMsgMs = 0; window.__fcMsgN = 0; window.__fcPong = []; window.__fcTick = []; window.__fcOn = true;
    const frames = [], hid = [];
    const onVis = () => hid.push({ t: performance.now(), hidden: document.hidden });
    document.addEventListener('visibilitychange', onVis);
    const t0 = performance.now(), epoch0 = Date.now() - t0;  // [T1310 클라 시계] 첫 프레임 진단 기록 시각(로그만)
    let prevT = null, prev = null;
    console.log(`[frame] ${sec}초 캡처 시작 — 탭을 앞에 두고 평소처럼 논다`);
    const q = (a, p) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return +b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(1); };
    const finish = () => {
      window.__fcOn = false; document.removeEventListener('visibilitychange', onVis);
      const pong = window.__fcPong.slice(); window.__fcPong = null;
      const ticks = window.__fcTick.slice(); window.__fcTick = null;
      const dts = frames.map((f) => f.dt), longF = frames.filter((f) => f.dt > 50);
      const rtts = pong.map((p) => p.rtt), rMed = q(rtts, 0.5) || 0;
      //   ★세 몫(핑 하나마다): 클라 막힘 = 그 ping~pong 사이 프레임이 16.7ms 를 넘긴 몫의 합(pong 이 큐에서 기다린 시간의 추정 —
      //     실측: 헤드리스가 프레임 200ms 로 돌 때 rtt 446ms 가 전부 "망"으로 보였다 ⇒ 망 = rtt − 서버 − 클라 막힘 으로 뺀다)
      //     · 서버 = 체류(srvOut − srvIn) + 루프 막힘(loopP95 − 해상도 10ms · 음수면 0) · 망 = 나머지
      const blockOf = (p) => { let b = 0; for (const f of frames) { const s0 = f.t - f.dt, s1 = f.t; const o = Math.min(s1, p.at) - Math.max(s0, p.sentAt); if (o > 0 && f.dt > 16.7) b += o * (f.dt - 16.7) / f.dt; } return b; };
      const parts = pong.map((p) => { const cl = blockOf(p), sv = typeof p.srv === 'number' ? p.srv + Math.max(0, (p.loopP95 || 0) - 10) : null;
        return { p, cl, sv, nt: sv == null ? null : Math.max(0, p.rtt - sv - cl) }; });
      const spikes = parts.filter((x) => x.p.rtt > Math.max(2 * rMed, rMed + 30)).map(({ p, cl, sv, nt }) => {
        const lf = frames.filter((f) => f.dt > 50 && f.t >= p.sentAt && f.t - f.dt <= p.at);
        const who = sv == null ? (cl > p.rtt / 2 ? '클라' : '미상') : [['클라', cl], ['서버', sv], ['망', nt]].sort((a, b2) => b2[1] - a[1])[0][0];
        return { at: +(p.at - t0).toFixed(0), rtt: +p.rtt.toFixed(1), clientBlock: +cl.toFixed(1), server: sv == null ? null : +sv.toFixed(2), net: nt == null ? null : +nt.toFixed(1),
          srv: typeof p.srv === 'number' ? +p.srv.toFixed(2) : null, loopP95: typeof p.srv === 'number' ? p.loopP95 : null, longFrames: lf.map((f) => +f.dt.toFixed(0)), who };
      });
      const cnt = (w) => spikes.filter((x) => x.who === w).length;
      const sumK = (k) => +frames.reduce((a, f) => a + (f[k] || 0), 0).toFixed(1);
      const out = { k: 'frame', ver: 1, at: new Date(epoch0 + t0).toISOString(), epoch0: +epoch0.toFixed(1), sec, ua: navigator.userAgent, dpr: window.devicePixelRatio,
        view: [innerWidth, innerHeight], zoom: typeof ZOOM !== 'undefined' ? ZOOM : null, zone: typeof primaryZoneId !== 'undefined' ? primaryZoneId : null, hidden: hid,
        frames: { n: frames.length, fps: +(frames.length / sec).toFixed(1), p50: q(dts, 0.5), p95: q(dts, 0.95), p99: q(dts, 0.99), max: q(dts, 1),
          long50: longF.length, long100: frames.filter((f) => f.dt > 100).length,
          sum: { dt: sumK('dt'), render: sumK('r'), msg: sumK('m'), tile: sumK('tile'), water: sumK('water'), mt: sumK('mt'), nat: sumK('nat'), ent: sumK('ent'), hud: sumK('hud'),
                 ...Object.fromEntries(L2.map(([k]) => [k, sumK(k)])) },   // ★[T1446] 쪼갠 층
          per: Object.fromEntries(['r', 'tile', 'water', 'mt', 'nat', 'ent', ...L2.map(([k]) => k)].map((k) => [k, q(frames.map((f) => f[k] || 0), 0.5)])) },   // ★[T1446] 층마다 프레임당 중앙값(ms)
        //   ★[T913] GC 추정 — 힙(크롬 `performance.memory`)이 앞 판보다 **줄어든** 판 = 그 사이 GC 가 돈 판. 그 판들의 브라우저 몫(dt − render − msg − hud)을 더한다.
        heap: PM ? (() => { const g = frames.filter((f) => f.gc); return { gcFrames: g.length, gcOther: +g.reduce((a, f) => a + Math.max(0, f.dt - f.r - f.m - f.hud), 0).toFixed(1), gcLong50: g.filter((f) => f.dt > 50).length }; })() : null,
        //   ★[T913] 받은 틱 — 받아 처리한 간격(클라 시계) · 서버가 보낸 간격(서버 시계 `t`)
        ticks: (() => { const rcv = [], srv = []; for (let i = 1; i < ticks.length; i++) { rcv.push(ticks[i][0] - ticks[i - 1][0]); if (ticks[i][1] != null && ticks[i - 1][1] != null) srv.push(ticks[i][1] - ticks[i - 1][1]); }
          const rM = q(rcv, 0.5) || 0, sM = q(srv, 0.5) || 0;
          const late = (a, m) => a.filter((x) => x > Math.max(2 * m, m + 30));   // 튄 간격 — 위 튄 핑과 같은 문턱
          const lateMs = (a, m) => +late(a, m).reduce((x, y) => x + (y - m), 0).toFixed(1);   // 늦은 몫 = 그 간격 − 중앙
          return { n: ticks.length, rcv: { p50: q(rcv, 0.5), p95: q(rcv, 0.95), max: q(rcv, 1), spikes: late(rcv, rM).length, lateMs: lateMs(rcv, rM) },
                   srv: { p50: q(srv, 0.5), p95: q(srv, 0.95), max: q(srv, 1), spikes: late(srv, sM).length, lateMs: lateMs(srv, sM) } }; })(),
        longFrames: longF.map((f) => ({ t: +(f.t - t0).toFixed(0), dt: +f.dt.toFixed(1), render: +f.r.toFixed(1), msg: +f.m.toFixed(1), msgN: f.mn,
          tile: +f.tile.toFixed(1), water: +f.water.toFixed(1), mt: +f.mt.toFixed(1), nat: +f.nat.toFixed(1), ent: +f.ent.toFixed(1), hud: +f.hud.toFixed(1), gc: f.gc ? 1 : 0, other: +(f.dt - f.r - f.m).toFixed(1),
          ...Object.fromEntries(L2.map(([k]) => [k, +(f[k] || 0).toFixed(1)])) })),   // ★[T1446] 쪼갠 층
        pong: { n: pong.length, split: pong.filter((p) => typeof p.srv === 'number').length, rtt: { p50: q(rtts, 0.5), p95: q(rtts, 0.95), max: q(rtts, 1) },
          net: { p50: q(pong.filter((p) => typeof p.net === 'number').map((p) => p.net), 0.5), p95: q(pong.filter((p) => typeof p.net === 'number').map((p) => p.net), 0.95) },
          srv: { p50: q(pong.filter((p) => typeof p.srv === 'number').map((p) => p.srv), 0.5), p95: q(pong.filter((p) => typeof p.srv === 'number').map((p) => p.srv), 0.95),
                 max: q(pong.filter((p) => typeof p.srv === 'number').map((p) => p.srv), 1) },
          series: pong.map((p) => ({ at: +(p.at - t0).toFixed(0), rtt: +p.rtt.toFixed(1), net: typeof p.net === 'number' ? +p.net.toFixed(1) : null, srv: typeof p.srv === 'number' ? +p.srv.toFixed(2) : null, loopP95: p.loopP95 == null ? null : p.loopP95 })) },
        parts: { clientBlock: { p50: q(parts.map((x) => x.cl), 0.5), p95: q(parts.map((x) => x.cl), 0.95) }, server: { p50: q(parts.filter((x) => x.sv != null).map((x) => x.sv), 0.5), p95: q(parts.filter((x) => x.sv != null).map((x) => x.sv), 0.95) },
                 net: { p50: q(parts.filter((x) => x.nt != null).map((x) => x.nt), 0.5), p95: q(parts.filter((x) => x.nt != null).map((x) => x.nt), 0.95) } },
        spikes, verdict: { spikes: spikes.length, client: cnt('클라'), server: cnt('서버'), net: cnt('망'), unknown: cnt('미상') } };
      console.log(`[frame] 프레임 p50 ${out.frames.p50}ms · p95 ${out.frames.p95} · max ${out.frames.max} · 긴 프레임(>50ms) ${out.frames.long50} · 핑 p50 ${out.pong.rtt.p50} · p95 ${out.pong.rtt.p95} · 몫 중앙(클라 ${out.parts.clientBlock.p50} · 서버 ${out.parts.server.p50} · 망 ${out.parts.net.p50}) · 튄 핑 ${spikes.length} = 클라 ${cnt('클라')} · 서버 ${cnt('서버')} · 망 ${cnt('망')} · 미상 ${cnt('미상')}`);
      if (out.longFrames.length) console.table(out.longFrames.slice(0, 30));
      window.__frameCaptureResult = out;
      if (!(opt && opt.save === false)) try {
        const d = new Date(), z = (n) => String(n).padStart(2, '0');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
        a.download = `frame_${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.json`;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      } catch (e) { console.warn('[frame] 내려받기 실패 — `copy(JSON.stringify(__frameCaptureResult))` 로 옮긴다', e); }
      resolve(out);
    };
    const step = (ts) => {
      const s = snap();
      if (prevT != null) frames.push({ t: ts, dt: ts - prevT, r: s.r - prev.r, m: s.m - prev.m, mn: s.mn - prev.mn, tile: s.tile - prev.tile, water: s.water - prev.water, mt: s.mt - prev.mt, nat: s.nat - prev.nat,
        ent: s.ent - prev.ent, hud: s.hud - prev.hud, gc: s.heap != null && prev.heap != null && s.heap < prev.heap });
      if (prevT != null) { const f = frames[frames.length - 1]; for (const [k] of L2) f[k] = s[k] - prev[k]; }   // ★[T1446] 쪼갠 층
      prevT = ts; prev = s;
      if (ts - t0 < sec * 1000) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  });
  // ★★[T913 2026-10-23] **렉 보고 한 줄** — `__lagReport()`(기본 30초 · 인자 = 초). 재민 기기(맥 Safari · 실제 GPU)에서 콘솔에 친다.
  //   위 `__frameCapture` 를 그대로 돌리고(내려받기만 끔) 그 결과로 **표 한 장 + 판정 한 줄 + 복사할 글 한 덩이**를 낸다 — 새 계측 0 · 새 수 0
  //   (문턱은 위 캡처의 것: 긴 프레임 > 50ms · > 100ms · 튄 값 = 중앙의 2배를 넘고 +30ms 넘음).
  //   층 = 지면 · 물 · 산(굽기 · 수집) · 자연물(수집) · 몸(엔티티 그리기 — 산 띠 · 건물 · 사람 · 짐승) · 그 밖 렌더 · HUD(render 밖 겹그림 · 미니맵) ·
  //        메시지 처리 · 브라우저 몫(dt − 렌더 − 메시지 − HUD = 그리기 · GC · 타이머 · vsync 대기) · GC 추정(크롬만 · 힙이 준 판).
  //   판정 = 세 쪽이 **막은 시간(ms)** 중 가장 큰 쪽(같으면 서버 > 클라 > 망 차례 · 모두 100ms 미만이면 렉 없음) — 단위가 같아야 견줄 수 있다:
  //     클라 = 긴 프레임(> 50ms)마다 (dt − 16.7) 의 합(한 판 16.7ms 를 넘긴 몫 — 위 캡처의 클라 막힘과 같은 셈)
  //     서버 = 서버가 보낸 틱 간격(서버 시계 `t`)이 튄 것마다 (간격 − 중앙) 의 합 · 망 = 튄 핑 중 망 몫이 가장 큰 것들의 망 몫 합(pong 셋이 있을 때만).
  //   결과: `__lagReportText`(글) · `__lagReportResult`(값 · `frame` 은 캡처 원본).
  // ★★[T926 2026-10-25] **힙 · 캐시 한 줄** — 위 렉 보고 글 끝에 붙는다(재민이 같은 글에서 본다 · `__lagReportResult.mem` 은 값).
  //   새 계측 0 · 새 수 0 — 이미 있는 캐시의 크기를 읽기만 한다(T926 1시간 계측 자 `scripts/t926-mem-hour.js` 가 5분마다 읽은 그 칸들):
  //     JS 힙(크롬 `performance.memory` 쓴 · 잡은 — Safari 는 없다) · DOM 노드 ·
  //     그림 캐시(값 안의 캔버스 · 이미지 · 비트맵 장 수와 넓이 — 산 청크 `_mt3Chunk` · 산 굽는 중 `_mt3Jobs` · 지면 `_groundTiles` · 나무 스프라이트 `_spriteCache` · 지붕 `_roofBakeCache`) ·
  //     칸 캐시(수 — 물 `_waterCellCache` · 바위 `_rockCellCache` · 흐름 `_flowCellCache` · 자연물 청크 `_natChunk`) · 안개가 본 칸(`_seenChunks`) · 존 연결마다 개체 · 건물 수.
  function _memLine() {
    const isPic = (v) => (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) || (typeof OffscreenCanvas !== 'undefined' && v instanceof OffscreenCanvas)
      || (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) || (typeof HTMLImageElement !== 'undefined' && v instanceof HTMLImageElement);
    //   값 안의 그림 — 배열 · Map · 맨 객체만 따라 들어간다(본 것은 다시 안 본다)
    const pics = (v, acc, seen) => {
      if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v);
      if (isPic(v)) { acc.n++; acc.px += (v.width | 0) * (v.height | 0); return; }
      if (Array.isArray(v)) { for (const x of v) pics(x, acc, seen); return; }
      if (v instanceof Map) { for (const x of v.values()) pics(x, acc, seen); return; }
      if (Object.getPrototypeOf(v) === Object.prototype) for (const k in v) pics(v[k], acc, seen);
    };
    const pic = (m) => { if (!m) return null; const acc = { n: 0, px: 0 }, seen = new Set(); for (const x of m.values()) pics(x, acc, seen); return { size: m.size, n: acc.n, mpx: +(acc.px / 1e6).toFixed(1) }; };
    const sz = (m) => (m ? m.size : null);
    const PM = (typeof performance !== 'undefined' && performance.memory) ? performance.memory : null;
    let seenCells = null, seenChunks = null;
    try { const sc = window._seenChunks; if (sc instanceof Map) { seenChunks = sc.size; seenCells = 0; for (const v of sc.values()) seenCells += (v && v.size) || 0; } } catch (e) {}
    const zs = {}; try { for (const [zid, c] of conns) zs[zid] = { role: c.role, resources: sz(c.resources), others: sz(c.others), buildings: sz(c.buildings) }; } catch (e) {}
    const val = {
      heap: PM ? { usedMB: +(PM.usedJSHeapSize / 1048576).toFixed(1), totalMB: +(PM.totalJSHeapSize / 1048576).toFixed(1) } : null,
      dom: document.getElementsByTagName('*').length,
      pic: { mt3: pic(typeof _mt3Chunk !== 'undefined' ? _mt3Chunk : null), mt3Jobs: pic(typeof _mt3Jobs !== 'undefined' ? _mt3Jobs : null), ground: pic(typeof _groundTiles !== 'undefined' ? _groundTiles : null),
             sprite: pic(typeof _spriteCache !== 'undefined' ? _spriteCache : null), roof: pic(typeof _roofBakeCache !== 'undefined' ? _roofBakeCache : null) },
      cell: { water: sz(typeof _waterCellCache !== 'undefined' ? _waterCellCache : null), rock: sz(typeof _rockCellCache !== 'undefined' ? _rockCellCache : null),
              flow: sz(typeof _flowCellCache !== 'undefined' ? _flowCellCache : null), nat: sz(typeof _natChunk !== 'undefined' ? _natChunk : null) },
      seen: { chunks: seenChunks, cells: seenCells }, zones: zs };
    const P = (k, o) => (o ? `${k} ${o.size}(${o.n}장 ${o.mpx}M화소)` : `${k} -`);
    const n = (x) => (x == null ? '-' : Number(x).toLocaleString('en-US'));
    const text = `힙·캐시: ` + (val.heap ? `JS 힙 ${val.heap.usedMB}/${val.heap.totalMB}MB` : `JS 힙 -(이 브라우저는 안 알려 준다)`) + ` · DOM ${val.dom}`
      + ` · 그림 ${P('산', val.pic.mt3)} · ${P('산 굽는 중', val.pic.mt3Jobs)} · ${P('지면', val.pic.ground)} · ${P('나무', val.pic.sprite)} · ${P('지붕', val.pic.roof)}`
      + ` · 칸 물 ${n(val.cell.water)} · 바위 ${n(val.cell.rock)} · 흐름 ${n(val.cell.flow)} · 자연물 ${n(val.cell.nat)}`
      + ` · 본 칸 ${n(seenCells)}(${n(seenChunks)}청크)`
      + Object.entries(zs).map(([z, o]) => ` · ${z} 개체 ${n(o.resources)} · 사람 ${n(o.others)} · 건물 ${n(o.buildings)}`).join('');
    return { text, val };
  }
  function _lagReport(sec = 30) {
    return window.__frameCapture(sec, { save: false }).then((F) => {
      if (!F) return null;
      const S = F.frames.sum, dt = S.dt || 1;
      const restR = Math.max(0, S.render - S.tile - S.water - S.mt - S.nat - S.ent);
      const brw = Math.max(0, S.dt - S.render - S.msg - S.hud);
      const rows = [['지면', S.tile], ['물', S.water], ['산(굽기·수집)', S.mt], ['자연물(수집)', S.nat], ['몸(그리기)', S.ent], ['그 밖 렌더', restR],
                    ['HUD·미니맵', S.hud], ['메시지 처리', S.msg], ['브라우저(그리기·GC·대기)', brw]];
      const LF = F.longFrames, lsum = (k) => LF.reduce((a, f) => a + (f[k] || 0), 0), ldt = lsum('dt') || 1;
      const lrow = { '지면': lsum('tile'), '물': lsum('water'), '산(굽기·수집)': lsum('mt'), '자연물(수집)': lsum('nat'), '몸(그리기)': lsum('ent'),
        '그 밖 렌더': Math.max(0, lsum('render') - lsum('tile') - lsum('water') - lsum('mt') - lsum('nat') - lsum('ent')), 'HUD·미니맵': lsum('hud'),
        '메시지 처리': lsum('msg'), '브라우저(그리기·GC·대기)': Math.max(0, ldt - lsum('render') - lsum('msg') - lsum('hud')) };
      const pct = (x, d) => +(100 * x / d).toFixed(1);
      const table = rows.map(([k, v]) => ({ '층': k, '합 ms': +v.toFixed(0), '프레임당 ms': +(v / Math.max(1, F.frames.n)).toFixed(2), '몫 %': pct(v, dt),
        '긴 프레임 몫 %': LF.length ? pct(lrow[k], ldt) : null }));
      //   ★[T1446] "그 밖 렌더" 쪼갬 — 프레임당 ms(합 ÷ 판 수) · 그 밖 렌더 안 몫 % · 나머지 = 그 밖 렌더 − 쪼갠 층 합(머리 · 훅 · 지면 앞 일)
      const SPL = [['길 훑기', 'rd'], ['건물 훑기', 'bd'], ['그 밖 목록', 'ls'], ['방·지붕', 'rm'], ['정렬', 'so'], ['그리기 앞', 'pre'], ['안개', 'fog'], ['몸 뒤', 'post'], ['개울', 'strm']];
      const spSum = SPL.reduce((a, [, k]) => a + (S[k] || 0), 0), fN = Math.max(1, F.frames.n);
      const split = SPL.map(([name, k]) => ({ '층': name, '합 ms': +(S[k] || 0).toFixed(0), '프레임당 ms': +((S[k] || 0) / fN).toFixed(2), '그 밖 렌더 안 %': restR > 0 ? pct(S[k] || 0, restR) : null }))
        .concat([{ '층': '나머지', '합 ms': +Math.max(0, restR - spSum).toFixed(0), '프레임당 ms': +(Math.max(0, restR - spSum) / fN).toFixed(2), '그 밖 렌더 안 %': restR > 0 ? pct(Math.max(0, restR - spSum), restR) : null }]);
      const V = F.verdict, T = F.ticks;
      const ev = { '서버': +(T.srv.lateMs || 0).toFixed(0), '클라': +LF.reduce((a, f) => a + (f.dt - 16.7), 0).toFixed(0),
                   '망': +F.spikes.filter((x) => x.who === '망').reduce((a, x) => a + (x.net || 0), 0).toFixed(0) };
      const main = ['서버', '클라', '망'].reduce((a, k) => (ev[k] > ev[a] ? k : a), '서버');
      const topL = (LF.length ? Object.entries(lrow) : rows).slice().sort((a, b) => b[1] - a[1])[0];
      const topName = topL ? topL[0] : '-', topPct = topL ? (LF.length ? pct(topL[1], ldt) : pct(topL[1], dt)) : 0;
      //   렉 없음 = 세 쪽 모두 100ms 미만(위 캡처의 "> 100ms 프레임" 한 장보다 짧다 — 그 문턱을 그대로 쓴다)
      const quiet = ev['서버'] < 100 && ev['클라'] < 100 && ev['망'] < 100;
      //   곁 = 주 쪽이 아닌데도 100ms 를 넘게 막은 쪽(예: 물 층이 프레임을 묶는 판에 서버도 멈췄다)
      const side = quiet ? [] : ['서버', '클라', '망'].filter((k) => k !== main && ev[k] >= 100);
      const verdict = quiet ? `렉 없음(이 ${sec}초 — 막은 시간 서버 ${ev['서버']}ms · 클라 ${ev['클라']}ms · 망 ${ev['망']}ms · 모두 100ms 미만)`
        : `${main === '클라' ? `클라 층(${topName} ${topPct}%)` : main}${side.length ? ` · 곁에 ${side.join(' · ')}` : ''} — 막은 시간 서버 ${ev['서버']}ms · 클라 ${ev['클라']}ms · 망 ${ev['망']}ms`
          + ` (긴 프레임 ${F.frames.long50} · 튄 핑 ${V.spikes} = 클라 ${V.client}/서버 ${V.server}/망 ${V.net}/미상 ${V.unknown} · 서버가 늦게 보낸 틱 ${T.srv.spikes} · 늦게 받은 틱 ${T.rcv.spikes})`;   // 클라 막힘은 긴 프레임 · 서버는 서버 시계 · 망은 pong 셋
      const ua = (/Version\/[\d.]+.*Safari/.exec(F.ua) || /(Chrome|Firefox|Edg)\/[\d.]+/.exec(F.ua) || [F.ua.slice(0, 40)])[0];
      const H = F.heap;
      const MEM = _memLine();   // ★[T926] 캡처가 끝난 그 순간의 힙 · 캐시
      const txt = [
        `[렉 보고 · T913] ${F.at} · ${sec}초 · ${ua} · 화면 ${F.view.join('×')} ×${F.dpr} · 확대 ${F.zoom} · 존 ${F.zone}${F.hidden.length ? ' · ⚠탭 가려짐 ' + F.hidden.length + '번' : ''}`,
        `판정: ${verdict}`,
        `프레임: ${F.frames.n}판 · ${F.frames.fps}fps · p50 ${F.frames.p50} · p95 ${F.frames.p95} · max ${F.frames.max}ms · >50ms ${F.frames.long50} · >100ms ${F.frames.long100}`,
        `층(합 ms · 몫 %): ` + table.map((r) => `${r['층']} ${r['합 ms']}(${r['몫 %']}%)`).join(' · '),
        `그 밖 렌더 쪼갬(프레임당 ms · 그 밖 렌더 안 %): ` + split.map((r) => `${r['층']} ${r['프레임당 ms']}(${r['그 밖 렌더 안 %']}%)`).join(' · ')
          + (typeof T1446_ON !== 'undefined' ? ` · 화면 색인 ${T1446_ON ? '켬' : '끔'}` : ''),   // ★[T1446] 길 훑기 · 건물 훑기가 이 줄에 보인다
        LF.length ? `긴 프레임(>50ms ${LF.length}판)만 몫 %: ` + table.map((r) => `${r['층']} ${r['긴 프레임 몫 %']}`).join(' · ') : `긴 프레임(>50ms) 0`,
        H ? `GC 추정(힙이 준 판): ${H.gcFrames}판 · 그 판 브라우저 몫 ${H.gcOther}ms · 그중 긴 프레임 ${H.gcLong50}` : `GC 추정: 이 브라우저는 힙을 안 알려 준다(Safari) — 브라우저 몫에 들어 있다`,
        `틱: 받음 ${T.n}개 · 간격 p50 ${T.rcv.p50} · p95 ${T.rcv.p95} · max ${T.rcv.max}ms · 늦음 ${T.rcv.spikes} | 서버 보냄 간격 p50 ${T.srv.p50} · p95 ${T.srv.p95} · max ${T.srv.max}ms · 늦음 ${T.srv.spikes}`,
        `핑: ${F.pong.n}개 · p50 ${F.pong.rtt.p50} · p95 ${F.pong.rtt.p95} · max ${F.pong.rtt.max}ms · 몫 중앙 클라 ${F.parts.clientBlock.p50} · 서버 ${F.parts.server.p50} · 망 ${F.parts.net.p50}`,
        MEM.text,   // ★[T926] 힙 · 캐시 한 줄
      ].join('\n');
      const res = { verdict, main: quiet ? null : main, evidence: ev, table, split, text: txt, frame: F, mem: MEM.val };   // ★[T1446] split = 그 밖 렌더 쪼갬
      window.__lagReportText = txt; window.__lagReportResult = res;
      console.table(table);
      console.log(txt);
      console.log('[렉 보고] 위 글을 통째로 복사해 붙여 주면 된다 — 다시 보기: `__lagReportText`');
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => console.log('[렉 보고] 클립보드에도 넣었다'), () => {}); } catch (e) {}
      return res;
    });
  }
  // ★★[T1193 2026-11-06] **재민 Safari 링크 한 줄** — 주소 `lag=<초>`(예: `/?t1193=1&lag=30`)면 들어간 뒤 3초 쉬고 위 렉 보고를 그 초만큼 돌려
  //   **화면에 표 + 복사 단추**를 띄운다(콘솔을 안 열어도 된다). 글 끝에 그림판 한 줄(손잡이 · 화면 배율 · 뒤판 · 살아 있는 캔버스 넓이)을 붙인다.
  //   주소에 `lag` 이 없으면 아무 일도 안 한다(종전 `__lagReport()` 글 · 동작 그대로). 부르는 곳 = 99-main(최상위 실행문은 그 파일 하나 — T0-b).
  function _t1193Line() {
    const D = _hidpiDbg(), C = _t1193Cv ? _t1193Cv.sum() : null;
    const fade = (typeof _mtFadeCv !== 'undefined' && _mtFadeCv) ? +((_mtFadeCv.width * _mtFadeCv.height) / 1e6).toFixed(2) : 0;
    return `그림판(T1193): 손잡이 ${D && D.on ? '켬' : '끔'}(${_t1193Q != null ? '주소' : '서버'}) · 화면 배율 ${window.devicePixelRatio} → 뒤판 ×${HIDPI} · 본 판 ${canvas.width}×${canvas.height}(${D ? D.mpx : '-'}M화소)`
      + ` · 산 흐림 겹 ${fade}M화소 · 확대 ${ZOOM}` + (C ? ` · 살아 있는 캔버스 ${C.n}장 ${C.mpx}M화소` : '');
  }
  function _t1193LagLink() {
    const m = /[?&]lag=(\d+)/.exec(location.search); if (!m) return;
    const sec = Math.max(5, Math.min(600, +m[1] || 30));
    let el = null;
    const box = () => { if (el) return el; el = document.createElement('div'); el.id = 't1193Lag';
      el.style.cssText = 'position:fixed;left:12px;top:12px;z-index:99999;max-width:min(92vw,980px);max-height:80vh;overflow:auto;background:rgba(10,12,14,0.94);color:#e8e2d0;font:12px/1.5 ui-monospace,Menlo,monospace;padding:10px 12px;border:1px solid #8a7a50;white-space:pre-wrap';
      document.body.appendChild(el); return el; };
    const t0 = performance.now();
    const wait = setInterval(() => {
      if (typeof primaryZoneId === 'undefined' || !primaryZoneId || !_renderReady) return;   // 들어간 뒤(첫 그림)부터
      // ★[T1582] 첫 접속 표(T920)가 접속 눌림 → 첫 입력 가능까지 캡처 문(`__fcOn`)을 쥐고 있다 — 느린 회선에선 첫 그림 3초 뒤에도 아직 쥐고 있어 렉 보고가 "캡처가 이미 도는 중"으로 죽었다.
      //   그 창이 닫힐 때까지 기다린다(최대 60초 — 그래도 안 닫히면 종전대로 진행). 주소에 `lag` 이 없으면 이 줄에 오지도 않는다.
      if (window.__fcOn && performance.now() - t0 < 60000) return;
      clearInterval(wait);
      setTimeout(() => {
        const tA = performance.now();
        const tick = setInterval(() => { box().textContent = `렉 보고 — ${sec}초 재는 중입니다(남은 ${Math.max(0, Math.ceil(sec - (performance.now() - tA) / 1000))}초). 탭을 앞에 두고 평소처럼 노십시오.`; }, 500);
        _lagReport(sec).then((R) => {
          clearInterval(tick);
          const txt = R ? `${R.text}\n${_t1193Line()}` : `렉 보고를 못 냈습니다(캡처가 이미 도는 중) · ${_t1193Line()}`;
          if (R) { R.text = txt; window.__lagReportText = txt; R.t1193 = { line: _t1193Line(), hidpi: _hidpiDbg(), canvases: _t1193Cv ? _t1193Cv.sum() : null }; }
          const b = box(); b.textContent = '';
          const pre = document.createElement('pre'); pre.style.cssText = 'margin:0 0 8px;white-space:pre-wrap'; pre.textContent = txt; b.appendChild(pre);
          const btn = (label, fn) => { const x = document.createElement('button'); x.textContent = label; x.style.cssText = 'margin-right:8px;padding:4px 12px;font:13px system-ui;cursor:pointer'; x.onclick = fn; b.appendChild(x); return x; };
          const say = document.createElement('span'); say.style.cssText = 'margin-left:6px;color:#c9b77a';
          btn('복사', () => { const done = () => { say.textContent = '복사했습니다 — 채팅에 붙여 주십시오'; };
            try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, () => { selectAll(); }); return; } } catch (e) {}
            selectAll(); });
          const selectAll = () => { try { const r = document.createRange(); r.selectNodeContents(pre); const s2 = getSelection(); s2.removeAllRanges(); s2.addRange(r); document.execCommand && document.execCommand('copy'); say.textContent = '글을 골라 두었습니다 — ⌘C 로 복사해 주십시오'; } catch (e) {} };
          btn('닫기', () => { b.remove(); el = null; });
          b.appendChild(say);
        });
      }, 3000);
    }, 250);
    window.__t1193LagT0 = t0;
  }
  // ★★[T920 2026-10-24] **첫 접속 표** — 접속 눌림 → welcome → 첫 그림 → 첫 입력 가능까지 갈래별 ms · 받은 글자(welcome · 갈래별 메시지) ·
  //   페이지 적재(스크립트 · 그림 · 소리 · json — Resource Timing). 보는 법: 콘솔 `__loadReport()`(T913 `__lagReport` 와 같은 꼴 · 새 수 0).
  //   표시는 **첫 접속 한 번만** 찍는다(`_ldMark` — 이미 있으면 그대로). 창(눌림 → 첫 입력 가능) 동안만:
  //     · 받은 메시지를 그 자리에서 풀어 갈래 · 글자 수를 센다(`_ldRx` — 한 번 풀어 그대로 넘긴다 · 두 번 안 푼다)
  //     · T913 프레임 캡처의 층 계량을 켠다(`__fcOn` — 이미 누가 켰으면 안 건드린다) → 창 안 렌더 · 지면 · 물 · 산 · 자연물 · 몸 · HUD · 메시지 몫
  //   첫 입력 가능 = 첫 그림(welcome 뒤 첫 render) **다음 판의 머리** — 키 입력을 처음 처리하는 때(31-m-move loop 머리). 층 몫은 눌림 → 여기까지.
  //   가라앉음 = 그 뒤 **첫 짧은 프레임**(rAF 간격 ≤ 50ms — T913 의 긴 프레임 문턱) · 30초(T913 `__lagReport` 기본 창)를 넘으면 "안 가라앉음"으로 닫는다.
  //   받은 메시지는 눌림 → 가라앉음(또는 30초)까지 센다 — welcome 뒤 따라오는 청크 · 건물 · 자연물 묶음이 그 안에 든다.
  const _ld = { at: {}, rx: false, settled: false, types: {}, welcome: null, long: { n: 0, ms: 0, max: 0 }, prevLoop: 0, fcOwn: false, fc0: null, fc: null };
  function _ldMark(k) { if (_ld.at[k] == null) _ld.at[k] = performance.now(); }
  // ★★[T962 2026-10-27] **로비 막힘 표** — 로비(페이지 뜸 → "들어가기" 눌림 · 최대 30초) 동안 주 스레드가 50ms 넘게 막힌 판과,
  //   알려진 로비 일(굽기 · 풀기 · 넣기 · 셈)마다 [시작 · ms] 를 적어 막힌 판마다 **누가 몇 ms** 졌는지 붙인다(`__loadReport()` 맨 위 "로비" 줄 · 새 수 0).
  //   막힘 = 16ms 마다 다시 거는 setTimeout 의 실제 간격이 50ms 를 넘은 판(T948 자와 같은 꼴 — longtask 관찰자는 Safari 에 없다 · 숨은 탭은 안 센다).
  //   99-main 앞(스크립트 평가)은 이 자가 아직 안 돌 때다 — "스크립트 실행(00 → 99)" 한 줄로 따로 적는다(사이 내려받기 포함).
  const _lob = { t0: performance.now(), steps: [], blocks: [], prev: 0, on: false, end: null, mk: {} };   // mk = 때 표시(/zones 받음 · 마을 텍스처 셋 다 옴)
  function _lobStep(n, t0) { if (_lob.steps.length < 64) _lob.steps.push({ n, at: t0, ms: performance.now() - t0 }); }
  function _lobWatch() {                     // 99-main 이 한 번 부른다
    if (_lob.on) return;
    _lob.on = true; _lobStep('스크립트 실행(00-const → 99-main · 사이 내려받기 포함)', _lob.t0);
    _lob.prev = performance.now();
    const tick = () => {                     // 눌림 뒤 몫은 안 센다(눌림 처리 · 들어가기는 첫 접속 표 몫) — 눌림을 품은 판은 눌림까지만
      const now = performance.now(), c = _ld.at.click, end = c != null && c < now ? Math.max(c, _lob.prev) : now, gap = end - _lob.prev;
      if (gap > 50 && !document.hidden && _lob.blocks.length < 64) _lob.blocks.push({ at: _lob.prev, ms: gap });
      _lob.prev = now;
      if (c != null || now - _lob.t0 > 30000) { _lob.end = end; return; }
      setTimeout(tick, 16);
    };
    setTimeout(tick, 16);
  }
  function _lobTable() {                     // 막힌 판마다 겹친 로비 일(겹친 ms) · 남은 몫 = 표시 없음(스크립트 · 배치 · 해독 · GC)
    const end = _lob.end != null ? _lob.end : performance.now();
    const S = _lob.steps.filter((s) => s.ms >= 1);
    const blocks = _lob.blocks.map((b) => {
      const who = []; let got = 0;
      for (const s of S) { const ov = Math.min(b.at + b.ms, s.at + s.ms) - Math.max(b.at, s.at); if (ov >= 1) { who.push({ n: s.n, ms: +ov.toFixed(0) }); got += ov; } }
      if (b.ms - got >= 5) who.push({ n: '표시 없음', ms: +(b.ms - got).toFixed(0) });
      who.sort((x, y) => y.ms - x.ms);
      return { at: +b.at.toFixed(0), ms: +b.ms.toFixed(0), who };
    });
    const by = {}; for (const b of blocks) for (const w of b.who) by[w.n] = (by[w.n] || 0) + w.ms;
    const rank = Object.entries(by).map(([n, ms]) => ({ n, ms })).sort((x, y) => y.ms - x.ms);
    const steps = S.map((s) => ({ n: s.n, at: +s.at.toFixed(0), ms: +s.ms.toFixed(1) })).sort((x, y) => y.ms - x.ms);
    const sum = blocks.reduce((a, b) => a + b.ms, 0), max = blocks.reduce((a, b) => Math.max(a, b.ms), 0);
    const mk = {}; for (const k in _lob.mk) mk[k] = +_lob.mk[k].toFixed(0);
    // ★[T982 ②] 첫 배치(스크립트 앞) 견줌 재료 — 문서 받음 · 첫 스크립트 시작(00-const) · 첫 그림(FCP) · DOMContentLoaded (상자 크롬 추적의 첫 Layout 판과 맥 Safari 를 견준다)
    const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || null;
    const fcpE = (performance.getEntriesByType && performance.getEntriesByType('paint').find((e) => e.name === 'first-contentful-paint')) || null;
    const first = { resp: nav ? +nav.responseEnd.toFixed(0) : null, script0: +_lob.t0.toFixed(0), fcp: fcpE ? +fcpE.startTime.toFixed(0) : null, dcl: nav && nav.domContentLoadedEventStart ? +nav.domContentLoadedEventStart.toFixed(0) : null };
    return { span: +(end - _lob.t0).toFixed(0), n: blocks.length, sum, max, blocks, rank, steps, mk, first, vil: _lob.vil || null };
  }
  function _lobLines() {
    const L = _lobTable(), top = L.blocks.slice().sort((a, b) => b.ms - a.ms).slice(0, 6);
    return [
      `로비 막힘(T962 · 뜸 → 눌림 ${L.span}ms${_lob.end == null ? ' · 아직 로비' : ''}): >50ms ${L.n}판 · 합 ${L.sum}ms · 최대 ${L.max}ms · 1위 ${L.rank[0] ? L.rank[0].n + ' ' + L.rank[0].ms + 'ms' : '-'}${L.vil ? ` · 마을 그림 굽기 ${L.vil}` : ''}`,
      `로비 막힌 판(큰 순): ` + (top.length ? top.map((b) => `@${b.at} ${b.ms}ms[${b.who.map((w) => w.n + ' ' + w.ms).join(' · ')}]`).join(' / ') : '없음'),
      `로비 일 ms: ` + L.steps.slice(0, 10).map((s) => `${s.n} ${s.ms.toFixed(0)}`).join(' · '),
      `첫 배치(스크립트 앞 · T982): 문서 받음 ${L.first.resp == null ? '-' : L.first.resp}ms → 첫 스크립트 ${L.first.script0}ms · 첫 그림(FCP) ${L.first.fcp == null ? '-' : L.first.fcp}ms · DOMContentLoaded ${L.first.dcl == null ? '-' : L.first.dcl}ms`,
    ];
  }
  function _ldFcSnap() { return { r: window.__fcRenderMs || 0, m: window.__fcMsgMs || 0, mn: window.__fcMsgN || 0, tile: +(window._tileAcc || 0), water: +(window._waterAcc || 0),
    mt: +(window._mtAcc || 0), nat: +(window._natAcc || 0), ent: +(window._entAcc || 0), hud: +(window._hudAcc || 0) }; }
  function _ldOpen() {                       // 접속 눌림 — 첫 번만
    if (_ld.at.click != null) return;
    _ldMark('click'); _ld.rx = true;
    if (!window.__fcOn) { window.__fcRenderMs = 0; window.__fcMsgMs = 0; window.__fcMsgN = 0; window.__fcPong = null; window.__fcTick = null; window.__fcOn = true; _ld.fcOwn = true; }
    _ld.fc0 = _ldFcSnap();
  }
  function _ldInput() {                      // 첫 입력 가능 — 층 몫 창을 닫는다
    _ldMark('input');
    const a = _ld.fc0 || {}, b = _ldFcSnap(); _ld.fc = {}; for (const k in b) _ld.fc[k] = +(b[k] - (a[k] || 0)).toFixed(1);
    if (_ld.fcOwn) { window.__fcOn = false; _ld.fcOwn = false; }
  }
  function _ldClose(settled) { _ldMark('settle'); _ld.settled = !!settled; _ld.rx = false; }   // 가라앉음(또는 30초) — 창 전체를 닫는다
  function _ldRx(data) {                     // 창 안 주 소켓 메시지 — 풀어 세고 그대로 돌려준다
    const t0 = performance.now(); const m = JSON.parse(data); const pm = performance.now() - t0;
    const k = (m && m.type) || '?', e = _ld.types[k] || (_ld.types[k] = { n: 0, chars: 0, parseMs: 0 });
    e.n++; e.chars += data.length; e.parseMs += pm;
    if (k === 'welcome' && !_ld.welcome) { _ld.at.welcomeRx = t0; _ld.welcome = { chars: data.length, parseMs: +pm.toFixed(1) }; }
    return m;
  }
  let _ldDrew = false;                      // ★[T1657] 이번 판 render() 가 세계를 그렸나(34-m-renderloop 가 세운다)
  function _ldFrame(afterRender) {           // 31-m-move loop() — 판마다(창이 열려 있을 때만 일한다)
    if (!_ld.rx) return;
    const now = performance.now();
    //   ★[T1657] 첫 그림 = 세계를 실제로 그린 첫 판 — render() 가 그리기 전에 돌아간 판(주 존 · meta 없음 · 첫 프레임 미룸)은 안 센다(`_ldDrew` 는 render 가 세운다)
    if (afterRender) { if (_ldDrew && _ld.at.welcomeDone != null && _ld.at.frame1 == null) _ld.at.frame1 = now; _ldDrew = false; return; }
    const dt = _ld.prevLoop ? now - _ld.prevLoop : 0; _ld.prevLoop = now;
    if (_ld.at.frame1 == null) return;
    if (_ld.at.input == null) _ldInput();
    if (dt > 50) { _ld.long.n++; _ld.long.ms += dt - 16.7; if (dt > _ld.long.max) _ld.long.max = dt; if (now - _ld.at.frame1 > 30000) _ldClose(false); return; }
    if (dt > 0) _ldClose(true);
  }
  function _loadReport() {
    const at = _ld.at;
    if (at.click == null) {   // ★[T962] 눌리기 전 = 로비 줄만
      const txt = [`[로비 · T962] ${navigator.userAgent.slice(0, 80)}`].concat(_lobLines()).join('\n');
      window.__loadReportText = txt; window.__loadReportResult = { lobby: _lobTable(), text: txt };
      console.log(txt); console.log('[첫 접속] 아직 "들어가기"를 안 눌렀다 — 위는 로비 줄만 · 들어간 뒤 다시 치면 첫 접속 표가 붙는다');
      return Promise.resolve(window.__loadReportResult);
    }
    const wait = () => new Promise((res) => { const iv = setInterval(() => { if (_ld.at.settle != null) { clearInterval(iv); res(); } }, 200); });
    return (at.settle != null ? Promise.resolve() : (console.log('[첫 접속] 가라앉기를 기다린다(최대 30초)…'), wait())).then(() => {
      const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || null;
      const dcl = nav ? nav.domContentLoadedEventEnd : null, ld = nav ? nav.loadEventEnd : null;
      const d = (x, y) => (x == null || y == null ? null : +(y - x).toFixed(0));
      const stages = [
        ['페이지 적재(문서 → DOMContentLoaded)', 0, dcl], ['페이지 적재(→ load · 그림 · 소리 포함)', dcl, ld],
        ['인증(/auth)', at.auth0, at.auth1], ['소켓 열기', at.ws, at.open], ['welcome 기다림(서버)', at.open, at.welcomeRx],
        ['welcome 풀기(JSON)', 0, _ld.welcome ? _ld.welcome.parseMs : null], ['welcome 처리', at.welcomeRx != null && _ld.welcome ? at.welcomeRx + _ld.welcome.parseMs : null, at.welcomeDone],
        ['첫 그림(welcome 뒤 첫 render)', at.welcomeDone, at.frame1], ['첫 입력 가능(다음 판 머리)', at.frame1, at.input],
        [_ld.settled ? '가라앉음(첫 짧은 프레임)' : '가라앉음(30초 안에 안 됨)', at.input, at.settle],
      ].map(([k, x, y]) => ({ '갈래': k, 'ms': d(x, y) }));
      const total = d(at.click, at.input);
      const pick = stages.slice(2, 9).filter((r) => r.ms != null).sort((a, b) => b.ms - a.ms)[0] || null;   // 눌림 → 첫 입력 가능 안의 갈래(가라앉음은 따로 적는다)
      // 창 안 층 몫(T913 계량 — 눌림 → 첫 입력 가능)
      const F = _ld.fc || {}, restR = Math.max(0, (F.r || 0) - (F.tile || 0) - (F.water || 0) - (F.mt || 0) - (F.nat || 0) - (F.ent || 0));
      const layers = [['지면', F.tile], ['물', F.water], ['산(굽기·수집)', F.mt], ['자연물(수집)', F.nat], ['몸(그리기)', F.ent], ['그 밖 렌더', restR], ['HUD·미니맵', F.hud], ['메시지 처리', F.m]]
        .map(([k, v]) => ({ '층': k, 'ms': +(+(v || 0)).toFixed(0) }));
      const topL = layers.slice().sort((a, b) => b.ms - a.ms)[0];
      // 받은 메시지(창 안 · 주 소켓)
      const T = Object.entries(_ld.types).map(([k, e]) => ({ '갈래': k, '개': e.n, '글자': e.chars, '풀기 ms': +e.parseMs.toFixed(1) })).sort((a, b) => b['글자'] - a['글자']);
      const wsChars = T.reduce((a, r) => a + r['글자'], 0);
      // 페이지 적재 — Resource Timing(받은 바이트 = transferSize · 없으면 encodedBodySize)
      const R = (performance.getEntriesByType ? performance.getEntriesByType('resource') : []);
      const grp = (e) => { const u = e.name.split('?')[0].toLowerCase();
        if (/\.(ogg|mp3|m4a|wav|aac|flac|opus)$/.test(u) || e.initiatorType === 'audio') return '소리';
        if (/\.(png|webp|jpg|jpeg|gif|svg)$/.test(u) || e.initiatorType === 'img') return '그림';
        if (/\.js$/.test(u) || e.initiatorType === 'script') return '스크립트';
        if (/\.json$/.test(u)) return 'json(지형 · 앵커)';
        if (/\.css$/.test(u) || e.initiatorType === 'link') return 'css';
        return '그 밖'; };
      const G = {};
      for (const e of R) { const g = grp(e), o = G[g] || (G[g] = { n: 0, bytes: 0, decoded: 0, end: 0, afterClick: 0 });
        o.n++; o.bytes += e.transferSize || e.encodedBodySize || 0; o.decoded += e.decodedBodySize || 0; if (e.responseEnd > o.end) o.end = e.responseEnd; if (e.responseEnd > at.click) o.afterClick++; }
      const res = Object.entries(G).map(([k, o]) => ({ '갈래': k, '개': o.n, 'KB(받음)': +(o.bytes / 1024).toFixed(0), 'KB(풀림)': +(o.decoded / 1024).toFixed(0), '마지막 도착 ms': +o.end.toFixed(0), '눌림 뒤 도착': o.afterClick }))
        .sort((a, b) => b['KB(받음)'] - a['KB(받음)']);
      const top = T.slice(0, 6).map((r) => `${r['갈래']} ${r['개']}개 ${(r['글자'] / 1024).toFixed(0)}K`).join(' · ');
      const ua = (/Version\/[\d.]+.*Safari/.exec(navigator.userAgent) || /(Chrome|Firefox|Edg)\/[\d.]+/.exec(navigator.userAgent) || [navigator.userAgent.slice(0, 40)])[0];
      const verdict = pick ? `1위 ${pick['갈래']} ${pick.ms}ms(눌림 → 첫 입력 ${total}ms 중)` + (/첫 (그림|입력)/.test(pick['갈래']) && topL ? ` · 그 창 안 층 1위 ${topL['층']} ${topL.ms}ms` : '') : '표 없음';
      const txt = [
        `[첫 접속 · T920] ${new Date(performance.timeOrigin + at.click).toISOString()} · ${ua} · 화면 ${innerWidth}×${innerHeight} ×${window.devicePixelRatio} · 존 ${typeof primaryZoneId !== 'undefined' ? primaryZoneId : '-'}`,
        `판정: ${verdict}`,
      ].concat(_lobLines(), [
        `갈래 ms: ` + stages.map((r) => `${r['갈래']} ${r.ms == null ? '-' : r.ms}`).join(' · '),
        `눌림 → 첫 입력 ${total}ms · 그 뒤 가라앉기까지 ${d(at.input, at.settle)}ms${_ld.settled ? '' : '(30초 안에 안 가라앉음 — 늘 긴 프레임 · `__lagReport()` 로 볼 것)'} · 첫 그림 뒤 긴 프레임(>50ms) ${_ld.long.n}판 · 막은 ${_ld.long.ms.toFixed(0)}ms · 최대 ${_ld.long.max.toFixed(0)}ms`,
        `층 ms(눌림 → 첫 입력): ` + layers.map((r) => `${r['층']} ${r.ms}`).join(' · '),
        _ld.prewarm ? `지면 준비 데우기(로비 · T937): 맨땅 마스크 ${_ld.prewarm.mask == null ? '못 함' : _ld.prewarm.mask + 'ms'} · 풀 잎 가르기 ${_ld.prewarm.grass == null ? '못 함' : _ld.prewarm.grass + 'ms'}${_ld.prewarm.slice ? ` · 쪼갬(T991) ${_ld.prewarm.slice.n}판 · 판 최대 ${_ld.prewarm.slice.max}ms · 벽시계 ${_ld.prewarm.slice.wall == null ? '아직' : _ld.prewarm.slice.wall + 'ms'}` : ''}${_ld.prewarm.at != null && at.click != null && _ld.prewarm.at > at.click ? ' (눌림 뒤에 시작)' : ''}` : `지면 준비 데우기: 끔(첫 타일이 한다)`,
        `받은 메시지(주 소켓 · 눌림 → 가라앉음): ${T.reduce((a, r) => a + r['개'], 0)}개 ${(wsChars / 1024).toFixed(0)}K글자 — welcome ${_ld.welcome ? (_ld.welcome.chars / 1024).toFixed(0) + 'K' : '-'} · ${top}`,
        `페이지 적재: ` + res.map((r) => `${r['갈래']} ${r['개']}개 ${r['KB(받음)']}KB(눌림 뒤 ${r['눌림 뒤 도착']})`).join(' · ') + ` · load ${ld == null ? '-' : ld.toFixed(0)}ms · 로비에서 누르기까지 ${ld == null ? '-' : (at.click - ld).toFixed(0)}ms(사람)`,
      ]).join('\n');
      const out = { verdict, total, settled: !!_ld.settled, lobby: _lobTable(), stages, layers, long: { n: _ld.long.n, ms: +_ld.long.ms.toFixed(0), max: +_ld.long.max.toFixed(0) }, msgs: T, resources: res, at: Object.assign({}, at), welcome: _ld.welcome, text: txt };
      window.__loadReportText = txt; window.__loadReportResult = out;
      console.table(stages); console.table(layers); console.table(res);
      console.log(txt);
      console.log('[첫 접속] 위 글을 통째로 복사해 붙여 주면 된다 — `copy(__loadReportText)`');
      return out;
    });
  }
// @@moved:491
  // Phase 14.41: 사망/구조
  let myIsDown = false;
  let myDownedAt = 0;
  let myDownRescueWindowMs = 10000;
  let myRespawnOptions = [];      // [{ claimId, kind, x, y }]
  let myDownSource = '';         // ★[T2118 ④] 쓰러진 까닭(`player_downed.source` 그대로 · 화면 글은 50-i-panel `t2118DownCause`)
  let myDownWakeAt = 0;           // ★[T563] 깨어남이 정해진 뒤의 시각(performance.now 기준 · 0 = 아직 안 정해짐)
  let myDownWakeName = null;      // ★[T563] 깨어날 자리 이름(서버 `down_wake`)
  let myDownChosen = false;       // ★[T563] 버튼을 눌렀다(서버 답 전 — 다시 못 누른다)
  const downStates = new Map();    // pid -> true (다운된 다른 플레이어)
  // Phase 14.42-a: home zone (영구 부활 fallback)
  let myHomeZone = null;
  let myHomeX = null, myHomeY = null;

  // === Phase 14.45: 위도 biome — 극지 빙하 + 툰드라 그라데이션 ===
  // 서버 ICE_BAND_PX와 일치. 그 바깥 TUNDRA_BAND_PX까지 보간.
  const ICE_BAND_PX = 1500; // v8: 800→1500
  const TUNDRA_BAND_PX = 2500;
  const ICE_COLOR = '#dde8f0'; // 약간 푸르스름한 흰색
  function _h2i(c) { return parseInt(c.slice(1), 16); }
  function _mixHex(a, b, t) {
    const pa = _h2i(a), pb = _h2i(b);
    const r = Math.round(((pa>>16)&255) * (1-t) + ((pb>>16)&255) * t);
    const g = Math.round(((pa>>8)&255)  * (1-t) + ((pb>>8)&255)  * t);
    const bl = Math.round((pa&255)      * (1-t) + (pb&255)      * t);
    return '#' + ((r<<16)|(g<<8)|bl).toString(16).padStart(6, '0');
  }
  // 타일 틴트 합성색 캐시 — 매 프레임 ~7천 타일 × _mixHex(hex 파싱) 반복 제거. 색 조합 정적.
  const _tintBlendCache = new Map();
  function blendTint(base, tint, t) {
    const k = base + '|' + tint + '|' + t;
    let c = _tintBlendCache.get(k);
    if (c === undefined) { c = _mixHex(base, tint, t); _tintBlendCache.set(k, c); }
    return c;
  }
  // 절대 월드 y에 따라 색 보정. totalHeight = 전체 월드 높이 (남북 합).
  function latitudeColor(absY, totalH, baseColor) {
    const distFromPole = Math.min(absY, totalH - absY);
    if (distFromPole >= TUNDRA_BAND_PX) return baseColor;
    if (distFromPole <= ICE_BAND_PX)    return ICE_COLOR;
    const t = (distFromPole - ICE_BAND_PX) / (TUNDRA_BAND_PX - ICE_BAND_PX);
    return _mixHex(ICE_COLOR, baseColor, t);
  }

  // === Phase 14.46-b-mini: 해안선 water tiles (서버 chunk.js generateCoastlineWaterTiles와 동일 알고리즘) ===
  const COASTLINE_BASE = 6000, COASTLINE_NOISE = 5000;
  // 2D 월드좌표 value noise — 서버 chunk.js와 동일. "가장 가까운 바다점"에서 샘플 → 변/꼭짓점/존경계 솔기 없음.
  function _coastHash2(ix, iy, oct) {
    let h = 5381;
    h = ((h * 33) ^ ix) >>> 0; h = ((h * 33) ^ iy) >>> 0; h = ((h * 33) ^ oct) >>> 0;
    return (((h * 9301 + 49297) >>> 0) % 1000) / 1000;
  }
  function _vnoise2(x, y, step, oct) {
    const gx = x / step, gy = y / step;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    const fx = gx - ix, fy = gy - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const n00 = _coastHash2(ix, iy, oct), n10 = _coastHash2(ix + 1, iy, oct);
    const n01 = _coastHash2(ix, iy + 1, oct), n11 = _coastHash2(ix + 1, iy + 1, oct);
    const a = n00 * (1 - ux) + n10 * ux, b = n01 * (1 - ux) + n11 * ux;
    return a * (1 - uy) + b * uy;
  }
  function _coastFbm2D(x, y) { return _vnoise2(x, y, 3200, 1) * 0.50 + _vnoise2(x, y, 960, 2) * 0.32 + _vnoise2(x, y, 320, 3) * 0.18; }
  function _coastSmoothNoise2D(x, y) { return (_coastFbm2D(x, y) - 0.5) * 2; }
  function clientFindZoneAt(absX, absY) {
    for (const z of Object.values(zonesMeta)) {
      if (absX >= z.worldOffsetX && absX < z.worldOffsetX + z.zoneWidth &&
          absY >= z.worldOffsetY && absY < z.worldOffsetY + z.zoneHeight) return z;
    }
    return null;
  }
  // ★[T591 · 식 — 서버 chunk.js `_coastBandKAt` 미러] 존별 띠 배수 — ★[T588 추신2] 함수 한 자리로 뺐다(연산·차례 그대로 · 비트 동일) ·
  //   손잡이 켬 길(CoastShape)도 이 함수를 받아 같은 배수 위에 구간 성격을 얹는다.
  function _coastBandKOf(zone) { return (typeof zone.coastBandK === 'number' && zone.coastBandK > 0 && zone.coastBandK !== 1) ? zone.coastBandK : 1; }
  function _coastInOcean(oceanRects, x, y) { for (let oi = 0; oi < oceanRects.length; oi++) { const O = oceanRects[oi]; if (x >= O.x0 && x < O.x1 && y >= O.y0 && y < O.y1) return true; } return false; }
  function _coastLandRamp(zone, ax, ay, oceanRects, maxDist) {
    const zx0 = zone.worldOffsetX, zy0 = zone.worldOffsetY, zx1 = zx0 + zone.zoneWidth, zy1 = zy0 + zone.zoneHeight;
    let d = Infinity;
    if (!_coastInOcean(oceanRects, zx0 - 1, ay)) d = Math.min(d, ax - zx0);
    if (!_coastInOcean(oceanRects, zx1 + 1, ay)) d = Math.min(d, zx1 - ax);
    if (!_coastInOcean(oceanRects, ax, zy0 - 1)) d = Math.min(d, ay - zy0);
    if (!_coastInOcean(oceanRects, ax, zy1 + 1)) d = Math.min(d, zy1 - ay);
    return Math.min(1, d / maxDist);
  }
  function _coastBandKAt(zone, bandK, ax, ay, oceanRects, maxDist) {
    if (bandK === 1) return 1;
    return 1 + (bandK - 1) * _coastLandRamp(zone, ax, ay, oceanRects, maxDist);
  }
  // ★[T604 추신2 · 서버 chunk.js `_coastShiftAt` 미러] 존별 해안 평행이동 `coastShift`(셀 · 기본 0) — 같은 비탈로 이웃 뭍 변에서 0
  function _coastShiftOf(zone) { return (typeof zone.coastShift === 'number' && zone.coastShift > 0) ? zone.coastShift : 0; }
  function _coastShiftAt(zone, shiftCells, ax, ay, oceanRects, maxDist, tileSize) {
    if (shiftCells === 0) return 0;
    const S = shiftCells * tileSize;
    // ★[T637 2026-10-04 · 재민 "한반도-닛폰 해안선은 불연속"] **잇는 폭 = `COASTLINE_BASE`**(띠의 평균 깊이 6,000px = 187.5셀 · 새 수 0) —
    //   종전 잇는 폭 = 이동 그 값(90셀 → 45° 비탈)이라 경계 앞 90셀 안에서 해안이 80셀 가까이 꺾여 계단처럼 보였다. 띠 깊이 자 안에서 풀면
    //   기울기 90/187.5 ≈ 0.48 — 경계 열에서 0(이웃 존 띠와 그대로 이음) · 187.5셀 들어가면 다 이동. 8셀(HANDOFF_COMMIT)은 더 가파르고, 이동 값은 지금 그 꺾임이다.
    return S * _coastLandRamp(zone, ax, ay, oceanRects, COASTLINE_BASE);   // = S × min(1, 뭍 이웃 변까지 거리 ÷ 띠 평균 깊이) · maxDist 는 안 쓴다
  }
  function computeCoastlineWaterTiles(zone, tileSize) {
    const waterTiles = new Set();
    if (zone.isOcean) return waterTiles;
    const oceanRects = Object.values(zonesMeta).filter(z => z.isOcean).map(z => ({ x0: z.worldOffsetX, y0: z.worldOffsetY, x1: z.worldOffsetX + z.zoneWidth, y1: z.worldOffsetY + z.zoneHeight }));
    if (!oceanRects.length) return waterTiles;
    // ★[T588] 해안 구간 성격 — 서버 손잡이 `T588_COAST`(welcome `uiCfg.coast588` = 'a'|'b' · ★T604 추신3 기본 'b' · '0' = 지금 식)가 켜져 있으면 서버와 **같은 파일**
    //   (`public/coast-shape.js` — 서버 `chunk.js` 도 이 파일을 부른다 · 사본 0)로 굽는다. 지금 식은 함수로 넘긴다(아래 깊이 한 줄과 같은 식).
    //   끔('0' · 칸 없음)이면 아래 지금 식 그대로(★추신3 — 평행이동도 안 먹는다 · 끔 = 지금 바이트).
    const _c588 = (uiCfg && uiCfg.coast588) || '';
    if ((_c588 === 'a' || _c588 === 'b') && typeof CoastShape !== 'undefined') {
      const _mx = COASTLINE_BASE + COASTLINE_NOISE;
      return CoastShape.generate(zone, tileSize, oceanRects, zonesMeta, COASTLINE_BASE, COASTLINE_NOISE,
        (bnx, bny) => COASTLINE_BASE + _coastSmoothNoise2D(bnx, bny) * COASTLINE_NOISE,
        { variant: _c588, bandK: (z, ax, ay) => _coastBandKAt(z, _coastBandKOf(z), ax, ay, oceanRects, _mx),
          bandShift: (z, ax, ay) => _coastShiftAt(z, _coastShiftOf(z), ax, ay, oceanRects, _mx, tileSize),   // ★[T588 추신2] T591 배수 위에 · ★[T604 추신2] 평행이동
          keepPx: handoffCommit });   // ★[T604 추신3] 경계 앞 바다 지킴 폭 = 서버가 준 핸드오프 겹침 띠(박힌 수 0)
    }
    const cols = Math.ceil(zone.zoneWidth / tileSize);
    const rows = Math.ceil(zone.zoneHeight / tileSize);
    const maxDist = COASTLINE_BASE + COASTLINE_NOISE, maxDist2 = maxDist * maxDist;
    // ★[T591] 존별 띠 배수(서버 chunk.js 와 같은 식 · 뭍 이웃 변에서 1 로 돌아감) — 칸이 없으면 1(종전)
    const _bandK = _coastBandKOf(zone);   // ★[T588 추신2] 식은 위 `_coastBandKAt` 한 자리(비트 동일) · ★[T604 추신3] 끔(이 줄)은 평행이동을 안 먹는다 — 끔 = 지금 바이트
    for (let ty = 0; ty < rows; ty++) {
      const absY = zone.worldOffsetY + ty * tileSize;
      const wty = Math.floor(absY / tileSize);
      const distN = ty * tileSize, distS = (rows - 1 - ty) * tileSize;
      for (let tx = 0; tx < cols; tx++) {
        const absX = zone.worldOffsetX + tx * tileSize;
        const wtx = Math.floor(absX / tileSize);
        const distW = tx * tileSize, distE = (cols - 1 - tx) * tileSize;
        if (Math.min(distW, distE, distN, distS) > maxDist) continue;
        // 가장 가까운 바다점 (변 + 꼭짓점)
        const ax = absX + tileSize / 2, ay = absY + tileSize / 2;
        let bd2 = maxDist2, bnx = 0, bny = 0, hit = false;
        for (let oi = 0; oi < oceanRects.length; oi++) {
          const O = oceanRects[oi];
          const nx = ax < O.x0 ? O.x0 : (ax > O.x1 ? O.x1 : ax);
          const ny = ay < O.y0 ? O.y0 : (ay > O.y1 ? O.y1 : ay);
          const dx = ax - nx, dy = ay - ny, d2 = dx * dx + dy * dy;
          if (d2 < bd2) { bd2 = d2; bnx = nx; bny = ny; hit = true; }
        }
        if (!hit) continue;
        const dist = Math.sqrt(bd2);
        const depth = COASTLINE_BASE + _coastSmoothNoise2D(bnx, bny) * COASTLINE_NOISE; // 바다점 월드좌표 2D 노이즈 → 솔기 없음
        const _k = _coastBandKAt(zone, _bandK, ax, ay, oceanRects, maxDist);
        if (dist < depth * _k) waterTiles.add(`${tx}_${ty}`);
      }
    }
    return waterTiles;
  }
  // zonesMeta 받으면 모든 zone water tiles 미리 계산. zonesMeta 갱신 시 다시 호출.
  const waterTilesByZone = {}; // { zoneId: Set("tx_ty") }
  let _coast588At = '';         // ★[T588] 지금 물칸을 구운 손잡이 값 — welcome `uiCfg.coast588` 이 다르면 다시 굽는다(30-n-net)
  const _waterCellCache = new Map(); // "zid_tx_ty" → bool (isWaterAtAbs perf 캐시)
  const _terrainAppliedZones = new Set(); // Phase 5-K: hardcoded terrain 이미 적용한 zone — welcome 재적용/캐시클리어 스킵
  // Phase 5-G+: 전체 hardcoded terrain 선로딩 — welcome은 접속 zone 것만 줘서
  // bigMap에서 미접속 이웃 zone의 강이 procedural로 그려져 경계에서 끊겨 보이는 문제 해결
// @@moved:600
  function precomputeAllWaterTiles() {
    const TS = 32;
    _waterCellCache.clear(); // zonesMeta 갱신 — 셀 단위 캐시 무효화
    _natChunk.clear();       // ★[배치 21] 자연물 청크 배치
    _shoreTiles.clear(); _prismCell.clear();   // ★[T2338] 물가 단면 칸 표도 지형 파생
    _rockCellCache.clear();
    _groundTiles.clear();   // ★[배치 19] 지면 베이크도 함께
    _coast588At = (uiCfg && uiCfg.coast588) || '';
    for (const z of Object.values(zonesMeta)) {
      waterTilesByZone[z.id] = computeCoastlineWaterTiles(z, TS);
    }
    try { loadStreams(); } catch (e) {}   // ★[T585] 존 목록이 바뀌면 새 존의 개울도(이미 받은 존은 건너뛴다)
  }
  // ★★[T947 2026-10-27 · ★T961 켬 기본 — PM 10-27] 손잡이 `T947_CELL_BOX`(서버 env → welcome `uiCfg.cellBox` · 기본 켬 · 되돌림 `=0` 이면 칸이 없고 아래 둘은 불리지도 않는다 = 종전 그대로).
  //   첫 그림 안 물 · 바위 **첫 조회**(칸 캐시에 없던 칸)의 값은 정본 술어(`Terrain.isWaterCellLocal` · `isRockCellLocal`)가 낸다 —
  //   크롬 · WebKit 세 판씩 물 1,068~2,080칸 · 바위 4,797칸 · 정본 시간 크롬 302~358ms · WebKit 205~317ms(보고/T947 §1 · T937 회부 2 "첫 그림 다음 1위").
  //   술어는 콜라이더 정본이라 느리다고 고치지 않는다(인계/R1 "하지 말 것") ⇒ **덜 부른다**: 켬 = 정본이 참을 낼 수 있는 곳을 넉넉히 덮는
  //   상자(`public/cell-env.js` — 호수 기각 상자 · 강 · 능선 선분 상자 · 경계 이웃 것 포함) 밖의 칸은 정본을 안 부르고 거짓으로 둔다.
  //   상자 안 칸은 정본을 그대로 부른다. 캐시에 넣는 값 · 열쇠 · T926 자리 칸 적기는 끔과 같다(바뀌는 것은 정본을 부르는 수뿐).
  //   상자는 존마다 그 존 지형 객체(`ZONE_TERRAIN[zid]`)에서 한 번 짓고, 객체가 바뀌면(setHardcoded · zonesMeta) 다시 짓는다.
  //   격자 칸 한 변 = 배치 20 B 강 구간 색인의 `_segGrid.B`(10-r1-terrain · 새 수 0). 같은 값 증명: `scripts/t947-cell-box-eq.js`(존 칸 전부 · 정본과 견줌).
  function t947On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.cellBox === true); }
  const _t947Env = new Map();     // zid → { t: 지은 때의 지형 객체, env }
  function _t947Maybe(zid, x, y, rock) {   // 거짓 = 정본이 거짓을 낼 칸 · 참 = 모름(정본을 부른다)
    const T = window.Terrain, CE = window.CellEnv;
    if (!T || !CE || typeof _segGrid === 'undefined') return true;
    const t = T.ZONE_TERRAIN[zid]; if (!t) return true;
    let e = _t947Env.get(zid);
    if (!e || e.t !== t) { e = { t, env: CE.build(t, _segGrid.B) }; _t947Env.set(zid, e); }
    return rock ? CE.maybeRock(e.env, x, y) : CE.maybeWater(e.env, x, y);
  }
  // 절대 좌표에서 물 여부 판정 (콜라이더 + 렌더용)
  // perf fix: 셀 단위 캐시 — 타일 루프가 매 프레임 ~9천 타일 × hardcoded 강 251 세그먼트
  // 점-선분 거리 계산을 반복해서 fps 10까지 떨어지던 문제. 지형은 정적이라 캐시 안전.
  // (terrain 갱신 — setHardcoded/zonesMeta 변경 — 시 _waterCellCache.clear() 필수)
  function isWaterAtAbs(absX, absY, zHint) {
    const z = zHint || clientFindZoneAt(absX, absY);
    if (!z) return false;
    if (z.isOcean) return true;
    const tx = Math.floor((absX - z.worldOffsetX) / 32);
    const ty = Math.floor((absY - z.worldOffsetY) / 32);
    const key = z.id + '_' + tx + '_' + ty;
    const hit = _waterCellCache.get(key);
    if (hit !== undefined) return hit;
    let v = false;
    const set = waterTilesByZone[z.id];
    if (set && set.has(`${tx}_${ty}`)) v = true;
    // Phase 5-2-mini: inland water (강·호수) — terrain.js 동적 검사.
    // cell center로 검사 (시각과 콜라이더 일치).
    else if (window.Terrain) {
      v = (t947On() && !_t947Maybe(z.id, tx * 32 + 16, ty * 32 + 16, false)) ? false : window.Terrain.isWaterCellLocal(z.id, tx * 32 + 16, ty * 32 + 16);   // ★[T947] 켬 — 상자 밖 칸은 정본을 안 부른다(답이 거짓으로 정해진 칸 · 아래 `_t947Maybe` 머리말)
    }
    if (_waterCellCache.size > 300000) _waterCellCache.clear(); // 메모리 가드 (~15MB 상한)
    _waterCellCache.set(key, v);
    if (t926On()) _cellBkPut(z, tx, ty, key, false);   // ★[T926] 켬 — 열쇠를 자리 칸에 적는다(아래 `_cellBkSweep` 가 지운다)
    return v;
  }
  // ★★[T585] 개울 — 존이 구운 1비트 래스터(`GET <존>/streams.bin` · 서버 `server/streams.js isStreamCell` 과 같은 비트 · 사본 0).
  //   그림(연한 파랑 · 큰 물과 다른 얕은 물)과 걸음 예측(개울 칸 ×`uiCfg.streamSlow` — 서버 `move-model groundMult` 와 같은 칸·같은 수)이 이것만 본다.
  //   welcome `uiCfg.streams` 가 오면 아는 뭍 존마다 한 번 받는다(없는 존은 404 → 개울 0). 받기 전엔 개울 없음(= 종전 그대로).
  const _streamZ = new Map();   // zid → { st:'loading'|'ok'|'none', NX, NY, bits }
  // ★[T1130] central `/zones` 가 그 존에 호스트가 없다고 적었으면(`hosted === false` · 손잡이 `T1130_HOSTED`) 묻지 않는다 — 서버가 없는 존의 주소는
  //   공용 주소(서울 IP)로 떨어져 https 에서 인증서 오류 줄만 남겼다(★재민 11-03 사파리). 칸이 없으면(끔 · 옛 central · 모름) 종전대로 묻는다.
  //   그 존에 소켓이 붙어 있으면(주 · 관측) 표시와 상관없이 묻는다 — 붙었다 = 호스트가 있다(표시가 틀린 판에서도 내가 선 존의 개울 · 지도는 받는다).
  //   건너뛴 존은 `_streamZ` 에 안 적는다 — 붙은 뒤 다음 부름(welcome)에서 받는다.
  function _t1130Skip(z) { return !!(z && z.hosted === false && !(typeof conns !== 'undefined' && conns && conns.has(z.id))); }
  function loadStreams() {
    if (!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.streams)) return;
    for (const z of Object.values(zonesMeta || {})) {
      if (!z || z.isOcean || !z.wsUrl || _streamZ.has(z.id) || _t1130Skip(z)) continue;
      const r = { st: 'loading' }; _streamZ.set(z.id, r);
      const base = String(z.wsUrl).replace(/^wss:/, 'https:').replace(/^ws:/, 'http:').replace(/\/+$/, '');
      fetch(base + '/streams.bin').then((res) => (res.ok ? res.arrayBuffer() : null)).then((ab) => {
        if (!ab || ab.byteLength < 16) { r.st = 'none'; return; }
        const dv = new DataView(ab), NX = dv.getUint32(4, true), NY = dv.getUint32(8, true);
        const bits = new Uint8Array(ab, 16);
        if (bits.length < ((NX * NY + 7) >> 3)) { r.st = 'none'; return; }
        Object.assign(r, { st: 'ok', NX, NY, bits, n: dv.getUint32(12, true) });
        if (window.__bigmapDirty) window.__bigmapDirty();
      }).catch(() => { r.st = 'none'; });
    }
  }
  function isStreamAtAbs(absX, absY, zHint) {
    if (!_streamZ.size) return false;
    const z = zHint || clientFindZoneAt(absX, absY);
    if (!z) return false;
    const r = _streamZ.get(z.id); if (!r || r.st !== 'ok') return false;
    const tx = Math.floor((absX - z.worldOffsetX) / 32), ty = Math.floor((absY - z.worldOffsetY) / 32);
    if (tx < 0 || ty < 0 || tx >= r.NX || ty >= r.NY) return false;
    const i = ty * r.NX + tx;
    return (r.bits[i >> 3] & (1 << (i & 7))) !== 0;
  }
  // 걸음 배율 — 내 몸이 선 칸(예측 좌표)이 개울이면 서버가 준 배율(기본 1 = 종전)
  function streamWalkMultAt(absX, absY) { return isStreamAtAbs(absX, absY) ? (+uiCfg.streamSlow || 1) : 1; }
  window.__streamDbg = () => { const o = {}; for (const [k, v] of _streamZ) o[k] = { st: v.st, NX: v.NX || 0, NY: v.NY || 0, n: v.n || 0 }; return o; };
  // Phase 5-H: 산맥 바위 셀 — 통행 불가 + 회색 렌더. 물과 동일 구조 (셀 캐시).
  const _rockCellCache = new Map();
  function isRockAtAbs(absX, absY, zHint) {
    const z = zHint || clientFindZoneAt(absX, absY);
    if (!z || z.isOcean) return false;
    const tx = Math.floor((absX - z.worldOffsetX) / 32);
    const ty = Math.floor((absY - z.worldOffsetY) / 32);
    const key = z.id + '_' + tx + '_' + ty;
    const hit = _rockCellCache.get(key);
    if (hit !== undefined) return hit;
    let v = false;
    if (window.Terrain && window.Terrain.isRockCellLocal) {
      v = (t947On() && !_t947Maybe(z.id, tx * 32 + 16, ty * 32 + 16, true)) ? false : window.Terrain.isRockCellLocal(z.id, tx * 32 + 16, ty * 32 + 16);   // ★[T947] 켬 — 능선 상자 밖 칸은 정본을 안 부른다
    }
    if (_rockCellCache.size > 300000) _rockCellCache.clear();
    _rockCellCache.set(key, v);
    if (t926On()) _cellBkPut(z, tx, ty, key, true);    // ★[T926] 켬 — 위 물 칸과 같은 자리 칸 적기
    return v;
  }
  // ★★[T926 2026-10-25 · ★T936 켬 기본 — PM 10-26] 손잡이 `T926_CELL_NEAR`(서버 env → welcome `uiCfg.cellNear` · 기본 칸 있음(켬) · 되돌림 `=0` 이면 칸이 없고 아래 두 함수는 불리지도 않는다 = 종전 그대로 · 읽는 식은 T926 그대로).
  //   T926 1시간 계측(scripts/t926-mem-hour.js · 크롬 힙 스냅샷 5 → 60분)에서 JS 힙의 **늘기만 한 몫**의 가장 큰 쪽이 위 물 · 바위 칸 캐시다 —
  //   문자열 열쇠("zid_tx_ty")가 지나간 자리마다 쌓여 상한 300,000 에 닿을 때까지 남는다(둘이 60분에 30MB · 그 사이 카메라에서 먼 칸이 대부분).
  //   켬 = 새로 넣은 열쇠를 **자리 칸**(월드 절대 좌표 · 한 변 = 렌더 반경 `NAT_VIEW_PAD`)마다 적어 두고, 카메라가 선 자리 칸이 바뀌면
  //   카메라 칸과 그 둘레 여덟 칸 밖에 적힌 열쇠를 두 캐시에서 지운다. 값은 지형의 순수 함수라 다시 물으면 같은 값이 나온다(그림 같음).
  //   새 수 0 — 자리 칸 한 변은 이미 있는 렌더 반경이고, 카메라 칸과 그 이웃 여덟 칸이면 렌더 반경 안 칸은 늘 남는다(옛 상한 · 비우는 자리는 그대로).
  function t926On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.cellNear === true); }
  const _cellBk = new Map();      // "bx_by" → { bx, by, w: [물 칸 열쇠…], r: [바위 칸 열쇠…] }
  let _cellBkCam = '';            // 지난 판 카메라 자리 칸
  function _cellBkPut(z, tx, ty, key, rock) {
    const bx = Math.floor((z.worldOffsetX + tx * 32 + 16) / NAT_VIEW_PAD), by = Math.floor(((z.worldOffsetY || 0) + ty * 32 + 16) / NAT_VIEW_PAD);
    const bk = bx + '_' + by;
    let b = _cellBk.get(bk); if (!b) { b = { bx, by, w: [], r: [] }; _cellBk.set(bk, b); }
    (rock ? b.r : b.w).push(key);
  }
  function _cellBkSweep(camX, camY) {
    const cx = Math.floor(camX / NAT_VIEW_PAD), cy = Math.floor(camY / NAT_VIEW_PAD), ck = cx + '_' + cy;
    if (ck === _cellBkCam) return;
    _cellBkCam = ck;
    for (const [k, b] of _cellBk) {
      if (Math.abs(b.bx - cx) <= 1 && Math.abs(b.by - cy) <= 1) continue;
      for (const key of b.w) _waterCellCache.delete(key);
      for (const key of b.r) _rockCellCache.delete(key);
      _cellBk.delete(k);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ★★[배치 19 실장 A] 지면 = **질감 타일링 + iso 타일 오프스크린 베이크**
  //   재민 확정 문법: 풀은 **게임 카메라 각도(방위45·고도30)로 구운** 텍스처를 쓴다.
  //   탑다운을 다이아몬드에 눌러 붙이면 옆으로 뭉개져 "풀 얼룩"이 된다(시안 왕복에서 확정).
  //
  //   ★타일 단위가 '월드 셀 청크'가 아니라 **iso 직사각형**인 이유:
  //     셀 청크의 iso 바운딩 박스는 마름모라 절반이 낭비다(메모리 2배).
  //     텍스처 주기가 iso 공간에서 정확히 512×256 px 이므로(bake-terrain-tex.py 머리말 참조)
  //     iso 를 512×256 격자로 자르면 ⓐ낭비 0 ⓑ타일 원점이 항상 주기의 배수라
  //     **패턴 오프셋이 0** 이다(setTransform 없이 이음새 없음).
  //   ★지면은 정적이다 — 한 번 구워 두고 매 프레임 drawImage 만 한다.
  //     무효화는 지형 캐시와 같은 지점(_waterCellCache 3곳)에서 함께.
  // 셀 좌표 결정론 해시(0~1) — ★렌더 산포에 Math.random 을 쓰면 프레임마다 바뀐다(금지).
  function _cellHash(cx, cy, salt) {
    let h = (Math.imul(cx | 0, 374761393) + Math.imul(cy | 0, 668265263) + Math.imul(salt | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const GT_W = 512, GT_H = 256;        // iso 타일 = 텍스처 주기(= 월드 8×8셀)
  const GT_MASK_W = 1024, GT_MASK_H = 512;   // 맨땅 뙈기 마스크 주기(텍스처보다 크게 — 반복 티 감소)
  const GT_MAX = 140;                  // 타일 캐시 상한(≈70MB) — 넘으면 카메라에서 먼 것부터 버린다
  const GT_MAX_WIND = 80;              // ★잎 층까지 들면 타일당 메모리가 2배다 — 상한을 낮춘다(화면은 ~30장)
  const WATER_EDGE_FUZZ = 6.0;         // 물가선이 굽이치는 폭(월드 px) — 자로 그은 직선을 없앤다
  // ★[재민 2026-08-24 "1셀 두께로 줄무늬"] 파도 **잔결** 노이즈. 스케일은 512 의 약수만(주기=512/스케일).
  //   3.2 월드px 는 화면에서 3px 남짓이라 픽셀 격자와 부딪쳐 물결이 아니라 **디더 점**으로 깨졌다.
  const WATER_RIP_SCALE = 3.2, WATER_RIP_W = 0.38;
  // ★잔결 **전체 세기**. 1.00(옛값)은 얕은 물에서 물결이 아니라 **점묘**로 깨졌다.
  //   시안 A1.00/B0.65/C0.40/D0.20 실측(줄무늬 띠 고주파): 3.89 / 3.04 / 2.64 / 2.44.
  //   ★★그런데 0.40 으로 낮췄더니 `e2e-terrain` ①이 잡았다 — **물이 안 움직인다**
  //     (0.12초 최적 이동 8.1px → 0.0px · SAD 1.9 = 무이동과 같음). 물결의 **이동을 눈에 보이게
  //     하는 성분이 바로 이 잔결**이었다. 사인파는 파장 32·64px 이라 저대비 저주파라서 못 끈다.
  //   ⇒ **세기를 낮추는 안은 폐기**. 판정을 낮추는 대신 원인을 바꾼다: 잔결의 **격자 크기**를 키워
  //     픽셀 격자와 안 부딪치게 한다(아래 SCALE1). 세기는 1.00 그대로.
  const WATER_RIP_AMP = 1.00;
  // ★잔결 1차 노이즈 격자(월드px). 8 은 화면에서 8px 남짓이라 얕은 물의 저진폭 구간에서
  //   점묘로 깨졌다. 스케일은 512 의 약수만(주기 = 512/스케일).
  const WATER_RIP_S1 = 8.0, WATER_RIP_W1 = 0.55;
  // ★디더는 **기본 끔(0)** — 시안 A없음/B1.0/C2.0/D3.0 을 재 봤는데 줄무늬 띠 구조가
  //   전혀 안 깨졌다(고주파 3.89 / 4.01 / 4.32 / 4.76 — 노이즈만 늘었다). 양자화 가설도 기각.
  //   손잡이는 남긴다(다른 화면에서 계단이 보이면 켜서 재 볼 수 있게).
  const WATER_DITHER = 0.0;            // ±(값/2) LSB. 0 = 출시본 그대로
  // ★강 영향권 밖(호수·먼바다) 폴백 방향의 각도 눈금 수. 0 이면 옛 그림(매끄러운 방향 = 디더 띠).
  const WATER_LAKE_SNAP = 16.0;
  // ★[2026-08-09 실측 정정] 옛 주석의 "32px +0.27ms · 16px +0.53 · 8px +1.03" 은 **틀렸다**.
  //   실클라 짝 비교(켬/끔 5회 교대)로 재니 풀 카펫 흔들림 하나가 **16.3ms/f** 다 — 29배 차이.
  //   옛 수치는 격리·첫 blit 측정으로 보인다. 아래 값들은 전부 짝 비교로 다시 잰다.
  //   ★[합류 2026-08-24] 재민이 "여전히 안 흔들려"라고 해서 내가 2.2 → 3.4 로 올렸는데,
  //     병행 세션이 위 실측(16.3ms/f)을 근거로 2.2 로 되돌리고 2차 파를 뺐다. **그쪽을 취한다** —
  //     성능 수리를 조용히 되돌릴 수는 없다. 세기 판단은 재민 몫으로 남긴다(보고서 §6-k 끝).
  let _gtFrac = false;                 // true = 옛 소수 목적지(A/B 대조군)
  let GT_STRIP = 16;                   // 잎 띠 높이(px) — 시험 손잡이 __gtStrip 으로 바꿀 수 있다
  const GT_GRASS_AMP = 2.2;            // 카펫이 눕는 최대 폭(px). 잎이 6~10px 이라 이 이상은 '미끄러짐'으로 보인다
  const GT_WAVE_K = 0.017;             // 파수(1/px) — 파장 ≈ 370px ≈ 11셀. 들판을 훑는 결
  const GT_WAVE_W = 2.10;              // 각속도(rad/s, 게임 시계) — 주기 ≈ 3.0초
  const GT_WAVE_K2 = 0.041, GT_WAVE_W2 = 5.30, GT_AMP2 = 0.38;   // 2차 파 — 잔떨림(주기 ≈1.2초)
  const GT_BAKE_PER_FRAME = 5;         // 프레임당 새로 굽는 타일 수(히치 방어)
  const GT_ZONE_TINT = 0.18;           // 존 groundColor 를 텍스처 위에 얹는 세기(존 정체성 유지)
  const _groundTiles = new Map();      // "itx_ity" → {cv, used}
  let _shMarginN = 0;                  // 지금까지 구운 물가 여백 조각 수 — 하네스 계측기(자명 통과 금지)
  const GTEX = {};
  let _gtexReady = 0;
  for (const k of ['grass_angled', 'dry_angled', 'mud_angled', 'rock_angled']) {
    const im = new Image(); im.onload = () => { _gtexReady++; _groundTiles.clear(); if (typeof _mt3GlWarm === 'function') _mt3GlWarm(); };   // ★[T2350] 산 GL 데우기(두 장이 다 온 때 한 번 · 조각이 아직이면 99-main 이 부른다)
    _gsrc(im, '/assets/terrain/' + k + '.png');   // ★[T1123] 게임 그림 문
    GTEX[k] = im;
  }
  // ═══════════════════════════════════════════════════════════════════════════
  // ★★★[재민 정정 2026-08-07] "모든 초원에 그려져 있는 **그 풀**이 흔들려야 한다"
  //   1패스에서 나는 **흩뿌린 포기 스프라이트**만 흔들고, 지면에 깔린 풀 카펫은
  //   "재베이크가 필요해 비싸다"며 회부했다. 그게 바로 요청 대상이었다. 미룰 일이 아니었다.
  //
  //   ★구조가 걸림돌인 건 맞다 — 지면은 512×256 타일로 **한 번 구워 blit** 한다.
  //     (옛 주석의 "0.04ms/f" 는 격리 측정이다. 짝 비교로는 지면 계열 손잡이가 전부 잡음 수준이었다.)
  //     구워진 그림은 못 움직인다. 그래서 **굽는 걸 둘로 쪼갠다**:
  //
  //       바탕(cv)  = 지금 굽던 그대로. 단 ① 단계의 풀 텍스처를 **평탄한 한 색**으로 깐다.
  //       잎(bl)    = (풀텍스처 − 그 평탄색) × **투과율 T**
  //
  //     여기서 T 는 "① 위에 칠해진 모든 것이 남긴 투과율"이다. 알파 합성은 배경에 대해
  //     **선형**이라 `sharp = fixed + T·tex`, `flat = fixed + T·flat색` 이 성립하고,
  //     따라서 `sharp = flat + T·(tex − flat색)` 이다. **근사가 아니라 항등식**이다.
  //     ⇒ 매 프레임 `바탕 blit` 다음에 `잎`을 **가로 띠로 어긋나게 'lighter'(가산) blit** 하면
  //       재베이크 없이 카펫이 눕는다. 띠마다 위상이 다르니 들판을 훑는 파가 된다.
  //
  //   ★T 는 추정하지 않는다 — 굽는 그 자리에서 **같은 알파로 같은 도형을 지우며** 만든다
  //     (`destination-out` + globalAlpha = ×(1−α)). 뙈기·물·바위·틴트·상태 레이어 전부.
  //   ★비용 실측(headless, 타일 30장 = 화면 가득):
  //   ★★[2026-08-09 실측 정정] 위 "0.038 / 0.307 / 0.566ms/f" 는 **전부 틀렸다.**
  //     실클라 짝 비교(windForce 1↔0, 굽기 경로 고정, 5회 교대):
  //         소수 어긋남(옛판) **15.2ms/f**  ·  정수 어긋남(채택) **4.6ms/f**
  //     띠 높이는 무관했다(16/32/64px → 13.0/16.1/17.6ms, 전부 잡음 안).
  //     ⇒ 범인은 띠 개수도 픽셀 수도 아니라 **소수 목적지의 이중선형 재샘플링**이었다.
  //       옛 수치는 격리·첫 blit 측정으로 보인다. 이 파일의 ms/f 주석은 그렇게 못 믿는다.
  //   ★`windOff` 면 ① 단계가 **종전대로 선명한 텍스처**를 깐다 = 픽셀 단위로 옛 그림(대조군).
  let _grassFlat = null, _grassBlade = null;
  // ★[T991] 몸은 생성기 하나(`_grassSplitGen` — 사본 0) · `_grassSplit` = 한 판에 다(`_vilDrain` · 20-r2) · 로비 데우기 켬(`T991_GT_SLICE`)이면 판당 예산으로.
  //   ⚠백분위는 정렬 대신 **도수표**로 뽑는다 — 화소 값은 0~255 정수라 "정렬한 뒤 [⌊n·0.02⌋] 번째" 와
  //     "누적 도수가 ⌊n·0.02⌋ 를 처음 넘는 값" 은 같은 수다(순서 통계 · 항등). 정렬은 한 판에 끝나야 해서 쪼갤 수 없었다(채널마다 13만 개).
  function* _grassSplitGen(src) {
    const w = src.naturalWidth, h = src.naturalHeight;
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const tg = t.getContext('2d', { willReadFrequently: true });
    tg.drawImage(src, 0, 0);
    const im = tg.getImageData(0, 0, w, h), d = im.data;
    yield;
    // 평탄색 = **어두운 쪽**(잎 사이 그늘). 잎 = tex − 평탄색 ≥ 0 이어야 가산 합성이 성립한다.
    //   백분위로 뽑는다(고정 상수는 텍스처를 갈아 끼우면 깨진다).
    const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
    const ROW = w * 4;
    for (let i = 0; i < d.length; i += 4) { hist[0][d[i]]++; hist[1][d[i + 1]]++; hist[2][d[i + 2]]++; if ((i + 4) % (ROW * 16) === 0) yield; }
    //   ★백분위 2% — 실측으로 골랐다. 옛 그림과의 |Δ|>10 픽셀: 6% → 4,221 · **2% → 3,694** · 0.5% → 4,116.
    //     (0.5% 가 더 나빴다는 건 남은 오차가 `max(0,tex−flat)` **잘림**이 아니라는 뜻이다 —
    //      진짜 출처는 상태 레이어의 투과율을 두 알파로 **근사**한 것이다. §보고 참조.)
    const k = Math.floor((d.length / 4) * 0.02);
    const flat = hist.map((hc) => { let c = 0; for (let v = 0; v < 256; v++) { c += hc[v]; if (c > k) return v; } return 255; });
    yield;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.max(0, d[i] - flat[0]);
      d[i + 1] = Math.max(0, d[i + 1] - flat[1]);
      d[i + 2] = Math.max(0, d[i + 2] - flat[2]);
      d[i + 3] = 255;
      if ((i + 4) % (ROW * 16) === 0) yield;
    }
    tg.putImageData(im, 0, 0);
    return { t, flat };
  }
  function _grassSplitSet(r) { if (_grassBlade) return; _grassBlade = r.t; _grassFlat = 'rgb(' + r.flat[0] + ',' + r.flat[1] + ',' + r.flat[2] + ')'; }   // 붙잡는 자리 하나(먼저 다 된 쪽이 붙는다 · 같은 값)
  function _grassSplit() {
    if (_grassBlade) return true;
    const src = GTEX.grass_angled;
    if (!src || !src.naturalWidth) return false;
    _grassSplitSet(_vilDrain(_grassSplitGen(src)));
    return true;
  }
  // 맨땅 뙈기 마스크 — ★셀 격자가 아니라 **저주파 노이즈**로 뿌린다.
  //   셀마다 변주 타일을 고르면 다이아몬드 격자무늬가 그대로 드러난다(타일 게임의 흔한 실패).
  //   주기 마스크라 타일 경계에서도 이어진다.
  let _gtMaskCv = null;
  function* _gtMaskGen() {   // ★[T991] 생성기 — 한 줄(y)마다 쪼갬 자리 · 한 판에 다 돌리면(`_gtMask`) 종전과 같다
    const cv = document.createElement('canvas'); cv.width = GT_MASK_W; cv.height = GT_MASK_H;
    const g = cv.getContext('2d'); const id = g.createImageData(GT_MASK_W, GT_MASK_H);
    const NG = 32;   // 주기 격자 — 마스크 크기의 약수여야 감았을 때 이어진다
    const lat = new Float32Array(NG * NG);
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) lat[j * NG + i] = _cellHash(i, j, 913);
    const vn = (u, v) => {
      u = ((u % NG) + NG) % NG; v = ((v % NG) + NG) % NG;
      const i0 = u | 0, j0 = v | 0, i1 = (i0 + 1) % NG, j1 = (j0 + 1) % NG, fu = u - i0, fv = v - j0;
      const su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
      const a = lat[j0 * NG + i0], b = lat[j0 * NG + i1], c = lat[j1 * NG + i0], d = lat[j1 * NG + i1];
      return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
    };
    for (let y = 0; y < GT_MASK_H; y++) { for (let x = 0; x < GT_MASK_W; x++) {
      // 두 옥타브 — 큰 뙈기 + 잘게 부서진 가장자리("맨땅 뙈기는 잘게")
      // ★3옥타브 — 1패스(2옥타브·문턱 0.56)는 뙈기가 크고 뭉툭했다. 재민 지시 "맨땅 뙈기는 잘게".
      const n = vn(x / GT_MASK_W * NG, y / GT_MASK_H * NG) * 0.56
              + vn(x / GT_MASK_W * NG * 2.5, y / GT_MASK_H * NG * 2.5) * 0.29
              + vn(x / GT_MASK_W * NG * 6, y / GT_MASK_H * NG * 6) * 0.15;
      const a = Math.max(0, Math.min(1, (n - 0.615) * 6.0));   // 문턱 — 대부분 풀, 일부만 맨땅
      const i = (y * GT_MASK_W + x) * 4;
      id.data[i] = 255; id.data[i + 1] = 255; id.data[i + 2] = 255; id.data[i + 3] = (a * 255) | 0;
    } yield; }
    g.putImageData(id, 0, 0);
    return cv;
  }
  function _gtMask() { if (!_gtMaskCv) _gtMaskCv = _vilDrain(_gtMaskGen()); return _gtMaskCv; }
  // ★★[T937 2026-10-26 · ★T948 켬 기본 — PM 10-27] 손잡이 `T937_GT_PREWARM`(central `/zones` 칸 `gtPrewarm` · 켬 기본 · 되돌림 `=0` = 종전 그대로).
  //   첫 접속 첫 그림의 지면 층(T920 회부 2 · 0.5~1.2초) 안 1위는 **첫 타일 한 장**이었다 — 그 장이 한 번짜리 준비 둘을 진다:
  //   맨땅 마스크 `_gtMask()`(1024×512 화소 값 노이즈 세 옥타브) · 풀 잎 가르기 `_grassSplit()`(풀 텍스처 화소를 채널마다 정렬해 2% 백분위)
  //   (보고/T937 §2 — 크롬 첫 장 265~442ms 중 둘이 200~315ms). 둘 다 결과를 붙잡아 두는 함수라(두 번째부터 곧바로 돌아간다)
  //   **언제** 부르든 결과가 같다 — 켬 = 로비에서(welcome 전 · 사람이 이름을 넣고 누르는 동안) 텍스처가 오면 따로따로 한 판씩 부른다.
  //   그림 · 차례 · 새 수 0. 이미 들어가 첫 타일이 불렀으면 아무 일도 안 한다(붙잡은 값).
  // ★★[T991 2026-10-29 · ★T1003 켬 기본 — PM 10-30] 손잡이 `T991_GT_SLICE`(central `/zones` 칸 `gtSlice` · `!== '0'` 켬 · 되돌림 `=0` = 위 T937 그대로 — 둘을 한 판씩).
  //   T962 마을 그림을 쪼갠 뒤 로비 새 1위가 이 데우기 두 판이다(크롬 맨땅 마스크 109~136 · 풀 잎 가르기 126~223ms — 보고/T982 §3).
  //   켬 = 같은 생성기 둘(`_gtMaskGen` · `_grassSplitGen`)을 판당 `T962_VIL_BUDGET_MS`(8ms · 20-r2)만큼씩 setTimeout 판으로 나눠 돌린다(T962 꼴).
  //   붙잡는 자리는 맨 끝 한 곳씩이다 — 중간에 첫 타일이 부르면(`_gtMask` · `_grassSplit`) 그쪽이 한 판에 다 하고, 이쪽은 다음 판에 멈춘다(같은 값).
  function _gtPrewarm(slice) {
    if (_ld.prewarm) return;
    _ld.prewarm = { at: null, mask: null, grass: null };
    const go = () => {
      if (!(GTEX.grass_angled && GTEX.grass_angled.naturalWidth)) { setTimeout(go, 200); return; }   // 풀 텍스처가 올 때까지
      if (slice) { _gtPrewarmSliced(); return; }
      setTimeout(() => {
        const t0 = performance.now(); const had = !!_gtMaskCv; _gtMask(); _ld.prewarm.at = t0; _ld.prewarm.mask = had ? 0 : +(performance.now() - t0).toFixed(1); _lobStep('지면 데우기 · 맨땅 마스크(T937)', t0);
        setTimeout(() => { const t1 = performance.now(); const had2 = !!_grassBlade; _grassSplit(); _ld.prewarm.grass = had2 ? 0 : +(performance.now() - t1).toFixed(1); _lobStep('지면 데우기 · 풀 잎 가르기(T937)', t1); }, 0);
      }, 0);
    };
    go();
  }
  function _gtPrewarmSliced() {              // [T991] 켬 — 마스크 다음 잎 · 판마다 예산 · 일 합(ms)은 `_ld.prewarm.mask` · `.grass`, 판 수 · 판 최대는 `.slice`
    const P = _ld.prewarm; P.slice = { n: 0, max: 0, t0: performance.now(), wall: null };
    const jobs = [
      { k: 'mask', name: '맨땅 마스크', done: () => !!_gtMaskCv, gen: () => _gtMaskGen(), set: (v) => { if (!_gtMaskCv) _gtMaskCv = v; } },
      { k: 'grass', name: '풀 잎 가르기', done: () => !!_grassBlade, gen: () => _grassSplitGen(GTEX.grass_angled), set: (v) => _grassSplitSet(v) },
    ];
    let j = 0, g = null;
    const step = () => {
      const t0 = performance.now(); if (P.at == null) P.at = t0;
      while (j < jobs.length && performance.now() - t0 < T962_VIL_BUDGET_MS) {
        const J = jobs[j];
        if (!g) { if (J.done()) { if (P[J.k] == null) P[J.k] = 0; j++; continue; } g = J.gen(); if (P[J.k] == null) P[J.k] = 0; }
        if (J.done()) { g = null; j++; continue; }   // 첫 타일이 먼저 다 했다(같은 값) — 멈춘다
        const ts = performance.now(); let r;
        do { r = g.next(); } while (!r.done && performance.now() - t0 < T962_VIL_BUDGET_MS);
        P[J.k] = +(P[J.k] + performance.now() - ts).toFixed(1);
        if (r.done) { J.set(r.value); g = null; j++; }
      }
      const ms = performance.now() - t0; P.slice.n++; if (ms > P.slice.max) P.slice.max = +ms.toFixed(1);
      if (ms >= 16) _lobStep('지면 데우기 · 한 판(쪼갬 · T991)', t0);   // 예산을 넘긴 판만 로비 일 표에
      if (j < jobs.length) setTimeout(step, 0); else P.slice.wall = +(performance.now() - P.slice.t0).toFixed(0);
    };
    setTimeout(step, 0);
  }
  let _gtTmp = null, _gtCov = null;
  function _bakeGroundTile(itx, ity, zlist) {
    const X0 = itx * GT_W, Y0 = ity * GT_H;
    const cv = document.createElement('canvas'); cv.width = GT_W; cv.height = GT_H;
    const g = cv.getContext('2d');
    // ★풀 카펫 흔들림 — 켜져 있으면 ① 을 **평탄색**으로 깔고, 잎은 따로 굽는다(위 _grassSplit 주석).
    //   꺼져 있으면 종전대로 선명한 텍스처 = 픽셀 단위로 옛 그림(대조군).
    const _wg = !_t19.windOff && !_t19.windGrassOff && _grassSplit();
    let gm = null;
    if (_wg) {
      if (!_gtCov) { _gtCov = document.createElement('canvas'); _gtCov.width = GT_W; _gtCov.height = GT_H; }
      gm = _gtCov.getContext('2d');
      gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'source-over'; gm.globalAlpha = 1;
      gm.fillStyle = '#fff'; gm.fillRect(0, 0, GT_W, GT_H);        // 투과율 T = 1 에서 시작
      gm.globalCompositeOperation = 'destination-out';             // 이후 칠하는 것은 전부 **지우기**
    }
    // ① 풀 바탕 — 타일 원점이 주기의 배수라 패턴 오프셋 0
    g.fillStyle = _wg ? _grassFlat : g.createPattern(GTEX.grass_angled, 'repeat');
    g.fillRect(0, 0, GT_W, GT_H);
    // ② 맨땅 뙈기 — 저주파 마스크로 마른땅 텍스처를 뚫어 얹는다
    if (!_gtTmp) { _gtTmp = document.createElement('canvas'); _gtTmp.width = GT_W; _gtTmp.height = GT_H; }
    { const t = _gtTmp.getContext('2d');
      t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over';
      t.clearRect(0, 0, GT_W, GT_H);
      t.fillStyle = t.createPattern(GTEX.dry_angled, 'repeat'); t.fillRect(0, 0, GT_W, GT_H);
      t.globalCompositeOperation = 'destination-in';
      const mp = t.createPattern(_gtMask(), 'repeat');
      const mm = new DOMMatrix(); mm.e = -(((X0 % GT_MASK_W) + GT_MASK_W) % GT_MASK_W); mm.f = -(((Y0 % GT_MASK_H) + GT_MASK_H) % GT_MASK_H);
      mp.setTransform(mm); t.fillStyle = mp; t.fillRect(0, 0, GT_W, GT_H);
      t.globalCompositeOperation = 'source-over';
      g.drawImage(_gtTmp, 0, 0);
      if (gm) gm.drawImage(_gtTmp, 0, 0);        // 뙈기가 덮은 만큼 T 가 줄어든다(같은 알파)
    }
    // ③ 셀별 마감 — 물·바위·위도 틴트·얼음 밴드(기존 문법 그대로, 텍스처 위에 얹는다)
    //   이 타일에 걸치는 셀 범위를 iso 네 모서리의 역변환으로 구한다(i2w: wx=(2iy+ix)/2, wy=(2iy-ix)/2)
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
    for (const [ix, iy] of [[X0, Y0], [X0 + GT_W, Y0], [X0, Y0 + GT_H], [X0 + GT_W, Y0 + GT_H]]) {
      const wx = (2 * iy + ix) / 2, wy = (2 * iy - ix) / 2;
      if (wx < mnx) mnx = wx; if (wx > mxx) mxx = wx;
      if (wy < mny) mny = wy; if (wy > mxy) mxy = wy;
    }
    const c0x = Math.floor(mnx / 32) - 1, c1x = Math.ceil(mxx / 32) + 1;
    const c0y = Math.floor(mny / 32) - 1, c1y = Math.ceil(mxy / 32) + 1;
    // ②-b ★물가 여백 — 셀별 마감 **앞**에 깐다(그래야 위도 틴트·존 틴트를 똑같이 받는다)
    let nMargin = 0;
    if (!_t19.shMarginOff) nMargin = _shoreMarginBake(g, X0, Y0, c0x, c1x, c0y, c1y, zlist, gm);
    _shMarginN += nMargin;
    let nCell = 0;
    // ★[배치 20 B] 타일 상태 원천 — **주 존만**(다른 존은 상태 데이터 자체가 없다).
    //   패턴은 타일당 1회만 만든다(셀마다 createPattern 하면 베이크가 3배 느려진다 — 실측).
    const _pc = (primaryZoneId && typeof conns !== 'undefined') ? conns.get(primaryZoneId) : null;
    const _pz = (_pc && _pc.meta) ? _pc.meta : null;
    const _soilMap = _pc ? _pc.soil : null, _roadMap = _pc ? _pc.roads : null;
    const _farm = _tsFarmSet(_pc);
    const _pat = (GTEX.dry_angled && GTEX.mud_angled)
      ? { dry: g.createPattern(GTEX.dry_angled, 'repeat'), mud: g.createPattern(GTEX.mud_angled, 'repeat') } : null;
    const _wxL = _wxListOf(_pc);   // ★날씨 걸린 마을만(보통 0~5) — 없으면 셀 루프에서 비용 0
    let nState = 0, nWx = 0;
    const _frostCells = [];   // ★[T500] 서리 칸(타일 좌표 쌍) — 끔·서리 0 이면 빈 채로 끝난다(아래 한 줄이 첫 줄에 돌아간다)
    for (let cx = c0x; cx <= c1x; cx++) for (let cy = c0y; cy <= c1y; cy++) {
      const cxw = cx * 32 + 16, cyw = cy * 32 + 16;
      const sx = (cxw - cyw) - X0, sy = (cxw + cyw) / 2 - Y0;
      if (sx < -34 || sx > GT_W + 34 || sy < -18 || sy > GT_H + 18) continue;   // 이 타일 밖
      nCell++;
      let zMeta = null;
      for (let zi = 0; zi < zlist.length; zi++) {
        const zm = zlist[zi], ox = zm.worldOffsetX, oy = zm.worldOffsetY || 0;
        if (cxw >= ox && cxw < ox + (zm.zoneWidth || 100000) && cyw >= oy && cyw < oy + (zm.zoneHeight || 100000)) { zMeta = zm; break; }
      }
      if (!zMeta) { _gtDiamond(g, sx, sy, (primaryZoneId && zonesMeta[primaryZoneId]?.groundColor) || '#3a5a3a', 1, gm); continue; }
      const isWater = isWaterAtAbs(cxw, cyw, zMeta);
      const isRock = !isWater && isRockAtAbs(cxw, cyw, zMeta);
      // ★[배치 20 B] 이 셀의 상태 벡터. 레코드가 없으면 기준선(정적 지형 파생) — 손 안 댄 세계는
      //   서버 행 0 이고 그림은 SoilBase.baseAt 만으로 결정론적으로 나온다.
      let _st = null, _lcx = 0, _lcy = 0;
      const _bio = (typeof SoilBase !== 'undefined') ? SoilBase.biomeOf(zMeta.biome) : null;
      if (_pat && _pz && !_t19.stateOff && zMeta.id === primaryZoneId) {
        _lcx = Math.floor((cxw - _pz.worldOffsetX) / 32); _lcy = Math.floor((cyw - (_pz.worldOffsetY || 0)) / 32);
        const _k = _lcx + ',' + _lcy;
        const _rec = _soilMap ? _soilMap.get(_k) : null;
        const _isFarm = _farm ? _farm.has(_k) : false;
        const _S0 = (typeof SoilBase !== 'undefined') ? SoilBase : null;
        const _soilRaw = _tsSoil(_lcx, _lcy, isWater ? 'water' : (isRock ? 'rock' : 'land'), _rec);
        const _wxM = _wxL ? _wxMulAt(_wxL, cxw, cyw) : 1;
        if (_wxM !== 1) nWx++;
        _st = {
          // ★날씨는 **유효값**만 바꾼다 — 저장된 토양치(_rec.v)는 건드리지 않는다.
          //   가뭄이 끝나면 곱이 1 로 돌아오고 땅도 그대로 돌아온다. 진실이 하나로 남는다.
          soil: Math.max(0, Math.min(1000, _soilRaw * _wxM)),
          soilRaw: _soilRaw, wx: _wxM,
          geo: _rec ? (_rec.geo | 0) : 0,
          ore: _rec ? (_rec.ore == null ? 15 : _rec.ore) : 15,
          road: _roadMap ? (_roadMap.get(_k) || 0) : 0,
          // 경작 세기는 뙈기마다 다르다(자리 해시) — 작물 성장으로 매 프레임 흔들면 재베이크가 폭주한다
          till: _isFarm ? (620 + 380 * (_S0 ? _S0.hash(_lcx, _lcy, 4241) : 0.5)) : 0,
        };
      }
      // ★산터(부서진 산)는 **지형이 아직 바위여도** 산터 램프로 그린다 — 파괴는 동적 층이고
      //   지형 정본(terrain.json)은 한 바이트도 안 바뀌기 때문이다.
      if (!isWater && _st && _st.geo) {
        _gtPaintState(g, sx, sy, _st, _lcx, _lcy, _pat, _bio, gm); nState++;
        if (GT_ZONE_TINT > 0) _gtDiamond(g, sx, sy, zMeta.groundColor, GT_ZONE_TINT * 0.5, gm);
        _gtSnowPaint(g, sx, sy, _st, cxw, cyw, gm, X0, Y0);   // ★[T1648 ③] 깊이 판이면 세계 무늬 화소   // ★[T487] 적설 — 산터도 땅이다(10-r1-terrain 규칙 표)
        if (_gtFrostAlpha(_st) > 0) _frostCells.push(sx, sy);       // ★[T500] 서리 — 적설과 같은 자리(칠은 셀 마감 뒤 경로 하나로 한 번)
        continue;
      }
      if (isWater) {
        // ★물밑 바닥 = **진흙 재질**이다(재민 확정 ②). 풀 텍스처를 비치면 물가 풀대가
        //   반투명해 보인다 — 시안 왕복에서 "반투명 풀" 로 반려된 그 증상이다.
        //   물 셰이더 레이어가 이 위에 wa=0.42~1.0 으로 덮으므로 얕은 데서 이 진흙이 비친다.
        //   WebGL 이 없는 환경에서는 덮을 것이 없으므로 종전 단색으로 떨어진다(기능 저하 허용).
        if (_wgl.ok === true && !_t19.waterOff) {
          // ★이음매 방지 — 클립 도형도 부풀린다(무늬는 월드 정렬 반복이라 겹쳐 그려도 같은 그림이다).
          g.save(); _diaPath(g, sx, sy, true); g.clip();
          g.fillStyle = g.createPattern(GTEX.mud_angled, 'repeat');
          g.fillRect(sx - 34, sy - 18, 68, 36); g.restore();
          if (gm) _covDia(gm, sx, sy, 1);            // 물밑 진흙은 불투명 — 잎 투과율 0
        } else {
          _gtDiamond(g, sx, sy, blendTint(zMeta.isOcean ? zMeta.groundColor : '#2a5a8a',
                                          zMeta.isOcean ? zMeta.tintColor : '#1a4a7a', 0.07), 1, gm);
        }
      } else if (isRock) {
        // ★★[배치 20 영역 — 산] 종전 색·종전 문법 그대로다. 이 배치는 바위 렌더를 바꾸지 않는다.
        _gtDiamond(g, sx, sy, blendTint('#6e6356', '#4a4138', 0.12), 1, gm);
      } else {
        // ★[배치 20 B] 상태 레이어 — 비옥도·경작·답압·채굴을 **연속 램프**로 얹는다.
        //   위도/얼음/존 틴트보다 **아래**다(존 정체성이 그 위에 남아야 한다).
        if (_st) { _gtPaintState(g, sx, sy, _st, _lcx, _lcy, _pat, _bio, gm); nState++; }
        // 기존 문법 유지: 얼음 밴드 → 위도 보간 → 존 틴트. 단색 대신 **텍스처 위에 알파로** 얹는다.
        const distFromPole = Math.min(cyw, worldHeight - cyw);
        if (distFromPole < TUNDRA_BAND_PX) {
          const t = distFromPole <= ICE_BAND_PX ? 1
                  : 1 - (distFromPole - ICE_BAND_PX) / (TUNDRA_BAND_PX - ICE_BAND_PX);
          _gtDiamond(g, sx, sy, ICE_COLOR, t, gm);
        }
        const isIce = distFromPole <= ICE_BAND_PX;
        if (GT_ZONE_TINT > 0) _gtDiamond(g, sx, sy, zMeta.groundColor, GT_ZONE_TINT, gm);
        _gtDiamond(g, sx, sy, isIce ? '#9bb5cc' : zMeta.tintColor, isIce ? 0.06 : 0.13, gm);
        // ★[T487] 적설 — 틴트 **위**에 맨 마지막(규칙 표는 10-r1-terrain `_gtSnowAlpha`).
        //   왜 위인가(실측 · e2e-snow 1판): 틴트 아래에 두면 적설 1 에서 텍스처가 다 덮인 흰 바탕 위로
        //   반투명 틴트 두 겹의 **다이아몬드 이음새가 격자로** 드러났다. 맨 위 불투명 한 겹(α≥0.999 는 부풀림)은 그 이음새를 덮는다.
        _gtSnowPaint(g, sx, sy, _st, cxw, cyw, gm, X0, Y0);   // ★[T1648 ③] 깊이 판이면 세계 무늬 화소
        if (_gtFrostAlpha(_st) > 0) _frostCells.push(sx, sy);       // ★[T500] 서리 — 적설 바로 뒤 같은 자리(둘이 한 칸에 겹치는 판은 없다 · 서버가 가른다)
      }
    }
    // ★[T500] 서리 — 셀 마감이 다 끝난 **맨 위**에 경로 하나로 한 번(칸마다 칠하면 이음새 격자 · 10-r1-terrain `_gtFrostPaint`)
    _gtFrostPaint(g, gm, _frostCells, ICE_COLOR);
    // ★잎 층 = (풀텍스처 − 평탄색) × 투과율 T. 이걸 매 프레임 가로 띠로 어긋나게 가산 blit 한다.
    let bl = null;
    if (_wg) {
      bl = document.createElement('canvas'); bl.width = GT_W; bl.height = GT_H;
      const bg = bl.getContext('2d');
      bg.fillStyle = bg.createPattern(_grassBlade, 'repeat');   // 타일 원점이 주기의 배수 → 위상 0
      bg.fillRect(0, 0, GT_W, GT_H);
      bg.globalCompositeOperation = 'destination-in';
      bg.drawImage(_gtCov, 0, 0);
      bg.globalCompositeOperation = 'source-over';
    }
    return { cv, bl, cells: nCell, state: nState, wx: nWx };
  }
