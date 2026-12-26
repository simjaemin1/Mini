#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t2396-one-weight.js — T2396: 같은 가방은 한 무게 — 화면 짐 줄 = 캐는 문 = 「지금 할 일」 칸 ==========
// ★왜: 채굴 문이 11차의 낡은 표(돌 3 · 나무 2.5 · 곡식 1 · 미등록 0.5)로 따로 세어, 짐 줄이 31.8 kg 인 가방을 35 kg 이라며 막았다(보고/T2390 6절).
//   ① 품목 전부에서 `specialty.itemWeight` = 정본 `weights.kgOfOrDefault`
//   ② 진짜 존 · 진짜 `mineOreCell` — 여러 가방에서 막는 글의 kg = 짐 줄(`carry.payload`)의 kg · 막고 안 막는 것이 그 수로 갈림
//   ③ 칸(`onbVeinPack`) — 가방 + 도구 = 짐 줄의 수 · 가방을 던 바로 그 순간(짐 줄이 아직 옛 수)에도 맞음
// 실행: node scripts/test-t2396-one-weight.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const swap = (s, a, b) => { const n = s.split(a).length - 1; return { n, src: n === 1 ? s.replace(a, () => b) : s }; };
const DOOR = ['const w = Carry.totalKg(player);', "const w = Object.entries(player.inventory || {}).reduce((s, [k, n]) => s + n * ({ stone: 3, wood: 2.5, food: 1 }[k] || 0.5), 0);"];
const BAGS = [{ food: 28, twig: 6, pebble: 5, rafter: 1, seed_soybean: 1 }, { stone: 6, wood: 2 }, { wood: 3, stone: 5 }, { hide: 5 }, { food: 34 }, { stone: 4 }];

if (process.env.T2396_CHILD) {   // 아이 — 진짜 존 하나
  const TMP = `/tmp/test-t2396-${process.pid}.db`;
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46100)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  let baitN = 0;
  if (process.env.T2396_CHILD === 'bait') {   // 미끼 — 존 글자에서 문의 한 줄만 옛 표 꼴로
    const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');
    M.prototype._compile = function (src, f) { if (f === zf) { const r = swap(src, DOOR[0], DOOR[1]); baitN = r.n; src = r.src; } return c0.call(this, src, f); };
  }
  console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server', 'zone.js')).__testBind(), Carry = require(path.join(ROOT, 'server', 'carry.js')), CH = require(path.join(ROOT, 'server', 'chunk.js'));
  const biome = require(path.join(ROOT, 'server', 'zone-config.js')).ZONES.hanbando.biome;
  let cell = null;
  for (let k = 0; k < 60 && !cell; k++) for (const r of CH.generateChunkResources('hanbando', biome, k, k, CH.CHUNK_SIZE, new Set(), 0) || []) {
    const x = Math.floor(r.x / 32) * 32 + 16, y = Math.floor(r.y / 32) * 32 + 16; if (!H.isWaterTileLocal(x, y) && !H.isTerrainBlockedLocal(x, y)) { cell = { x, y }; break; }
  }
  const got = [], p = { pid: 't2396', playerId: 'anon_t2396', name: '진 손', ws: { readyState: 1, send: (s) => { try { got.push(JSON.parse(s)); } catch (e) {} } }, x: cell.x, y: cell.y, floor: 0, inventory: {}, equipment: [], equipSlots: {},
    toolItems: [{ id: 'pk', type: 'pickaxe', d: 1e6, max: 100 }, { id: 'ax', type: 'axe', d: 100, max: 100 }], equipped: 'pk', hotkey1: null, tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, vp: 0, isDown: false, persistent: false };
  H.players.set(p.pid, p);
  const rows = BAGS.map((bag) => {
    p.inventory = Object.assign({}, bag); p.lots = {}; p._mineT = 0; const n = got.length; H.mineOreCell(p);
    const t = got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' '), m = /짐이 가득 찼습니다\(([\d.]+)\//.exec(t);
    return { hud: Carry.payload(p).kg, door: m ? +m[1] : null, dug: /캐는 중/.test(t) };
  });
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify({ rows, baitN }) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const S = require(path.join(ROOT, 'server/specialty.js')), W = require(path.join(ROOT, 'server/weights.js'));
const run = (mode) => { const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2396_CHILD: mode }), encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  const l = (r.stdout || '').split('\n').find((x) => x.startsWith('@@')); return l ? JSON.parse(l.slice(2)) : { rows: [], err: (r.stderr || '').slice(-400) }; };

