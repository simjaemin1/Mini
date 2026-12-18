#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T2132] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2132-road-day-resume.js — 껐다 켠 뒤 첫 날 마감에 다진 길이 한꺼번에 풀리지 않는다(T2132 · T2121 뿌리) ==========================
//
// ★무엇을 보나(서버 기준선 세계 · 시드 1020 · 가상 시계 · `t1308-long-run` 마디 — 판 다섯 함께)
//   U  = 끊지 않고 4날 · C0 = 날 2 에서 끊고 바로 잇기 · C20 = 날 2 에서 끊고 **꺼져 있던 20날 뒤에** 잇기(`T1308_GAP_DAYS=20` = 가상 시계 V0 +20날 · T728 ⑥ 날 뜀 20)
//   ⓐ C0 ↔ U — 날마다 길 칸(길 날 · 등급 · 다진 칸 · 그날 풀린 칸) 다 같다(껐다 켠 세계 = 안 끈 세계)
//   ⓑ C20 — 다시 뜬 뒤 첫 길 날 넘김 = 저장한 길 날 + 1 · 그날 풀린 칸 = U 의 같은 걸음(날 2 → 3) 풀린 칸 · 등급 · 다진 칸도 같다
//        (꺼져 있던 날은 없던 날 — 재민 10-14 · 그 몫의 감쇠를 따라잡지 않는다)
//   ⓒ C20 — 부팅이 되돌림 앞(벽시계 축)에서 센 "꺼진 사이 풀린 길"을 되돌림이 서면 안 푼다(로그 `[T2132] … 안 푼다` 셀 수 = 부팅이 센 셀 수 · `둘레를 다 풀었다` 줄 0)
//   ⓓ 미끼 둘(이 파일이 프리로드로 실린다 · `T2132_BAIT`) — 고침 한 자리만 되돌린 사본:
//      `jump` = 길 날 함수에서 날 뜀 빼기를 지움(종전 = 되돌린 오프셋 + 뛴 econ 날) → ⓑ 빨강 · ⓒ 초록
//      `boot` = 되돌림 뒤 부팅 풀림 걷기를 지움(종전 = 벽시계 축 풀림 그대로) → ⓒ 빨강 · ⓑ 초록
// 실행: node scripts/test-t2132-road-day-resume.js   (판 다섯 함께 · 약 8분)
'use strict';
const path = require('path');
const fs = require('fs');

// ── 아이 존 프리로드: 길 칸 표(econ 날이 바뀔 때마다) + 미끼 ──────────────────────────────────────────────
if (require.main !== module) {
  if (process.env.T577_OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
    const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
    const B = process.env.T2132_BAIT;
    if (B) {
      const Module = require('module'), _c = Module.prototype._compile;
      const swap = { jump: ['return d + _t1001RoadOff - (_t2132Jumped() - _t2132J0); });', 'return d + _t1001RoadOff; });'], boot: ['_t2132DropBoot(); } });', '} });'] }[B];
      if (swap) Module.prototype._compile = function (src, filename) {
        if (/server[\\/]zone\.js$/.test(filename) && typeof src === 'string') {
          const n = src.split(swap[0]).length - 1;
          if (n) src = src.split(swap[0]).join(swap[1]);
          try { fs.writeFileSync(process.env.T577_OUT + '.t2132-bait.json', JSON.stringify({ bait: B, n })); } catch (e) {}
        }
        return _c.call(this, src, filename);
      };
    }
    const RF = path.join(ROOT, 'server', 'roads.js'), VF = path.join(ROOT, 'server', 'villages.js');
    const out = { rows: [] }; let last = null, U = { n: 0 }, wrapped = false;
    const iv = setInterval(() => {
      const R = require.cache[RF] && require.cache[RF].exports, V = require.cache[VF] && require.cache[VF].exports;
      if (!R || !R._S || !R._S.ready || !V || !V.econDay) return;
      const S = R._S;
      if (!wrapped && S.onUnpaved) { const f = S.onUnpaved; S.onUnpaved = function (...a) { U.n++; return f.apply(this, a); }; wrapped = true; }
      const d = V.econDay(); if (!Number.isFinite(d)) return;
      // 다진 길 심기(새 세계는 나흘 안에 다진 칸이 0 — ⓑ ⓒ 가 자명 통과) — 끊기 전 첫 마디 첫 줄에서 한 번 · 판마다 같은 칸 · 같은 값(가상 시계라 같은 순간):
      //   칸 i 를 28번 밟아 등급 2 로 세운 뒤 값을 T2 / 0.995^m(m = 1 + i % 30) 로 — m 날 뒤에 등급 2 밑으로 내린다(날마다 두 칸쯤 풀린다)
      if (!out.rows.length && process.env.T577_RESUMED !== '1') {
        for (let i = 0; i < 60; i++) { const cx = 200 + i, cy = 200; for (let j = 0; j < 28; j++) R.stampCell(cx, cy);
          const r = S.cells.get(cy * S.cellsW + cx); if (r) r.v = 28 / Math.pow(0.995, 1 + (i % 30)) - 1e-9; }
        out.seed = 60;
      }
      const k = d + ':' + S.lastDay; if (k === last) return; last = k;
      out.rows.push({ d, L: S.lastDay, g: S.stats.graded, p: S.paved.size, u: U.n });
      try { fs.writeFileSync(process.env.T577_OUT + '.t2132.json', JSON.stringify(out)); } catch (e) {}
    }, 1);
    if (iv.unref) iv.unref();
  }
  return;
}

