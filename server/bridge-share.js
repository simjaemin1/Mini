// === server/bridge-share.js — 다리는 쓰는 마을들이 다 같이 고친다 [T1519 · ★재민 11-28 판정 88 · 덧붙임 하나] =================
//
// ★왜 [재민 글자 그대로]
//   판정 88: "가장 많이 쓰는 마을 하나가 아니라 그 다리 쓰는 여러 마을이 다같이 수리하는 거야.. 일정량 이하로 떨어지면 이만큼의 자원을 즉시 사용
//            이딴 함수는 절대 만들지 말고, 항상 연속값으로. 현재 내구도와 잉여 자원, 쓰는 빈도, 거리 등을 전부 변수로 하는 연속함수로…"
//   덧붙임: "그래.. 근데 이 식은 경제학적으로 올바르게 세워야 해" → 그날 보탤 양 xᵢ = 한계편익 MBᵢ = 한계비용 MCᵢ 가 되는 양 · 문턱 대신 쌓기.
//
// ★이 파일 — 순수 모듈(상태 0 · Node API 0). 식 · 풀이만 갖는다. 마을(`villages.js` T1519 절)이 수를 넣고 부른다 · 하네스 · 그림이 같은 함수를 부른다.
//   식의 글 = `설계/설계_T1519_다리몫_한계편익.md`(기호 · 단위 · 어디서 끌어오나).
//
// ★기호(값 단위 = 마을 값표의 단위 — 식량 값 · 날 = 게임 하루):
//   D ∈ [0, 1]  다리의 남은 몫(T1455 `_t1455X`) · δ = 하루 닳는 몫(나무 빠르기 `decay.partRate` × 다리 시계 배)
//   ρ           통나무 하나가 올리는 몫(`decay.shareOf(그 다리, 'wood', 1)`)
//   r           하루 할인(= 1 ÷ 마을이 땅 넓히기를 셈할 때 쓰는 회수 날 `EXPAND_PAYBACK_DAYS` — econ 의 "할인율 역수") · k = r ÷ δ
//   V           다리가 멀쩡할 때 마을이 하루 버는 값 − 딴 길로 버는 값(교역 + 걸음 · 마을 쪽이 센다 · 제 몫만)
//   c           느려진 걸음의 값 기울기 — 하루 건너는 몸 × 한 번 건너는 날 × 사람 하루 값(느려짐 값 = c · (s(D) − 1))
//   s(D)        건너는 시간 배수 = T1454 식 한 자리(`decay.t1454Slow`) — (1 + a) ÷ (D + a) · 0 = 끊김
//   B(D)        하루 값 흐름 = V − c · (s(D) − 1)  (D > 0) · B(0) = 0(끊김 = 딴 길)
//   mb(D)       몫 하나(내구도 1)의 오늘 값 = 그 몫이 닳아 없어질 때까지 올려 준 값 흐름의 할인 합
//               = ∫₀^∞ e^(−r t) · ∂/∂D B(D − δ t) dt(끊길 때 값이 내려앉는 B(0⁺) 몫 포함)
//               = (1/δ) · [ e^(−k D) · B(0⁺) + ∫₀^D e^(−k (D − u)) · B′(u) du ]  (≥ 0 으로 자름)
//   MB(D)       통나무 하나의 값 = ρ · mb(D)
//   P(S)        마을 통나무 값 — econ 값 곡선 그대로(`economy-sim-v2` `_priceFromV2(_targetV2(v, 'wood'))` · 곳간 S 가 줄수록 이어서 오른다 · 땔감 · 집 · 땅이 보는 같은 값)
//   h           나르는 품 — 곳간 ↔ 다리 왕복 걸음 날 × 사람 하루 값 ÷ 한 짐 통나무 수
//   p           이미 떼어 둔 더미 + 지고 가는 중인 몫(제 것)
//   x           오늘 더미로 떼는 양(음수 = 더미에서 곳간으로 돌려놓음)
//   풀이:       ρ · mb(min(1, D + ρ (p + x))) − h = P(S − x)  — 왼쪽은 x 가 늘면 줄고 오른쪽은 늘어 답이 하나 · 양 끝은 [−더미, min(S, 다 찰 때까지)].
//   ★문턱 0 — x 는 D · V(쓰는 빈도) · c · h(거리) · S(남는 통나무) · P 에 다 이어서 움직인다. 끊기는 것은 "몸은 쪼갤 수 없다"(한 짐이 차면 간다) 하나.
'use strict';

