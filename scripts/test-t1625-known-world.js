#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2   ← 미끼 둘(지금 값을 바로 읽는 사본 · 지연이 거리를 안 읽는 사본) — 사본마다 바꾼 자리 1곳
// === scripts/test-t1625-known-world.js — 마을은 제가 들은 것만 안다 `T1625_KNOWN_WORLD`(끔 기본) ======================
//
// ★왜 [T1625 · ★재민 판정 112 "캐러밴이 오가면, 해당 마을끼리 즉시 정보교환. 그렇지 않아도 천천히 거리비례 소문 전파."]
//   지금은 위신재 · 원석 값이 51곳 곳간 합을 그날 바로 읽는다(`_worldStockOf`). 켬이면 A 가 아는 B = 소문(거리 ÷ 소문 하루 걸음만큼 늦은 B)과
//   캐러밴(닿은 틱 · 돌아온 틱)이 나른 소식 중 더 새 것 · 모르는 마을은 합에서 빠진다.
//
// ★★이 하네스가 지키는 것(아이 프로세스 — 손잡이는 적재 때 읽는다 · 날짜 · 벽시계 0)
//   ⓐ 끔: 손잡이 거짓 · 장부 · 캐러밴 칸 · v1 훅이 안 선다 · 번들에 손잡이가 실리고 랩 인라인 = 번들(`inline-engine --check`)
//   ⓑ 두 마을 · 캐러밴 한 번: 닿은 틱에 도착 마을이 떠난 날 소식을 알고 · 돌아온 틱에 떠난 마을이 닿은 날 소식을 안다(그 전엔 모른다) · 소문이 더 새면 소문
//   ⓒ 캐러밴 0: 지연이 지나야 안다(`_worldStockOf` 읽는 자리까지) · 거리 두 배 → 지연 두 배 · 지연은 이어진 함수(거리를 조금 바꾸면 아는 값도 조금)
//   ⓓ 막힌 쌍(거리 Infinity)은 30날 뒤에도 날 0 소식뿐
//   ⓔ 캐러밴이 길에서 죽으면(약탈 문이 상인을 죽인다) 소식이 안 닿는다 — 안 죽는 판은 닿는다(같은 세계)
//   ⓕ 껐다 켜기(장부를 들고 나가 다시 들임) 뒤 끝 지문 = 안 끈 판
//   ⓖ 결정론: 같은 시드 두 번 같은 지문
//   미끼 둘(하네스 안): ① `_worldStockOf` 의 켬 줄을 뺀 사본(= 지금 값을 바로 읽는다) ⇒ ⓒ 빨강 ② 지연을 거리 대신 1날로 둔 사본 ⇒ ⓒ 빨강
//
// 실행: node scripts/test-t1625-known-world.js
'use strict';
const LB = require('./lib-bait');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const V2_PATH = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const SRC = fs.readFileSync(V2_PATH, 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };

const WS_LINE = "  if (T1625_KNOWN_WORLD && _t1625Ready(w)) { const S = _t1625Sum(w, v, true); return { stock: S.stock[r] || 0, pop: Math.max(1, S.pop) }; }";
const DEL_EXPR = 'v1.villageDist(a, b) / _t1625Speed()';

