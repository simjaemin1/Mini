#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 4   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1545-job-scale.js — 직업 길의 문턱을 값으로(`T1545_JOB_SCALE`) [T1545 2026-12-01 · S5] ==========
//
// ★사건: 직업 길에 문턱 다섯(기근 블록 30일치 · 전환 박자 10 · 30일치 · 보류 문 0.15 · × 1.3 · 주거 안전망 0.95 · × 2 · 기근 문 "창 안 골 < 여유분")이
//   남아 재민 11-28 연속 원칙("일정량 이하로 떨어지면 이만큼을 즉시" 0)과 어긋났다 — 굶는 마을이 밭 일을 통째로 빼기도 했다(T1452).
//   켬 = 먹을 것 한 날치의 값의 배수 h = 1 + D ÷ d(설계/T1545_직업_저울.md)가 블록 · 박자 · 보류 문을 대신한다.
//
// ★재는 것(econ 만 · 5마을 판 · 아이 프로세스 — 손잡이는 실을 때 읽힌다)
//   ① 끔 = 갈라진 main(`git merge-base HEAD origin/main` 워크트리) — 5마을 300날 세계 지문(마을마다 사람 · 직업 수 · 곳간)이 같다.
//   ② h 의 꼴 — 곳간 ↓ → h ↑(단조) · d = D 면 2 · 곳간을 1 % 바꾸면 h 도 그 언저리만(튀는 자리 0 · 0.5 ~ 400일치 훑기).
//   ③ 피커 부호 — 같은 마을 · 같은 땅에서 곳간만 줄이면 피커가 고른 일이 비식량 → 식량 쪽으로만 옮겨 간다(되돌아오지 않는다) · 곳간 바닥 마을에서 밭이 가장 값지면 농부(굶는 마을이 밭을 빼는 자리 0).
//   ④ 켬 300날 판 — 사람마다 31일 안에 앞 직업으로 되돌아간 몫(떨림 ÷ 전환 · [T1637] 철 따라 31날 넘게 있다가 돌아온 것은 계절 일 — 안 센다) ≤ 5 %(랩 800날 끔 판 6.6 % 밑) · 인구 > 0.
//   ⑤ 미끼(자명 통과 금지 · 바꾼 자리) — 문턱을 남긴 h(30일치에서 계단) · 굶을 때 밭을 빼는 사본 · 날마다 뒤집히는 사본(잃는 쪽 값 0 — 전환 문이 늘 옮긴다 · [T1602] 옛 `if (false)` 사본은 문이 거의 안 조이는 세계라 안 물어 갈았다) · 끔에서도 도는 사본.
//
// 실행: node scripts/test-t1545-job-scale.js     env: T1545_MAIN(대조 나무 · 기본 = merge-base 워크트리)
'use strict';
if (process.env.T1815_FORGE_FIRE_ONCE == null) process.env.T1815_FORGE_FIRE_ONCE = '0';   // ★[T1875] T1815 야금공 불 한 번 켬 기본 — 이 하네스의 끔 = origin/main 대조(끈 세계 전제)가 켬 기본이면 갈린다(다루는 것은 야금공 불이 아님 · 끈 판 초록)
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const WD = fs.mkdtempSync(path.join(os.tmpdir(), 't1545-'));
const FLIP_DAYS = 31;   // [T1637 PM 결정] 앞 직업으로 31날 안에 되돌아온 것만 떨림 — 철 따라 31날 넘게 있다가 돌아온 것은 계절 일이라 안 센다(종전 90날)

