#!/usr/bin/env node
'use strict';
// @regress
// @bait 2
// === scripts/test-t1599-sep.js — 값 5 = 밀기 고요 건넘(`_sepNpcs5` · 버킷 칸 견줌) · 값 4 와 몸 자리가 틱마다 비트 같다 [T1599] ===
//   존을 안 띄운다 — 자식 프로세스(손잡이 env 가 모듈을 읽을 때 정해지므로 팔마다 하나)가 진짜 `server/awake-list.js` · `server/stand-skip.js` 를 싣고,
//   `server/zone.js` 글자에서 `SEP_SOFT_PX` ~ `sepNpcs` · `_sepNpcs5` · `_q5*` 한 덩이를 떠서(제품 글자 그대로 — 사본 0) vm 에 싣는다. 지형 · 벽 · 활성 판정만 줄 하나짜리 대역.
//   ① 정적 — 자리 쓰기 문이 값 5 에서도 섬(`body-cols.js`) · 건넘 손잡이(`T1599_Q` · `T1599_QV`) · 자리 견줌(`b.ch >= c5 - 1`) · 넣을 때 고요 도장 지움(`b.q[w] = -1;`) · `sepNpcs` 첫 줄이 값 5 갈래로 보냄 · 값 5 안 켜면 종전 길.
//   ② 동적 — 여섯 대본, 팔 = 값 4 ↔ 값 5 ↔ 값 5v: 틱마다 모든 몸 (x, y) 가 비트 같다(−0 구분).
//      ⓐ 스무 몸을 한 칸에 놓고 200 틱 푼다 — 다 풀리는(모든 쌍 거리 ≥ `SEP_BODY_PX`) 틱 수가 같다
//      ⓑ 가만히 선 몸(건너뜀 `qskip` > 0)에 걷는 몸 하나를 붙여 옮긴다 — 가만한 몸이 값 4 와 **같은 틱에** 밀린다 · 사람(밀리지 않는 고정체)을 붙였다 뗀다
//      ⓒ 이웃의 층 바뀜(자리는 그대로) ⓓ 이웃이 빠졌다(hp 0)가 다시 든다(버킷 안 번호가 밀린다) ⓖ 줄지은 가만한 몸에 걷는 몸이 닿아 밀림이 한 틱에 줄 따라 번진다 ⓔ 전체 `qskip` > 0 · 4v 아닌 값 5 도 건넌다 ⓕ 씨앗 고정 어지러운 대본(걷기 · 층 · 빠짐 · 사람 · 몸 겹침 섞음)
//      5v 는 건넌 몸마다 종전 합으로 다시 셈해 `zvbad` 0 이다.
//   ★미끼 둘 [T1356 규약 — 바꾼 자리 1곳 · 그 판정 줄이 빨강 · 사본이 문법 오류로 죽은 빨강은 거른다]:
//      ⓐ zone 글자 사본에서 `b.ch >= c5 - 1`(건넘 ⓒ ⓓ 의 "바뀐 버킷이면 안 건넘") 을 `b.ch >= c5` 로 — 짓는 판에 바뀐 버킷을 못 알아봐 가만한 몸이 밀려야 할 틱에 건넌다
//      ⓑ 같은 사본에서 밀려 옮겨진 몸이 제 버킷에 남기는 도장 `B.ch = c5;`(건넘 ⓓ)를 뗌 — 앞서 밀린 이웃을 못 알아봐 건넌다
//        ※ 카드가 적은 `_q5Put` 의 `b.q[w] = -1;` 떼기는 **같은 답 사본**이다(자리가 바뀐 틱에는 같은 줄의 `b.ch = _q5C - 1` 이 제 9칸을 막아 그 몸이 안 건너고, 그 틱에 셈이 도장을 새로 쓴다 — 하네스 여섯 대본 · 5v 모두 안 문다)
//   날짜 · 벽시계를 안 쓴다(틱 번호 · 고정 수 대본만).
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), { spawnSync } = require('child_process');
if (require.main === module) require('./lib-port').noCentral();   // [T1288 ⑯d] 존을 안 띄운다
const ROOT = path.join(__dirname, '..');
const SV = path.join(ROOT, 'server');
const cut = (Z, a, b) => { const i = Z.indexOf(a), j = Z.indexOf(b, i); if (i < 0 || j < 0) throw new Error('자를 자리 없음: ' + a.slice(0, 40)); return Z.slice(i, j); };

