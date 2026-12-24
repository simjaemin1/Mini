#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3   ← [T2077 · T2098] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2077-resume-100.js — 서버 기준선 세계를 날 100 에서 끊어 이어도 날 200 까지 끊지 않은 판과 같다(T2077 · 2026-12-12) ===
//
// ★왜: T2064 — 서버 기준선(도적 묶음) 1020 을 `t1308-long-run --every 100` 으로 끊어 이은 판이 끊지 않은 정본과 날 101 부터 갈렸다(날 400 4,880 ↔ 4,573).
//   T2077 이 임자 둘을 찾았다 — 둘 다 원자 저장 밖이었다:
//   ⓐ 도적단이 본 길목 통행 기억(`g._t1404M` · T1404 ㉣ · 숨은 칸이라 원자 저장 그래프(`Object.keys`)가 못 봄) — 다시 뜨면 비어 단이 다른 길목을 골랐다
//      (날 101 단#2 가 농촌13↔농촌4 로 옮겨 날 102 캐러밴을 털어 날 103 농촌13 곳간 · 금고 지문부터 갈림). 고침 = `_t1544Dump(exact)` 의 `t2077` 칸 + `t1544Finish` 되살림.
//   ⓑ 쉼터 백필 시계(`_t969Sh.next` · `_shBackfillTries` · T969) — 다시 뜨면 처음 값으로 서서 판 수 상한으로 멈춘 백필이 다시 돌아 날 102 농촌5 에 쉼터를 새로 세웠다.
//      고침 = T742 묶음 `zone.t2077Shelter`(장부 지문은 200날 안에선 안 갈리지만 마을 칸 `_shelter` 가 갈린다).
//   ⓒ [T2098] 교역로 줄 되돌림(`_t1382RtRestore`)이 `state.routeCache` 를 새 Map 으로 갈아 끼워 길 규칙 부팅이 감싼 set · delete · clear(길 표 역색인)가 떨어졌다
//      — 다시 뜬 판의 마을 집터 판정이 지나는 쌍을 못 봐 날 105 쌍 28_32 길을 안 비킴(교역로 캐시 날 105 1쌍 · 107 24쌍 갈림 · 장부는 날 218 에야 갈림).
//      고침 = 부팅이 세운 Map 에 채움 + 길 표 역색인을 차례째 저장 · 되살림(`RoadRule.rDump` · `rLoad`).
// 하는 것(서버 기준선 판 조건 `VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0` · 가상 시계 · 시드 1020 · 서버 기준선 지문 훅 `SBC_HOOK`):
//   U = 0 → 200 끊지 않은 판 · C = 날 100 에서 끊어 이은 0 → 200 판(동시 둘)
//   B1(미끼 `mem`) = C 와 같되 ⓐ 칸을 안 싣는 사본 · 0 → 112 · B2(미끼 `shelter`) = ⓑ 묶음을 안 거는 사본 · 0 → 104 · B3(미끼 `route`) = ⓒ 를 종전(갈아 끼움)으로 · 0 → 108(동시 셋)
// 지키는 것: ① U · C 가 다 돌았고 날 지문이 1 ~ 200 다 있다 ② C ↔ U — 날 지문(마을 51 곳간 · 사람 · 집 · 국고) 200/200 같음
//   (T2294) 모든 판 = 한 마을 첫 쉼터를 날 100 까지 늦춘 세계(`T2077_SH_LATE` · 재시도 시계가 날 300 으로 선다 — 종전 세계는 날 60 에 다 서서 시계가 안 쓰여 B2 가 물 자리가 없었다)
//   ③ C ↔ U — 마을 칸 `_shelter` 지문 날마다 같음 ④ [미끼] B1 은 ② 가 빨강(날 112 안) ⑤ [미끼] B2 는 ③ 이 빨강(날 104 안 · 바꾼 자리 1)
//   ⑥ [T2098] C ↔ U — 교역로 캐시 지문(쌍마다 길) 날 101 ~ 112 다 같음 ⑦ [미끼] B3 은 ⑥ 이 빨강(날 108 안 · 바꾼 자리 1)
// (기록만) C ↔ U 의 다른 마을 칸 갈림(`_bxQ` 빈 값 ∅ ↔ 없음 · `_site` 건물 db id — 다시 뜨면 행이 새 id 로 다시 든다 · 값 무관).
// 실행: node scripts/test-t2077-resume-100.js   (이 상자 약 16 ~ 20분 · CI 러너 18 ~ 25분 넘게[T2375 · 시한 2,100초] — 판 다섯 · 동시 둘 · 셋 · 긴 판 묶음)
'use strict';
const path = require('path');
const fs = require('fs');

