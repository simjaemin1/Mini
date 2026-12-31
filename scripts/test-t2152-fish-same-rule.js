#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2152-fish-same-rule.js — 플레이어 입질 간격 = 마을 어부 하루 몫의 식(T2152 · 손잡이 `T2152_FISH_SAME_RULE=1` 켬 · 끔 기본) · 정본 글자 · 존 0 · 미끼 둘 =====
//
// ★왜 [T2152 봇] 플레이어 낚시는 손맛 대본(`Fishing.plan` · 기준 6초 ÷ 빈도 × 재고)으로 기다려, 게임 하루(24분)에 어부 NPC 한 사람 하루 몫의
//   수십 배를 낚았다. 켬 = 같은 어장 칸(`stockRatioAt` · 플레이어가 실제로 빼는 칸)의 재고 비율 × 어부 식(JOBS.fisher.base × land.water × 연장)으로
//   하루 몫을 세고, 이 물고기 한 마리의 econ 단위 ÷ 하루 몫 × 하루 길이를 평균 기다림으로 쓴다(재고가 줄면 그만큼 뜸해진다).
//   ① [끔] 손잡이는 '1' 만 켬(미설정 · '' · '0' · 'true' = 끔) · `_t2152Wait` 를 부르는 줄은 둘(`if (T2152_FISH_SAME_RULE)` 안 · T2464 의 `T2464_FISH_MIX ?` 뒤)뿐 = 둘 다 끔은 종전 바이트
//   ② [켬] 한 자리에서 계속 낚으면 하루에 낚는 econ 단위 ≈ 어부 한 사람 하루 몫(±6 %) · 재고 1 일 때
//   ③ [켬 · 뜸해짐] 재고 0.25 → 평균 기다림 4 배 · 재고 0 → 바닥 0.05 = 20 배(무한 대기 아님)
//   ④ [켬 · 비켜 감] 물이 마을 땅이 아니면(마을 없음 · econ 없음) null = 종전 대본 그대로
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리): defon(손잡이 줄 `=== '1'` → `!== '0'` = 켬 기본 → ① 빨강) · nostock(재고 곱 → 1 → ③ 빨강)
// 실행: node scripts/test-t2152-fish-same-rule.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
const ZSRC = fs.readFileSync(path.resolve(ROOT, 'server/' + 'zone' + '.js')   /* 읽기만(존 안 띄움) */, 'utf8');
const MUT_SWAP = {
  defon: ["process.env.T2152_FISH_SAME_RULE === '1'", "process.env.T2152_FISH_SAME_RULE !== '0'"],
  nostock: ['unitsDay = full * Math.max(0.05, Math.min(1, stock01))', 'unitsDay = full * 1'],   // ★[T2482] 하루 몫을 `full` 한 수로 묶음
};

function srcOf(mut) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
  if (!mut) return ZSRC;
  const [needle, rep] = MUT_SWAP[mut];
  if (ZSRC.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + mut);
  return ZSRC.split(needle).join(rep);
}
function flagLine(src) { const m = src.match(/^const T2152_FISH_SAME_RULE = (.*);$/m); return m && m[1]; }
function flagOf(src, val) {
  const expr = flagLine(src); if (!expr) return null;
  const env = {}; if (val !== undefined) env.T2152_FISH_SAME_RULE = val;
  return !!new Function('process', 'return ' + expr + ';')({ env });
}
function waitFn(src, vil) {
  const i = src.indexOf('function _t2152Wait('); if (i < 0) return null;
  const j = src.indexOf('\n}\n', i); const body = src.slice(i, j + 2);
  const Fishing = require(path.join(ROOT, 'server/fishing.js')), _SEED = require(path.join(ROOT, 'server/seed-rand.js'));
  const SimVillages = { waterVillageAt: () => vil };
  const req = (p) => require(path.join(ROOT, 'server', p));
  return new Function('SimVillages', 'Fishing', '_SEED', '_t2152Stat', 'require', body + '\nreturn _t2152Wait;')(SimVillages, Fishing, _SEED, { n: 0, ms: 0 }, req);
}
// 한 자리에서 n 번 던짐 — 하루(Fishing.DAY_MS)당 낚은 econ 단위 · 평균 기다림
function fishDay(src, stock01, n) {
  const Fishing = require(path.join(ROOT, 'server/fishing.js'));
  const vil = { name: '시험마을', econ: { land: { water: 1.47 }, _toolQ: 1.25 } };
  const W = waitFn(src, vil); let ms = 0, units = 0, r0 = null;
  for (let s = 1; s <= n; s++) { const r = W({ x: 0, y: 0 }, stock01, 1.0, { id: 'carp' }, s * 7919); if (!r) return null; r0 = r; ms += r.ms; units += r.u1; }
  return { perDay: units / (ms / Fishing.DAY_MS), meanMs: ms / n, unitsDay: r0.unitsDay, u1: r0.u1 };
}

