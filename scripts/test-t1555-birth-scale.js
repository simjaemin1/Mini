#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1555-birth-scale.js — 출생도 직업과 같은 저울로(`T1545_JOB_SCALE='2'`) [T1555 · S5] ==========================
//
// ★사건: T1545 가 직업 길에 먹을 것의 값(h = 1 + D ÷ d)을 달자 집이 늘었고 끔 판 출생이 그 집을 채웠다(보고 §3) — 끔 기본 출생 식은 곳간 자리가 없다.
//   `'2'` = `'1'`(직업 저울) + 그날 늘림 dP > 0 이면 dP ÷ h(설계/T1555_출생_저울.md). 끔 · `'1'` 은 출생 줄 무동작(종전 바이트).
//
// ★재는 것(econ 만 · 5마을 판 · 아이 프로세스 — 손잡이는 실을 때 읽힌다)
//   ① 끔 = 갈라진 main(`git merge-base HEAD origin/main` 워크트리) — 5마을 300날 세계 지문(마을마다 사람 · 직업 수 · 곳간)이 같다. `'1'` 은 [T1602] T1602 ① 줄을 끈 사본과 **다르다**(T1580 · T1602 가 켬 '1' 도 바꾼다는 카드 약속 · ★[T1898] 갈라진 main 대신 — 착지 뒤 main 에선 갈라진 main = HEAD 라 늘 같았다) — 대신 '1' 에서 출생 줄이 무동작임을 그 줄 지운 사본과 지문이 같음으로 잰다.
//   ② 출생 항의 꼴 — 실제 `tickVillage` 줄을 부른다: 날 0 의 새 세계 · 한 마을 · 곳간을 400일치에서 0.5일치까지 1 % 걸음으로 내리며
//      그날 늘림(`_dPAccum`)을 `'1'` 판(÷h 없음)과 `'2'` 판에서 잰다. (a) `'2'` × h(`v._t1555H`) = `'1'` 늘림(식 그대로) (b) 곳간 ↓ → 출생 단조 비증가
//      (c) 곳간 1 % 에 출생도 1 % 남짓(튀는 자리 0) (d) 곳간이 400일치면 h ≈ 1 (e) h = 2(d = D)인 자리의 출생 몫 = ½.
//   ③ `'2'` 300날 판 — 사람 > 0 · 새로 난 사람 수 ≤ `'1'` 판(같은 씨 · 같은 세계) · ★[T2293] 그 판 안에서 출생 줄이 돈 마을-날 h > 1 · 곳간 90일치 미만 마을-날 평균 h > 이상(옛 "출생률 '2' < '1'" 은 고르는 치우침이라 뺌)
//   ④ 미끼(자명 통과 금지 · 바꾼 자리) — 출생이 h 를 안 읽는 사본(② 가 문다) · 끔에서도 도는 사본(① 이 문다).
//
// 실행: node scripts/test-t1555-birth-scale.js     env: T1555_MAIN(대조 나무 · 기본 = merge-base 워크트리)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const WD = fs.mkdtempSync(path.join(os.tmpdir(), 't1555-'));
const WORLD = { seed: 42, villageCount: 5, namePool: ['가', '나', '다', '라', '마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' };

// ── 아이: 한 판(econ 만) ──
if (process.env.T1555_CHILD) {
  const tree = process.env.T1555_TREE || ROOT;
  const MUT = process.env.T1555_MUT ? JSON.parse(process.env.T1555_MUT) : null;
  if (MUT) {
    const Module = require('module'); const _c = Module.prototype._compile; const SIM = path.join('sim', 'economy-sim.js');
    Module.prototype._compile = function (content, filename) {
      if (filename.endsWith(SIM)) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n; }
      return _c.call(this, content, filename);
    };
  }
  const V2 = require(path.join(tree, 'sim', 'economy-sim-v2.js'));
  const E = require(path.join(tree, 'sim', 'economy-sim.js'));
  const out = { mut: globalThis.__mutN || 0 };
  const mode = process.env.T1555_CHILD;
  if (mode === 'run') {
    const w = V2.createWorldV2(WORLD);
    const seen = new Set(); for (const v of w.villages) for (const p of v.npcs) seen.add(v.name + '|' + p.id);
    const n0 = seen.size;
    let shDays = 0, shBirths = 0;   // 곳간 30일치 미만인 마을-날 수 · 그 날들에 난 사람
    const hLo = { n: 0, sum: 0, min: Infinity }, hHi = { n: 0, sum: 0, min: Infinity };   // ★[T2293] 출생 줄이 돈 마을-날의 h — 곳간 90일치 미만 · 이상
    for (let d = 0; d < 300; d++) {
      const sh = w.villages.map((v) => v.npcs.length > 0 && (E.totalFoodEquivalent(v) || 0) / v.npcs.length < 90);
      for (const v of w.villages) v._t1555H = undefined;   // ★[T2293] 그날 출생 줄이 h 로 나눴는지(그날 dP > 0 일 때만 선다 · 값 무변 — 하네스 칸)
      V2.tickWorldV2(w);
      w.villages.forEach((v, i) => {
        let nb = 0; for (const p of v.npcs) { const k = v.name + '|' + p.id; if (!seen.has(k)) { seen.add(k); nb++; } }
        if (sh[i]) { shDays++; shBirths += nb; }
        const h = v._t1555H; if (typeof h === 'number') { const g = sh[i] ? hLo : hHi; g.n++; g.sum += h; if (h < g.min) g.min = h; }
      });
    }
    out.shDays = shDays; out.shBirths = shBirths; out.hLo = [hLo.n, hLo.sum, hLo.min]; out.hHi = [hHi.n, hHi.sum, hHi.min];   // 배열로 — 부모가 마지막 '{"' 부터 읽는다(겹친 객체 금지)
    out.print = w.villages.map((v) => [v.name, v.npcs.length, JSON.stringify(Object.keys(v.counts || {}).sort().map((k) => [k, v.counts[k]])), Math.round((E.totalFoodEquivalent(v) || 0) * 1000)].join(':')).join('|');
    out.pop = w.villages.reduce((s, v) => s + v.npcs.length, 0);
    out.births = seen.size - n0;   // 새로 난 사람 = 날 0 뒤에 처음 보인 사람(이주로 든 사람도 센다 — 두 판 같은 잣대)
  } else if (mode === 'shape') {
    //   날 0 의 새 세계에서 첫 마을의 곳간만 바꾸고 한 날(실제 tickVillage)을 돌려 그날 늘림을 잰다 — 세계는 점마다 새로 만든다(되돌리기 0)
    const pts = [];
    const probe = V2.createWorldV2(WORLD); const v0 = probe.villages[0];
    const st0 = JSON.parse(JSON.stringify(v0.storage)), keys = Object.keys(st0), fe0 = E.totalFoodEquivalent(v0) || 1, N = v0.npcs.length;
    //   식량 칸 = 0 으로 두면 식량 등가가 주는 칸(econ 이 세는 그대로 — 목록을 옮겨 적지 않는다)
    const foodKeys = keys.filter((k) => { if (!(st0[k] > 0)) return false; v0.storage[k] = 0; const f = E.totalFoodEquivalent(v0); v0.storage[k] = st0[k]; return f < fe0; });
    out.foodKeys = foodKeys.length;
    for (let d = 0.5; d <= 400; d *= 1.01) {
      const w = V2.createWorldV2(WORLD); const v = w.villages[0];
      const s = (d * N) / fe0; for (const k of foodKeys) v.storage[k] = st0[k] * s;
      v._dPAccum = 0; E.tickVillage(v, w.day);
      pts.push([d, v._dPAccum, v._t1555H === undefined ? null : v._t1555H]);
    }
    out.pts = pts.reverse();   // 곳간이 많은 쪽(400일치)에서 적은 쪽(0.5일치)으로 — 곳간이 줄어드는 차례
  }
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

const child = (mode, env, tree) => {
  const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 900000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1555_CHILD: mode, T1555_TREE: tree || ROOT, T1545_JOB_SCALE: '0', T1249_ORE_FIX: process.env.T1249_ORE_FIX || '0' /* ★ T1545 하네스와 같은 끔 세계(T1249 끔) */, NODE_OPTIONS: '' }, env) });
  const s = String(r.stdout || ''); const i = s.lastIndexOf('{"');
  try { return JSON.parse(s.slice(i)); } catch (e) { return { err: (r.stderr || '').slice(-400) }; }
};

