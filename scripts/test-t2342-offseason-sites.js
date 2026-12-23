#!/usr/bin/env node
// @regress
// @bait 3
// (CI 자리: 분류표 `ci-class.json` 긴 판(다 · 60초 넘음) — CI 잡 `long` 이 제품을 만진 가지에서만 돈다)
// === scripts/test-t2342-offseason-sites.js — 켠 열매 철: 마을 몸이 갈 칸을 고르는 목록도 따는 문과 한 술어(철 밖 덤불을 갈 곳으로 안 고름) (T2342) ====
// ★왜 [지시 T2342 · T2334 4절] 갈 칸 목록은 철을 안 보고 따는 문(`_t2222Pickable`)만 철 밖 덤불을 걸러, 마을 몸이 빈 덤불 앞에서 하루 내내 빈손으로 당겼다(가을 30날 86,088번 ↔ 끔 0번).
// 가. 서버(존 아이 · 새 세계 · 마을 영토의 실제 개체 · 날은 econ 날만 갈아 끼움):
//   ① 켬 · 철 밖(3월) — 곁일 채집 현장 목록에 딸 것 없는 칸 0 · 덤불만 선 칸이 영토에 실제로 많다(자명 통과 아님)
//   ② 켬 · 철 밖 — 현장을 도는 몸(`_t2154Step`)이 따는 문을 불러 빈손인 수 0 · 딸 것이 있으면 딴다
//   ③ 켬 · 철 안(6월) — 덤불 칸이 다 현장이다(종전) · 덤불을 딴다
//   ④ 끔(`T2261_BERRY_SEASON=0`) · 3월 — 현장 = 서 있는 군락 칸 전부(종전)
//   ⑤ 빠른 훑기(T2285) = 종전 훑기(`T2285_SITES_FAST=verify` 어긋남 0) — 철이 두 길에서 같이 걸린다
// 나. 행위 층 훑기(`_t347Scan` · 꾸민 칸):
//   ⑥ 서 있는 수 N · 종 판 · 게이트(`_t347Cells`)는 서 있는 것 그대로 · 갈 칸 목록만 딸 것이 있는 칸 · 철이 안 가르면 종전 답
// 미끼: ㉠ 현장 훑기의 종 표를 거르지 않음 → ① 빨강 · ㉡ 칸 물음을 거르지 않음 → ⑤ 빨강(두 길이 갈림) · ㉢ 행위 층 목록을 안 바꿈 → ⑥ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const VFILE = path.join(ROOT, 'server', 'villages.js');
const BAITS = {
  b1: [ZFILE, '  return cut ? go : types;', '  return types;'],
  b2: [ZFILE, 'return _t2261On() && a.length ? _t2222Pickable(a) : a; }', 'return a; }'],
  b3: [VFILE, '      if (cut) go = g;', ''],
};
function plantBait(arm) {
  const b = BAITS[arm]; if (!b) return;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === b[0]) { if (LB.count(content, b[1]) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + b[1].slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(b[1]).join(b[2]); }
    return _c.call(this, content, filename);
  };
}

