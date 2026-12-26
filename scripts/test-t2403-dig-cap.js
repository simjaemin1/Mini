#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 4
// === scripts/test-t2403-dig-cap.js — T2403: 같은 짐에 짐 줄 · 캐는 문 · 「지금 할 일」 칸이 같은 답(한도도 한 수 · 지게를 셈) ==========
// ★왜: 짐 줄은 25 kg(지게를 지면 45)인데 캐는 문은 28 에서 다음 덩이를 미리 빼 24.5 에서 막았다 — 25.2 kg 에 "가득 찼습니다(25.2/28kg)", 지게를 져도 그대로(보고/T2401 4절).
//   ① 진짜 존 · 진짜 `mineOreCell` — 맨몸 24.2 · 25.2 · 27.2 · 지게 27.2 · 44 · 46 에서: 짐 줄이 넘음 ⇔ 문이 막음 ⇔ 칸이 짐을 덜라 함 · 막는 글의 두 수 = 짐 줄의 두 수
//   ② 칸 — 광맥 답을 들은 뒤에 지게를 지거나 벗어도(답은 칸을 옮겨야 다시 온다) 짐 줄의 한도로 말함
//   ③ 끔(`T2403_DIG_CAP=0`) = 종전 문(24.5 에서 막음 · 지게 안 셈 · "/28kg") — 칸 답도 24.5
//   ④ 마을 광부 셈은 그대로 28 = 여덟 덩이(`MINE_HAUL`)
// 실행: node scripts/test-t2403-dig-cap.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const swap = (s, a, b) => { const n = s.split(a).length - 1; return { n, src: n === 1 ? s.replace(a, () => b) : s }; };
//   곡괭이 1.2 · 지게 3 · 잔가지 0.4 · 원석 1(kg 단위) — 이름의 수 = 짐 줄의 수
const CASES = [[24.2, 0, { ore_chunk: 23 }], [25.2, 0, { ore_chunk: 24 }], [27.2, 0, { ore_chunk: 26 }], [27.2, 20, { ore_chunk: 23 }], [44, 20, { ore_chunk: 39, twig: 2 }], [46, 20, { ore_chunk: 41, twig: 2 }]];
const BAITS = {   // 존 글자에서 한 곳만
  nojige: ['const cap = T2403_DIG_CAP ? Carry.capKg(player) :', 'const cap = T2403_DIG_CAP ? Carry.CFG.CAP_KG :'],
  ahead: ['if (T2403_DIG_CAP ? w > cap :', 'if (T2403_DIG_CAP ? w + Specialty.mineChunkKg(lvlF) > cap :'],
};

