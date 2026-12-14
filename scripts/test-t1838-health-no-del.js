#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1838] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1838-health-no-del.js — 건강 항도 사람을 지우지 않는다(`T1838_HEALTH_NO_DEL` · 판정 73 범위 · PM 족보 1212) ==========
//
//   ① 손 셈(`t1838AddHealth` — econ 이 부르는 그 함수): 건강 0.2 · N = K 근처(나머지 몫 0.10) → 켬 dP = 0 · 끔(나머지 + 건강 항) 음수
//   ② 손 셈: 건강 0.2 · N ≪ K(나머지 몫이 건강 항보다 큼) → 켬 = 끔(출생만 깎임이 같은 값) · 건강 0.7(양수 항) → 켬 = 끔
//   ③ 작은 v2 세계(마을 8 · 260날 · 날 200 에 마을 0 땅 40 % → N 이 K 위로) `T1457` + `T1838` 켬: 날 200 뒤 여덟 마을 식 죽음(누계 − 자연사 − 굶음) = 0
//      [전제] `T1457` 만 켬: 같은 날들에 식 죽음 > 0(건강 항이 지움 — T1810 이 본 길)
//   ④ 끔 = 종전 바이트 — `T1457` 만 켠 판 = 손잡이 두 줄을 종전 글자로 되돌린 사본 판(마을 8 · 260날 · 날마다 인구 · 누계 죽음)
//   ⑤ 랩 = 서버 — 랩 번들(`sim/economy-engine.browser.js` · 랩 인라인 두 HTML)이 같은 손잡이 줄을 쥔다
//   미끼 둘: `del` 켬에서도 건강 항을 다 더함 → ③ 빨강 · `lab` 번들에서 손잡이 줄을 뺀 사본 → ⑤ 빨강
// 실행: node scripts/test-t1838-health-no-del.js   (아이 넷)
'use strict';
if (process.env.T1725_WOOD_NEED == null) process.env.T1725_WOOD_NEED = '0';   // ★[T2203] 자급 나무 당김 끔(T1725) 켬 기본 전의 판 — 이 하네스는 나무 당김을 재지 않는다(옛 커밋 econ 과 견주는 판 · 작은 판 세계가 갈림)
if (process.env.T1842_CRAFT_WEAR == null) process.env.T1842_CRAFT_WEAR = '0';   // ★[T1878] land1116 이 `T1842_CRAFT_WEAR` 를 켬 기본으로 — ③ 전제(T1457 만 켬 · 식 죽음 > 0)는 끈 세계 표본(켬이면 8 마을 260날 식 죽음 0) · 아이도 이 env 를 물려받는다
if (process.env.T2093_SUBSIST_NO_FOOD == null) process.env.T2093_SUBSIST_NO_FOOD = '0';   // ★[T2140] 자급 인출 둘 켬 기본 — 켬이면 이 판 세계 곳간이 덜 비어 '[전제] T1457 만 켬: 날 200 뒤 식 죽음 > 0' 이 안 선다 · 판 전제를 종전 세계로 묶음(제품 무관)
if (process.env.T2112_SUBSIST_NO_DUP == null) process.env.T2112_SUBSIST_NO_DUP = '0';
if (process.env.T2094_MASON_REAL_OUT == null) process.env.T2094_MASON_REAL_OUT = '0';   // ★[T2151] 석공 식 · 세우는 문 켬 기본 — land1150(`T1625_KNOWN_WORLD` 켬) 위에서 넷 켬이면 같은 까닭으로 '[전제] T1457 만 켬: 식 죽음 > 0' 이 0 이 된다(둘 중 하나만 끄면 8/0) · 판 전제를 종전 세계로 묶음(제품 무관)
if (process.env.T2114_DOOR_CAN_MAKE == null) process.env.T2114_DOOR_CAN_MAKE = '0';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const FN = 'function t1838AddHealth(base, h) { return h < 0 ? (base > 0 ? Math.max(0, base + h) : base) : base + h; }';
const L1 = 'T1838_HEALTH_NO_DEL ? t1838AddHealth(dP + _prestigeTerm, _healthTerm) : dP + _healthTerm + _prestigeTerm';
const L2 = 'else if (T1838_HEALTH_NO_DEL) dP = t1838AddHealth(dP + _happyTerm + _prestigeTerm, _healthTerm);';
const BAITS = {
  del: [[FN, 'function t1838AddHealth(base, h) { return base + h; }']],
  noline: [[L1, 'dP + _healthTerm + _prestigeTerm'], [L2, '/* (지운 줄) */']],
};

// ── 아이 ─────────────────────────────────────────────────────────────────────────────────
if (process.argv[2] === '--child') {
  const M = require('module'), old = M._extensions['.js'], B = process.env.T1838_BAIT;
  if (B) {
    const tgt = path.join(ROOT, 'sim', 'economy-sim.js');
    M._extensions['.js'] = function (m, f) {
      if (f !== tgt) return old(m, f);
      let x = fs.readFileSync(f, 'utf8');
      for (const [a, b] of BAITS[B]) { if (!x.includes(a)) { process.stdout.write('\n' + JSON.stringify({ err: '미끼 자리 없음 ' + B })); process.exit(0); } x = x.replace(a, b); }
      m._compile(x, f);
    };
  }
  const econV2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  const w = econV2.createWorldV2({ seed: 1020, villageCount: 8, picker: 'rational', infoRange: 5000, raidPer100: 0 });
  require(path.join(ROOT, 'server', 'trees')).attachToWorld(w);
  const V = w.villages, form = (v) => (v._deadTot || 0) - (v._natDeadTot || 0) - (v._fdDeadTot || 0);
  const out = { days: [], form0: 0, form1: 0, healthNegDays: 0 };
  for (let d = 0; d < 260; d++) {
    if (d === 200) { V[0].land.size *= 0.4; out.form0 = V.reduce((s, v) => s + form(v), 0); }
    econV2.tickWorldV2(w);
    out.days.push(V.map((v) => [v.npcs.length, v._deadTot || 0]));
    if (d >= 200) for (const v of V) if (v._dpDebug && v._dpDebug.health < 0) out.healthNegDays++;
  }
  out.form1 = V.reduce((s, v) => s + form(v), 0);
  process.stdout.write('\n' + JSON.stringify(out));
  process.exit(0);
}