// ── 자식 : 한 팔(env 가 손잡이) ─────────────────────────────────────────────────────
if (process.argv[2] === '--child') {
  const zoneFile = process.argv[3], outFile = process.argv[4];
  const Z = fs.readFileSync(zoneFile, 'utf8');
  const SS = require(path.join(SV, 'stand-skip.js')), AW = require(path.join(SV, 'awake-list.js'));
  const players = new Map(), npcs = new Set();
  const T1498_AW1 = SS.AW_ON && AW.LEVEL >= 1;
  const ctx = { players, npcs, AW, SS, Math, Object, Infinity, Number, process, console,
    T676_STAMP: true, T1498_AW2: false, T1554_Z: false, T1554_ZV: false, T1554_W: false, T1322_PF: false,
    T1599_Q: T1498_AW1 && AW.LEVEL >= 5, T1599_QV: T1498_AW1 && AW.LEVEL >= 5 && AW.VERIFY,   // zone 의 같은 식
    isTerrainBlockedLocal: () => false, isBlockedByWall: () => false, isPositionActive: () => true };
  vm.createContext(ctx);
  const src = cut(Z, 'const SEP_SOFT_PX', '// ★[T316] 이 NPC 가');
  const epilog = '\nthis.__api = { sep: sepNpcs, SOFT: SEP_SOFT_PX, BODY: SEP_BODY_PX };';
  vm.runInContext(src + epilog, ctx, { filename: 'zone-sep-excerpt.js' });
  const api = ctx.__api, DT = 0.05;
  let sd = 1599; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const num = (v) => (Object.is(v, -0) ? '-0' : String(v));
  const mk = (pid, x, y, o) => { const p = Object.assign({ pid, x, y, hp: 10, isNpc: true, floor: 0 }, o || {}); players.set(pid, p); if (p.isNpc) npcs.add(pid); return p; };
  const reset = () => { players.clear(); npcs.clear(); };
  const snap = () => { const a = []; for (const p of players.values()) a.push(p.pid + ':' + num(p.x) + ',' + num(p.y)); return a.join(' '); };
  const minPair = () => { let m = Infinity; const L = [...players.values()].filter((p) => p.hp > 0); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) m = Math.min(m, Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y)); return m; };
  const out = { sc: {}, ex: {} };
  const tick = (rows) => { api.sep(DT); rows.push(snap()); };

  // ⓐ 스무 몸을 한 칸에(조금씩 어긋나게) 놓고 200 틱
  { reset(); const rows = []; for (let i = 0; i < 20; i++) mk('a' + i, 640 + r() * 3, 640 + r() * 3);
    let clear = -1; for (let t = 0; t < 200; t++) { tick(rows); if (clear < 0 && minPair() >= api.BODY) clear = t; }
    out.sc.a = rows; out.ex.clear = clear; out.ex.aMin = minPair(); }
  // ⓑ 가만한 12몸(간격 40 > 소프트 27.2) → 걷는 몸이 다가와 붙는다 · 사람 붙였다 뗌
  { reset(); const rows = []; const g = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.push(mk('b' + i + j, 1000 + i * 40, 1000 + j * 40));
    const q0 = g[0].x + ',' + g[0].y; let pushT = -1, qs0 = 0, W = null, H = null;
    for (let t = 0; t < 120; t++) {
      if (t === 30) W = mk('walker', 1000, 1100);
      if (W && t > 30 && W.y > 1014) W.y -= 3;   // 걷는 몸 — 자리 쓰기는 하네스(다른 계가 쓴다)
      if (t === 60) H = mk('human', 1040 + 6, 1000 + 40 - 10, { isNpc: false });
      if (t === 80 && H) players.delete('human');
      if (t === 29) qs0 = AW.st.qskip;
      api.sep(DT); rows.push(snap());
      if (pushT < 0 && t >= 30 && (g[0].x + ',' + g[0].y) !== q0) pushT = t;
    }
    out.sc.b = rows; out.ex.pushT = pushT; out.ex.qskipB = AW.st.qskip - qs0; out.ex.qskipPre = qs0; }
  // ⓒ 층 — 가까운 둘이 다른 층이면 안 밀린다 · 층이 바뀌면 같은 틱에 밀린다(자리는 그대로)
  { reset(); const rows = []; const A = mk('cA', 500, 500, { floor: 0 }), B = mk('cB', 505, 500, { floor: 1 }), C = mk('cC', 540, 500, { floor: 0 });
    for (let t = 0; t < 110; t++) {
      if (t === 10) B.floor = 0;
      if (t === 40) { B.floor = 1; B.x = A.x + 2; B.y = A.y; }
      if (t === 50) B.floor = 0;
      if (t === 70) A.floor = 1;
      if (t === 90) A.floor = 0;
      tick(rows); }
    out.sc.c = rows; }
  // ⓓ 이웃이 빠졌다(hp 0) 다시 든다 — 버킷 안 번호가 밀린다
  { reset(); const rows = []; const A = mk('dA', 700, 700), B = mk('dB', 730, 700), C = mk('dC', 760, 700), D = mk('dD', 790, 700);
    for (let t = 0; t < 120; t++) {
      if (t === 10) C.hp = 0;
      if (t === 20) { C.x = B.x + 8; C.y = B.y; C.hp = 10; }
      if (t === 50) B.hp = 0;
      if (t === 55) B.hp = 10;
      if (t === 60) A.hp = 0;
      if (t === 75) { A.hp = 10; A.x = D.x - 30; A.y = D.y; }
      if (t === 90) D.hp = 0;
      if (t === 92) { D.hp = 10; D.x = A.x + 30; D.y = A.y; }
      tick(rows); }
    out.sc.d = rows; }
  // ⓖ 줄지어 가만한 네 몸(간격 27.2 를 겨우 넘김 · 버킷 칸 64 가로 걸침) — 걷는 몸이 끝에 닿으면 밀림이 한 틱 안에 줄 따라 번진다
  //   (앞 몸이 이번 틱에 옮겨져 뒤 몸이 읽는다 — 끝 몸의 9칸에는 걷는 몸 · 첫 몸의 칸이 없어 "밀려 옮겨짐" 도장만이 알린다)
  { reset(); const rows = []; const X0 = [127.9, 155.15, 182.45, 209.651]; const ch = X0.map((x, i) => mk('g' + i, x, 500));
    let W = null, chainT = -1;
    for (let t = 0; t < 90; t++) {
      if (t === 20) W = mk('gw', X0[0] - 10, 500);
      if (t === 45) W.hp = 0;
      if (t === 60) { W.hp = 10; W.x = X0[3] + 10; }
      api.sep(DT); rows.push(snap());
      if (chainT < 0 && t >= 20 && ch[3].x !== X0[3]) chainT = t;
    }
    out.sc.g = rows; out.ex.chainT = chainT; }
  // ⓕ 씨앗 고정 어지러운 대본 — 40몸 · 걷기 · 층 · 빠짐 · 사람 · 한 칸에 몰기
  { reset(); const rows = []; const L = []; for (let i = 0; i < 40; i++) L.push(mk('f' + i, 300 + r() * 160, 300 + r() * 160, { floor: r() < 0.15 ? 1 : 0 }));
    const hs = []; for (let i = 0; i < 3; i++) hs.push(mk('fh' + i, 320 + r() * 120, 320 + r() * 120, { isNpc: false }));
    for (let t = 0; t < 400; t++) {
      const u = r();
      if (u < 0.25) { const p = L[Math.floor(r() * L.length)]; p.x += (r() - 0.5) * 30; p.y += (r() - 0.5) * 30; }
      else if (u < 0.30) { const p = L[Math.floor(r() * L.length)]; p.floor = p.floor ? 0 : 1; }
      else if (u < 0.36) { const p = L[Math.floor(r() * L.length)]; p.hp = p.hp > 0 ? 0 : 10; }
      else if (u < 0.40) { const h = hs[Math.floor(r() * 3)]; if (players.has(h.pid)) players.delete(h.pid); else { h.x = 300 + r() * 160; h.y = 300 + r() * 160; players.set(h.pid, h); } }
      else if (u < 0.43) { const p = L[Math.floor(r() * L.length)], q = L[Math.floor(r() * L.length)]; p.x = q.x + 3; p.y = q.y + 2; }
      else if (u < 0.46) { const p = L[Math.floor(r() * L.length)]; p.simCaravan = !p.simCaravan; }
      tick(rows); }
    out.sc.f = rows; }
  fs.writeFileSync(outFile, JSON.stringify({ out, st: Object.assign({}, AW.st), level: AW.LEVEL, verify: AW.VERIFY, q: ctx.T1599_Q, qv: ctx.T1599_QV }));
  return;
}