if (process.env.T2403_CHILD) {   // 아이 — 진짜 존 하나
  const mode = process.env.T2403_CHILD, TMP = path.join(require('./lib-tmp').dir('t2403'), `w-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46100)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  if (mode === 'off') process.env.T2403_DIG_CAP = '0'; else delete process.env.T2403_DIG_CAP;
  let baitN = 0;
  const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');   // 존 글자 끝에 칸 답 함수를 내는 줄만 더한다(제품 0줄) · 미끼 판은 한 곳을 바꿈
  M.prototype._compile = function (src, f) { if (f === zf) { if (BAITS[mode]) { const r = swap(src, BAITS[mode][0], BAITS[mode][1]); baitN = r.n; src = r.src; } src += '\nmodule.exports.__t2403Pack = _t2358Pack;\n'; } return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  const Z = require(path.join(ROOT, 'server', 'zone.js')), H = Z.__testBind(), Carry = require(path.join(ROOT, 'server', 'carry.js')), CH = require(path.join(ROOT, 'server', 'chunk.js'));
  const biome = require(path.join(ROOT, 'server', 'zone-config.js')).ZONES.hanbando.biome;
  let cell = null;
  for (let k = 0; k < 60 && !cell; k++) for (const r of CH.generateChunkResources('hanbando', biome, k, k, CH.CHUNK_SIZE, new Set(), 0) || []) {
    const x = Math.floor(r.x / 32) * 32 + 16, y = Math.floor(r.y / 32) * 32 + 16; if (!H.isWaterTileLocal(x, y) && !H.isTerrainBlockedLocal(x, y)) { cell = { x, y }; break; }
  }
  const got = [], p = { pid: 't2403', playerId: 'anon_t2403', name: '진 손', ws: { readyState: 1, send: (s) => { try { got.push(JSON.parse(s)); } catch (e) {} } }, x: cell.x, y: cell.y, floor: 0, inventory: {}, equipment: [], equipSlots: {},
    toolItems: [{ id: 'pk', type: 'pickaxe', d: 1e6, max: 100 }], equipped: 'pk', hotkey1: null, tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, vp: 0, isDown: false, persistent: false };
  H.players.set(p.pid, p);
  const rows = CASES.map(([, jige, bag]) => {
    p.equipment = jige ? [{ id: 'j', type: 'carrier', dura: 100, attrs: { load: jige } }] : []; p.equipSlots = jige ? { [Carry.CARRIER_SLOT]: 'j' } : {};
    p.inventory = Object.assign({}, bag); p.lots = {}; p._mineT = 0; p._carryStage = 0;
    const c = Carry.payload(p), pack = Z.__t2403Pack(p), n = got.length; H.mineOreCell(p);
    const t = got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' '), m = /짐이 가득 찼습니다\(([\d.]+)\/([\d.]+)kg\)/.exec(t);
    return { bag, kg: c.kg, cap: c.cap, over: c.over, dug: /캐는 중/.test(t), says: m ? `${m[1]}/${m[2]}` : null, pack };
  });
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify({ rows, baitN }) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (mode) => new Promise((res) => {
  const c = spawn(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2403_CHILD: mode }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { rows: [], err: e.slice(-400) }); });
});
// 칸 — 제품 글자 그대로(`onbVeinPack` · `onbPackStep`). carry = 짐 줄이 받은 그 수
const LSRC = rd('public/client/70-lobby.js'), cut = (s, a) => { const i = s.indexOf(a); return s.slice(i, s.indexOf('\n}\n', i) + 3); };
const card = (src, r, carry) => {
  const X = { r, carry: Object.assign({ kg: r.kg, cap: r.cap, rest: r.kg - Object.entries(r.bag).reduce((s, [k, n]) => s + n * (r.pack.w[k] || 1), 0) }, carry) }; vm.createContext(X);
  vm.runInContext(cut(src, 'const ONB_PACK_KEEP') + cut(src, 'function onbPackStep('), X);
  return vm.runInContext("(() => { const I = { bag: r.bag, foodFx: {}, carry }, D = onbVeinPack(I, { pack: r.pack }, 'ore_gold'); if (!D) return null; const s = onbPackStep(I, (k) => k, D, '금', '', {}); const m = /지금 ([\\d.]+) kg · ([\\d.]+) kg까지/.exec(s.guide.join('')); return m && `${(+m[1]).toFixed(1)}/${m[2]}`; })()", X);
};
const one = (src, r, i) => { const h = `${r.kg.toFixed(1)}/${r.cap}`, c = card(src, r); return Math.abs(r.kg - CASES[i][0]) < 1e-6 && r.cap === 25 + CASES[i][1] && r.dug === !r.over && r.says === (r.over ? h : null) && c === (r.over ? h : null); };
const same = (R, src) => R.rows.length === CASES.length && R.rows.every((r, i) => one(src || LSRC, r, i));
const show = (R) => R.err || R.rows.map((r) => { const c = card(LSRC, r); return `${r.kg}/${r.cap}${r.dug ? ' 캠' : ` 막음 ${r.says}`}${c ? ` 칸 ${c}` : ''}`; }).join(' · ');
const S = require(path.join(ROOT, 'server/specialty.js')), haul = (s) => s.CARRY_MAX_KG === 28 && s.MINE_HAUL === 8 && s.CARRY_MAX_KG / s.CHUNK_KG === s.MINE_HAUL;

(async () => {
  const [A, F, B1, B2] = await Promise.all(['on', 'off', 'nojige', 'ahead'].map(run));
  ok(same(A) && A.rows.map((r) => (r.dug ? 1 : 0)).join('') === '100110', '① 여섯 짐에서 짐 줄 = 캐는 문 = 칸(막나 · 두 수) — 맨몸 24.2 캠 · 25.2 · 27.2 막음 · 지게 27.2 · 44 캠 · 46 막음', show(A));
  const r1 = A.rows[1] || {}, r3 = A.rows[3] || {}, late = r1.pack && r3.pack ? [card(LSRC, r1, { cap: 45 }), card(LSRC, r3, { cap: 25 })] : [0];
  ok(late[0] === null && late[1] === '27.2/25', '② 답을 들은 뒤 지게를 지면 짐 글이 바로 사라지고 · 벗으면 바로 뜸', JSON.stringify(late));
  ok(F.rows.length === 6 && F.rows.map((r) => (r.dug ? 1 : 0)).join('') === '100000' && F.rows.slice(1).every((r) => r.says === `${r.kg.toFixed(1)}/28`) && F.rows.every((r) => r.pack && r.pack.max === 24.5 && !r.pack.cap), '③ 끔 = 종전 문(다음 덩이까지 28 · 지게 안 셈) · 칸 답 24.5', show(F));
  ok(haul(S), '④ 마을 광부 셈 무변 — 28 kg = 3.5 kg 여덟 덩이');

  console.log('\n미끼');
  ok(B1.baitN === 1 && B1.rows.length === 6 && !same(B1) && B1.rows[3].says === '27.2/25', '미끼 ㉠ 문이 지게를 안 셈 → ① 빨강 — 바꾼 자리 1곳', show(B1));
  ok(B2.baitN === 1 && B2.rows.length === 6 && !same(B2) && !B2.rows[0].dug, '미끼 ㉡ 문이 다음 덩이를 미리 더함 → ① 빨강 — 바꾼 자리 1곳', show(B2));
  const s3 = swap(LSRC, '(P.cap && I.carry && +I.carry.cap > 0) ? +I.carry.cap : P.max', 'P.max'), l3 = s3.n === 1 && r1.pack ? card(s3.src, r1, { cap: 45 }) : null;
  ok(s3.n === 1 && l3 === '25.2/25', '미끼 ㉢ 칸이 광맥 답의 옛 한도만 읽음 → ② 빨강 — 바꾼 자리 1곳', String(l3));
  const SF = path.join(ROOT, 'server/specialty.js'), s4 = swap(rd('server/specialty.js'), 'const CARRY_MAX_KG = 28;', 'const CARRY_MAX_KG = 25;'), Mod = require('module'), m4 = new Mod(SF, module);
  m4.filename = SF; m4.paths = module.paths; m4._compile(s4.src, SF);
  ok(s4.n === 1 && !haul(m4.exports), '미끼 ㉣ 28 을 25 로 고침(마을 광부 셈이 움직임) → ④ 빨강 — 바꾼 자리 1곳', `${m4.exports.CARRY_MAX_KG} ÷ ${m4.exports.CHUNK_KG}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
