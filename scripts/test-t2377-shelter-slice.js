#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2377-shelter-slice.js — 새 세계 첫날 쉼터 백필을 마을 하나씩 나눠 세워도 답이 같은가 (T2377 · 2026-12-25) ===
//
// ★왜: 새 세계의 첫 백필은 마을 50곳 남짓의 쉼터를 한 조각에 세워 그 틱이 0.2 ~ 0.9초 섰다(T2376). 이제 마을 하나 = 한 걸음이고 하루 마감의
//   드레인이 `'retry'` 로 이어 간다(T85 계약). 나눈 것은 *언제*뿐이어야 한다 — 자리 · 차례 · 그날 안에 다 섬.
// 재는 것 — 진짜 존(자식 프로세스 · 새 세계 · 마을 열둘) · 하루 마감이 얹는 **그 줄 글자 그대로**(villages.js 두 자리)를 드레인 꼴로 돌린다
//   ① 켬 = 끔(`T2377_SHELTER_SLICE=0`) — 선 차례 · 자리 · DB 행(id 차례)이 같다
//   ② 켬은 나뉜다 — 한 걸음에 쉼터 하나까지 · 끔은 한 걸음에 다
//   ③ 그날 안에 다 선다 — 남은 마을 0 · 다음 날 다시 불러도 할 일 0 · 뒤 단계(저장)를 앞지르지 않는다
//   미끼 ㉠ 마감 줄이 `'retry'` 를 안 돌려주면(두 줄 다) 쉼터가 덜 선다 ㉡ 걸음마다 안 쉬면(`yield` 하나) ② 가 깨진다
// 실행: node scripts/test-t2377-shelter-slice.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), os = require('os');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), ARM = process.env.T2377_ARM || '';
const YIELD = /^ {6}yield; .*\[T2377\].*$/gm, RET = 'return state.deps.dayShelter(';
const jobLines = () => fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8').split('\n').filter((l) => /^\s*if \(state\.deps\.dayShelter\) add\(/.test(l));

if (ARM) {   // ── 자식: 새 세계 하나 · 첫 백필 날의 마감 조각만 드레인 꼴로 ──
  let cut = -1;
  if (ARM === 'noyield') {
    const M = require('module'), c0 = M.prototype._compile;
    M.prototype._compile = function (s, f) { if (/server[\\/]zone\.js$/.test(f)) { cut = (s.match(YIELD) || []).length; s = s.replace(YIELD, ''); } return c0.call(this, s, f); };
  }
  const mute = () => {}; const _l = console.log; console.log = console.warn = console.error = mute;
  const H = require(path.join(ROOT, 'server', 'zone.js')).__testBind();
  const V = H.SimVillages, vids = V.clientVillages().map((v) => v.id), had = new Set(), order = [], steps = [];
  const look = () => { let n = 0; for (const id of vids) if (!had.has(id) && V.hasShelter(id)) { had.add(id); n++; const s = V.shelterOf(id); order.push([id, s.cx, s.cy]); } return n; };
  look(); const before = had.size;
  let lines = jobLines(), cutRet = 0;
  if (ARM === 'noretry') lines = lines.map((l) => { cutRet += l.split(RET).length - 1; return l.replace(RET, 'state.deps.dayShelter('); });
  const day = 1000;   // 첫 백필 날 뒤(백필 날 셈은 `test-t969-shelter-day` 몫)
  const close = (d) => {
    const J = [], seq = []; const state = { deps: { dayShelter: H._t969ShelterDay }, world: { day: d }, zoneId: 'hanbando' };
    new Function('state', 'add', lines[0])(state, (n, f) => J.push({ n, f }));
    J.push({ n: 'save', f: () => {} });
    let guard = 0;
    while (J.length && guard++ < 5000) { const j = J.shift(), rv = j.f(); if (rv === 'retry') J.unshift(j); if (j.n !== 'save') steps.push(look()); seq.push(j.n); }
    return seq;
  };
  const seq = close(day), n1 = steps.length, made1 = order.length; close(day + 1);
  const { DatabaseSync } = require('node:sqlite'); const d = new DatabaseSync(process.env.DB_PATH, { readOnly: true });
  const rows = d.prepare("SELECT village_id, cx, cy FROM village_buildings WHERE type='shelter' ORDER BY rowid").all().map((r) => [r.village_id, r.cx, r.cy]); d.close();
  fs.writeFileSync(process.env.T2377_OUT, JSON.stringify({ vils: vids.length, before, order, rows, steps: steps.slice(0, n1), later: steps.slice(n1), made1, saveLast: seq.indexOf('save') === seq.length - 1, cut, cutRet, nLines: lines.length, sameLines: new Set(lines.map((l) => l.trim())).size === 1 }));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't2377-')), LP = require('./lib-port');