// ── 미끼 프리로드(아이 존 프로세스에서만 — `T2077_BAIT` 가 있고 이 파일이 `-r` 로 실렸을 때) ─────────────────────────────────
if (require.main !== module) {
  //   ★[T2098] 교역로 캐시 지문(날 `T2098_RD` = "처음:끝" 안 · 날이 바뀐 첫 순간) → T577_OUT.t2098-rd.json
  if (process.env.T2098_RD && process.env.T577_OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
    const cr = require('crypto'), [F, T] = process.env.T2098_RD.split(':').map(Number), V = path.join(path.dirname(path.dirname(path.resolve(process.argv[1]))), 'server', 'villages.js');
    const out = {}; let last = -1;
    const iv = setInterval(() => { let s = null; try { s = require(V).__t740(); } catch (e) {} if (!s || !s.world || !s.ready) return; const d = s.world.day | 0; if (d === last) return; last = d; if (d < F || d > T) return;
      const R = {}; for (const [k, p] of (s.routeCache || new Map())) R[k] = cr.createHash('md5').update(JSON.stringify(p)).digest('hex').slice(0, 10);
      out[d] = R; try { fs.writeFileSync(process.env.T577_OUT + '.t2098-rd.json', JSON.stringify(out)); } catch (e) {} }, 1);
    if (iv.unref) iv.unref();
  }
  //   ★[T2294] 첫 쉼터 늦춤 — 지금 세계는 날 60 첫 백필에서 쉼터가 다 서(`left` 0 → `_t969Sh.next` -1) 백필 시계가 다시 쓰일 날이 없어 미끼 B2 가 물 자리가 없었다(T2272 §6).
  //     그래서 하네스가 한 마을(첫 백필에서 처음 `ensureShelter` 를 부른 마을)의 쉼터를 날 `T2077_SH_LATE` 까지 "못 세움"(`ok:false` → `left` 1)으로 돌려 재시도 시계(날 60 + 240)가 실제로 쓰이는 세계를 세운다.
  //     고친 판은 다시 떠도 시계(300)를 되살려 날 101 ~ 200 에 다시 안 돌고, 시계를 안 싣는 사본(B2)은 다시 뜬 날 101 에 백필이 돌아 그 마을에 쉼터를 세운다. 제품 무변(하네스 세계).
  if (+process.env.T2077_SH_LATE > 0 && process.env.T577_OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
    const Module = require('module'), _l = Module._load, LATE = +process.env.T2077_SH_LATE, rec = { late: LATE, vid: null, hid: [], made: [] };
    const put = () => { try { fs.writeFileSync(process.env.T577_OUT + '.t2077-late.json', JSON.stringify(rec)); } catch (e) {} };
    let done = false;
    Module._load = function (req, parent, isMain) {
      const r = _l.apply(this, arguments);
      if (!done && r && typeof r.ensureShelter === 'function' && typeof r.__t740 === 'function') {
        done = true; const orig = r.ensureShelter;
        r.ensureShelter = function (vid, a) {
          let d = null; try { d = r.__t740().world.day | 0; } catch (e) {}
          if (rec.vid == null && d != null && d <= LATE) rec.vid = vid;
          if (vid === rec.vid && d != null && d <= LATE) { rec.hid.push(d); put(); return { ok: false, t2294: 'late' }; }
          const o = orig.apply(this, arguments); if (o && o.ok && !o.already) { rec.made.push([vid, d]); put(); } return o;
        };
      }
      return r;
    };
  }
  const B = process.env.T2077_BAIT;
  if (B && process.env.T577_OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
    const Module = require('module'), _c = Module.prototype._compile;
    const swap = { mem: ['t2077: gangs.filter(', 't2077: [].filter('], shelter: ["SimVillages.t742Bind('zone.t2077Shelter'", "((...a) => a)('zone.t2077Shelter'"],
      route: ["if (k === 'routeCache' && v instanceof Map && state.routeCache instanceof Map)", "if (false && k === 'routeCache')"] }[B];
    const file = { mem: /server[\\/]bandits\.js$/, shelter: /server[\\/]zone\.js$/, route: /server[\\/]villages\.js$/ }[B];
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
  T699_ROUTE_CACHE: process.env.T699_ROUTE_CACHE || path.join(os.tmpdir(), 'durango-route-cache'), NODE_OPTIONS: `--require ${SBC} --require ${__filename}`,   // ★[T2294] 이 파일 프리로드(첫 쉼터 늦춤)를 모든 판에 — U0 도 같은 세계
  T2077_SH_LATE: process.env.T2077_SH_LATE != null ? process.env.T2077_SH_LATE : '100' });   // ★[T2294] 한 마을 첫 쉼터를 날 100 까지 늦춘 세계(위 프리로드) · `=0` 이면 종전 세계(B2 물 자리 없음)
