#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly C   ← 야간 분할(T238) — 실서버 짧은 판 셋
// @bait 1
// === scripts/test-t2351-ret-defer.js — 한 틱 귀로 몫(T2132 · 50 ms)에 미뤄진 캐러밴도 **그날** 떠난다: 몫을 조인 벽시계 판 = 가상 시계 판(T2351 · 2026-12-23) =====
//
// 왜: 몫을 넘겨 미룬 몸은 다음 틱에 떠야 하는데 econ 이 밀린 판에서는 그 틱에 다음 날 마감이 바로 열려 하루 늦게 떠났다 → 정산이 하루 밀려 온 세계가 갈렸다(보고/T2347 §1).
//   몫을 넘기느냐는 상자가 얼마나 바쁜가에 달려 `test-t1043` ③ · `test-t986` ② 가 가끔만 빨강이었다. 이 하네스는 몫을 끝까지 조여(1 ms · 한 틱에 한 대) 늘 물리게 한다.
// 판정 사본 0: 진짜 서버 판 자(`t577-server-run.js` · 하루 250 ms · 시드 42 · 8날) 셋을 나란히 —
//   on 벽시계 + 조인 몫(손잡이 미설정 = 켬 기본) · vc 가상 시계(제품 글자 그대로 · 몫이 안 닳는다) · off 벽시계 + 조인 몫 + `T2351_RET_DEFER_SAME_DAY=0`(미끼 = 종전 줄).
//   견주는 것 = 날마다(장부 `scanDay`) 마을 econ 칸 전부의 지문 + 판 JSON. 이 파일이 아이 존에 프리로드로 실려 읽기만 한다(조인 몫 두 글자만 메모리에서 바꾼다 · 파일 무변).
//   벽시계 판은 게임 0시에서 띄우고(`phase-pin`) 여가는 `idle` 로 박는다(까닭 = `test-t986-bandit-day.js` 머리 ㉠ ㉡).
//   지키는 것:
//     ⓪ 정적 — 손잡이 `!== '0'` 뜻(켬 기본)을 읽는 자리 하나
//     [상황] 세 판이 다 끝까지 돌았고, 조인 두 판은 실제로 여러 대를 미뤘다(0 이면 아래가 자명 통과)
//     ① 켬 — 날마다 마을 칸 지문이 가상 시계 판과 같다(첫 갈림 없음) · ② 판 JSON 바이트 같음
//        뺀 칸 다섯: `_world` · `_near20`(되가리킴) · `_t312Cells` · `_t325Cells` · `_fieldCells`(몸 층이 센 물가 · 나무 · 밭 칸 수 — 몸 틱 수에 달려 고친 판에서도 갈리지만 경제 칸에는 안 닿았다)
//     ③ 켬 — 다음 날을 붙든 틱이 있다(날이 멎지 않는 것은 [상황]의 날 수가 본다)
//     [미끼 ④] 끔 — 같은 견줌이 갈린다
//   T2351_KEEP=1 = 판 폴더를 안 지우고 자리를 찍는다.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..'), VF = path.join(ROOT, 'server', 'villages.js');
if (require.main !== module) {   // 프리로드 갈래 — 존 아이에서만
  if (process.env.T577_OUT && require('worker_threads').isMainThread) {
    const OUT = process.env.T577_OUT, Mod = require('module'), old = Mod._extensions['.js'];
    if (process.env.T2351_TIGHT) Mod._extensions['.js'] = function (m, f) {
      if (f !== VF) return old(m, f);
      let s = fs.readFileSync(f, 'utf8');
      for (const [a, b] of [['if (state._t2132RetMs >= 50)', 'if (state._t2132RetMs >= 1)'], ['state._t2132RetMs += _rd;', "state._t2132RetMs += body.phase !== 'linger' ? Math.max(1, _rd) : 0;"]]) {
        const n = s.split(a).length - 1; if (n !== 1) { console.error(`[T2351 조임] 자리 ${n}곳 — 멈춤: ${a}`); process.exit(3); }
        s = s.replace(a, b);
      }
      m._compile(s, f);
    };
    const SKIP = new Set(['_world', '_near20', '_t312Cells', '_t325Cells', '_fieldCells']);   // 머리 주석 ①
    const flat = () => { const seen = new WeakSet(); return (k, v) => {
      if (typeof v === 'function') return undefined;
      if (v instanceof Map) v = ['M', ...v]; else if (v instanceof Set) v = ['S', ...v];
      if (v && typeof v === 'object') { if (seen.has(v)) return '~'; seen.add(v); }
      return v; }; };
    const days = [], Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger; let last = -1;
    Ev.createLedger = function () {
      const L = mk.apply(this, arguments), sd = L.scanDay;
      L.scanDay = function (w, day) {
        if (day !== last) { last = day; const vs = {};
          for (const v of w.villages) { const o = {};
            for (const k of Object.keys(v)) { if (SKIP.has(k)) continue; const s = JSON.stringify(v[k], flat()); if (s !== undefined) o[k] = crypto.createHash('md5').update(s).digest('hex').slice(0, 10); }
            vs[v.name] = o; }
          days.push([day, vs]); }
        return sd.apply(this, arguments); };
      return L; };
    process.on('exit', () => { try { fs.writeFileSync(OUT + '.t2351.json', JSON.stringify({ days, st: require(VF).t2132RetSt() })); } catch (e) {} });
  }
  return;
}
require('./lib-port').noCentral();
const os = require('os'), { spawn } = require('child_process');
const DAYS = 8, SEED = 42, KEEP = process.env.T2351_KEEP === '1';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't2351-'));
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };
function run(tag, env) {
  return new Promise((resolve) => {
    const dir = path.join(TMP, tag), V = !!env.T745_VCLOCK, E = Object.assign({}, process.env);
    for (const k of ['T745_VCLOCK', 'T2351_TIGHT', 'T2351_RET_DEFER_SAME_DAY', 'T1299_PHASE_OFF', 'T1299_PHASE_HOUR']) delete E[k];
    Object.assign(E, { VILLAGE_CARAVAN_MAX: '0', T400_BUILD_ACT: '0', T1422_LEISURE: 'idle', T577_DIR: dir, T577_TAG: 'base', T577_PAR: '1' }, V ? {} : { T1299_PHASE_HOUR: '0' }, env);
    E.NODE_OPTIONS = `--require ${__filename} --require ${path.join(__dirname, V ? 't745-vclock.js' : 'phase-pin.js')}`;
    const ch = spawn(process.execPath, [path.join(__dirname, 't577-server-run.js'), String(DAYS), String(SEED)], { cwd: ROOT, env: E, stdio: 'ignore' });
    ch.on('exit', () => {
      const rd = (x) => { try { return fs.readFileSync(path.join(dir, `base-${SEED}${x}`)); } catch (e) { return null; } };
      const w = rd('.json.t2351.json') || rd('.t2351.json'); let W = null; try { W = JSON.parse(w); } catch (e) {}
      resolve({ json: rd('.json'), days: (W && W.days) || [], st: (W && W.st) || {} });
    });
  });
}
function firstDiff(a, b) {   // 첫 갈림 — 날 · 마을 · 칸(없으면 null)
  for (let i = 0; i < Math.min(a.days.length, b.days.length); i++) {
    const [d, x] = a.days[i], [e, y] = b.days[i]; if (d !== e) return `날 줄 ${d} ↔ ${e}`;
    const out = [];
    for (const v of new Set([...Object.keys(x), ...Object.keys(y)])) for (const k of new Set([...Object.keys(x[v] || {}), ...Object.keys(y[v] || {})])) if ((x[v] || {})[k] !== (y[v] || {})[k]) out.push(`${v} ${k}`);
    if (out.length) return `날 ${d} · ${out.length}칸(${out.slice(0, 4).join(' · ')})`;
  }
  return null;
}
(async () => {
  console.log(`\n=== 미룬 귀로도 그날 떠난다 — 조인 몫 벽시계 판 = 가상 시계 판(T2351 · 시드 ${SEED} · ${DAYS}날) ===`);
  const src = fs.readFileSync(VF, 'utf8');
  ok((src.match(/process\.env\.T2351_RET_DEFER_SAME_DAY/g) || []).length === 1 && /_t2351Off: process\.env\.T2351_RET_DEFER_SAME_DAY === '0'/.test(src), "⓪ 손잡이 — 켬 기본(`=0` 만 끔) · env 를 읽는 자리 하나");
  const [on, vc, off] = await Promise.all([run('on', { T2351_TIGHT: '1' }), run('vc', { T745_VCLOCK: '1' }), run('off', { T2351_TIGHT: '1', T2351_RET_DEFER_SAME_DAY: '0' })]);
  const full = (r) => !!r.json && r.days.length >= DAYS - 1;
  ok(full(on) && full(vc) && full(off) && on.st.defer > 20 && off.st.defer > 20, '[상황] 세 판이 다 돌았고 조인 두 판은 귀로를 여러 번 미뤘다', `날 ${on.days.length} · ${vc.days.length} · ${off.days.length} · 미룸 켬 ${on.st.defer} · 끔 ${off.st.defer}`);
  const dOn = firstDiff(on, vc), dOff = firstDiff(off, vc);
  ok(full(on) && full(vc) && on.days.length === vc.days.length && !dOn, '★① 켬 — 날마다 마을 칸 지문이 가상 시계 판과 같다', dOn || `${on.days.length}날`);
  ok(!!(on.json && vc.json) && Buffer.compare(on.json, vc.json) === 0, '★② 켬 — 판 JSON 바이트 같음', on.json ? `${on.json.length} B` : '판 JSON 없음');
  ok(on.st.hold > 0, '③ 켬 — 미룬 몸이 남은 틱엔 다음 날을 안 열었다', `붙든 틱 ${on.st.hold | 0} · 아무도 못 떠나 놓아준 틱 ${on.st.stuck | 0}`);
  ok(full(off) && full(vc) && !!dOff, '[미끼 ④] 끔(바꾼 자리 = 손잡이 하나 `=0` · 종전 줄) — 같은 견줌이 갈린다(하루 늦게 떠난다)', dOff || '안 갈림');
  if (KEEP) console.log(`판 폴더 ${TMP}`); else fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n=== PASS ${pass} / FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