function arm(name, i, env) {
  return new Promise((done) => {
    const out = path.join(TMP, name + '.json');
    const E = Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(LP.port(37960 + i)), DB_PATH: path.join(TMP, name + '.db'), ENABLE_VILLAGES: '1', VILLAGE_MAX: '12',
      ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', CLAIM_ABSENCE: '0', NEWCOMER_ENABLE: '0', T2377_ARM: name, T2377_OUT: out }, env);
    if (!env.T2377_SHELTER_SLICE) delete E.T2377_SHELTER_SLICE;
    delete E.SHELTER_BACKFILL; delete E.T969_SHELTER_DAY;
    const p = spawn(process.execPath, [__filename], { cwd: ROOT, env: E, stdio: ['ignore', 'ignore', 'pipe'] }); let err = '';
    p.stderr.on('data', (b) => { err = (err + b).slice(-600); });
    p.on('exit', (rc) => { let j = null; try { j = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) {} if (!j) console.log(`  · ${name} 판이 답을 못 냄(rc ${rc}) ${err}`); done(j); });
  });
}
(async () => {
  console.log('\n=== 쉼터 백필을 마을 하나씩 — 답은 그대로 (T2377) ===');
  const [on, off, nr, ny] = await Promise.all([arm('on', 0, {}), arm('off', 1, { T2377_SHELTER_SLICE: '0' }), arm('noretry', 2, {}), arm('noyield', 3, {})]);
  fs.rmSync(TMP, { recursive: true, force: true });
  ok(!!(on && off && nr && ny), '⓪ 네 판이 다 섰다');
  if (on && off && nr && ny) {
    const J = JSON.stringify, max = (a) => Math.max(0, ...a);
    ok(on.vils >= 10 && on.before === 0 && off.made1 >= 10, '⓪ 새 세계(쉼터 0)에서 열 곳 넘게 세웠다', `마을 ${on.vils} · 끔 ${off.made1}채`);
    ok(on.nLines === 2 && on.sameLines, '⓪ 하루 마감의 두 자리가 같은 글자다');
    ok(J(on.order.slice().sort()) === J(off.order.slice().sort()) && J(on.rows) === J(off.rows) && on.rows.length === off.made1, '★① 켬 = 끔 — 자리 · DB 행 차례가 같다', `${on.rows.length}행`);
    ok(J(on.order) === J(on.rows), '★① 켬 — 선 차례가 행 차례 그대로다');
    ok(max(on.steps) === 1 && on.steps.length > on.made1, '★② 켬 — 한 걸음에 쉼터 하나까지', `걸음 ${on.steps.length}`);
    ok(off.steps.length === 1 && off.steps[0] === off.made1, '② 끔 — 종전처럼 한 걸음에 다', `${off.steps[0]}채`);
    ok(on.made1 === off.made1 && on.later.every((n) => n === 0) && on.saveLast, '★③ 그날 안에 다 서고(다음 날 할 일 0) 저장은 그 뒤다');
    ok(nr.cutRet === 2 && nr.made1 < on.made1, "[미끼 ㉠] 마감 줄이 'retry' 를 버리면 그날 덜 선다(③ 빨강)", `바꾼 자리 ${nr.cutRet}(두 줄) · ${nr.made1}/${on.made1}채`);
    ok(ny.cut === 1 && max(ny.steps) > 1, '[미끼 ㉡] 걸음마다 안 쉬면 한 걸음에 여럿 선다(② 빨강)', `바꾼 자리 ${ny.cut} · 한 걸음 ${max(ny.steps)}채`);
  }
  console.log(`\n=== PASS ${pass} / FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