for (const k of ['T2077_BAIT', 'T2098_RD', 'T1340_RESUME_EXACT', 'T1308_BAIT_RNG', 'T1308_KEEP']) delete ENV[k];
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
//   ★[T2098] 교역로 캐시 지문(날 → {쌍: 지문}) · 날마다 쌍 하나라도 다르면 그날 다름
const routes = (dir) => { const m = new Map(); for (const o of segs(dir, /^seg-\d+\.json\.t2098-rd\.json$/)) for (const [d, R] of Object.entries(o)) if (!m.has(+d)) m.set(+d, R); return m; };
const routeCmp = (a, b) => { let both = 0, same = 0, first = null, pairs = 0; for (const [d, R] of a) { const Q = b.get(d); if (!Q) continue; both++; const ks = new Set([...Object.keys(R), ...Object.keys(Q)]); let n = 0; for (const k of ks) if (R[k] !== Q[k]) n++; if (!n) same++; else if (first == null) { first = d; pairs = n; } } return { both, same, first, pairs }; };
const econCmp = (a, b) => { let both = 0, same = 0, first = null; for (const [d, r] of a.m) { const q = b.m.get(d); if (!q) continue; both++; if (r[2] === q[2]) same++; else if (first == null) { first = d; } } return { both, same, first }; };
const sideCmp = (a, b, key) => { let both = 0, same = 0, first = null; for (const [d, x] of a.m) { const y = b.m.get(d); if (!y) continue; both++; if ((x.f[key] || '') === (y.f[key] || '')) same++; else if (first == null) first = d; } return { both, same, first }; };
const sideOther = (a, b) => { const ks = new Map(); for (const [d, x] of a.m) { const y = b.m.get(d); if (!y) continue; for (const k of new Set([...Object.keys(x.f), ...Object.keys(y.f)])) if (x.f[k] !== y.f[k]) ks.set(k, (ks.get(k) || 0) + 1); } return [...ks].map(([k, n]) => `${k} ${n}날`).join(' · ') || '없음'; };