function childZone(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2342'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39996)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0',
    T2261_BERRY_SEASON: arm === 'off' ? '0' : '1', T2285_SITES_FAST: 'verify' });
  plantBait(arm);
  const out = {};
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  try {
    const SV0 = require(VFILE), P = { n: 0, nul: 0, berry: 0 }, init0 = SV0.init;
    SV0.init = function (deps) { const f = deps.t347PickAt; deps.t347PickAt = function () { const r = f.apply(this, arguments); P.n++; if (!r) P.nul++; else if (r.berry > 0) P.berry++; return r; }; return init0.apply(this, arguments); };
    const Zone = require(ZFILE); console.log = _l;
    const H = Zone.__testBind(), SV = H.SimVillages, EV = require(path.join(ROOT, 'server', 'events.js'));
    const vils = SV.__t1551.st().villages.filter((v) => v._terrSet && v._terrSet.size).slice(0, 16);   // 마을 열여섯 — 덤불만 선 칸 쉰 남짓(전제 줄이 센다)
    let day = 0; SV.econDay = () => day;
    const month = (d) => EV.calendarOf(d).month;
    const jun = (() => { for (let d = 0; d < 400; d++) if (month(d) === 6) return d + 5; return -1; })();
    const look = (d) => {   // 그날 영토 칸마다 선 것(철 무관 정본 색인) ↔ 곁일 현장 목록
      day = d; const r = { month: month(d), vils: vils.length, stand: 0, bush: 0, bushOnly: 0, sites: 0, siteBushOnly: 0, siteBush: 0, siteNone: 0 };
      for (const v of vils) {
        const S = new Set(SV._t2154Probe.sites(v, 'forager', d).map((c) => c.cx + ',' + c.cy)); r.sites += S.size;
        for (const k of v._terrSet) {
          const i = k.indexOf(','), a = H._t347GrovesAtCell(+k.slice(0, i), +k.slice(i + 1)), on = S.has(k);
          if (!a.length) { if (on) r.siteNone++; continue; }
          const b = a.some((e) => e.type === 'berry_bush'), only = a.every((e) => e.type === 'berry_bush');
          r.stand++; if (b) { r.bush++; if (on) r.siteBush++; } if (only) { r.bushOnly++; if (on) r.siteBushOnly++; }
        }
      }
      return r;
    };
    const walk = (d) => {   // 마을마다 몸 하나 — 고른 현장으로 옮겨 서서 스윙(곁일 몸 걸음 그 함수 · 닿음 집합이 아직이면 다시)
      day = d; P.n = P.nul = P.berry = 0; let bodies = 0;
      for (const v of vils.filter((v) => SV._t2154Probe.sites(v, 'forager', d).length).slice(0, 12)) {
        const s0 = SV._t2154Probe.sites(v, 'forager', d)[0]; bodies++;
        const npc = { pid: 't2342-' + v.name, x: s0.x, y: s0.y, npcHomeX: s0.x, npcHomeY: s0.y, inventory: {} };
        let now = 1e6; for (let k = 0; k < 40; k++) { SV._t2154Probe.step(v, npc, now, d, 'forager'); const s = npc._t2154 && npc._t2154.site; if (s) { npc.x = s.x; npc.y = s.y; } now += 20000; }
      }
      return Object.assign({ bodies }, P);
    };
    out.mar = look(3); out.marWalk = walk(3); out.jun = look(jun); out.junWalk = walk(jun);
    const q = SV.__t2285(); out.ver = { cmp: q.cmp, diff: q.diff, ex: q.ex };
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
function childScan(arm) {   // 꾸민 칸 — 덤불만 둘 · 풀 하나 · 덤불 + 풀 하나(서 있는 개체 5 · 칸 4)
  process.env.T347_FORAGE_ACT = '1'; process.env.T490_FORAGE_REACH = '0';
  plantBait(arm);
  const V = require(VFILE), E = require(path.join(ROOT, 'sim', 'economy-sim.js')), P = V.__labProbe._t475Probe;
  const B = { type: 'berry_bush' }, H = { type: 'herb' }, now = { '12,10': [B], '8,10': [B], '13,10': [H], '10,12': [B, H] };
  const stand = (x, y) => now[x + ',' + y] || [];
  const loot = (r) => (r && r.type === 'berry_bush' ? { berry: 2, fiber: 1, twig: 1 } : { herb: 2 });
  const one = (season, noStand) => {
    const D = { moveSpeed: 64, t347LootOf: loot, t347GrovesAtCell: (x, y, raw) => (raw || !season ? stand(x, y) : stand(x, y).filter((r) => r.type !== 'berry_bush')) };
    if (!noStand) D.t347StandAtCell = stand;
    P.setDeps(D);
    const vil = { ccx: 10, ccy: 10, econ: E.createVillage({ initialPop: 6, name: 's' }) }, l = P.scan(vil, 1);
    return { go: l.map((c) => c.cx + ',' + c.cy + ':' + c.n).sort().join(' '), N: vil._t347Groves.N, K: vil._t347Groves.K, kinds: vil._t347Kinds.join('|'), gate: vil.econ._t347Cells };
  };
  const out = { cut: one(true), all: one(false), old: one(false, true) };
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { (process.argv[3] === 'zone' ? childZone : childScan)(process.argv[4]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(kind, arm) {   // 아이 여섯이 서로 안 기댄다 — 나란히
  return new Promise((res) => {
    const c = spawn(process.execPath, ['--experimental-sqlite', __filename, '--child', kind, arm], { cwd: ROOT, timeout: 600000 }); let o = '', e = '';
    c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
    c.on('close', (rc) => { const line = o.split('\n').filter((l) => l.startsWith('@@')).pop(); try { res(JSON.parse(line.slice(2))); } catch (x) { res({ err: `rc=${rc} ${e.slice(-300)}` }); } });
  });
}
const J = JSON.stringify;
console.log('\n=== 켠 열매 철 — 갈 칸 고르기 = 따는 문과 한 술어 (T2342) ===');
(async () => {
const [ON, OFF, B1, B2, S, S3] = await Promise.all([['zone', 'on'], ['zone', 'off'], ['zone', 'b1'], ['zone', 'b2'], ['scan', 'on'], ['scan', 'b3']].map((a) => run(a[0], a[1])));
ok([ON, OFF, B1, B2].every((o) => !o.err), '[전제] 존 아이 넷이 다 돌았다', [ON, OFF, B1, B2].map((o) => o.err || '').filter(Boolean).join(' | '));
const Z = (o, k) => o[k] || {};
ok(Z(ON, 'mar').month === 3 && Z(ON, 'jun').month === 6 && Z(ON, 'mar').bushOnly >= 30, '[전제] 날 둘(3월 · 6월) · 영토에 덤불만 선 칸이 많다', J(Z(ON, 'mar')));
const t1 = (o) => Z(o, 'mar').sites > 0 && Z(o, 'mar').siteBushOnly === 0 && Z(o, 'mar').siteNone === 0;
ok(t1(ON), '① 켬 · 철 밖 — 현장 목록에 덤불만 선 칸 0', J(Z(ON, 'mar')));
const t2 = (o) => Z(o, 'marWalk').bodies > 0 && Z(o, 'marWalk').n > 0 && Z(o, 'marWalk').nul === 0;
ok(t2(ON) && Z(ON, 'marWalk').berry === 0, '② 켬 · 철 밖 — 현장을 도는 몸이 빈손으로 당긴 수 0(딸 것은 딴다 · 열매 0)', J(ON.marWalk));
ok(Z(ON, 'jun').bush >= 30 && Z(ON, 'jun').siteBush === Z(ON, 'jun').bush && Z(ON, 'junWalk').berry > 0, '③ 켬 · 철 안 — 덤불 칸이 다 현장 · 덤불을 딴다', J([ON.jun, ON.junWalk]));
ok(Z(OFF, 'mar').stand >= 60 && Z(OFF, 'mar').sites === Z(OFF, 'mar').stand && Z(OFF, 'mar').siteBush === Z(OFF, 'mar').bush, '④ 끔 · 3월 — 현장 = 서 있는 군락 칸 전부(종전)', J(OFF.mar));
ok([ON, OFF].every((o) => Z(o, 'ver').cmp > 0 && Z(o, 'ver').diff === 0), '⑤ 빠른 훑기 = 종전 훑기(어긋남 0 · 켬 · 끔)', J([ON.ver, OFF.ver]));
const t6 = (o) => !o.err && o.cut.go === '10,12:1 13,10:1' && o.cut.N === 5 && o.cut.gate === 4 && o.cut.kinds === 'berry_bush|herb' && o.cut.K === o.all.K;
ok(t6(S), '⑥ 행위 층 훑기 — 갈 칸은 딸 것이 있는 두 칸 · N 5 · 종 판 · 게이트 4칸은 서 있는 것 그대로', J(S.cut || S.err));
ok(!S.err && J(S.all) === J(S.old) && S.all.gate === 4 && S.all.go.split(' ').length === 4, '⑥ 철이 안 가르면 종전 답(존 문이 없을 때와 같음)', J(S.all));
console.log('\n미끼');
const at = (b) => LB.count(fs.readFileSync(BAITS[b][0], 'utf8'), BAITS[b][1]);
ok(at('b1') === 1 && !B1.err && !t1(B1), '미끼 ㉠ 현장 훑기의 종 표를 거르지 않음 → ① 빨강 — 바꾼 자리 1곳', `${at('b1')} · ${J(B1.mar)}`);
ok(at('b2') === 1 && !B2.err && Z(B2, 'ver').diff > 0, '미끼 ㉡ 칸 물음을 거르지 않음 → ⑤ 빨강(두 길이 갈림) — 바꾼 자리 1곳', `${at('b2')} · ${J(B2.ver).slice(0, 160)}`);
ok(at('b3') === 1 && !S3.err && !t6(S3), '미끼 ㉢ 행위 층 목록을 안 바꿈 → ⑥ 빨강 — 바꾼 자리 1곳', `${at('b3')} · ${J(S3.cut)}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
})();