const ids = W.allIds(), diff = (f) => ids.filter((k) => Math.abs(f(k) - W.kgOfOrDefault(k)) > 1e-9);
ok(ids.length > 300 && !diff(S.itemWeight).length && S.itemWeight('ore_chunk') === 1, '① 품목 전부에서 채굴 쪽 무게 = 정본 무게(원석 덩이는 kg 단위 그대로)', `${ids.length}가지 · 다름 ${diff(S.itemWeight).length}`);

const MAX = require(path.join(ROOT, 'server/carry.js')).CFG.CAP_KG, same = (r) => r.rows.length === BAGS.length && r.rows.every((q) => (q.hud > MAX + 1e-9 ? !q.dug && q.door != null && Math.abs(q.door - q.hud) <= 0.05 + 1e-9 : q.dug && q.door == null));
const A = run('on'), nb = A.rows.filter((q) => !q.dug).length;
ok(same(A) && nb > 0 && nb < BAGS.length, '② 캐는 문이 막는 수 = 짐 줄의 수 · 막고 안 막는 것도 그 수로 갈림(도구 무게까지)', A.err || A.rows.map((q) => `${q.hud}${q.dug ? ' 캠' : ` 막음 ${q.door}`}`).join(' · '));

const LSRC = rd('public/client/70-lobby.js'), VSRC = rd('public/client/20-r2-visibility.js'), NSRC = rd('public/client/30-n-net.js');
const cl = (lob, net) => {   // 제품 글자를 그대로 — 짐 줄이 한 번 온 뒤 가방에서 곡식 25개를 덜었다(짐 줄은 아직 옛 수)
  const i = lob.indexOf('const ONB_PACK_KEEP'), j = lob.indexOf('\n}\n', i), f = VSRC.slice(VSRC.indexOf('function carryRestKg')).split('\n')[0], nl = net.split('\n').find((l) => l.includes('if (msg.carry) { myCarry'));
  const X = { itemWeights: W.catalog(), inventory: BAGS[0], myCarry: null, window: {}, renderMoodles() {}, renderSide() {}, activeSide: '', msg: { carry: { kg: +(Object.entries(BAGS[0]).reduce((s, [k, n]) => s + n * W.kgOfOrDefault(k), 0) + 2.4).toFixed(3) } } }; vm.createContext(X);
  vm.runInContext(lob.slice(i, j + 3) + '\n' + f + '\n' + nl, X);
  X.A = { pack: { max: 24.5, w: {} } }; X.kg0 = X.msg.carry.kg; const I = (bag) => { X.I = { bag, foodFx: {}, weights: X.itemWeights, carry: X.myCarry }; return vm.runInContext("onbVeinPack(I, A, 'ore_gold')", X); };
  const a = I(BAGS[0]), b = I(Object.assign({}, BAGS[0], { food: 3 })); return { hud: X.kg0, a: a && a.kg, b: b && b.kg };
};
const good = (r) => Math.abs(r.a - r.hud) < 1e-6 && r.b === null, c0 = cl(LSRC, NSRC);
ok(good(c0), '③ 칸의 무게 = 짐 줄의 수 · 곡식 25개를 던 바로 그 순간 짐 글이 사라짐', JSON.stringify(c0));
ok(/지금 \$\{\+D\.kg\.toFixed\(1\)\} kg/.test(LSRC) && /myCarry\.moveMult : null, rest: myCarry\.rest/.test(LSRC), '③ 칸 글도 짐 줄처럼 소수 한 자리 · 칸 입력에 가방 밖 몫이 실림');

console.log('\n미끼');
const SF = path.join(ROOT, 'server/specialty.js'), src1 = swap(rd('server/specialty.js'), "return require('./weights').kgOfOrDefault(id);", 'return ({ ore_chunk: 1, stone: 3, wood: 2.5, food: 1 })[id] || 0.5;'), Mod = require('module'), m1 = new Mod(SF, module);
m1.filename = SF; m1.paths = module.paths; m1._compile(src1.src, SF); const n1 = diff(m1.exports.itemWeight).length;
ok(src1.n === 1 && n1 > 50, '미끼 ㉠ 곁 표를 되살림 → ① 빨강 — 바꾼 자리 1곳', `다름 ${n1}`);
const B = run('bait'); ok(B.baitN === 1 && B.rows.length === BAGS.length && !same(B), '미끼 ㉡ 캐는 문만 옛 표로 → ② 빨강 — 바꾼 자리 1곳', B.err || B.rows.map((q) => `${q.hud}/${q.door}`).join(' · '));
const s3 = swap(LSRC, 'kg = Math.max(0, kg + I.carry.rest);', ';'), r3 = s3.n === 1 ? cl(s3.src, NSRC) : null; ok(s3.n === 1 && !good(r3), '미끼 ㉢ 칸이 도구 무게를 안 셈 → ③ 빨강 — 바꾼 자리 1곳', JSON.stringify(r3));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