let _Dk = null;
function _decay() { if (_Dk === null) { try { _Dk = require('./decay'); } catch (e) { _Dk = false; } } return _Dk || null; }
//   건너는 시간 배수 — T1454 식 한 자리(decay.js)를 부른다(사본 0). 0 은 끊김(Infinity).
function slow(D) { const Dk = _decay(); return Dk && Dk.t1454Slow ? Dk.t1454Slow(D) : Infinity; }
//   그 식의 a — 식 한 자리에서 읽는다: s(1) = 1 · s(0⁺) = (1 + a)/a ⇒ a = 1 / (s(0⁺) − 1)
function slowA() { const s0 = slow(1e-300); return isFinite(s0) && s0 > 1 ? 1 / (s0 - 1) : 0.25; }

//   B′(u) = c · (1 + a) / (u + a)²  — 느려짐 값의 기울기(u ∈ (0, 1])
function _dB(u, c, a) { return c * (1 + a) / ((u + a) * (u + a)); }

//   mb(D) — 몫 하나(내구도 1)의 오늘 값. q = { V, c, delta, r }
//   ∫ 은 심프슨(고정 64 칸 — 같은 입력이면 같은 답 · 입력에 이어서 움직인다)
function mbUnit(D, q) {
  const delta = q.delta, r = q.r;
  if (!(delta > 0) || !(r >= 0)) return 0;
  const d = D > 0 ? (D < 1 ? D : 1) : 0, k = r / delta, a = slowA();
  const c = q.c > 0 ? q.c : 0, V = q.V > 0 ? q.V : 0;
  const B0 = V - c * (1 / a);   // B(0⁺) = V − c · (s(0⁺) − 1) = V − c · (1/a)
  let I = 0;
  if (c > 0 && d > 0) {
    const n = 64, hh = d / n;
    for (let j = 0; j <= n; j++) {
      const u = j * hh, w = (j === 0 || j === n) ? 1 : (j % 2 ? 4 : 2);
      I += w * Math.exp(-k * (d - u)) * _dB(u, c, a);
    }
    I *= hh / 3;
  }
  const v = (Math.exp(-k * d) * B0 + I) / delta;
  return v > 0 ? v : 0;
}

//   값 곡선 — econ `_priceFromV2(T)` 를 곳간 S 에서 읽는 함수로(T = 그 마을 통나무 값 매개 · sEff 만 바꾼다 · 값은 econ 이 매긴다)
function priceCurve(V2, T) {
  return (S) => V2._priceFromV2(Object.assign({}, T, { sEff: Math.max(0.1, S) }));
}

//   ★풀이 — 오늘 더미로 뗄 양 x(음수 = 돌려놓음)
//   a = { D, rho, q: { V, c, delta, r }, h, S, P(S), pile, transit }  — pile = 곳간 옆에 떼어 둔 더미(돌려놓을 수 있다) · transit = 지고 가는 중(제 것 · 못 돌려놓는다)
function solveX(a) {
  const rho = a.rho, pile = a.pile > 0 ? a.pile : 0, tr = a.transit > 0 ? a.transit : 0, S = a.S > 0 ? a.S : 0, h = a.h > 0 ? a.h : 0;
  if (!(rho > 0)) return { x: -pile, mb: 0, mc: 0, why: 'rho' };
  const p = pile + tr, lo = -pile;
  const need = (1 - (a.D > 0 ? a.D : 0)) / rho - p;   // 다 찰 때까지(이보다 더 떼면 쓸 데가 없다)
  const hi = Math.max(lo, Math.min(S, need));
  const F = (x) => rho * mbUnit(a.D + rho * (p + x), a.q) - h - a.P(S - x);
  const out = (x, why) => ({ x, mb: rho * mbUnit(a.D + rho * (p + x), a.q), mc: h + a.P(S - x), why });
  if (!(F(lo) > 0)) return out(lo, 'lo');
  if (F(hi) >= 0) return out(hi, 'hi');
  let L = lo, H = hi;
  for (let it = 0; it < 64; it++) { const m = (L + H) / 2; if (F(m) > 0) L = m; else H = m; }
  return out((L + H) / 2, 'eq');
}