// 아이 — scen 하나를 돌려 JSON 한 줄을 낸다. mutate = [앵커, 바꿀 글자](미끼 — 디스크 무변)
function child(scen, env, mutate) {
  const code = `
    process.env.ENABLE_VILLAGES = '0';
    const fs = require('fs'), Module = require('module');
    const MUT = ${JSON.stringify(mutate || null)};
    if (MUT) { const _l = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
      if (f === ${JSON.stringify(V2_PATH)}) { const c = fs.readFileSync(f, 'utf8'); if (!c.includes(MUT[0])) throw new Error('MUT_MISS'); m._compile(c.replace(MUT[0], MUT[1]), f); return; }
      return _l(m, f); }; }
    const l = console.log; console.log = () => {};
    const v1 = require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim'))}), v2 = require(${JSON.stringify(V2_PATH)});
    const SCEN = ${JSON.stringify(scen)};
    const out = {};
    const sp = v2.rumorDaySpeed();
    const mk = (seed) => v2.createWorldV2({ seed, villageCount: 12 });
    const tick = (W, n) => { for (let i = 0; i < n; i++) v2.tickWorldV2(W); };
    // 줄 세운 거리 — 마을 i ↔ j = |i−j| × 1.5 소문 날(교역 거리 밖 = 캐러밴 0) · 막힌 쌍 하나(0 ↔ 6)
    const line = (W, blocked) => { const n = W.villages.length, M = [];
      for (let i = 0; i < n; i++) { M.push([]); for (let j = 0; j < n; j++) M[i].push(Math.abs(i - j) * 1.5 * sp); }
      if (blocked) { M[0][6] = M[6][0] = Infinity; } v1.setDistMatrix(W, M); return M; };
    const fp = (W) => { let s = 0, k = 0; for (const v of W.villages) { s += v.npcs.length * 7; for (const r in v.storage) s += (v.storage[r] || 0) * ((++k % 13) + 1); }
      const L = W._t1625; let ks = 0; if (L) for (const a of W.villages) { const S = v2._t1625Sum(W, a, true); ks += S.pop; for (const r in S.stock) ks += S.stock[r]; }
      return [W.day, s.toFixed(4), ks.toFixed(4), W._caravanIdCounter || 0].join('|'); };
    if (SCEN === 'off') {
      const W = mk(7); tick(W, 40);
      out.knob = v2.T1625_KNOWN_WORLD; out.ledger = !!W._t1625; out.hook = typeof W._t1625Ws;
      out.carFields = 0; for (const c of W.caravans || []) for (const k in c) if (k.startsWith('_t1625')) out.carFields++;
      out.caravans = W._caravanIdCounter || 0;
    }
    if (SCEN === 'rumor') {
      const W = mk(7); line(W, true); tick(W, 3);
      const A = W.villages[0], B2 = W.villages[2], B4 = W.villages[4], B6 = W.villages[6];
      out.knob = v2.T1625_KNOWN_WORLD; out.day0 = W._t1625 && W._t1625.day0;
      const t1 = W.day; for (const b of [B2, B4, B6]) b.storage.jade = (b.storage.jade || 0) + 1e6;   // 표지 — 다음 머리 스냅(t1+1)부터 실린다
      out.rows = [];
      for (let i = 0; i < 12; i++) { tick(W, 1);
        const d2 = v2._t1625Desc(W, A, B2), d4 = v2._t1625Desc(W, A, B4), d6 = v2._t1625Desc(W, A, B6);
        const vj = (d) => d ? v2._t1625V(d, 'storage', 'jade') : null;
        out.rows.push({ t: W.day, lag2: W.day - d2.tau, lag4: W.day - d4.tau, tau6: d6.tau, j2: vj(d2), j4: vj(d4), j6: vj(d6), ws: v2._worldStockOf(A, 'jade').stock, sum: v2._t1625Sum(W, A, true).stock.jade || 0 }); }
      out.t1 = t1;
      // 이어짐 — 거리를 아주 조금(소문 0.001날) 바꾸면 아는 값도 조금
      const M = W._distMatrix; const j0 = v2._t1625V(v2._t1625Desc(W, A, B2), 'storage', 'jade');
      M[0][2] = M[2][0] = M[0][2] + 0.001 * sp; W._t1625.kc = null; W._t1625.sc = null;
      const j1 = v2._t1625V(v2._t1625Desc(W, A, B2), 'storage', 'jade');
      out.cont = { j0, j1 };
      tick(W, 20); out.tau6Late = v2._t1625Desc(W, A, B6).tau; out.j6Late = v2._t1625V(v2._t1625Desc(W, A, B6), 'storage', 'jade'); out.dayLate = W.day;
    }
    if (SCEN === 'caravan') {
      const W = mk(7); line(W, false); tick(W, 3);
      const A = W.villages[0], B = W.villages[5];   // 소문 7.5날
      const t0 = W.day, c = Object.assign({ from: A, to: B }, v2._t1625Depart(W, A));
      out.hasSnap = !!c._t1625S;
      tick(W, 2); out.beforeArr = v2._t1625Desc(W, B, A).tau; out.tArr = W.day;
      v2._t1625Arrive(W, c); out.afterArr = v2._t1625Desc(W, B, A).tau; out.aKnowsB_atArr = v2._t1625Desc(W, A, B).tau;
      tick(W, 2); out.beforeHome = v2._t1625Desc(W, A, B).tau; out.tHome = W.day;
      v2._t1625Home(W, c); out.afterHome = v2._t1625Desc(W, A, B).tau;
      tick(W, 10); out.late = v2._t1625Desc(W, A, B).tau; out.tLate = W.day; out.t0 = t0;
    }
    if (SCEN === 'deadOrAlive') {
      const res = {};
      for (const kill of [false, true]) { const W = mk(7);
        if (kill) { W.banditGang = () => ({ n: 3 }); W.raidFight = () => ({ banditsKilled: 0, escKilled: 0, repel: false, traderDead: true }); }
        tick(W, 60); let car = 0; const L = W._t1625; if (L) for (const r of L.car.values()) car += r.size;
        let raided = 0; for (const v of W.villages) raided += (v.tradeStats && v.tradeStats.caravansRaided) || 0;
        res[kill ? 'kill' : 'live'] = { car, departed: W._caravanIdCounter || 0, raided }; }
      out.res = res;
    }
    if (SCEN === 'restart') {
      const Wa = mk(11); tick(Wa, 40); out.a = fp(Wa);
      const Wb = mk(11); tick(Wb, 30); const X = JSON.parse(JSON.stringify(v2.t1625Export(Wb))); delete Wb._t1625; v2.t1625Import(Wb, X); tick(Wb, 10); out.b = fp(Wb);
    }
    if (SCEN === 'det') { const W = mk(13); tick(W, 50); out.fp = fp(W); }
    console.log = l; console.log('@@' + JSON.stringify(out));`;
  try {
    const o = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: Object.assign({}, process.env, env), encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
    const ln = o.split('\n').find((x) => x.startsWith('@@'));
    return ln ? JSON.parse(ln.slice(2)) : { err: 'no-out' };
  } catch (e) { return { err: String((e.stderr || e.message || '')).split('\n').slice(0, 3).join(' / ') }; }
}
const ON = { T1625_KNOWN_WORLD: '1' };
const OFF = { T1625_KNOWN_WORLD: '' };
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);