const os = require('os');
const { spawn } = require('child_process');
require('./lib-port').noCentral();   // central 없는 판(T1288) — 존이 남의 central 에 안 붙게
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const BASE = require('./lib-tmp').dir('t2132');
const t0 = Date.now();
const SBC = path.join(__dirname, 'server-baseline-check.js');
const ENV = Object.assign({}, process.env, { T400_BUILD_ACT: '0', VILLAGE_CARAVAN_MAX: '0', T745_VCLOCK: '1', SBC_HOOK: '1',
  T699_ROUTE_CACHE: process.env.T699_ROUTE_CACHE || path.join(os.tmpdir(), 'durango-route-cache'), NODE_OPTIONS: `--require ${SBC} --require ${__filename}` });
for (const k of ['T2132_BAIT', 'T1308_GAP_DAYS', 'T1340_RESUME_EXACT', 'T1308_BAIT_RNG', 'T1308_KEEP']) delete ENV[k];
const SEED = '1020', DAYS = 4, CUT = 2;
const run = (dir, cuts, extra) => new Promise((res) => {
  const s0 = Date.now();
  const args = [path.join(__dirname, 't1308-long-run.js'), String(DAYS), SEED, ...(cuts ? ['--cuts', String(cuts)] : ['--every', '300']), '--tag', dir, '--dir', path.join(BASE, dir)];
  const c = spawn(process.execPath, args, { env: Object.assign({}, ENV, extra || {}), stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  c.on('exit', (code) => { console.log(`  · 판 ${dir} 끝 — ${code} · ${Math.round((Date.now() - s0) / 1000)}초`); for (const f of fs.readdirSync(path.join(BASE, dir))) if (/^w\.db/.test(f)) fs.rmSync(path.join(BASE, dir, f), { force: true }); res({ code, out }); });
});
const D = (n) => path.join(BASE, n);
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
// 마디마다 길 칸 줄(econ 날 · 길 날 · 등급 · 다진 칸 · 마디 안 풀린 칸 누계) — 마디 차례대로
const segRows = (dir) => fs.readdirSync(D(dir)).filter((f) => /^seg-\d+\.json\.t2132\.json$/.test(f)).sort((a, b) => parseInt(a.slice(4), 10) - parseInt(b.slice(4), 10)).map((f) => ({ from: parseInt(f.slice(4), 10), rows: (rd(path.join(D(dir), f)) || { rows: [] }).rows }));
const segLog = (dir, from) => { try { return fs.readFileSync(path.join(D(dir), `seg-${from}.log`), 'utf8'); } catch (e) { return ''; } };
// 길 날 넘김마다 { L(넘긴 뒤 길 날) · dL(앞 줄과 차) · u(그 걸음 풀린 칸) · g · p · d(econ 날) } — 마디 첫 줄은 앞 마디 끝 줄과 잇는다
function rolls(dir) {
  const R = []; let prev = null;
  for (const s of segRows(dir)) {
    let u0 = 0;
    for (const r of s.rows) {
      if (prev && r.L !== prev.L) R.push({ d: r.d, L: r.L, dL: r.L - prev.L, u: r.u - u0, g: r.g, p: r.p, seg: s.from, first: !R.some((x) => x.seg === s.from) });
      u0 = r.u; prev = r;
    }
  }
  return R;
}
const bootLines = (log) => {
  const q = log.match(/부팅 — 꺼진 사이 등급 2 아래로 내려간 길 (\d+)셀/), drop = log.match(/\[T2132\] 길 닳음 되돌림 — 부팅이 벽시계 축으로 센 풀린 길 (\d+)셀은 안 푼다/), done = /꺼진 사이 풀린 길 — 둘레를 다 풀었다/.test(log);
  return { q: q ? +q[1] : 0, drop: drop ? +drop[1] : 0, done };
};
const fmtR = (r) => r ? `길 날 +${r.dL} · 풀린 ${r.u} · 등급 ${r.g} · 다진 ${r.p}` : '없음';

(async () => {
  console.log(`\n=== T2132 껐다 켠 뒤 첫 길 날 넘김 = 끊지 않은 판의 하루 (${BASE}) ===`);
  const G = { T1308_GAP_DAYS: '20' };
  const [rU, r0, r20, rJ, rB] = await Promise.all([run('U', null), run('C0', CUT), run('C20', CUT, G),
    run('BJ', CUT, Object.assign({ T2132_BAIT: 'jump' }, G)), run('BB', CUT, Object.assign({ T2132_BAIT: 'boot' }, G))]);
  const XU = rolls('U'), X0 = rolls('C0'), X20 = rolls('C20'), XJ = rolls('BJ'), XB = rolls('BB');
  console.log('\n① 전제');
  ok([rU, r0, r20, rJ, rB].every((r) => r.code === 0) && XU.length >= DAYS - 1, '[전제] 판 다섯이 끝까지 돌았고 끊지 않은 판에 길 날 넘김이 날마다 있다', `U ${XU.length}번 · ${[rU, r0, r20, rJ, rB].map((r) => r.code).join(' · ')}`);
  ok(XU.length && XU.every((r) => r.dL === 1), '[전제] 끊지 않은 판의 길 날 넘김은 늘 +1', XU.map((r) => r.dL).join(','));
  ok(XU.some((r) => r.u > 0) && XU.some((r) => r.p > 0), '[전제] 끊지 않은 판에 다진 칸이 있고 하루에 풀리는 칸이 있다(0 이면 ⓑ 의 "같은 수"가 자명 통과다)', `풀린 ${XU.map((r) => r.u).join(',')} · 다진 ${XU.map((r) => r.p).join(',')}`);
  const bt = (rd(path.join(D('BJ'), `seg-${CUT}.json.t2132-bait.json`)) || {}), bb = (rd(path.join(D('BB'), `seg-${CUT}.json.t2132-bait.json`)) || {});
  ok(bt.n === 1 && bb.n === 1, '[전제] 두 사본이 다시 뜬 마디에서 고친 줄을 하나씩 되돌렸다', `jump ${bt.n} · boot ${bb.n}`);

  console.log('\n② ⓐ 바로 이은 판 = 끊지 않은 판');
  const key = (X) => X.map((r) => [r.L, r.dL, r.u, r.g, r.p].join(':')).join('|');
  ok(X0.length === XU.length && key(X0) === key(XU), 'ⓐ 날 2 에서 끊고 바로 이은 판 — 길 날 넘김마다 길 날 · 등급 · 다진 칸 · 풀린 칸 다 같다', `${X0.length}/${XU.length}번 · U ${XU.map(fmtR).join(' / ')}`);

  console.log('\n③ ⓑ 20날 꺼져 있다 다시 뜬 판');
  const s20 = segRows('C20').find((s) => s.from === 0), savedL = s20 && s20.rows.length ? s20.rows[s20.rows.length - 1].L : null;   // 끊기 전 마지막 길 날(종료 저장에 실린 값)
  const uAfter = XU.find((r) => r.L === savedL + 1);
  const f20 = X20.find((r) => r.seg === CUT && r.first), fJ = XJ.find((r) => r.seg === CUT && r.first), fB = XB.find((r) => r.seg === CUT && r.first);
  const sameDay = (a, b) => !!(a && b && a.dL === 1 && a.L === b.L && a.u === b.u && a.g === b.g && a.p === b.p);
  ok(sameDay(f20, uAfter), 'ⓑ 다시 뜬 뒤 첫 길 날 넘김 = 저장한 길 날 + 1 · 풀린 칸 · 등급 · 다진 칸이 끊지 않은 판의 같은 걸음과 같다', `저장한 길 날 ${savedL} · C20 ${f20 ? f20.L : '-'} ${fmtR(f20)} · U ${fmtR(uAfter)}`);

  console.log('\n④ ⓒ 부팅 풀림');
  const b20 = bootLines(segLog('C20', CUT)), bB = bootLines(segLog('BB', CUT)), bJ = bootLines(segLog('BJ', CUT));
  ok(b20.q > 0, '[상황] 20날 꺼져 있다 뜬 부팅이 벽시계 축으로 "꺼진 사이 풀린 길"을 실제로 셌다(0 이면 아래가 자명 통과다)', `${b20.q}셀`);
  ok(b20.drop === b20.q && !b20.done, 'ⓒ 되돌림이 서면 그 셀 둘레를 안 푼다(다진 그대로)', `센 ${b20.q} · 안 푼 ${b20.drop} · 둘레 푼 줄 ${b20.done ? '있음' : '없음'}`);

  console.log('\n⑤ ⓓ 미끼 — 고침 한 자리만 되돌린 사본');
  ok(bt.n === 1 && !sameDay(fJ, uAfter) && bJ.drop === bJ.q && bJ.q > 0, '★미끼 jump — 날 뜀을 길 날에 그대로 두면 ⓑ 빨강(ⓒ 초록)', `바꾼 자리 ${bt.n} · ${fmtR(fJ)} · 부팅 센 ${bJ.q} · 안 푼 ${bJ.drop}`);
  ok(bb.n === 1 && bB.q > 0 && bB.drop === 0 && bB.done && sameDay(fB, uAfter), '★미끼 boot — 되돌림 뒤 부팅 풀림을 안 걷으면 ⓒ 빨강(ⓑ 초록)', `바꾼 자리 ${bb.n} · 부팅 센 ${bB.q} · 안 푼 ${bB.drop} · 둘레 푼 줄 ${bB.done ? '있음' : '없음'} · ${fmtR(fB)}`);

  console.log(`\n  (기록) C20 길 날 넘김: ${X20.map((r) => `d${r.d} ${fmtR(r)}`).join(' / ')}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} · ${Math.round((Date.now() - t0) / 1000)}초 ===\n`);
  process.exit(fail ? 1 : 0);
})();
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