//   ★머무는 자리 — 한 마을 혼자: ρ · mb(D*) = h + P(S)(그 마을이 더 떼지 않는 내구도) · 여럿이면 그 가운데 가장 높은 곳에 머문다(각자 제 이익)
//   모두에게 가장 좋은 자리: ρ · Σ mbᵢ(D) = 가장 싼 손의 (h + P(S)) — 그 틈이 "덜 고쳐지는 만큼"이다(표로만 · 고치지 않는다).
function _bisectD(f) {   // f(D) 가 D 에 대해 줄어든다 · f(D)=0 인 D(없으면 0 또는 1)
  if (!(f(0) > 0)) return 0;
  if (f(1) >= 0) return 1;
  let L = 0, H = 1; for (let it = 0; it < 60; it++) { const m = (L + H) / 2; if (f(m) > 0) L = m; else H = m; }
  return (L + H) / 2;
}
function restD(user, rho) { return _bisectD((D) => rho * mbUnit(D, user.q) - user.mc); }
function privateD(users, rho) { let best = 0; for (const u of users) { const d = restD(u, rho); if (d > best) best = d; } return best; }
function socialD(users, rho) {
  if (!users.length) return 0;
  let mc = Infinity; for (const u of users) if (u.mc < mc) mc = u.mc;
  return _bisectD((D) => { let s = 0; for (const u of users) s += rho * mbUnit(D, u.q); return s - mc; });
}

//   ★작은 판(하네스 · 그림 · 맞는지 보는 판 셋) — 다리 하나 · 마을 여럿 · 날마다: 닳음 → 각 마을 풀이 → 더미 → 한 짐이 차면 몸이 걸어간다(걸음 날 뒤 닿는다) → 남은 것은 들고 돌아온다.
//   U = [{ name, q: { V, c }, h, S, P, walkDays, load, income }] · B = { D0, rho, delta, r, days }
//   income = 하루 들어오는 통나무(곳간 흐름 — 쓰지 않으면 쌓인다 · 0 이면 곳간이 줄기만 한다)
function simBridge(U, B) {
  let D = B.D0 == null ? 1 : B.D0;
  const st = U.map((u) => ({ S: u.S, pile: 0, carry: [], given: 0, took: 0, back: 0 }));
  const out = { D: [], given: U.map(() => []), cutDay: null, cuts: 0 };
  for (let day = 0; day < B.days; day++) {
    D = Math.max(0, D - B.delta);
    if (D <= 0 && out.cutDay == null) { out.cutDay = day; out.cuts++; }
    for (let i = 0; i < U.length; i++) {
      const u = U[i], s = st[i];
      s.S += u.income || 0;
      //   닿은 짐 — 지금 D 에서 모자란 만큼만 쓰고 남은 것은 들고 돌아온다(돌아오면 더미로)
      for (const c of s.carry) {
        if (!c.back && c.t <= day) { const need = Math.max(0, (1 - D) / B.rho), used = Math.min(c.n, need); D = Math.min(1, D + B.rho * used); s.given += used; c.n -= used; c.back = true; c.t = day + u.walkDays; }
        else if (c.back && c.t <= day) { s.pile += c.n; s.back += c.n; c.n = 0; c.done = true; }
      }
      s.carry = s.carry.filter((c) => !c.done);
      const inT = s.carry.reduce((a, c) => a + (c.back ? 0 : c.n), 0);
      const r = solveX({ D, rho: B.rho, q: { V: u.q.V, c: u.q.c || 0, delta: B.delta, r: B.r }, h: u.h, S: s.S, P: u.P, pile: s.pile, transit: inT });
      let x = r.x;
      if (x > 0) { x = Math.min(x, s.S); s.S -= x; s.pile += x; s.took += x; }
      else if (x < 0) { const back = Math.min(-x, s.pile); s.S += back; s.pile -= back; }
      const L = u.load > 0 ? u.load : 1;
      while (s.pile >= L - 1e-12) { s.pile -= L; s.carry.push({ n: L, t: day + u.walkDays, back: false }); }
    }
    out.D.push(D);
    for (let i = 0; i < U.length; i++) out.given[i].push(st[i].given);
  }
  out.st = st;
  return out;
}

module.exports = { slow, slowA, mbUnit, priceCurve, solveX, restD, privateD, socialD, simBridge };