// ⓒ 판정 — 소문 아이 결과 하나를 재는 함수(미끼도 같은 판정을 탄다)
function rumorVerdict(R) {
  if (!R || R.err || !R.rows) return { lag: false, before: false, after: false, reader: false, cont: false, why: R && R.err };
  //   날 0 앞은 날 0 스냅(첫날 규칙)이라 지연은 `오늘 − 지연 > 날 0` 인 날만 잰다
  const lag = R.rows.filter((x) => x.t - 6 > R.day0).length >= 5 && R.rows.every((x) => (x.t - 3 <= R.day0 || near(x.lag2, 3)) && (x.t - 6 <= R.day0 || near(x.lag4, 6)));
  // 표지는 t1+1 머리 스냅부터 — A 가 B2 를 t ≤ t1+3 에는 몰라야(표지 0) · t ≥ t1+4 에는 다 알아야
  const before = R.rows.filter((x) => x.t <= R.t1 + 3).every((x) => x.j2 < 1e5) && R.rows.filter((x) => x.t <= R.t1 + 6).every((x) => x.j4 < 1e5);
  //   표지는 곳간에서 곧 줄어든다(옥이 팔리고 닳는다) — 표지가 실린 스냅(t1+1)을 읽는 바로 그날만 잰다
  const at = (t) => R.rows.find((x) => x.t === t) || {};
  const after = at(R.t1 + 4).j2 > 9e5 && at(R.t1 + 7).j4 > 9e5;
  const reader = R.rows.filter((x) => x.t <= R.t1 + 3).every((x) => x.ws < 1e5) && R.rows.every((x) => near(x.ws, x.sum, 1e-6 * Math.max(1, x.sum)));
  const cont = R.cont && Math.abs(R.cont.j1 - R.cont.j0) < 1e6 * 0.002;
  return { lag, before, after, reader, cont };
}

