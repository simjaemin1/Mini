#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T2077] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2077-resume-100.js — 서버 기준선 세계를 날 100 에서 끊어 이어도 날 200 까지 끊지 않은 판과 같다(T2077 · 2026-12-12) ===
//
// ★왜: T2064 — 서버 기준선(도적 묶음) 1020 을 `t1308-long-run --every 100` 으로 끊어 이은 판이 끊지 않은 정본과 날 101 부터 갈렸다(날 400 4,880 ↔ 4,573).
//   T2077 이 임자 둘을 찾았다 — 둘 다 원자 저장 밖이었다:
//   ⓐ 도적단이 본 길목 통행 기억(`g._t1404M` · T1404 ㉣ · 숨은 칸이라 원자 저장 그래프(`Object.keys`)가 못 봄) — 다시 뜨면 비어 단이 다른 길목을 골랐다
//      (날 101 단#2 가 농촌13↔농촌4 로 옮겨 날 102 캐러밴을 털어 날 103 농촌13 곳간 · 금고 지문부터 갈림). 고침 = `_t1544Dump(exact)` 의 `t2077` 칸 + `t1544Finish` 되살림.
//   ⓑ 쉼터 백필 시계(`_t969Sh.next` · `_shBackfillTries` · T969) — 다시 뜨면 처음 값으로 서서 판 수 상한으로 멈춘 백필이 다시 돌아 날 102 농촌5 에 쉼터를 새로 세웠다.
//      고침 = T742 묶음 `zone.t2077Shelter`(장부 지문은 200날 안에선 안 갈리지만 마을 칸 `_shelter` 가 갈린다).
// 하는 것(서버 기준선 판 조건 `VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0` · 가상 시계 · 시드 1020 · 서버 기준선 지문 훅 `SBC_HOOK`):
//   U = 0 → 200 끊지 않은 판 · C = 날 100 에서 끊어 이은 0 → 200 판(동시 둘)
//   B1(미끼 `mem`) = C 와 같되 ⓐ 칸을 안 싣는 사본 · 0 → 112 · B2(미끼 `shelter`) = ⓑ 묶음을 안 거는 사본 · 0 → 104(동시 둘)
// 지키는 것: ① U · C 가 다 돌았고 날 지문이 1 ~ 200 다 있다 ② C ↔ U — 날 지문(마을 51 곳간 · 사람 · 집 · 국고) 200/200 같음
//   ③ C ↔ U — 마을 칸 `_shelter` 지문 날마다 같음 ④ [미끼] B1 은 ② 가 빨강(날 112 안) ⑤ [미끼] B2 는 ③ 이 빨강(날 104 안 · 바꾼 자리 1)
// (기록만) C ↔ U 의 다른 마을 칸 갈림(`_bxQ` 빈 값 ∅ ↔ 없음 · `_site` 건물 db id — 다시 뜨면 행이 새 id 로 다시 든다 · 값 무관).
// 실행: node scripts/test-t2077-resume-100.js   (이 상자 약 16 ~ 20분 — 판 넷 · 동시 둘 · 긴 판 묶음)
'use strict';
const path = require('path');
const fs = require('fs');

// ── 미끼 프리로드(아이 존 프로세스에서만 — `T2077_BAIT` 가 있고 이 파일이 `-r` 로 실렸을 때) ─────────────────────────────────
if (require.main !== module) {
  const B = process.env.T2077_BAIT;
  if (B && process.env.T577_OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
    const Module = require('module'), _c = Module.prototype._compile;
    const swap = { mem: ['t2077: gangs.filter(', 't2077: [].filter('], shelter: ["SimVillages.t742Bind('zone.t2077Shelter'", "((...a) => a)('zone.t2077Shelter'"] }[B];
    const file = { mem: /server[\\/]bandits\.js$/, shelter: /server[\\/]zone\.js$/ }[B];
    if (swap) Module.prototype._compile = function (src, filename) {
      if (file.test(filename) && typeof src === 'string') {
        const n = src.split(swap[0]).length - 1;
        if (n) src = src.split(swap[0]).join(swap[1]);
        try { fs.writeFileSync(process.env.T577_OUT + '.t2077-bait.json', JSON.stringify({ bait: B, n })); } catch (e) {}
      }
      return _c.call(this, src, filename);
    };
  }
  return;
}