// ── 어미 ───────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓ ' + m + (d !== undefined && d !== '' ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + m + (d !== undefined && d !== '' ? '  ' + d : '')); } };
const ZF = path.join(SV, 'zone.js'), ZS = fs.readFileSync(ZF, 'utf8');
const hasQ = /function _sepNpcs5\(dt\)/.test(ZS) && /\bT1599_Q\b/.test(ZS);
ok(hasQ, '[전제] zone.js 에 밀기 고요 건넘(`_sepNpcs5` · `T1599_Q`)이 있다(옛 코드면 여기서 빨강)');
if (!hasQ) { console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
const count = (s, a) => s.split(a).length - 1;

console.log('\n① 정적 — 손잡이 · 자리 견줌 · 도장 지움 · 값 5 갈래');
ok(/const T1599_Q = T1498_AW1 && AW\.LEVEL >= 5, T1599_QV = T1599_Q && AW\.VERIFY;/.test(ZS), '① 손잡이 `T1599_Q` 는 값 5 이상 · `5v` 가 verify(`T1599_QV`)');
ok(/function sepNpcs\(dt\) \{\n  if \(T1599_Q\) return _sepNpcs5\(dt\);\n  let G, movers;/.test(ZS), '① `sepNpcs` 첫 줄이 값 5 갈래로만 보내고 그 밑은 종전 글자(값 4 이하 = 종전 길)');
ok(count(ZS, 'b.ch >= c5 - 1') === 1, '① 건넘 ⓒ ⓓ — 9칸 버킷이 바뀌었으면(`b.ch >= c5 - 1`) 안 건넌다, 한 곳', 'n=' + count(ZS, 'b.ch >= c5 - 1'));
ok(count(ZS, 'b.q[w] = -1;') === 1, '① `_q5Put` 가 자리가 바뀌면 고요 도장을 지운다(`b.q[w] = -1;`), 한 곳', 'n=' + count(ZS, 'b.q[w] = -1;'));
const BCS = fs.readFileSync(path.join(SV, 'body-cols.js'), 'utf8');
ok(count(BCS, 'const DOOR = ON || (/^[3-9]v?$/.test(_AWR));') === 1, '① 자리 쓰기 문(`body-cols.js` `DOOR`)이 값 3 이상 전부에서 선다(옛 `[3-4]` 는 값 5 를 빠뜨려 깨움 문이 꺼졌다 — 5v 가 `zcol` 어긋남을 셌다)');
ok(count(ZS, 'if (B.q[W] === c5 - 1) {') === 1 && count(ZS, 'AW.st.qskip++') === 1 && count(ZS, 'AW.st.qeval++') === 1, '① 건넘 갈래 하나(도장 = 지난 판) · 건넘 셈 · 셈한 셈');

// ── 자식 돌리기 ─────────────────────────────────────────────────────────────────
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1599-'));
let runN = 0;
const cleanEnv = (env) => { const e = Object.assign({}, process.env); for (const k of ['T1498_AWAKE', 'T1145_XY_COLS', 'T1348_LOOP', 'T1322_PREFILTER', 'T774_ACTIVE_COL']) delete e[k]; return Object.assign(e, env); };
function arm(env, zf) {
  const of = path.join(TMP, 'out-' + (++runN) + '.json');
  const r = spawnSync(process.execPath, [__filename, '--child', zf || ZF, of], { env: cleanEnv(env), encoding: 'utf8', maxBuffer: 1 << 28 });
  try { return JSON.parse(fs.readFileSync(of, 'utf8')); } catch (x) { return { err: 'no-output ' + (r.stderr || '').slice(0, 600) }; }
}
const put = (name, src) => { const f = path.join(TMP, name); fs.writeFileSync(f, src); return f; };
const bait = (src, a, b) => { const n = count(src, a); return { src: n === 1 ? src.replace(a, () => b) : null, n }; };
const SC = [['a', 'ⓐ 스무 몸을 한 칸에 놓고 200 틱'], ['b', 'ⓑ 가만한 몸에 걷는 몸 · 사람이 붙는다'], ['c', 'ⓒ 이웃의 층 바뀜'], ['d', 'ⓓ 이웃이 빠졌다 다시 든다'], ['g', 'ⓖ 줄지은 가만한 몸에 밀림이 번진다'], ['f', 'ⓕ 씨앗 고정 어지러운 대본 400 틱']];
const sameS = (A, B, c) => !!A && !!B && !A.err && !B.err && A.out.sc[c].length === B.out.sc[c].length && A.out.sc[c].every((row, i) => row === B.out.sc[c][i]);
const firstDiff = (A, B, c) => { if (!A || !B || A.err || B.err) return '(판 없음)'; const i = A.out.sc[c].findIndex((row, k) => row !== B.out.sc[c][k]); return i < 0 ? '' : '틱 ' + i; };

console.log('\n② 동적 — 값 4 ↔ 값 5 ↔ 값 5v: 틱마다 모든 몸 자리가 비트 같다');
const F4 = arm({ T1498_AWAKE: '4' }), F5 = arm({ T1498_AWAKE: '5' }), F5V = arm({ T1498_AWAKE: '5v' });
ok(![F4, F5, F5V].some((x) => x.err), '[전제] 세 판이 돌았다', [F4, F5, F5V].map((x) => x.err || 'ok').join(' · '));
ok(F4.q === false && F5.q === true && F5V.q === true && F5V.qv === true && F5.qv === false, '[전제] 손잡이 — 값 4 는 종전 길 · 값 5 · 5v 는 새 길(5v 만 verify)', `${F4.q}/${F5.q}/${F5V.q}`);
for (const [nm, B] of [['값 5 = 값 4', F5], ['값 5v = 값 4', F5V]]) for (const [c, label] of SC) ok(sameS(F4, B, c), `② ${nm} — ${label}`, sameS(F4, B, c) ? '' : firstDiff(F4, B, c));
const e4 = F4.out.ex, e5 = F5.out.ex, e5v = F5V.out.ex;
ok(e4.clear > 0 && e4.clear < 199 && e5.clear === e4.clear && e5v.clear === e4.clear, 'ⓐ 모든 쌍 거리가 몸 하한(`SEP_BODY_PX`) 이상이 되는 틱이 같다(풀리는 빠르기)', `값 4 ${e4.clear} · 값 5 ${e5.clear} · 5v ${e5v.clear}`);
ok(e4.pushT > 30 && e5.pushT === e4.pushT && e5.qskipPre > 10, 'ⓑ 걷는 몸이 닿자 가만하던 몸이 밀린 틱이 같다(값 4 = 값 5) · 그 앞에 값 5 는 건너고 있었다', `밀린 틱 ${e4.pushT}/${e5.pushT} · 앞 건넘 ${e5.qskipPre}`);
const s4 = F4.st || {}, s5 = F5.st || {}, sv = F5V.st || {};
ok(e4.chainT > 0 && e5.chainT === e4.chainT, 'ⓖ 줄 따라 번진 밀림이 셋째 몸에 닿은 틱이 같다', `값 4 ${e4.chainT} · 값 5 ${e5.chainT}`);
ok(s5.qskip > 300 && s5.qeval > 300 && s5.qmv > 10, 'ⓔ 값 5 는 실제로 건넜다 — 건넘 · 셈 · 밀려 옮겨짐', `qskip ${s5.qskip} qeval ${s5.qeval} qmv ${s5.qmv}`);
ok(sv.zvbad === 0 && sv.qv > 300 && sv.qskip === sv.qv, 'ⓔ 값 5v — 건넌 몸마다 종전 합으로 다시 셈해 견줌 · 어긋남 0', `qv ${sv.qv} qskip ${sv.qskip} zvbad ${sv.zvbad}`);
ok(s4.qskip === 0 && s4.qeval === 0 && s4.qv === 0, 'ⓔ 값 4 는 아무것도 안 건넜다(셈 0)', `qskip ${s4.qskip} qeval ${s4.qeval}`);

// ── 미끼 ───────────────────────────────────────────────────────────────────────
console.log('\n★ 미끼 — 바꾼 자리 1곳 · 그 판정 줄이 빨강');
{ const b = bait(ZS, 'b.ch >= c5 - 1', 'b.ch >= c5'), zf = b.src && put('zone-bait1.js', b.src), R = zf && arm({ T1498_AWAKE: '5' }, zf), RV = zf && arm({ T1498_AWAKE: '5v' }, zf);
  const red = R && !R.err ? SC.filter(([c]) => !sameS(F4, R, c)).map(([c]) => c).join('') : '';
  ok(b.n === 1 && R && !R.err && !RV.err && red.length > 0 && RV.st.zvbad > 0, '미끼 ⓐ 사본에서 `b.ch >= c5 - 1` 을 `b.ch >= c5` 로 — 바꾼 자리 1곳 · 값 4 와 몸 자리가 갈려 빨강 · 5v 가 어긋남을 센다', (R && R.err) || ('갈린 대본 ' + red + ' · zvbad ' + (RV && RV.st && RV.st.zvbad))); }
{ const b = bait(ZS, '{ B.ch = c5; AW.st.qmv++; }', '{ AW.st.qmv++; }'), zf = b.src && put('zone-bait2.js', b.src), R = zf && arm({ T1498_AWAKE: '5' }, zf), RV = zf && arm({ T1498_AWAKE: '5v' }, zf);
  const red = R && !R.err ? SC.filter(([c]) => !sameS(F4, R, c)).map(([c]) => c).join('') : '';
  ok(b.n === 1 && R && !R.err && !RV.err && red.length > 0 && RV.st.zvbad > 0, '미끼 ⓑ 사본에서 밀려 옮겨진 몸의 버킷 도장(`B.ch = c5;`)을 뗌 — 바꾼 자리 1곳 · 값 4 와 몸 자리가 갈려 빨강 · 5v 가 어긋남을 센다', (R && R.err) || ('갈린 대본 ' + red + ' · zvbad ' + (RV && RV.st && RV.st.zvbad))); }

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