console.log('[T1625] 마을은 제가 들은 것만 안다 — 아는 것 장부');
// ⓐ 끔
{
  const R = child('off', OFF);
  ok(!R.err && R.knob === false && R.ledger === false && R.hook === 'undefined' && R.carFields === 0 && R.caravans > 0, 'ⓐ 끔(기본): 손잡이 거짓 · 장부 0 · v1 훅 0 · 캐러밴 칸 0(캐러밴은 떴다)', JSON.stringify(R));
  const B = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
  ok(B.includes("process.env.T1625_KNOWN_WORLD === '1'") && B.includes(WS_LINE.trim()), 'ⓐ 번들에 손잡이 · 읽는 줄이 실렸다(빈 env = 끔)');
  let inl = true; try { execFileSync(process.execPath, [path.join(ROOT, 'sim', 'inline-engine.js'), '--check', path.join(ROOT, 'lab', '마을실험실.html'), path.join(ROOT, 'lab', '전쟁실험실.html')], { stdio: 'ignore' }); } catch (e) { inl = false; }
  ok(inl, 'ⓐ 랩 두 벌 인라인 = 번들(inline-engine --check)');
}
// ⓒ ⓓ 소문
let RV;
{
  const R = child('rumor', ON);
  RV = rumorVerdict(R);
  ok(!R.err && R.knob === true, 'ⓒ 켬 아이가 섰다', R.err || '');
  ok(RV.lag, 'ⓒ 지연 = 거리 ÷ 소문 하루 걸음 — 1.5날×2 쌍 3날 · 1.5날×4 쌍 6날(거리 두 배 → 지연 두 배)', R.rows && JSON.stringify(R.rows.slice(0, 2).map((x) => [x.lag2, x.lag4])));
  ok(RV.before && RV.after, 'ⓒ 지연이 지나야 안다(표지 — 3날 쌍은 t1+3 까지 모르고 t1+4 부터 안다 · 6날 쌍은 t1+6 · t1+7)', R.rows && JSON.stringify(R.rows.map((x) => [x.t - R.t1, Math.round(x.j2), Math.round(x.j4)])));
  ok(RV.reader, 'ⓒ 읽는 자리 — `_worldStockOf`(A, 옥) = A 가 아는 합(표지 전엔 표지가 안 든다)', R.rows && JSON.stringify(R.rows.slice(0, 4).map((x) => [x.t - R.t1, Math.round(x.ws)])));
  ok(RV.cont, 'ⓒ 이어짐 — 거리 +0.001날이면 아는 값 변화 < 표지의 0.2 %', R.cont && JSON.stringify(R.cont));
  ok(!R.err && R.tau6Late === R.day0 && R.j6Late < 1e5 && R.dayLate > R.t1 + 25, 'ⓓ 막힌 쌍(0 ↔ 6)은 30날 뒤에도 날 0 소식뿐(표지 모름)', JSON.stringify({ tau6Late: R.tau6Late, day0: R.day0, j6: R.j6Late }));
}
// ⓑ 캐러밴
{
  const R = child('caravan', ON);
  ok(!R.err && R.hasSnap && R.beforeArr < R.t0 && near(R.afterArr, R.t0), 'ⓑ 닿은 틱: 도착 마을이 떠난 날(t0) 소식을 안다 · 그 전엔 소문(t−7.5)뿐', JSON.stringify({ t0: R.t0, before: R.beforeArr, after: R.afterArr }));
  ok(!R.err && R.aKnowsB_atArr < R.tArr && R.beforeHome < R.tArr && near(R.afterHome, R.tArr), 'ⓑ 돌아온 틱: 떠난 마을이 닿은 날 소식을 안다 · 닿은 틱 · 돌아오기 전엔 모른다', JSON.stringify({ tArr: R.tArr, atArr: R.aKnowsB_atArr, before: R.beforeHome, after: R.afterHome }));
  ok(!R.err && near(R.late, R.tLate - 7.5), 'ⓑ 더 새 소식이 이긴다 — 소문이 캐러밴 소식을 넘으면 소문', JSON.stringify({ late: R.late, tLate: R.tLate }));
}
// ⓔ 죽은 캐러밴
{
  const R = child('deadOrAlive', ON), r = R.res || {};
  ok(!R.err && r.live && r.live.car > 0 && r.kill && r.kill.departed > 0 && r.kill.raided > 0 && r.kill.car === 0, 'ⓔ 길에서 죽은 캐러밴은 소식이 안 닿는다(죽이는 판 0) · 사는 판은 닿는다', JSON.stringify(r));
}
// ⓕ 껐다 켜기 · ⓖ 결정론
{
  const R = child('restart', ON);
  ok(!R.err && R.a && R.a === R.b, 'ⓕ 장부를 들고 나가 다시 들인 판 = 안 끈 판(40날 끝 지문)', JSON.stringify(R));
  const D1 = child('det', ON), D2 = child('det', ON), D0 = child('det', OFF);
  ok(!D1.err && D1.fp === D2.fp, 'ⓖ 결정론 — 같은 시드 두 번 같은 지문', D1.fp + ' / ' + D2.fp);
  ok(!D0.err && D0.fp !== D1.fp, 'ⓖ 켬은 실제로 세계를 바꾼다(끔 지문 ≠ 켬 지문)', D0.fp);
}
// 미끼 둘
{
  const b1 = LB.swap(SRC, WS_LINE, '');
  const R1 = child('rumor', ON, [WS_LINE, '']), V1 = rumorVerdict(R1);
  ok(b1.n === 1 && !R1.err && V1.reader === false, '미끼 ① 지금 값을 바로 읽는 사본(`_worldStockOf` 켬 줄 뺌) ⇒ ⓒ 읽는 자리 빨강', `바꾼 자리 ${b1.n} · reader=${V1.reader}`);
  const b2 = LB.swap(SRC, DEL_EXPR, '1');
  const R2 = child('rumor', ON, [DEL_EXPR, '1']), V2 = rumorVerdict(R2);
  ok(b2.n === 1 && !R2.err && V2.lag === false && V2.before === false, '미끼 ② 지연이 거리를 안 읽는 사본(1날) ⇒ ⓒ 지연 · 모름 빨강', `바꾼 자리 ${b2.n} · lag=${V2.lag} before=${V2.before}`);
}
console.log(`\n${pass}/${pass + fail} 통과${fail ? ` · ✗ ${fail}` : ''}`);
process.exit(fail ? 1 : 0);
