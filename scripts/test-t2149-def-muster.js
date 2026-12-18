#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2149-def-muster.js — T2149: "막는 마을에서 누가 나서나" 두 갈래 손잡이(끔 기본) ==========================================
//
// ★왜(T2143 · T1840): 선포 식(`_warNpcMobPlan`)은 방어 응전을 "전사 + 사냥꾼 + 남은 사람 넷 중 하나"로 읽는데 실제 방어 소집
//   (`conscript(…, {defense:true})` → 서버 `_warEnsureDefense`)은 마을 사람 N − 1 을 부른다 — 둘째 해 64전 0승. 재민 판정(④-넷) 앞 계측으로 두 갈래를 끔 기본 손잡이로 세운다.
//   가 `T2149_DECL_READS_ALL=1` = 치는 쪽(선포 식 · 작전 승산 `_opDefEff`)이 실제 방어 소집 머릿수(`_warDefForce` · 포로 뺀 명부)를 읽는다.
//   나 `T2149_DEF_AS_READ=1`  = 막는 쪽 방어 소집이 선포 식이 읽는 응전 수만 부른다(우선순위 그대로 — 전사 · 사냥꾼 먼저).
// 판(아이 프로세스 · 손잡이는 모듈 적재 때 읽음 · 인공 마을 40명 = 전사 2 · 사냥꾼 3 · 농 15 · 어 10 · 나무 10 · 무기 10):
//   ⓐ 둘 다 끔(미설정) = 종전 식 글자 그대로(읽은 응전 = min(N−1, 2 + 3 + round((N−2)×0.25)) · 방어 소집 = N − 1) · '0' = 미설정과 바이트 같음
//   ⓑ 가 켬: 읽은 응전 = 실제 방어 소집 수(포로 없음 · 포로 셋) · 선포 승산이 끔보다 낮다 · 방어 소집은 끔과 같다
//   ⓒ 나 켬: 방어 소집 수 = 선포 식이 읽는 수 · 그 안에 전사 · 사냥꾼 다 · 선포 승산은 끔과 같다
// 실행: node scripts/test-t2149-def-muster.js   (1초 안팎)
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ROOT = path.join(__dirname, '..');
const CHILD = `
const W = require(${JSON.stringify(path.join(ROOT, 'sim/war-core.js'))});
const jobs = []; for (let i = 0; i < 40; i++) jobs.push(i < 2 ? 'warrior' : i < 5 ? 'hunter' : i < 20 ? 'farmer' : i < 30 ? 'fisher' : 'lumberjack');
const mk = (nm, cap) => ({ name: nm, econ: { npcs: jobs.map((j, i) => ({ id: i, currentJob: j, captive: i >= 40 - cap ? true : undefined, skills: {} })), counts: { warrior: 2, hunter: 3 }, storage: { weapon: 10, armor: 2, food: 5000 }, lastStats: {} } });
const V = mk('V', 0), U = mk('U', 0), Uc = mk('Uc', 3);
const K = W.createWar({ world: { _warSeq: 1 }, villages: [V, U], log: null, rng: () => 0.5 });
const d = W.conscript(U, 'full', { defense: true }), dc = W.conscript(Uc, 'full', { defense: true });
const p = K._warNpcMobPlan(V, U, 'territory', 50, 400);
const jobsOf = (r) => (r.veteranRoster || []).map((x) => x.npc.currentJob);
process.stdout.write(JSON.stringify({ read: W._warDefSeen(U.econ), readCap: W._warDefSeen(Uc.econ), muster: d.force, musterCap: dc.force, comp: d.composition,
  wh: jobsOf(d).filter((j) => j === 'warrior' || j === 'hunter').length, pWin: p.pWin, force: p.forceCount }));`;
const run = (env) => { const E = Object.assign({}, process.env); for (const k of Object.keys(E)) if (/^T2149_/.test(k)) delete E[k]; return JSON.parse(execFileSync(process.execPath, ['-e', CHILD], { env: Object.assign(E, env), encoding: 'utf8' })); };
const OLD = Math.min(39, 2 + 3 + Math.round((40 - 2) * 0.25));   // 종전 :748 식 글자 그대로(N 40 · 전사 2 · 사냥꾼 3)
// ★[T2288] 가(`T2149_DECL_READS_ALL`)는 켬 기본 — 끔 팔 = '0' · 미설정 = 가 켬
const off = run({ T2149_DECL_READS_ALL: '0' }), off0 = run({ T2149_DECL_READS_ALL: '0', T2149_DEF_AS_READ: '0' }), ga = run({}), ga1 = run({ T2149_DECL_READS_ALL: '1' }), na = run({ T2149_DECL_READS_ALL: '0', T2149_DEF_AS_READ: '1' });
console.log('\nⓐ 둘 다 끔 = 종전');
ok(off.read === OLD && off.readCap === OLD && off.muster === 39 && off.musterCap === 37, 'ⓐ 끔: 읽은 응전 = 종전 식 · 방어 소집 = N − 1(포로 셋이면 명부 37)', `읽음 ${off.read}(식 ${OLD}) · 소집 ${off.muster} · 포로 셋 ${off.musterCap}`);
ok(JSON.stringify(off) === JSON.stringify(off0), "ⓐ 나 '0' = 나 미설정 바이트 같음", `${JSON.stringify(off).length}자`);
ok(JSON.stringify(ga) === JSON.stringify(ga1), "ⓐ' [T2288] 가 미설정 = 가 '1' 바이트 같음(켬 기본)", `${JSON.stringify(ga).length}자`);
console.log('\nⓑ 가 켬 — 치는 쪽이 실제 방어 수를 읽음');
ok(ga.read === ga.muster && ga.readCap === ga.musterCap, 'ⓑ 가: 읽은 응전 = 실제 방어 소집 수(포로 없음 · 포로 셋)', `${ga.read} = ${ga.muster} · ${ga.readCap} = ${ga.musterCap}`);
ok(ga.pWin < off.pWin && JSON.stringify(ga.comp) === JSON.stringify(off.comp), 'ⓑ 가: 선포 승산이 끔보다 낮고 방어 소집은 끔과 같다', `승산 ${off.pWin.toFixed(3)} → ${ga.pWin.toFixed(3)}`);
ok(off0.read !== off0.muster, '[미끼] 가 손잡이를 "0"으로 바꾼 자리 — 읽은 응전 ≠ 소집 수(ⓑ 의 같음은 손잡이에서 온다 · 이 마을에 어긋남이 실제로 있다)', `${off0.read} ≠ ${off0.muster}`);
ok(ga.readCap === 37 && ga.readCap !== 39, '[미끼] 포로 셋을 넣은 바꾼 자리 — 가 켬 읽음이 N − 1(39) 글자가 아니라 소집이 뽑는 명부(37)를 따른다', `${ga.readCap}`);
console.log('\nⓒ 나 켬 — 막는 쪽이 읽은 수만 나섬');
ok(na.muster === OLD && na.musterCap === OLD && na.wh === 5, 'ⓒ 나: 방어 소집 = 선포 식이 읽는 수 · 그 안에 전사 2 · 사냥꾼 3 다', `소집 ${na.muster} · 포로 셋 ${na.musterCap} · 전사+사냥꾼 ${na.wh}`);
ok(na.pWin === off.pWin && na.read === off.read, 'ⓒ 나: 선포 승산 · 읽은 응전은 끔과 같다', `${na.pWin.toFixed(3)}`);
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
