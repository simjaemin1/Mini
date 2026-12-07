#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1814-stone-flow.js — [T1814 · S3 T1796 회부 2 답] 돌 값의 목표가 실제 흐름을 읽게(`T1814_STONE_FLOW` · 계측 값 · 끔 기본) ===
//
// ★카드(지시/지시_T1814.md 할 일 2):
//   ㉠ 술어: 켬이면 `subsGuard('stone', 'price')` 만 false — 돌 게시판(`'board'`) · 통나무 · 식량은 끔과 같다
//   ㉡ 켬에서 돌 목표 = max(살림 몫 × 30, 흐름 × 30)(손 셈) — 결정층 `_targetV2` · 정산 `_priceParamsV2` 가 같은 수(동기 계약)
//      흐름이 살림 몫보다 작으면 살림 몫 × 30 그대로 · 끔이면 흐름이 커도 살림 몫 × 30
//   ㉢ 부패 `tickDecay` 도 같은 목표를 읽는다 — 흐름이 큰 마을에서 켬의 돌 썩음 < 끔의 돌 썩음
//   ㉣ 끔 = 종전 바이트(이 카드 앞 가지 머리 `T1814_BASE` 의 v2 와 세 마을 60날 세계가 같다) · 켬은 다른 세계(손잡이가 문다)
// ★미끼 하나(이 파일 안 · 바꾼 자리 1곳): 돌 줄을 지운 v2 사본 → ㉡ 빨강
// 실행: node scripts/test-t1814-stone-flow.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.T1814_BASE || 'b6a2d204d';   // T1814 앞 가지 머리(이 계측 값이 없는 v2)
const BAIT_FROM = "  if (T1814_STONE_FLOW && r === 'stone' && who === 'price') return false;", BAIT_TO = '';

// ── 아이 ──
if (process.argv[2] === '--child') {
  const V2 = require(path.resolve(process.argv[3]));
  const mode = process.argv[4];
  if (mode === 'pred') {
    const o = {}; for (const r of ['stone', 'wood', 'food']) for (const w of ['price', 'board']) o[r + ':' + w] = V2.subsGuard(r, w);
    process.stdout.write('\n' + JSON.stringify(o)); process.exit(0);
  }
  if (mode === 'target') {
    const w = V2.createWorldV2({ seed: 42, villageCount: 2 }), v = w.villages[0];
    const N = v.npcs.length, subs30 = 0.04 * N * 30, out = [];
    for (const f of [0.01 * N, 0.2 * N]) {   // 흐름이 살림 몫(0.04 × N)보다 작을 때 · 클 때
      v._consEMA = Object.assign({}, v._consEMA || {}, { stone: f }); v.storage.stone = 10;
      const tD = V2._targetV2(v, 'stone', V2._targetCtxV2(v)).target, tP = V2._priceParamsV2(v, 'stone').target;
      out.push({ f, N, subs30, tD, tP });
    }
    // 부패: 곳간을 목표 × 10 넘게 쌓고 하루 썩음
    v._consEMA = Object.assign({}, v._consEMA || {}, { stone: 0.5 * N }); v.storage.stone = 0.04 * N * 30 * 40;
    const s0 = v.storage.stone; V2.tickDecay(v); const dec = s0 - v.storage.stone;
    process.stdout.write('\n' + JSON.stringify({ out, dec })); process.exit(0);
  }
  if (mode === 'world') {
    const w = V2.createWorldV2({ seed: 7, villageCount: 3 });
    const rows = [];
    for (let d = 1; d <= 60; d++) { V2.tickWorldV2(w); rows.push(w.villages.map((v) => [v.npcs.length, +(v.storage.stone || 0).toFixed(6), +(v.storage.food || 0).toFixed(6)])); }
    process.stdout.write('\n' + JSON.stringify({ on: !!V2.T1814_STONE_FLOW, h: crypto.createHash('sha1').update(JSON.stringify(rows)).digest('hex') })); process.exit(0);
  }
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) { pass++; console.log('  ✓ ' + m + (x !== undefined ? '  ' + JSON.stringify(x) : '')); } else { fail++; console.log('  ✗ ' + m + (x !== undefined ? '  ' + JSON.stringify(x) : '')); } };
const run = (v2, mode, on, cwd, extra) => {
  const env = Object.assign({}, process.env); delete env.STONE_MAINT; Object.assign(env, extra || {}); delete env.T1814_STONE_FLOW; delete env.T659_WOOD_FLOW; delete env.T416_SUBS_GUARD; if (on) env.T1814_STONE_FLOW = '1';
  const r = spawnSync(process.execPath, [__filename, '--child', v2, mode], { cwd: cwd || ROOT, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const t = (r.stdout || '').trim().split('\n').pop();
  try { return JSON.parse(t); } catch (e) { return { err: (r.stderr || '').slice(-400) }; }
};
const V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));