const os = require('os');
const { spawn } = require('child_process');
require('./lib-port').noCentral();   // central 없는 판(T1288) — 존이 남의 central 에 안 붙게
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const BASE = require('./lib-tmp').dir('t2077');
const t0 = Date.now(), sec = () => Math.round((Date.now() - t0) / 1000);
const SBC = path.join(__dirname, 'server-baseline-check.js');
const ENV = Object.assign({}, process.env, { T400_BUILD_ACT: '0', VILLAGE_CARAVAN_MAX: '0', T745_VCLOCK: '1', SBC_HOOK: '1',
  T699_ROUTE_CACHE: process.env.T699_ROUTE_CACHE || path.join(os.tmpdir(), 'durango-route-cache'), NODE_OPTIONS: `--require ${SBC}` });
for (const k of ['T2077_BAIT', 'T1340_RESUME_EXACT', 'T1308_BAIT_RNG', 'T1308_KEEP']) delete ENV[k];
const SEED = '1020';
const run = (dir, days, every, extra) => new Promise((res) => {
  const s0 = Date.now();
  const c = spawn(process.execPath, [path.join(__dirname, 't1308-long-run.js'), String(days), SEED, '--every', String(every), '--tag', dir, '--dir', path.join(BASE, dir)], { env: Object.assign({}, ENV, extra || {}), stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  c.on('exit', (code) => { console.log(`  · 판 ${dir} (${days}날 · 마디 ${every}) 끝 — ${code} · ${Math.round((Date.now() - s0) / 1000)}초`); for (const f of fs.readdirSync(path.join(BASE, dir))) if (/^w\.db/.test(f)) fs.rmSync(path.join(BASE, dir, f), { force: true }); fs.rmSync(path.join(BASE, dir, 'ck'), { recursive: true, force: true }); res({ code, out }); });
});
const D = (n) => path.join(BASE, n);
const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const segs = (dir, re) => fs.existsSync(D(dir)) ? fs.readdirSync(D(dir)).filter((f) => re.test(f)).sort((a, b) => parseInt(a.slice(4), 10) - parseInt(b.slice(4), 10)).map((f) => rd(path.join(D(dir), f))).filter(Boolean) : [];
// 날 지문(서버 기준선 훅 `scanDay` — [날, world.day, 지문, 마을별 4칸]) · 마디마다 파일 하나 · 날마다 첫 줄
const econ = (dir) => { const m = new Map(); let names = null; for (const o of segs(dir, /^seg-\d+\.json\.sbc\.json$/)) { names = names || o.names; for (const r of o.days || []) if (!m.has(r[0])) m.set(r[0], r); } return { m, names }; };
const side = (dir) => { const m = new Map(); let names = null; for (const o of segs(dir, /^seg-\d+\.json\.t740\.json$/)) { names = names || o.names; for (const x of o.days || []) if (!m.has(x.d)) m.set(x.d, x); } return { m, names }; };
const econCmp = (a, b) => { let both = 0, same = 0, first = null; for (const [d, r] of a.m) { const q = b.m.get(d); if (!q) continue; both++; if (r[2] === q[2]) same++; else if (first == null) { first = d; } } return { both, same, first }; };
const sideCmp = (a, b, key) => { let both = 0, same = 0, first = null; for (const [d, x] of a.m) { const y = b.m.get(d); if (!y) continue; both++; if ((x.f[key] || '') === (y.f[key] || '')) same++; else if (first == null) first = d; } return { both, same, first }; };
const sideOther = (a, b) => { const ks = new Map(); for (const [d, x] of a.m) { const y = b.m.get(d); if (!y) continue; for (const k of new Set([...Object.keys(x.f), ...Object.keys(y.f)])) if (x.f[k] !== y.f[k]) ks.set(k, (ks.get(k) || 0) + 1); } return [...ks].map(([k, n]) => `${k} ${n}날`).join(' · ') || '없음'; };

(async () => {
  console.log(`\n=== T2077 날 100 에서 끊어 이어도 날 200 까지 끊지 않은 판과 같다 (${BASE}) ===`);
  const [U, C] = await Promise.all([run('U', 200, 300), run('C', 200, 100)]);
  const eU = econ('U'), eC = econ('C');
  console.log('\n① 전제');
  ok(U.code === 0 && C.code === 0 && eU.m.size >= 200 && eC.m.size >= 200 && eU.m.has(200) && eC.m.has(200) && eC.m.has(101), '[전제] 두 판이 끝까지 돌았고 날 지문이 1 ~ 200 다 있다(끊은 판은 날 101 줄도)', `U ${U.code} · ${eU.m.size}날 · C ${C.code} · ${eC.m.size}날`);
  console.log('\n② 날 지문 · ③ 쉼터 칸');
  const R = econCmp(eU, eC);
  ok(R.both >= 200 && R.same === R.both, '② 끊어 이은 판 ↔ 끊지 않은 판 — 날 지문(마을 51 곳간 · 사람 · 집 · 국고) 다 같다', `${R.same}/${R.both}${R.first != null ? ` · 첫 갈림 날 ${R.first}` : ''}`);
  const sU = side('U'), sC = side('C'), S = sideCmp(sU, sC, '_shelter');
  ok(S.both >= 200 && S.same === S.both, '③ 마을 칸 `_shelter`(쉼터 자리) 날마다 같다', `${S.same}/${S.both}${S.first != null ? ` · 첫 갈림 날 ${S.first}` : ''}`);
  console.log(`  (기록) 그 밖 마을 칸 갈림: ${sideOther(sU, sC)}`);

  console.log('\n④ ⑤ 미끼 — 고침 한 자리만 뺀 사본(이 파일이 프리로드로 실린다)');
  const NO = `--require ${SBC} --require ${__filename}`;
  const [B1, B2] = await Promise.all([run('B1', 112, 100, { T2077_BAIT: 'mem', NODE_OPTIONS: NO }), run('B2', 104, 100, { T2077_BAIT: 'shelter', NODE_OPTIONS: NO })]);
  const k1 = rd(path.join(D('B1'), 'seg-100.json.t2077-bait.json')), k2 = rd(path.join(D('B2'), 'seg-100.json.t2077-bait.json'));
  const R1 = econCmp(eU, econ('B1')), S2 = sideCmp(sU, side('B2'), '_shelter');
  ok(B1.code === 0 && k1 && k1.n === 1 && R1.both >= 112 && R1.same < R1.both, '[미끼] 바꾼 자리 1 — 길목 통행 기억(`t2077` 칸)을 안 싣는 사본은 ② 가 빨강', `뺀 자리 ${k1 ? k1.n : '?'} · 날 지문 ${R1.same}/${R1.both}${R1.first != null ? ` · 첫 갈림 날 ${R1.first}` : ''}`);
  ok(B2.code === 0 && k2 && k2.n === 1 && S2.both >= 104 && S2.same < S2.both, '[미끼] 바꾼 자리 1 — 쉼터 백필 시계 묶음(`zone.t2077Shelter`)을 안 거는 사본은 ③ 이 빨강', `뺀 자리 ${k2 ? k2.n : '?'} · 쉼터 칸 ${S2.same}/${S2.both}${S2.first != null ? ` · 첫 갈림 날 ${S2.first}` : ''}`);

  console.log(`\n=== T2077 결과: ${pass} 통과 · ${fail} 실패 · ${sec()}초 ===`);
  if (!fail) fs.rmSync(BASE, { recursive: true, force: true });
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
