// =============================================================================
// public/move-model.js — **플레이어 이동 모델 정본**(서버·클라 공용) [재민 확정 2026-08-30]
//
// ★★사본 금지. 서버는 `require('../public/move-model.js')` 로 **이 파일 자체**를 읽고,
//   클라는 `<script src="move-model.js">` 로 **같은 파일**을 읽는다.
//   `soil-base.js` 가 세운 그 규약이다. 왜 이게 급소인가:
//     이동 적분이 두 벌이면 서버 권위와 클라 예측이 **매 틱 몇 px씩 갈라지고**,
//     리컨실리에이션이 그 차이를 매 틱 되돌린다 = **캐릭터가 떤다**(러버밴딩).
//     legacy 시절에도 두 벌이었고(zone.js 7409 · client.js 7310) 두 곳의 곱셈 순서가
//     달라 마지막 ULP 가 어긋났다. 가속 모델은 상태(속도)를 들고 다니므로 그 어긋남이
//     **누적**된다 — 두 벌이면 반드시 터진다. ⇒ 한 함수로 못 박는다.
//
// ★★이동을 고치려면 **이 파일만** 고쳐라. zone.js·client.js 는 이 함수를 부르기만 한다.
//
// 좌표·단위: px, 초. 속도는 px/s. dt 는 초.
//   콜라이더(벽·나무·지형)는 **호출자의 몫**이다 — 이 모듈은 위치를 모른다.
//   이 모듈이 내는 것은 "이 스텝의 속도"와 "이 스텝의 위치 델타(dx,dy)" 둘뿐이고,
//   호출자가 그 델타를 자기 콜라이더에 통과시킨다(서버·클라의 콜라이더 미러는 종전 그대로).
//
// === 모델 ===
//   legacy : 종전과 동일. 입력 → **즉시** 최고속. 상태 없음. (기본값)
//   accel  : 속도 벡터에 등가속/등감속. 방향 전환은 벡터 가속이 자연히 부드럽게 한다.
//            ★별도 각가속도 상태 없음(재민 확정 — 8방향 스프라이트에선 벡터 회전으로 충분).
//
// === 적분 ===
//   세미-임플리싯 오일러: **속도를 먼저** 갱신하고, 그 새 속도로 위치를 옮긴다.
//   dt 는 인자다 — 프레임레이트 상수를 이 파일 어디에도 쓰지 마라.
//   (속도는 고정 입력에서 dt 불변이 **정확**하다. 위치는 램프 구간에서만 a·dt²/4 만큼
//    스텝 크기에 따라 갈리는데, 램프가 끝나면 더 안 벌어진다. `test-move` ① 이 그 상한을 못 박는다.)
// =============================================================================
(function (root) {
  'use strict';

  // === 손잡이 정본 ===
  //   서버는 env 로 읽어 `paramsFrom()` 에 넘기고, 그 표를 그대로 클라에 실어 보낸다
  //   (`welcome.moveCfg`). 클라가 자기 기본값을 들고 있으면 그게 곧 두 번째 사본이다.
  var DEFAULTS = {
    model: 'legacy',      // MOVE_MODEL=legacy|accel
    baseSpeed: 64,        // MOVE_SPEED (px/s) — 정본은 zone.js. 여기 값은 fallback 일 뿐
    sprintMult: 2.5,      // SPRINT_MULT
    accelT: 0.20,         // MOVE_ACCEL_T  — 0 → (현재)최고속 도달 초
    decelT: 0.15,         // MOVE_DECEL_T  — 키 뗌 → 정지 초
    aimSpeedFrac: 0.45,   // MOVE_AIM_SPEED_FRAC — 조준 중 이속 배율
  };

  function paramsFrom(src) {
    var s = src || {};
    return {
      model: (s.model === 'accel') ? 'accel' : 'legacy',
      baseSpeed: num(s.baseSpeed, DEFAULTS.baseSpeed),
      sprintMult: num(s.sprintMult, DEFAULTS.sprintMult),
      accelT: Math.max(1e-4, num(s.accelT, DEFAULTS.accelT)),
      decelT: Math.max(1e-4, num(s.decelT, DEFAULTS.decelT)),
      aimSpeedFrac: num(s.aimSpeedFrac, DEFAULTS.aimSpeedFrac),
      // ★★[T194 2026-09-12] **나무 접선 슬라이드 손잡이 — 한 곳에서 실어 나른다.**
      //   이 칸은 적분에 안 쓰인다(이 모듈은 값을 **나르기만** 한다). 그런데 여기 있어야 하는 이유:
      //   서버 `movePlayerStep` 과 클라 `predictStep` 이 **같은 손잡이**를 봐야 되감기가 0 이다.
      //   `welcome.moveCfg` 가 이미 이 객체를 통째로 나르므로, 칸 하나면 새 메시지도 새 env 도 없다
      //   (클라에 `T194_SLIDE` 를 따로 적으면 그게 사본이고, 끄는 날 한쪽만 꺼진다).
      slide: !(s.slide === false || s.slide === 0 || s.slide === '0'),
    };
  }
  function num(v, d) { var n = (typeof v === 'number') ? v : parseFloat(v); return (isFinite(n)) ? n : d; }

  // === 배율 한 곳 ===
  //   ★종전엔 "최고속에만" 곱했다. 가속 모델에선 **가속에도** 같은 배율이 곱해진다 —
  //     무거우면 출발이 굼뜨다. 무게가 몸이 된다.
  //   ★곱셈 순서는 **서버 legacy 식과 글자 그대로 같다**(zone.js 옛 7409줄):
  //       (w/len) * BASE * min(1,hyp) * spMult * bodyMult
  //     클라 옛 식은 `w * (BASE*sp*body)` 라 마지막 ULP 가 서버와 달랐다. 이제 둘 다 이 줄을 쓴다.
  function maxSpeedOf(P, sprint, bodyMult, aim) {
    var m = P.baseSpeed * (sprint ? P.sprintMult : 1) * bodyMult;
    if (aim) m = m * P.aimSpeedFrac;
    return m;
  }

  // === 한 스텝 ===
  //   state : { vx, vy }  — accel 모드에서만 의미가 있다(호출자가 보관·복원한다)
  //   input : { wx, wy, sprint, bodyMult, aim, groundMult }   wx,wy 는 **정규화된 월드 방향**(정지=0,0) · groundMult = 땅 배율(개울 · 없으면 1)
  //   dt    : 초
  //   반환  : { vx, vy, dx, dy }  — dx,dy 는 콜라이더 **통과 전** 위치 델타
  function stepMove(state, input, dt, params) {
    var P = params || DEFAULTS;
    var wx = num(input && input.wx, 0), wy = num(input && input.wy, 0);
    var bodyMult = num(input && input.bodyMult, 1);
    // ★★[T585] 땅 배율 — 개울 칸 위 사람 걸음 ×0.5(`server/streams.js STREAM_SLOW0` · 서버 `zone.js` 와 클라 `31-m-move.js` 가 같은 칸에서 같은 수를 넘긴다).
    //   몸 배율과 **같은 자리**에 곱한다(최고속·가속 둘 다 — 개울에 들면 굼떠지고 나오면 다시 붙는다). 1 이면 곱하지 않는다(종전 비트 그대로).
    var groundMult = num(input && input.groundMult, 1);
    if (groundMult !== 1) bodyMult = bodyMult * groundMult;
    var sprint = !!(input && input.sprint), aim = !!(input && input.aim);
    var hyp = Math.hypot(wx, wy), len = hyp || 1;
    var vmax = maxSpeedOf(P, sprint, bodyMult, aim);

    if (P.model !== 'accel') {
      // --- legacy: 입력이 곧 속도. 상태 없음(서버 옛 식과 **비트 동일**) ---
      var lvx = (wx / len) * P.baseSpeed * Math.min(1, hyp) * (sprint ? P.sprintMult : 1) * bodyMult;
      var lvy = (wy / len) * P.baseSpeed * Math.min(1, hyp) * (sprint ? P.sprintMult : 1) * bodyMult;
      if (aim) { lvx = lvx * P.aimSpeedFrac; lvy = lvy * P.aimSpeedFrac; }
      return { vx: lvx, vy: lvy, dx: lvx * dt, dy: lvy * dt };
    }

    // --- accel: 목표 속도로 **등가속** 접근 ---
    var vx = num(state && state.vx, 0), vy = num(state && state.vy, 0);
    var tvx = (wx / len) * vmax * Math.min(1, hyp);
    var tvy = (wy / len) * vmax * Math.min(1, hyp);
    var stopping = (wx === 0 && wy === 0);
    // ★가속도에도 배율이 산다: vmax 가 bodyMult 를 품고 있으므로 rate 가 함께 줄어든다.
    var rate = vmax / (stopping ? P.decelT : P.accelT);
    var dvx = tvx - vx, dvy = tvy - vy;
    var d = Math.hypot(dvx, dvy);
    var step = rate * dt;
    if (d <= step || d === 0) { vx = tvx; vy = tvy; }          // 도달 — 넘어서지 않는다
    else { vx += (dvx / d) * step; vy += (dvy / d) * step; }    // 벡터 가속(급반전도 이 한 줄이 처리)
    return { vx: vx, vy: vy, dx: vx * dt, dy: vy * dt };        // 세미-임플리싯: 새 속도로 옮긴다
  }

  // === 서버 검증용 — 이 모델이 한 스텝에 낼 수 있는 **최대 이동 px** ===
  //   스피드핵 경계. accel 이라고 legacy 보다 커지지 않는다(최고속이 상한이므로) —
  //   그래도 "모델이 허용하는 최대 + 여유"라는 계약을 한 곳에 둔다.
  function maxStepPx(params, dt, bodyMultMax) {
    var P = params || DEFAULTS;
    var vmax = P.baseSpeed * P.sprintMult * num(bodyMultMax, 1);
    return vmax * dt;
  }

  // ★★[T2194 · PM 결정 "가장 흔한 걸음(키 하나 = 화면 곧은 쪽 = 세계 두 축)이 나무 줄기에서 멎는 것은 고친다"] **나무 접선 한 걸음** — 서버 `movePlayerStep` · 클라 `predictStep` 이 같은 함수를 부른다.
  //   (px, py) 에서 (dx, dy) 만큼 가려다 원 콜라이더(중심 cx, cy)에 막혔을 때: 중심 → 나를 향한 반지름에 수직인 두 쪽 가운데 **가던 쪽**으로 **같은 길이** — T194 한 축 갈래의 그 셈 그대로
  //   (정면 = 내적 0 이면 (−ry, rx) 쪽 · 한 축 갈래와 같은 규칙 — 두 축 입력의 정면은 내적이 0 이 아니라 부동소수 찌꺼기(±1e-15)라
  //    그대로 부호를 보면 고름이 쪽마다 엇갈린다 ⇒ 길이 × 1e-9 안의 내적은 0 으로 본다). 반지름 · 길이가 0 이면 null.
  function treeTangent(px, py, dx, dy, cx, cy) {
    var L = Math.hypot(dx, dy), rx = px - cx, ry = py - cy, rl = Math.hypot(rx, ry);
    if (!(rl > 1e-6) || !(L > 1e-6)) return null;
    var tx = -ry / rl, ty = rx / rl;
    if (tx * dx + ty * dy < -1e-9 * L) { tx = -tx; ty = -ty; }
    return { x: px + tx * L, y: py + ty * L };
  }

  // ★★[T2201 · PM 결정 "키 하나를 쥐고 숲을 걸으면 멈추지 않고 덩이 바깥을 돌아 나간다"] **붙은 줄기 덩이 바깥 돌기** — 서버 `movePlayerStep` · 클라 `predictStep` 이 같은 두 함수를 부른다.
  //   붙은 덩이 = 막은 줄기에서 시작해, 두 원 사이를 몸이 한 걸음에 못 지나는(중심 사이 < R1 + R2 + 걸음 길이 · R 은 몸 반지름을 더한 콜라이더 — 걸음보다 좁은 틈은 낱걸음이 못 꿴다) 줄기를 잇달아 묶은 것.
  //   줄기 목록은 부르는 쪽이 준다(`{x, y, R}` · 서버 = 몸 둘레 ±40 상자 · 클라 = `clientNearbyTrees` 의 그 ±40 상자 — 같은 상자).
  //   blobSide: 가던 쪽 e 의 왼쪽 수직 n = (−ey, ex) 로 덩이의 옆 끝(줄기 중심 옆 자리 ± R)을 재어 **가까운 바깥** 쪽(+1 = n · −1 = −n · 동점 +1).
  //     덩이가 줄기 하나뿐이면 null(그때는 T194 · T2194 접선이 답).
  function blobSide(px, py, dx, dy, trees, bx, by) {
    var L = Math.hypot(dx, dy);
    if (!(L > 1e-6) || !trees || !trees.length) return null;
    var ex = dx / L, ey = dy / L, n = trees.length, seen = [], st = [], k = -1, i, j;
    for (i = 0; i < n; i++) if (trees[i].x === bx && trees[i].y === by) { k = i; break; }
    if (k < 0) return null;
    seen[k] = 1; st.push(k);
    var cnt = 0, maxL = -Infinity, minL = Infinity;
    while (st.length) {
      i = st.pop(); cnt++;
      var lat = -(trees[i].x - px) * ey + (trees[i].y - py) * ex;
      if (lat + trees[i].R > maxL) maxL = lat + trees[i].R;
      if (lat - trees[i].R < minL) minL = lat - trees[i].R;
      for (j = 0; j < n; j++) if (!seen[j] && Math.hypot(trees[i].x - trees[j].x, trees[i].y - trees[j].y) < trees[i].R + trees[j].R + L) { seen[j] = 1; st.push(j); }
    }
    if (cnt < 2) return null;
    return (maxL <= -minL) ? 1 : -1;
  }
  //   blobStep: 덩이 벽 따라 걷기(벌레 길) — 지난 틱에 쓴 돌림 칸 k0(가던 쪽에서 s 쪽으로 15° × k · 0 … 23)에서 두 칸 가던 쪽으로 되돌려(덩이를 끼고 돎 · 가던 쪽을 넘어 반대로는 안 돎) 시작해
  //     s 쪽으로 한 칸씩(한 바퀴 안) 돌리며 처음 비는 자리로 같은 길이. `probe(x, y)` = 0 빔 · 1 나무 · 2 벽 — 벽을 먼저 만나면 null(벽 · 건물은 종전대로 섬).
  //     오목 주머니(가던 쪽에서 180° 넘게 돌아야 나옴)도 나온다. 돌려준 k 를 부르는 쪽이 기억에 쥔다(다음 틱 시작 칸).
  function blobStep(px, py, dx, dy, s, k0, probe) {
    var k1 = Math.max(0, k0 - 2);
    for (var k = k1; k <= 23 && k < k1 + 24; k++) {
      var a = s * k * Math.PI / 12, c = Math.cos(a), sn = Math.sin(a);
      var rx = dx * c - dy * sn, ry = dx * sn + dy * c, q = probe(px + rx, py + ry);
      if (q === 0) return { x: px + rx, y: py + ry, k: k };
      if (q === 2) return null;
    }
    return null;
  }
  //   blobPast: 처음 막힌 자리(hx, hy)보다 가던 쪽으로 앞섰나 — 앞 걸음이 비고 이것이 참이면 기억을 놓는다(주머니에서 뒤로 빠지는 동안은 놓지 않아 되들지 않음).
  function blobPast(px, py, dx, dy, hx, hy) { return (px - hx) * dx + (py - hy) * dy > 0; }

  var API = {
    treeTangent: treeTangent,
    blobSide: blobSide,
    blobStep: blobStep,
    blobPast: blobPast,
    DEFAULTS: DEFAULTS,
    paramsFrom: paramsFrom,
    maxSpeedOf: maxSpeedOf,
    stepMove: stepMove,
    maxStepPx: maxStepPx,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.MoveModel = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