console.log('[T1555] 출생도 직업과 같은 저울로');
let MAIN = process.env.T1555_MAIN;
if (!MAIN) {
  MAIN = path.join(WD, 'main');
  const base = execFileSync('git', ['-C', ROOT, 'merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8' }).trim();
  execFileSync('git', ['-C', ROOT, 'worktree', 'add', '--detach', MAIN, base], { stdio: 'ignore' });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(MAIN, 'node_modules'));
}
// ① 끔 · '1' = main
const A = child('run', {}), M = child('run', {}, MAIN);
ok(A.print && A.print === M.print, '① 끔 = 갈라진 main — 5마을 300날 세계 지문(사람 · 직업 수 · 곳간)이 같다', A.print === M.print ? `사람 ${A.pop}` : `${(A.print || A.err || '').slice(0, 120)} ≠ ${(M.print || M.err || '').slice(0, 120)}`);
// ★[T1602 · ㉮ 전제가 바뀜] 옛 줄 "'1' = 갈라진 main(같은 손잡이) — 지문이 같다" 는 T1580 · T1602 가 켬 '1' 의 직업 저울을 바꿔(카드 약속 — 켬 '1' · '2' 둘 다) 더는 못 박는다: 갈라진 main 의 '1' 은 T1580 앞 저울이라 지문이 다르다(보고).
//   이 줄이 지키던 것은 "'1' 에서 출생 줄(`T1555_BIRTH_SCALE && dP > 0`)은 무동작" 이다 — 그걸 직접 잰다: 그 줄을 지운 사본의 '1' 세계 지문과 같다. 갈라진 main 과 다르다는 것은 약속대로 '1' 이 움직였는지로만 적는다(같으면 오히려 이상).
// ★[T1898 · ㉡ 하네스 낡음] 위 비교 나무 "갈라진 main" 은 T1602 가지에서만 T1580 앞 저울이었다 — land1114(cea99fcd4)로 T1580 · T1602 가 main 에 들어간 뒤엔 main 위 merge-base = HEAD 라 '1' = '1'(늘 빨강).
//   그래서 "'1' 이 약속대로 움직였다" 를 지금 코드 안에서 잰다: T1602 ① 줄(`T1545_JOB_SCALE && _T1602_JOBS[job]`)만 끈 사본(바뀐 곳 1)의 '1' 지문과 다르다.
const A1 = child('run', { T1545_JOB_SCALE: '1' }), M1 = child('run', { T1545_JOB_SCALE: '1', T1555_MUT: JSON.stringify(['if (T1545_JOB_SCALE && _T1602_JOBS[job]) {', 'if (false && _T1602_JOBS[job]) {']) });
const N1 = child('run', { T1545_JOB_SCALE: '1', T1555_MUT: JSON.stringify(['if (T1555_BIRTH_SCALE && dP > 0) {', 'if (false) {']) });
ok(A1.print && N1.mut === 1 && A1.print === N1.print, "① '1' 에서 출생 줄은 무동작 — 그 줄을 지운 사본(바뀐 곳 1)의 세계 지문과 같다", A1.print === N1.print ? `사람 ${A1.pop}` : `${(A1.print || A1.err || '').slice(0, 120)} ≠ ${(N1.print || N1.err || '').slice(0, 120)}`);
ok(A1.pop > 0 && M1.mut === 1 && M1.pop > 0 && A1.print !== M1.print, "① '1' 은 T1602 ① 줄을 끈 사본(바뀐 곳 1)의 '1' 과 다르다(T1580 · T1602 가 켬 '1' 도 바꾼다는 약속대로 움직였다 · 인구 > 0)", M1.mutErr != null ? `바꾼 자리 ${M1.mutErr}` : `사람 ${A1.pop} · 끈 사본 ${M1.pop}`);
// ② 출생 항의 꼴
const P1 = child('shape', { T1545_JOB_SCALE: '1' }), P2 = child('shape', { T1545_JOB_SCALE: '2' });
const shapeChecks = (P1, P2) => {
  const a = P1.pts || [], b = P2.pts || [], r = {};
  r.n = a.length === b.length ? b.length : 0;
  let idErr = 0, mono = true, jump = 0, pos = 0;
  for (let i = 0; i < r.n; i++) {
    if (b[i][2] === null) { idErr = Infinity; break; }
    idErr = Math.max(idErr, Math.abs(b[i][1] * b[i][2] - a[i][1]) / Math.max(a[i][1], 1e-12));
    if (i > 0) { if (b[i][1] > b[i - 1][1] + 1e-12) mono = false; if (b[i][1] > 1e-6) { const q = b[i - 1][1] / b[i][1]; if (q > jump) jump = q; } }
    if (b[i][1] > 1e-6) pos++;
  }
  r.idErr = idErr; r.mono = mono; r.jump = jump; r.pos = pos;
  r.hBig = r.n ? b[0][2] : NaN;   // 400일치(맨 앞 점 — 곳간 가장 많다)
  let best = null; for (let i = 0; i < r.n; i++) if (b[i][2] !== null && (!best || Math.abs(b[i][2] - 2) < Math.abs(best[2] - 2))) best = b[i];
  r.atD = best; r.ratioD = best ? best[1] / a[b.indexOf(best)][1] : NaN;
  return r;
};
const S = shapeChecks(P1, P2);
ok(S.n > 500 && S.idErr < 1e-9, "② 출생 — '2' 늘림 × h(`_t1555H`) = '1' 늘림(식 그대로 · 실제 tickVillage 줄)", `${S.n}점 · 어긋남 ${S.idErr}`);
ok(S.n > 500 && S.mono, '② 출생 — 곳간 ↓ 이면 출생 단조 비증가(0.5 ~ 400일치 · 1 % 걸음)', `${S.n}점`);
ok(S.jump > 1 && S.jump < 1.05 && S.pos > 300, '② 출생 — 곳간 1 % 에 출생도 1 % 남짓만(튀는 자리 0)', `가장 큰 걸음 비 ${(S.jump || 0).toFixed(4)} · 양수 ${S.pos}점`);
ok(S.hBig > 1 && S.hBig < 1.08, '② h — 곳간이 400일치면 h ≈ 1(종전 출생 그대로)', `h ${(S.hBig || 0).toFixed(4)}`);
ok(S.atD && Math.abs(S.atD[2] - 2) < 0.02 && Math.abs(S.ratioD - 0.5) < 0.01, '② h = 2(d = D 30일치) 자리의 출생 몫 = ½', S.atD ? `d ${S.atD[0].toFixed(2)} · h ${S.atD[2].toFixed(4)} · 몫 ${S.ratioD.toFixed(4)}` : '');
// ③ 300날 켬 판
const R1 = child('run', { T1545_JOB_SCALE: '1' }), R2 = child('run', { T1545_JOB_SCALE: '2' });
ok(R2.pop > 0 && R2.births >= 0 && R2.births <= R1.births, "③ '2' 300날 — 사람 > 0 · 새로 난 사람 ≤ '1' 판(같은 씨 · 같은 세계)", `'2' 사람 ${R2.pop} · 출생 ${R2.births} · '1' 사람 ${R1.pop} · 출생 ${R1.births}`);
//   ★[T2293 · S18] 옛 ③ 둘째 줄("곳간 90일치 미만 마을-날의 출생률 '2' < '1'")은 법칙이 아니었다 — 두 판은 날 1 부터 다른 세계라 "곳간 모자란 마을-날"의
//     무리가 판마다 다르다(고르는 치우침). 시드 1 ~ 8 · 300날(T1249 끔)에서 '2' < '1' 은 4/8(시드 1 · 2 · 4 · 7 은 '2' 가 높다) · 시드 42 는 T1725 켬 기본(463eb252f)
//     전 0.2595 < 0.2678 · 뒤 0.2706 ≥ 0.2658 — 표본 600 ~ 770 마을-날의 이항 흔들림(±0.018)보다 작은 차가 뒤집혔을 뿐이다(`보고/T2293_2026-12-18.md` ①).
//     식 자체("같은 마을-날이면 '2' 출생 = '1' ÷ h")는 ② (a) 가 실제 tickVillage 줄로 문다. 여기서는 같은 '2' 판 안에서 고르는 치우침 없이:
//     출생 줄이 돈 마을-날마다 h > 1(늘림이 실제로 깎였다) · 곳간 90일치 미만 마을-날의 평균 h > 90일치 이상 마을-날의 평균 h(곳간이 모자랄수록 더 깎인다).
//     (첫 줄 "새로 난 사람 ≤ '1'" 도 같은 꼴이다 — 시드 1 · 4 · 7 에서 뒤집힌다. 시드 42 에서 초록이라 그대로 둔다 · 보고에 적음.)
{ const [Ln, Ls, Lm] = R2.hLo || [0, 0, NaN], [Hn, Hs, Hm] = R2.hHi || [0, 0, NaN], L = { n: Ln, sum: Ls, min: Lm }, H = { n: Hn, sum: Hs, min: Hm }, mL = L.sum / Math.max(L.n, 1), mH = H.sum / Math.max(H.n, 1);
  ok(L.n > 50 && H.n > 50 && Math.min(L.min, H.min) > 1 && mL > mH, "③ '2' 300날 판 안 — 출생 줄이 돈 마을-날마다 h > 1 · 곳간 90일치 미만 마을-날의 평균 h > 그 이상 마을-날(모자랄수록 더 깎임)",
    `미만 ${L.n}마을-날 평균 h ${mL.toFixed(4)} · 이상 ${H.n}마을-날 평균 h ${mH.toFixed(4)} · 가장 작은 h ${Math.min(L.min, H.min).toFixed(4)} · (참고 출생률 미만 '2' ${(R2.shBirths / Math.max(R2.shDays, 1)).toFixed(4)} · '1' ${(R1.shBirths / Math.max(R1.shDays, 1)).toFixed(4)})`); }
// ④ 미끼
let b, bs;
b = child('shape', { T1545_JOB_SCALE: '2', T1555_MUT: JSON.stringify(['v._t1555H = _h; dP = dP / _h; }', 'v._t1555H = _h; }']) });
bs = shapeChecks(P1, b);
ok(b.mut === 1 && !(bs.idErr < 1e-9), `④ 미끼 출생이 h 를 안 읽는 사본(÷ h 줄 지움) — 문다(바꾼 자리 ${b.mut} · ② 식 어긋남 ${bs.idErr})`);
b = child('run', { T1555_MUT: JSON.stringify(["const T1555_BIRTH_SCALE = _T1545_ENV === '2';", 'const T1555_BIRTH_SCALE = true;']) });
ok(b.mut === 1 && b.print !== M.print, `④ 미끼 끔에서도 도는 출생 저울 — 문다(바꾼 자리 ${b.mut} · ① main 지문과 다르다)`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (!process.env.T1555_MAIN) { try { execFileSync('git', ['-C', ROOT, 'worktree', 'remove', '--force', MAIN], { stdio: 'ignore' }); } catch (e) {} }
try { fs.rmSync(WD, { recursive: true, force: true }); } catch (e) {}
process.exit(fail ? 1 : 0);