// ── 부모 ─────────────────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${info != null ? '  ' + info : ''}`); };
const kid = (env) => { const r = spawnSync(process.execPath, [__filename, '--child'], { cwd: ROOT, env: Object.assign({}, process.env, { T1457_NO_K_DEATH: '', T1838_HEALTH_NO_DEL: '', T1838_BAIT: '' }, env), encoding: 'utf8', maxBuffer: 64 << 20 }); try { return JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { return { err: 'child: ' + String(r.stderr).slice(-300) }; } };
const E = require(path.join(ROOT, 'sim', 'economy-sim'));
const ht = (h, N) => (h - 0.5) * 0.4 * N * 0.04;   // 인구 줄 건강 항 `(h − 0.5) × HEALTH_POP_W × N × POP_GROWTH_RATE`
const q3 = (o) => !!(o && !o.err && o.healthNegDays > 0 && o.form1 - o.form0 === 0);
const BUNDLE = [path.join(ROOT, 'sim', 'economy-engine.browser.js'), path.join(ROOT, 'lab', '마을실험실.html'), path.join(ROOT, 'lab', '전쟁실험실.html')];
const q5 = (txts) => txts.every((t) => t.includes(FN) && t.includes(L1) && t.includes(L2) && t.includes("process.env.T1838_HEALTH_NO_DEL === '1'"));
console.log('[T1838] 건강 항도 사람을 지우지 않는다 — 손 셈 + 작은 세계 8마을 · 260날(날 200 에 마을 0 땅 40 %)');
{ // ① · ②
  const N = 100, h1 = ht(0.2, N), base = 0.10;                       // N = K 근처: 로지스틱 ≈ 0 · 자연사 맞춤 0.10
  const on = E.t1838AddHealth(base, h1), offv = base + h1;
  ok(Math.abs(h1 + 0.48) < 1e-9 && on === 0 && offv < 0, '★① 건강 0.2 · N = K 근처 — 켬 dP = 0 · 끔 음수', `건강 항 ${h1.toFixed(3)} · 켬 ${on} · 끔 ${offv.toFixed(3)}`);
  const n2 = 20, b2 = 0.04 * n2 * (1 - Math.pow(n2 / 100, 4)), h2 = ht(0.2, n2), h3 = ht(0.7, N);
  ok(E.t1838AddHealth(b2, h2) === b2 + h2 && E.t1838AddHealth(base, h3) === base + h3 && E.t1838AddHealth(-0.3, h1) === -0.3, '★② 건강 0.2 · N ≪ K → 켬 = 끔(출생만 깎임) · 건강 0.7 → 켬 = 끔 · 나머지가 이미 음수면 건강 항을 안 더함', `N 20 ${(b2 + h2).toFixed(4)} · 건강 0.7 ${(base + h3).toFixed(3)}`);
}
const a = kid({ T1457_NO_K_DEATH: '1' }), ab = kid({ T1457_NO_K_DEATH: '1', T1838_HEALTH_NO_DEL: '1' });
ok(!a.err && a.form1 - a.form0 > 0, '[전제] T1457 만 켬: 날 200 뒤 식 죽음 > 0(건강 항이 지움)', a.err || `${a.form1 - a.form0}`);
ok(q3(ab), '★③ T1457 + T1838 켬: 날 200 뒤 여덟 마을 식 죽음 = 0(건강 항 음수 마을-날이 있어도)', ab.err || `식 죽음 ${ab.form1 - ab.form0} · 건강 항 음수 마을-날 ${ab.healthNegDays}`);
const nl = kid({ T1457_NO_K_DEATH: '1', T1838_BAIT: 'noline' });
ok(!nl.err && !a.err && JSON.stringify(nl.days) === JSON.stringify(a.days), '★④ 끔 = 종전 바이트 — T1457 만 켠 판 = 손잡이 두 줄을 종전 글자로 되돌린 사본 판(날마다 인구 · 누계 죽음)', nl.err || `${a.days.length}날`);
const TX = BUNDLE.map((f) => fs.readFileSync(f, 'utf8'));
ok(q5(TX), '★⑤ 랩 = 서버 — 랩 번들 · 랩 인라인 두 HTML 이 같은 손잡이 줄', BUNDLE.map((f) => path.basename(f)).join(' · '));
// ── 미끼 둘 ─────────────────────────────────────────────────────────────────────────────
// @bait del — 켬에서도 건강 항을 다 더한다
const b1 = kid({ T1457_NO_K_DEATH: '1', T1838_HEALTH_NO_DEL: '1', T1838_BAIT: 'del' });
ok(!b1.err && !q3(b1), '[미끼 del] 바꾼 자리 1곳(켬에서도 건강 항을 다 더함) — 건강 항이 지우는 사본은 ③ 빨강', b1.err || `식 죽음 ${b1.form1 - b1.form0}`);
// @bait lab — 번들에서 손잡이 줄을 뺀 사본(랩과 서버가 다름)
ok(!q5([TX[0].split(L2).join('/* (뺌) */'), TX[1], TX[2]]), '[미끼 lab] 바꾼 자리 1곳(번들에서 손잡이 줄 뺌) — 랩과 서버가 다른 사본은 ⑤ 빨강');
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