(async () => {
  console.log(`\n=== T2077 날 100 에서 끊어 이어도 날 200 까지 끊지 않은 판과 같다 (${BASE}) ===`);
  const NO = `--require ${SBC} --require ${__filename}`, RD = { T2098_RD: '101:112', NODE_OPTIONS: NO };
  const [U, C] = await Promise.all([run('U', 200, 300, RD), run('C', 200, 100, RD)]);
  const eU = econ('U'), eC = econ('C');
  console.log('\n① 전제');
  ok(U.code === 0 && C.code === 0 && eU.m.size >= 200 && eC.m.size >= 200 && eU.m.has(200) && eC.m.has(200) && eC.m.has(101), '[전제] 두 판이 끝까지 돌았고 날 지문이 1 ~ 200 다 있다(끊은 판은 날 101 줄도)', `U ${U.code} · ${eU.m.size}날 · C ${C.code} · ${eC.m.size}날`);
  console.log('\n② 날 지문 · ③ 쉼터 칸');
  const R = econCmp(eU, eC);
  ok(R.both >= 200 && R.same === R.both, '② 끊어 이은 판 ↔ 끊지 않은 판 — 날 지문(마을 51 곳간 · 사람 · 집 · 국고) 다 같다', `${R.same}/${R.both}${R.first != null ? ` · 첫 갈림 날 ${R.first}` : ''}`);
  const sU = side('U'), sC = side('C'), S = sideCmp(sU, sC, '_shelter');
  ok(S.both >= 200 && S.same === S.both, '③ 마을 칸 `_shelter`(쉼터 자리) 날마다 같다', `${S.same}/${S.both}${S.first != null ? ` · 첫 갈림 날 ${S.first}` : ''}`);
  console.log(`  (기록) 그 밖 마을 칸 갈림: ${sideOther(sU, sC)}`);
  const rU = routes('U'), rC = routes('C'), RR = routeCmp(rU, rC);
  ok(RR.both >= 12 && RR.same === RR.both, '⑥ [T2098] 교역로 캐시(쌍마다 길 지문) 날 101 ~ 112 다 같다', `${RR.same}/${RR.both}날${RR.first != null ? ` · 첫 갈림 날 ${RR.first} · ${RR.pairs}쌍` : ''}`);

  console.log('\n④ ⑤ 미끼 — 고침 한 자리만 뺀 사본(이 파일이 프리로드로 실린다)');
  //   ★[T2129 · T2140 · PM] 미끼 B1 · B2 세계는 끔 팔(`OFFW` — `T1625_KNOWN_WORLD` · `T2093_SUBSIST_NO_FOOD` · `T2112_SUBSIST_NO_DUP` 를 '0')로 — 두 미끼가 기대는 사건(날 102 길목 · 날 102 농촌5 쉼터 백필)은
  //     끔 세계의 것이다(켬 세계엔 쉼터 사건이 안 섬 · T2123 · T2140 에서 B2 쉼터 칸 104/104 같음). 미끼는 같은 끔 세계의 끊지 않은 판 U0(0 → 112)과 견준다(켬 U 와 견주면 세계가 달라 자명 빨강) · 첫 갈림이 끊은 날 100 뒤여야 한다.
  const OFFW = { T1625_KNOWN_WORLD: '0', T2093_SUBSIST_NO_FOOD: '0', T2112_SUBSIST_NO_DUP: '0', T2094_MASON_REAL_OUT: '0', T2114_DOOR_CAN_MAKE: '0' };   // [T2151] 넷 켬 기본 — 넷 다 '0'
  const [B1, B2, B3, U0] = await Promise.all([run('B1', 112, 100, Object.assign({ T2077_BAIT: 'mem', NODE_OPTIONS: NO }, OFFW)), run('B2', 104, 100, Object.assign({ T2077_BAIT: 'shelter', NODE_OPTIONS: NO }, OFFW)),
    run('B3', 108, 100, Object.assign({ T2077_BAIT: 'route' }, RD)), run('U0', 112, 300, Object.assign({}, OFFW))]);
  const k1 = rd(path.join(D('B1'), 'seg-100.json.t2077-bait.json')), k2 = rd(path.join(D('B2'), 'seg-100.json.t2077-bait.json'));
  const eU0 = econ('U0'), sU0 = side('U0'), R1 = econCmp(eU0, econ('B1')), S2 = sideCmp(sU0, side('B2'), '_shelter');
  ok(B1.code === 0 && k1 && k1.n === 1 && U0.code === 0 && R1.both >= 112 && R1.same < R1.both && R1.first > 100, '[미끼] 바꾼 자리 1 — 길목 통행 기억(`t2077` 칸)을 안 싣는 사본은 ② 가 빨강', `뺀 자리 ${k1 ? k1.n : '?'} · 날 지문 ${R1.same}/${R1.both}${R1.first != null ? ` · 첫 갈림 날 ${R1.first}` : ''}`);
  //   ★[T2294] 전제 — 늦춘 세계가 섰다: U0 · B2 첫 마디가 같은 마을을 날 60 에 못 세웠고(재시도 시계 > 0) U0 는 날 112 까지 그 마을에 안 세움 · B2 는 다시 뜬 마디에서 세움(시계를 잃어 다시 돎)
  const L0 = rd(path.join(D('U0'), 'seg-0.json.t2077-late.json')), Lb0 = rd(path.join(D('B2'), 'seg-0.json.t2077-late.json')), Lb1 = rd(path.join(D('B2'), 'seg-100.json.t2077-late.json'));
  const mine = (L, v) => (L && L.made ? L.made.filter((m) => m[0] === v).map((m) => m[1]) : []), v0 = L0 ? L0.vid : null;
  const late = `U0 늦춘 마을 ${v0 ?? '?'} 못 세운 날 ${L0 ? L0.hid.join(',') : '?'} · 그 마을 세운 날 ${mine(L0, v0).join(',') || '없음'} · B2 다시 뜬 마디가 그 마을에 세운 날 ${mine(Lb1, v0).join(',') || '없음'}`;
  if (+ENV.T2077_SH_LATE > 0) ok(L0 && Lb0 && L0.vid != null && L0.vid === Lb0.vid && L0.hid.length >= 1 && !mine(L0, v0).length, '[전제 · T2294] 한 마을 첫 쉼터를 늦춘 세계 — 재시도 시계가 쓰인다(U0 날 112 까지 그 마을 쉼터 없음)', late);
  ok(B2.code === 0 && k2 && k2.n === 1 && S2.both >= 104 && S2.same < S2.both && S2.first > 100, '[미끼] 바꾼 자리 1 — 쉼터 백필 시계 묶음(`zone.t2077Shelter`)을 안 거는 사본은 ③ 이 빨강', `뺀 자리 ${k2 ? k2.n : '?'} · 쉼터 칸 ${S2.same}/${S2.both}${S2.first != null ? ` · 첫 갈림 날 ${S2.first}` : ''}`);

  const k3 = rd(path.join(D('B3'), 'seg-100.json.t2077-bait.json')), R3 = routeCmp(rU, routes('B3'));
  ok(B3.code === 0 && k3 && k3.n === 1 && R3.both >= 8 && R3.same < R3.both, '[미끼] 바꾼 자리 1 — 교역로 줄을 새 Map 으로 갈아 끼우는 사본(종전)은 ⑥ 이 빨강', `뺀 자리 ${k3 ? k3.n : '?'} · 교역로 ${R3.same}/${R3.both}날${R3.first != null ? ` · 첫 갈림 날 ${R3.first} · ${R3.pairs}쌍` : ''}`);

  console.log(`\n=== T2077 결과: ${pass} 통과 · ${fail} 실패 · ${sec()}초 ===`);
  if (!fail) fs.rmSync(BASE, { recursive: true, force: true });
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