let pass = 0, fail = 0;
const ok = (c, msg, ex) => { if (c) { pass++; console.log(`  ✓ ${msg}${ex != null ? '  ' + ex : ''}`); } else { fail++; console.log(`  ✗ ${msg}${ex != null ? '  ' + ex : ''}`); } };
const verdicts = (src) => {
  const offs = [undefined, '', '0', 'true', 'on'].map((v) => flagOf(src, v));
  const f1 = fishDay(src, 1, 4000), fq = fishDay(src, 0.25, 4000), f0 = fishDay(src, 0, 4000);
  return {
    off: offs.every((b) => b === false) && flagOf(src, '1') === true,
    day: !!f1 && Math.abs(f1.perDay / f1.unitsDay - 1) < 0.06,
    thin: !!(f1 && fq && f0) && Math.abs(fq.meanMs / f1.meanMs - 4) < 0.4 && Math.abs(f0.meanMs / f1.meanMs - 20) < 2,
    f1, fq, f0,
  };
};

console.log('[① 끔 — 손잡이 글자 · 부르는 줄]');
const A = verdicts(srcOf(''));
ok(A.off, "손잡이 = '1' 만 켬(미설정 · '' · '0' · 'true' · 'on' = 끔)", flagLine(ZSRC));
const calls = ZSRC.split('_t2152Wait(').length - 1;   // 정의 하나 + 부르는 줄 둘(이 손잡이 · T2464 섞음)
const mixLine = ZSRC.split('\n').find((l) => l.includes('_t2152Wait(tgt, stock01, pl.kg, _spc, _seed, true)'));
const callLine = ZSRC.split('\n').find((l) => l.includes('_t2152Wait(tgt, stock01, pl.kg'));
ok(calls === 3 && !!mixLine && /T2464_FISH_MIX \? _t2152Wait\(.*\) : null/.test(mixLine) && !!callLine && /^\s*if \(T2152_FISH_SAME_RULE\) \{/.test(callLine), '부르는 줄은 둘 · `if (T2152_FISH_SAME_RULE)` 안과 `T2464_FISH_MIX ?` 뒤(둘 다 끔이면 무동작)', `부름 ${calls - 1}`);
ok(!!callLine && /pl\.waitMs = _w52\.ms; pl\.biteAt = now \+ _w52\.ms;/.test(callLine) && /if \(_w52\)/.test(callLine), '켬도 바꾸는 것은 기다림 둘(waitMs · biteAt)뿐 · null 이면 종전 대본');

console.log('\n[② 켬 — 하루 낚는 양 = 어부 한 사람 하루 몫]');
ok(A.day, `재고 1 · 잉어 1 kg · 4,000 번 던짐 → 하루 ${A.f1 && A.f1.perDay.toFixed(3)} 단위 ↔ 어부 하루 ${A.f1 && A.f1.unitsDay.toFixed(3)} 단위`, A.f1 && `평균 기다림 ${(A.f1.meanMs / 1000).toFixed(1)} 초`);

console.log('\n[③ 켬 — 재고가 줄면 뜸해짐]');
ok(A.thin, `평균 기다림 재고 0.25 → ×${A.fq && (A.fq.meanMs / A.f1.meanMs).toFixed(2)} · 재고 0 → ×${A.f0 && (A.f0.meanMs / A.f1.meanMs).toFixed(2)}(바닥 0.05)`);

console.log('\n[④ 켬 — 마을 땅 밖 물]');
ok(waitFn(ZSRC, null)({ x: 0, y: 0 }, 1, 1, { id: 'carp' }, 1) === null && waitFn(ZSRC, { name: 'x', econ: null })({ x: 0, y: 0 }, 1, 1, { id: 'carp' }, 1) === null, '마을 없음 · econ 없음 → null(종전 대본)');

console.log('\n[미끼 — 빨강이어야 한다 · 바꾼 자리 하나씩]');
ok(A.off && A.day && A.thin, '본 판 판정 셋 다 참');
const M1 = verdicts(srcOf('defon'));
ok(!M1.off, '미끼 defon(손잡이 켬 기본) → ① 빨강 · 바꾼 자리 `server/zone` 손잡이 줄', JSON.stringify({ off: M1.off }));
const M2 = verdicts(srcOf('nostock'));
ok(!M2.thin, '미끼 nostock(재고 곱 → 1) → ③ 빨강 · 바꾼 자리 `server/zone` 하루 몫 줄', JSON.stringify({ thin: M2.thin }));
console.log(`\n=== T2152 낚시 같은 규칙: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