// ── 아이: 한 판(econ 만) ──
if (process.env.T1545_CHILD) {
  const tree = process.env.T1545_TREE || ROOT;
  const MUT = process.env.T1545_MUT ? JSON.parse(process.env.T1545_MUT) : null;
  if (MUT) {
    const Module = require('module'); const _c = Module.prototype._compile; const SIM = path.join('sim', 'economy-sim.js');
    Module.prototype._compile = function (content, filename) {
      if (filename.endsWith(SIM)) { let tot = 0; for (const [from, to] of (Array.isArray(MUT[0]) ? MUT : [MUT])) { const n = content.split(from).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(from, to); tot += n; } globalThis.__mutN = tot; }   // ★[T1637] MUT 이 [[from,to],…] 면 여러 자리(바꾼 자리 = 합 · 각 자리 정확히 1)
      return _c.call(this, content, filename);
    };
  }
  const V2 = require(path.join(tree, 'sim', 'economy-sim-v2.js'));
  const E = require(path.join(tree, 'sim', 'economy-sim.js'));
  const out = { mut: globalThis.__mutN || 0 };
  const mode = process.env.T1545_CHILD;
  if (mode === 'run') {
    const w = V2.createWorldV2({ seed: 42, villageCount: 5, namePool: ['가', '나', '다', '라', '마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    const last = new Map(), lastJob = new Map(); let flip = 0, sw = 0;
    for (let d = 0; d < 300; d++) {
      V2.tickWorldV2(w);
      for (const v of w.villages) for (const p of v.npcs) {
        const k = v.name + '|' + p.id, L = last.get(k);
        if (L !== undefined && L !== p.currentJob) { sw++; const J = lastJob.get(k); if (J && J.job === p.currentJob && d - J.d <= FLIP_DAYS) flip++; lastJob.set(k, { job: L, d }); }
        last.set(k, p.currentJob);
      }
    }
    out.print = w.villages.map((v) => [v.name, v.npcs.length, JSON.stringify(Object.keys(v.counts || {}).sort().map((k) => [k, v.counts[k]])), Math.round((E.totalFoodEquivalent(v) || 0) * 1000)].join(':')).join('|');
    out.pop = w.villages.reduce((s, v) => s + v.npcs.length, 0); out.flip = flip; out.sw = sw;
  } else if (mode === 'shape') {
    const w = V2.createWorldV2({ seed: 42, villageCount: 5, namePool: ['가', '나', '다', '라', '마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    for (let d = 0; d < 5; d++) V2.tickWorldV2(w);
    //   곳간이 넉넉할 때 비식량 일을 고르는 마을(부호를 볼 수 있는 마을 — 없으면 첫 마을)
    const pick0 = E._pickDeficitJobRationalForTest, FOOD0 = { farmer: 1, fisher: 1, hunter: 1, forager: 1 };
    const v = w.villages.find((u) => { const keep = JSON.stringify(u.storage); for (const k in u.storage) if (u.storage[k] > 0) u.storage[k] *= 50; const j = pick0(u, w); Object.assign(u.storage, JSON.parse(keep)); return j && !FOOD0[j]; }) || w.villages[0];
    out.vil = v.name;
    const N = v.npcs.length;
    const hs = []; for (let d = 0.5; d <= 400; d *= 1.01) hs.push([d, E.t1545Hunger(v, d * N)]);
    out.hs = hs; out.hAtD = E.t1545Hunger(v, 30 * N);
    //   피커 부호 — 곳간을 400일치에서 0 으로 내리며 고른 일(곳간 칸만 바꾼다 · 땅 · 사람 그대로)
    const pick = E._pickDeficitJobRationalForTest, FOOD = { farmer: 1, fisher: 1, hunter: 1, forager: 1 };
    const st0 = JSON.parse(JSON.stringify(v.storage)), keys = Object.keys(st0);
    const fe0 = E.totalFoodEquivalent(v) || 1;
    //   식량 칸 = 0 으로 두면 식량 등가가 주는 칸(econ 이 세는 그대로 — 목록을 옮겨 적지 않는다)
    const foodKeys = keys.filter((k) => { if (!(st0[k] > 0)) return false; v.storage[k] = 0; const f = E.totalFoodEquivalent(v); v.storage[k] = st0[k]; return f < fe0; });
    out.foodKeys = foodKeys;
    const seq = [];
    for (let d = 400; d >= 0.5; d /= 1.15) {
      for (const k of keys) v.storage[k] = st0[k];
      const s = (d * N) / fe0; for (const k of foodKeys) v.storage[k] = st0[k] * s;
      seq.push([+d.toFixed(2), pick(v, w) || null]);
    }
    out.seq = seq; out.food = seq.map((x) => !!FOOD[x[1]]);
  }
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

const child = (mode, env, tree) => {
  const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 600000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1545_CHILD: mode, T1545_TREE: tree || ROOT, T1545_JOB_SCALE: '0', T1249_ORE_FIX: process.env.T1249_ORE_FIX || '0' /* ★[PM land1101] 이 하네스의 수는 T1249 끔 세계에서 박았다 — T1537 이 켬 기본으로 올린 뒤 끔에 묶는다(끔 전제 하네스는 env 에 '0') */, NODE_OPTIONS: '' }, env) });
  const s = String(r.stdout || ''); const i = s.lastIndexOf('{"');
  try { return JSON.parse(s.slice(i)); } catch (e) { return { err: (r.stderr || '').slice(-400) }; }
};

console.log('[T1545] 직업 길의 문턱을 값으로');
let MAIN = process.env.T1545_MAIN;
if (!MAIN) {
  MAIN = path.join(WD, 'main');
  const base = execFileSync('git', ['-C', ROOT, 'merge-base', 'HEAD', 'origin/main'], { encoding: 'utf8' }).trim();
  execFileSync('git', ['-C', ROOT, 'worktree', 'add', '--detach', MAIN, base], { stdio: 'ignore' });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(MAIN, 'node_modules'));
}
// ① 끔 = main
const A = child('run', {}), M = child('run', {}, MAIN);
ok(A.print && A.print === M.print, '① 끔 = 갈라진 main — 5마을 300날 세계 지문(사람 · 직업 수 · 곳간)이 같다', A.print === M.print ? `사람 ${A.pop}` : `${(A.print || A.err || '').slice(0, 120)} ≠ ${(M.print || M.err || '').slice(0, 120)}`);
// ② h 의 꼴
const S = child('shape', { T1545_JOB_SCALE: '1' });
const H = S.hs || [];
let mono = true, jump = 0; for (let i = 1; i < H.length; i++) { if (!(H[i][1] <= H[i - 1][1])) mono = false; const r = H[i - 1][1] / H[i][1]; if (r > jump) jump = r; }
ok(H.length > 500 && mono, '② h — 곳간 ↑ 이면 h ↓(0.5 ~ 400일치 · 1 % 걸음 · 단조)', `${H.length}점`);
ok(Math.abs((S.hAtD || 0) - 2) < 1e-9, '② h — d = D(30일치)면 2', S.hAtD);
ok(jump > 1 && jump < 1.02, '② h — 곳간 1 % 에 h 도 1 % 남짓만(튀는 자리 0)', `가장 큰 걸음 비 ${jump.toFixed(4)}`);
// ③ 피커 부호
const F = S.food || [];
let back = 0; for (let i = 1; i < F.length; i++) if (F[i - 1] && !F[i]) back++;
ok(F.length > 30 && F[F.length - 1] === true && back === 0, '③ 피커 — 곳간만 줄이면 고른 일이 식량 쪽으로만 옮겨 간다(바닥에서 식량 일 · 되돌아옴 0)', `${(S.seq || []).filter((x, i) => i === 0 || x[1] !== S.seq[i - 1][1]).map((x) => x[0] + '일치:' + x[1]).join(' → ')}`);
const lastPick = (S.seq || []).slice(-1)[0];
// ④ 켬 판 떨림
const C = child('run', { T1545_JOB_SCALE: '1' });
ok(C.pop > 0 && C.sw > 0 && C.flip / C.sw <= 0.05, '④ 켬 300날 — 31일 안에 앞 직업으로 되돌아간 몫(떨림 ÷ 전환 · 31날 넘게 있다 돌아온 것은 계절 일이라 안 센다 — T1637 PM 결정) ≤ 5 % · 인구 > 0', `켬 ${C.flip}/${C.sw} · 끔 ${A.flip}/${A.sw} · 사람 ${C.pop} · ${A.pop}`);
// ⑤ 미끼
let b;
b = child('shape', { T1545_JOB_SCALE: '1', T1545_MUT: JSON.stringify(['  return 1 + t1419Days(v, null, 30, \'famine\') / d;', '  return d < t1419Days(v, null, 30, \'famine\') ? 1e9 : 1;']) });
{ const h = b.hs || []; let j = 0; for (let i = 1; i < h.length; i++) j = Math.max(j, h[i - 1][1] / h[i][1]); ok(b.mut === 1 && j >= 1.02, `⑤ 미끼 문턱-남김(30일치에서 계단인 h) — 문다(바꾼 자리 ${b.mut})`, `가장 큰 걸음 비 ${j.toExponential(2)}`); }
b = child('shape', { T1545_JOB_SCALE: '1', T1545_MUT: JSON.stringify(['  _cands.sort((a, b) => b[1] - a[1]);\n  return _cands;', '  if (h > 2) _cands = _cands.filter((c) => !_T1085_FOOD[c[0]]);\n  _cands.sort((a, b) => b[1] - a[1]);\n  return _cands;']) });
{ const f = b.food || []; ok(b.mut === 1 && f.length && f[f.length - 1] !== true, `⑤ 미끼 굶을 때 식량 일을 빼는 사본 — 문다(바꾼 자리 ${b.mut})`, `바닥에서 고른 일 ${JSON.stringify((b.seq || []).slice(-1)[0])} · 바른 판 ${JSON.stringify(lastPick)}`); }
// ★[T1602 · ㉮ 전제가 바뀜] 옛 사본(`if (!(gain > bestCost))` → `if (false)` = 얻는 쪽 문을 늘 통과)은 T1602 뒤 안 문다: 문이 막은 날이 101번 중 4(T1602 앞 8)뿐이라 문을 없애도 떨림 2 · 전환 99(바른 판 3 · 96) — 문이 거의 안 조이는 세계가 됐다(저울이 채집을 제 값으로 재서 피커가 안 흔들린다).
// ★[T1624 · 전제가 바뀜] 잃는 쪽 글자가 `_t1580Cost(n, v, w, _h80, counts)` → `_t1580Cost(n, v, w, _h80, counts, _g24)` 로 바뀌었다(문이 피커와 같은 실현 값 표 `_g24` 를 읽는다) — 위 ⑤ 미끼의 바꿀 글자를 새 글자에 맞췄다(같은 뜻 · 잃는 쪽 0).
//   그래서 같은 문을 무는 더 센 사본으로 갈았다 — 잃는 쪽 값을 0 으로(`cost = 0` → 얻는 쪽이 늘 이겨 문이 늘 옮기고 · 옮길 사람도 맨 앞 사람) · 떨림 몫이 ④ 의 5 % 를 넘어야 문다(④ 가 이 사본을 정말 잡는지까지 잰다).
// ★[T1637 · 31날 세기로 바뀜] ④ 가 31날 안만 떨림으로 세는데 전환 쿨다운이 30날(`JOB_SWITCH_COOLDOWN`)이라, 잃는 쪽 0 만으로는 31날 안에 되돌아오는 사람이 없다(0/99) — 사본이 쿨다운도 0 으로(둘 다 정확히 1곳씩 · 바꾼 자리 2) 해야 ④ 가 문다.
b = child('run', { T1545_JOB_SCALE: '1', T1545_MUT: JSON.stringify([['const JOB_SWITCH_COOLDOWN = 30;', 'const JOB_SWITCH_COOLDOWN = 0;'], ['    const cost = T1545_JOB_SCALE ? _t1580Cost(n, v, w, _h80, counts, _g24) : (T1936_HUNT_SEEN ? _t1936Opp(n, v, w) : opportunityCost(n, v, w));', '    const cost = 0;']]) });   // ★[T2081 덧] T1949(fb9f1bb82)가 끔 갈래에 `T1936_HUNT_SEEN` 을 끼워 옛 바늘이 0 번 맞았다 — 바늘만 지금 글자로(t1580 과 같은 까닭 · 뜻 같음)
ok(b.mut === 2 && b.flip > C.flip && b.sw > C.sw && b.flip / b.sw > 0.05, `⑤ 미끼 날마다 뒤집히는 사본(전환 쿨다운 0 · 잃는 쪽 값 0 — 전환 문이 늘 옮긴다 · 떨림 몫 > 5 %) — 문다(바꾼 자리 ${b.mut} = 2곳 · 각 1)`, `떨림 ${b.flip} · 전환 ${b.sw} · 바른 판 ${C.flip} · ${C.sw}`);
b = child('run', { T1545_MUT: JSON.stringify(["const T1545_JOB_SCALE = (_T1545_ENV === '1' || _T1545_ENV === '2');", 'const T1545_JOB_SCALE = true;']) });
ok(b.mut === 1 && b.print !== M.print, `⑤ 미끼 끔에서도 도는 사본 — 문다(바꾼 자리 ${b.mut} · main 지문과 다르다)`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (!process.env.T1545_MAIN) { try { execFileSync('git', ['-C', ROOT, 'worktree', 'remove', '--force', MAIN], { stdio: 'ignore' }); } catch (e) {} }
try { fs.rmSync(WD, { recursive: true, force: true }); } catch (e) {}
process.exit(fail ? 1 : 0);