console.log('① ㉠ 술어');
const p0 = run(V2, 'pred', false), p1 = run(V2, 'pred', true);
ok(p0['stone:price'] === true && p1['stone:price'] === false, "㉠ 켬이면 subsGuard('stone','price') 만 false", [p0['stone:price'], p1['stone:price']]);
ok(['stone:board', 'wood:price', 'wood:board', 'food:price', 'food:board'].every((k) => p0[k] === p1[k]), '㉠ 돌 게시판 · 통나무 · 식량은 끔과 같다', p1);

console.log('② ㉡ 켬 목표 = max(살림 몫 × 30, 흐름 × 30) · ㉢ 부패');
const t0 = run(V2, 'target', false), t1 = run(V2, 'target', true);
function checkOn(T, tag) {
  if (!T || T.err || !T.out) return ok(false, tag + ' 아이 오류', T && T.err);
  const [lo, hi] = T.out;
  ok(near(lo.tD, lo.subs30) && near(lo.tP, lo.subs30), tag + ' 흐름 < 살림 몫: 목표 = 살림 몫 × 30(결정층 · 정산 같음)', [lo.tD, lo.tP, lo.subs30]);
  ok(near(hi.tD, hi.f * 30) && near(hi.tP, hi.f * 30), tag + ' 흐름 > 살림 몫: 목표 = 흐름 × 30(결정층 · 정산 같음)', [hi.tD, hi.tP, hi.f * 30]);
}
checkOn(t1, '㉡ 켬');
ok(!t0.err && t0.out && t0.out.every((o) => near(o.tD, o.subs30) && near(o.tP, o.subs30)), '㉡ 끔: 흐름이 커도 목표 = 살림 몫 × 30', t0.out && t0.out.map((o) => [o.tD, o.tP]));
ok(!t0.err && !t1.err && t1.dec < t0.dec, '㉢ 흐름이 큰 마을: 켬의 돌 썩음 < 끔의 돌 썩음(tickDecay 도 같은 목표)', [t1.dec, t0.dec]);

console.log('③ ㉣ 끔 = 종전 바이트 · 켬은 다른 세계');
let tmp = null;
try {
  tmp = require('./lib-tmp').dir('t1814');   // ★[lint ㉑] 제 /tmp 는 lib-tmp 에
  // 사본 나무: `sim/` 만 복사(v2 한 파일만 갈아 끼움) · 다른 맨 위 칸은 심볼 링크(v2 가 `../public` · `../server` 를 부른다)
  const tree = (dir, v2src) => {
    fs.mkdirSync(dir);
    for (const e of fs.readdirSync(ROOT)) if (e !== 'sim' && e !== '.git' && e !== 'node_modules') fs.symlinkSync(path.join(ROOT, e), path.join(dir, e));
    if (fs.existsSync(path.join(ROOT, 'node_modules'))) fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
    execFileSync('cp', ['-r', path.join(ROOT, 'sim'), path.join(dir, 'sim')]);
    fs.writeFileSync(path.join(dir, 'sim', 'economy-sim-v2.js'), v2src);
    return path.join(dir, 'sim', 'economy-sim-v2.js');
  };
  let oldSrc = null; try { oldSrc = execFileSync('git', ['show', BASE + ':sim/economy-sim-v2.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { oldSrc = null; }
  const OLD = oldSrc ? tree(path.join(tmp, 'old'), oldSrc) : null;
  const wOld = OLD ? run(OLD, 'world', false, path.dirname(path.dirname(OLD))) : { err: 'git show 실패' }, wOff = run(V2, 'world', false), wOn = run(V2, 'world', true, null, { STONE_MAINT: '0.1' }), wOffM = run(V2, 'world', false, null, { STONE_MAINT: '0.1' });
  ok(!wOld.err && !wOff.err && wOld.h === wOff.h && wOff.on === false, `㉣ 끔 = ${BASE} v2 와 같은 세 마을 60날`, [wOff.h, wOld.h || wOld.err]);
  ok(!wOn.err && !wOffM.err && wOn.on === true && wOn.h !== wOffM.h, '㉣ 켬은 끔과 다른 60날(값이 문다 · 두 판 다 `STONE_MAINT=0.1` — 흐름이 살림 몫을 넘는 세계)', [wOn.h, wOffM.h]);
  console.log('④ 미끼 하나(이 파일 안 · 바꾼 자리 1곳)');
  const src = fs.readFileSync(V2, 'utf8');
  if (src.split(BAIT_FROM).length !== 2) ok(false, '★미끼 자리를 못 찾음');
  else {
    const bf = tree(path.join(tmp, 'bait'), src.replace(BAIT_FROM, BAIT_TO));
    const tb = run(bf, 'target', true, path.dirname(path.dirname(bf))), hi = tb.out && tb.out[1];
    ok(!!hi && !near(hi.tD, hi.f * 30), '★미끼 돌 줄을 지운 사본(바꾼 자리 1곳) — ㉡ 빨강(켬이어도 목표 = 살림 몫 × 30)', hi ? [hi.tD, hi.f * 30] : tb.err);
  }
} finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }

console.log(`\n=== T1814 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
