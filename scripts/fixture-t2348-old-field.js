// [T2348] 고치기 앞(main 38a555da) 산 높이장 — 하네스가 지금 글과 비트까지 맞대는 옛 글. **제품이 아니다 · 고치지 않는다.**
//   바위 칸 캐시 `_mt3Rock0C` 도 옛 글의 것을 따로 든다. 손잡이(`MT3_*`) · 값 잡음 · 바위 물음은 부르는 쪽(페이지 · vm)의 것을 그대로 쓴다.
/* eslint-disable */
function t2348OldField() {
  const _mt3Rock0C = new Map();
  function _mt3RockCell0(zid, cx, cy) {
    const k = cx * 1048576 + cy;
    const v = _mt3Rock0C.get(k); if (v !== undefined) return v;
    const r = _mtRockAt0(zid, cx * 32 + 16, cy * 32 + 16);
    if (_mt3Rock0C.size > 60000) _mt3Rock0C.clear();
    _mt3Rock0C.set(k, r); return r;
  }
  function _mt3Field(zid, gx, gy) {
    const N = MT3_CH + MT3_PAD * 2;
    const i0 = gx * MT3_CH - MT3_PAD, j0 = gy * MT3_CH - MT3_PAD;
    // ★마스크 둘: rock = **원본**(높이·렌더 기준) · cut = 파낸 셀(메시에서 도려낼 자리)
    const rock = new Uint8Array(N * N), cut = new Uint8Array(N * N);
    let any = false;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const cx = i0 + i, cy = j0 + j;
      const r = (MT3_DUAL ? _mt3RockCell0(zid, cx, cy) : _mt3RockCell(zid, cx, cy)) ? 1 : 0;
      rock[j * N + i] = r; if (r) any = true;
      if (r && MT3_DUAL && _mtIsCut(zid, cx, cy)) cut[j * N + i] = 1;
    }
    if (!any) return null;
    const INF = 1e6, d = new Float32Array(N * N);
    for (let k = 0; k < N * N; k++) d[k] = rock[k] ? INF : 0;
    const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? INF : d[j * N + i];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (!d[k]) continue;
      d[k] = Math.min(d[k], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.414, at(i + 1, j - 1) + 1.414); }
    for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = j * N + i; if (!d[k]) continue;
      d[k] = Math.min(d[k], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.414, at(i - 1, j + 1) + 1.414); }
    // ★[되돌림 — 실측] 거리장을 3×3 텐트로 먼저 흐리는 안을 넣었다가 뺐다. 이유 둘:
    //   ① 노린 효과가 없었다(셀 격자 봉우리 7.27 → 7.85, 오히려 소폭 상승)
    //   ② **가장자리 암벽 띠를 지워 버렸다.** 바위 아닌 이웃을 중앙값으로 대체하니
    //      경계 셀의 d 가 안쪽 값 쪽으로 끌려 올라가, h 가 2.8m 에서 훌쩍 뛰어
    //      edgeC(=낮은 h) 가 0 이 된다. 실측: 바위 비중 9.4% → **0.0%**.
    //   거리장의 이산성은 남지만, 그건 높이장 텐트(MT3_TENT)와 Catmull-Rom 이 받는다.
    const hg = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!rock[j * N + i]) continue;
      // ★상한을 걸면 청크마다 창이 달라도 **같은 dE** 를 얻는다(PAD 이하일 때). 0 이면 현행 그대로.
      const dE = (MT3_DCAP > 0) ? Math.min(d[j * N + i], MT3_DCAP) : d[j * N + i], ai = i0 + i, aj = j0 + j;
      // 자리마다 다른 경사 길이 — 어떤 스트레치는 수직 절벽, 어떤 데는 비스듬한 너덜.
      //   로그로 흔들어 기하평균은 MT3_LAM 그대로 둔다(가장자리 14m/셀 이라는 규약 유지).
      let lamL = MT3_LAM * Math.exp(MT3_LAMV * (2 * _mt3vn(ai / 26, aj / 26, 53) - 1));
      // 자리마다 다른 마루 높이 — 봉우리와 안부(鞍部)가 생긴다.
      let hmaxL = MT3_HMAX * (1 - MT3_HV * 0.5 + MT3_HV * _mt3vn(ai / 37, aj / 37, 59));
      // ★★[T150] 둥글기 — **자리마다 이어진 장**이지 셀마다 던지는 동전이 아니다.
      //   ⚠카드는 "자리마다 둥근/뾰족은 `_cellHash`"(T145 그대로)라고 했지만, **높이장에서는
      //     그러면 안 된다.** 스프라이트 판은 산 하나가 제 실루엣을 가진 **따로 선 그림**이라
      //     이웃이 뾰족이든 둥글든 상관없다. 여기는 **이어진 면**이다 — 둥근 셀과 뾰족 셀이
      //     맞닿으면 그 한 셀에서 높이가 통째로 갈린다(실측: 최대 |Δh| 10m 대의 수직 벽).
      //   ⇒ 이진 문턱 대신 **부드러운 장** q ∈ [0,1] 을 쓴다. 척도는 새로 안 짓고 `lam` 변주와
      //     같은 26셀을 쓴다(둥글기는 경사 길이의 성질이니 같은 척도가 맞다).
      //   ★q = vn^((1−r)/r) — **넓이 평균이 r 이 되는 사상**이다(균등 잡음이면 정확히 r).
      //     문턱(vn < r)은 안 된다: `_mt3vn` 은 네 해시의 보간이라 **종 모양**이고(5% 분위 0.136),
      //     r=0.8 로 자르면 넓이의 **90.1%** 가 둥글어진다 — 표에서 유도한 0.8 이 조용히 0.9 가 된다.
      //     지수 사상은 같은 조건에서 0.8195 를 낸다(실측 · 오차 1.9%p · r=0.5 에선 정확).
      if (MT3_ROUND > 0) {
        const q = Math.pow(_mt3vn(ai / 26, aj / 26, 89), (1 - MT3_ROUND) / MT3_ROUND);
        lamL *= 1 + q * (MT3_RLAM - 1);
        hmaxL *= 1 + q * (MT3_RHMAX - 1);
      }
      // ★★[④ 지형 문법] 거시 fBm(8~40셀). 옥타브마다 **격자 회전 + 도메인 워프**(와플 재발 방지).
      //   높이에 그냥 더하면 봉우리만 출렁이고 **지릉·골이 안 생긴다**. 대신 **가장자리 거리 dE 를
      //   안팎으로 민다** — 등고선이 밀려 들어가면 골, 밀려 나오면 지릉이 된다. 능선이 갈라진다.
      const Wu = ai + 5.5 * (_mt3rvn(ai / 17, aj / 17, 81, 0.41) - 0.5);
      const Wv = aj + 5.5 * (_mt3rvn(ai / 17, aj / 17, 83, 2.23) - 0.5);
      const MAC = 0.55 * (_mt3rvn(Wu / 40, Wv / 40, 61, 0.29) - 0.5)
                + 0.30 * (_mt3rvn(Wu / 19, Wv / 19, 63, 1.77) - 0.5)
                + 0.15 * (_mt3rvn(Wu / 8.5, Wv / 8.5, 67, 2.61) - 0.5);
      const dEff = Math.max(0, dE * (1 + MT3_MACRO * 2 * MAC));
      let h = hmaxL * (1 - Math.exp(-dEff / lamL));
      h += Math.min(1, Math.max(0, (dE - 2) / 6)) * MT3_HMAX * MT3_MACROH * 2 * MAC;
      h = Math.max(0, h);
      // ★결은 **국소 높이에 비례**해서 얹는다. 절대량으로 얹으면 11m 짜리 가장자리 셀이
      //   음수로 꺼져 산자락에 구멍이 뚫린다(옛 판은 dE/3 로 결을 죽여서 벽이 균일해졌다).
      const rel = Math.min(1, h / MT3_HMAX);
      // ★옥타브마다 **다른 각으로 돌린 격자** + 도메인 워프.
      //   전부 같은 축에 정렬된 값 잡음을 겹치면 격자선이 쌓여 등각 축의 **와플 주름**이 된다.
      const wu = ai + 3.2 * (_mt3rvn(ai / 9, aj / 9, 71, 0.9) - 0.5);
      const wv = aj + 3.2 * (_mt3rvn(ai / 9, aj / 9, 73, 2.7) - 0.5);
      h += rel * MT3_HMAX * MT3_ROUGH * (0.64 * (_mt3rvn(wu / 14, wv / 14, 29, 0.37) - 0.5)
              + 0.38 * (_mt3rvn(wu / 6, wv / 6, 31, 1.31) - 0.5)
              + 0.26 * (_mt3rvn(wu / 2.9, wv / 2.9, 37, 2.49) - 0.5)
              + 0.12 * (_mt3rvn(wu / 1.6, wv / 1.6, 41, 0.83) - 0.5));
      const crest = Math.min(1, Math.max(0, (dE - 3) / 5));
      h += crest * MT3_HMAX * MT3_ROUGH * (0.28 * (_mt3rvn(wu / 4.2, wv / 4.2, 43, 1.94) - 0.5)
              + 0.14 * (_mt3rvn(wu / 2.1, wv / 2.1, 47, 0.52) - 0.5));
      hg[j * N + i] = Math.max(0.12, h);
    }
    const t2 = Float32Array.from(hg), SMB = 0.55;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!rock[j * N + i]) continue;
      let sum = t2[j * N + i] * 2, w = 2;
      for (const o of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) {
        const ii = i + o[0], jj = j + o[1];
        sum += (ii < 0 || jj < 0 || ii >= N || jj >= N) ? 0 : t2[jj * N + ii]; w++;
      }
      hg[j * N + i] = t2[j * N + i] * (1 - SMB) + (sum / w) * SMB;
    }
    // ★★[타 세션 판정 2026-08-09 "셋째, 능선 쪽의 등고선식 계단"] — 원인은 거리장이다.
    //   h = HMAX(1−e^(−dE/LAM)) 에서 dE 는 챔퍼 변환의 **이산 값**(1, 1.414, 2, …)이라
    //   같은 dE 를 가진 셀들이 통째로 **같은 높이**가 된다 — 그게 등고선 문턱이다.
    //   위의 무작위 결을 얹어도 계단은 남는다(결은 dE 에 **곱해졌을** 뿐이다).
    //   ⇒ 보간 전에 3×3 텐트를 먹인다. 단, 산자락이 깎이면 안 되므로 바위가 아닌 이웃은
    //     **중앙값으로 대체**(replicate)한다 — 실루엣은 그대로 두고 계단만 지운다.
    const TENT = [1, 2, 1];
    for (let pass = 0; pass < MT3_TENT; pass++) {
      const src = Float32Array.from(hg);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        if (!rock[j * N + i]) continue;
        const c0 = src[j * N + i];
        let sum = 0, w = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          const ii = i + a, jj = j + b, wt = TENT[a + 1] * TENT[b + 1];
          const ok = ii >= 0 && jj >= 0 && ii < N && jj < N && rock[jj * N + ii];
          sum += (ok ? src[jj * N + ii] : c0) * wt; w += wt;
        }
        hg[j * N + i] = sum / w;
      }
    }
    const hAt = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? 0 : hg[j * N + i];
    const cor = (i, j) => (hAt(i - 1, j - 1) + hAt(i, j - 1) + hAt(i - 1, j) + hAt(i, j)) / 4;
    // ★★[타 세션 판정] **smoothstep 은 걷어냈다.** 경계에서 도함수를 0 으로 만드니 C1 은 됐지만
    //   셀마다 기울기가 0→최대→0 으로 오르내려 **베개(누비이불) 무늬**가 생겼다(판정 둘째 층).
    //   ⇒ Catmull-Rom 바이큐빅(4×4 이웃). 값도 기울기도 이어지면서 셀 안에 강제 극점이 없다.
    //   ★셰이더의 hAll() 과 **같은 식**이어야 실루엣(꼭짓점)과 음영(프래그먼트)이 안 엇갈린다.
    const _cr1 = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t
              + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    const corS = (x, y) => {
      const fx = Math.floor(x), fy = Math.floor(y), tx = x - fx, ty = y - fy;
      const r = [0, 0, 0, 0];
      for (let m = 0; m < 4; m++) { const yy = fy + m - 1;
        r[m] = _cr1(cor(fx - 1, yy), cor(fx, yy), cor(fx + 1, yy), cor(fx + 2, yy), tx); }
      return _cr1(r[0], r[1], r[2], r[3], ty);
    };
    return { N, i0, j0, rock, cut, hAt, cor, corS,
             isCut: (i, j) => i >= 0 && j >= 0 && i < N && j < N && !!cut[j * N + i],
             isRock: (i, j) => i >= 0 && j >= 0 && i < N && j < N && !!rock[j * N + i] };
  }
  return { _mt3Field, clear: () => _mt3Rock0C.clear() };
}
if (typeof module !== 'undefined') module.exports = { t2348OldField };
