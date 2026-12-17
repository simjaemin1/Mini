#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2060-have-short.js — 받을 양 축 견적이 "가진 것이 모자람"을 실행과 같은 말로 싣는다(T2060 · T2057 시안에서 뗌 · 손잡이 없음 · 값 무변) · 정본 모듈 · 자식 판 · 미끼 하나 =====
//
// ★왜 [T2057] 받을 양 축(곡식 n 개를 받겠다)에서 내야 할 낱개가 가진 것보다 많으면 실행은 "… 있어야 하는데 그만큼 없습니다"로 거절하는데
//   견적은 그 말을 안 실어 화면 단추가 열렸다(눌러야 거절 · test-t988 이 시안에서 잡음).
//   ① [상황] 가진 것 모자람 — 견적 `haveShort` = 실행 거절 글과 같은 꼴 · 실행은 거절
//   ② 가진 것 넉넉 — `haveShort` 칸 없음 · 실행 성공(받은 양 = 견적 받을 양 이상)
//   ③ 낼 양 축(want 없음) — 칸 없음(종전 글자)
//   ④ 화면 — 단추 여는 줄(`_canGo`)이 `haveShort` 를 본다 · 경고 줄이 그 글을 그린다
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리): gone(`quote` 의 haveShort 줄 조건을 거짓으로 → ①)
// 실행: node scripts/test-t2060-have-short.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2060_TB_MODE || '';
const MUT_SWAP = { gone: ['trade.js', 'if (want > 0 && _G && out.giveNeeded > _G.have) out.haveShort', 'if (false) out.haveShort'] };
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2060_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) { if (src.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + MUT); src = src.split(needle).join(rep); } return orig.call(this, src, fn); };
  }
  const V = require(path.join(ROOT, 'server/villages.js')), Ev = require(path.join(ROOT, 'server/events.js')), T = require(path.join(ROOT, 'server/trade.js')), K = require(path.join(ROOT, 'server/kcal.js'));
  // 값표 — 고기가 먹을 것의 두 배(날고기 한 개로 곡식 한두 개)라 곡식 400 을 받으려면 날고기가 수백 개 든다
  const P = { food: 1, meat: 2, wood: 0.5 };
  const econV2 = { computeShadowPrices: () => Object.assign({}, P), shadowPricesOf: (v, keys) => { const o = {}; for (const k of keys) if (P[k] !== undefined) o[k] = P[k]; return o; } };
  const D = Ev.buildDeliverable(V.playerVillageDepositMap()), L = { deliverable: D };
  const uo = (item, n) => { const b = K.econUnitsOf(item, n); return b > 0 ? b : n; };
  const vil = () => ({ name: '시험마을', econ: { storage: { food: 100000, meat: 50, wood: 1000 } } });
  const res = V.playerVillageDepositMap().meat_raw;
  const q = (want, n) => T.quote(L, econV2, vil(), 0, res, 'food', uo('meat_raw', 1), { want, inventory: { meat_raw: n }, unitsOf: uo });
  const ex = (want, n) => { const r = T.exchange({ ledger: L, econV2, vil: vil(), vid: 0, inventory: { meat_raw: n }, giveRes: res, takeRes: 'food', want, unitsOf: uo, deposit: V.playerVillageDeposit }); return { ok: !!r.ok, take: r.take, err: r.err || '' }; };
  const out = {};
  { const a = q(400, 2); out.short = { hs: a.haveShort || null, need: a.giveNeeded, ex: ex(400, 2) }; }
  { const a = q(5, 5000); out.plenty = { hs: a.haveShort || null, need: a.giveNeeded, take: a.takeAtNeeded, ex: ex(5, 5000) }; }
  { const a = T.quote(L, econV2, vil(), 0, res, 'food', uo('meat_raw', 2), { inventory: { meat_raw: 2 }, unitsOf: uo, giveCount: 2 }); out.giveAxis = { has: 'haveShort' in a }; }
  const cl = fs.readFileSync(path.join(ROOT, 'public/client/50-i-panel.js'), 'utf8');
  out.client = { canGo: /const _canGo = [^\n]*!trQuote\.haveShort/.test(cl), warn: /if \(trQuote\.haveShort\) h \+= `<div class="tr-warn">\$\{trQuote\.haveShort\}<\/div>`/.test(cl) };
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, msg, ex) => { if (c) { pass++; console.log(`  ✓ ${msg}${ex != null ? '  ' + ex : ''}`); } else { fail++; console.log(`  ✗ ${msg}${ex != null ? '  ' + ex : ''}`); } };
  const run = (env) => {
    const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2060_TB_MODE: '1' }, env), encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
    if (!line) { console.log(String(r.stderr || '').slice(-1500)); return null; }
    return JSON.parse(line.slice(2));
  };
  const verdict = (A) => !!A && /있어야 하는데 그만큼 없습니다\.$/.test(A.short.hs || '') && !A.short.ex.ok;
  console.log('[① ~ ④ 정본]');
  const A = run({});
  ok(A && /^곡식 400개를 받으려면 .+ \d+개가 있어야 하는데 그만큼 없습니다\.$/.test(A.short.hs || '') && A.short.need > 2, '★① 가진 것 모자람 — 견적이 실행과 같은 꼴의 말', A && A.short.hs);
  ok(A && !A.short.ex.ok && /있어야 하는데 그만큼 없습니다\.$/.test(A.short.ex.err), '① 실행은 거절(같은 말)', A && A.short.ex.err);
  ok(A && A.plenty.hs == null && A.plenty.need > 0, '② 가진 것 넉넉 — 칸 없음', A && JSON.stringify(A.plenty));
  ok(A && A.plenty.ex.ok && A.plenty.ex.take >= 5, '② 실행 성공 · 받을 양에 닿음', A && JSON.stringify(A.plenty.ex));
  ok(A && !A.giveAxis.has, '③ 낼 양 축 — 칸 없음(종전 글자)', A && JSON.stringify(A.giveAxis));
  ok(A && A.client.canGo && A.client.warn, '④ 화면 — 단추 여는 줄이 haveShort 를 보고 · 경고 줄이 그 글을 그린다', A && JSON.stringify(A.client));

  console.log('\n[미끼 — 빨강이어야 한다 · 바꾼 자리 하나]');
  ok(verdict(A), '본 판 판정 참');
  const M = run({ T2060_MUTANT: 'gone' });
  ok(M && !verdict(M), '미끼 gone(견적 haveShort 줄 조건 거짓) → ① 빨강 · 바꾼 자리 `trade.quote`', M && M.short.hs);
  console.log(`\n=== T2060 받을 양 축 가진 것 모자람: ${pass} 통과 / ${fail} 실패 ===`);
  process.exit(fail ? 1 : 0);
}
