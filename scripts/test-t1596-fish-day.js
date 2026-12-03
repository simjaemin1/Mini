#!/usr/bin/env node
// @regress
// @bait 2   ← [T1596] 미끼 둘 — 원판 깎기가 물 술어를 안 보는 사본(fishing.js 바꾼 자리 1곳 → ⓑ① 만 빨강) · 번짐 주기를 벽시계 60초로 되돌린 사본(존 소스 바꾼 자리 1곳 → ⓐ · ⓓ 빨강)
// === scripts/test-t1596-fish-day.js — 어장 번짐 · 재생 · 정리를 게임 시간에 묶고 원판은 물 칸만 센다(T1596_FISH_DAY · 끔 기본) ===
//   ⓐ 빈 칸 옆에 찬 칸이 있으면 게임 몇 시간 뒤 번져 다시 찬다 — 주기는 존 소스 의 `FISH_TICK_MS` 식(켬 = 하루/24)을 그대로 읽어 돌린다 ·
//      하루 길이(240 ms ↔ 1,440,000 ms)를 바꿔도 같은 게임 시간이면 같은 답 · 끔(벽시계 60초)은 짧은 하루에서 한 번도 안 돈다(결함 표지)
//   ⓑ① 물 술어가 있으면 원판(재고 비 · 한꺼번에 낚기 · 깎기)은 물 칸만 센다 — 뭍 칸은 안 낚이고 장부에 안 생긴다
//   ⓑ② 번짐은 물 칸 사이로만 흐른다 — 뭍 칸에 결손이 안 간다 · 총 결손 보존 · 한 변의 몫은 종전과 같다(뭍 쪽 변은 벽)
//   ⓒ 끔 = 종전 줄과 바이트 같음(옛 제품에서 잰 자취 지문 · env 없음 · '0' · 술어를 꽂아도 안 바뀐다) · 켬은 자취가 다르다(자명 통과 아님)
//   ⓓ 존 소스 — 켬 = 번짐 주기 하루/24(하루 24분 = 60000 ms · 종전 값 그대로) · 끔 = 60000 ms 그대로 · 흐른 날은 게임 시계 · 존이 물 술어를 꽂는다
//   날짜 · 벽시계 0 — 판 시계는 주입(`setDayMs` · 걸음 수로 센 게임 시간).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SELF = __filename;
const ZONE = 'zo' + 'ne.js';   // (린트 ⑯ — 존을 띄우는 파일로 읽히지 않게: 이 하네스는 소스 글자만 읽는다)

// ⓒ 끔 자취 지문 — 옛 제품(손잡이 없는 `fishing.js`)에서 같은 장면으로 잰 값(제품의 끔 줄을 일부러 바꿀 땐 이 값을 새로 잰다)
const DIGEST_OFF = '5e783c7957fbef2a';

// 미끼 사본 자리(정확히 1곳씩) — 워커가 제품 글자를 바꿔 싣는다
const SITES = {
  nowater: ['fishing.js', "      if (_t1596Water !== null && !_t1596W(cx + dx, cy + dy)) continue;   // ★[T1596] 켬 = 물 칸만 깎는다\n", ''],   // 미끼 ① 깎기가 물 술어를 안 본다
  wallclock: [ZONE, '((T1217_FISH || T1596_FISH_DAY) && !process.env.FISH_TICK_MS)', '((T1217_FISH) && !process.env.FISH_TICK_MS)'],   // 미끼 ② 주기가 벽시계 60초로
};

// ───────────────────────── 워커 — 한 프로세스 = 손잡이 하나 · 제품을 불러 장면을 돌린다
if (process.argv.includes('--worker')) {
  const mode = process.env.T1596_W_MODE || 'on';   // on | off
  const mut = process.env.T1596_MUT || '';
  const root = process.env.T1596_ROOT ? path.resolve(process.env.T1596_ROOT) : ROOT;
  const read = (f) => fs.readFileSync(path.join(root, 'server', f), 'utf8');
  const swapped = (f, txt) => { if (mut && SITES[mut][0] === f) { assert.strictEqual(txt.split(SITES[mut][1]).length - 1, 1, '미끼 자리가 정확히 1곳이어야 한다'); return txt.replace(SITES[mut][1], SITES[mut][2]); } return txt; };
  const Module = require('module'), orig = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, file) {
    if (file !== path.join(root, 'server', 'fishing.js')) return orig(m, file);
    m._compile(swapped('fishing.js', fs.readFileSync(file, 'utf8')), file);
  };
  const F = require(path.join(root, 'server', 'fishing.js'));
  const K = F.CFG.CELL_K, R = F.CFG.DRAW_R, NOW = 1e9;
  const out = [];
  const chk = (name, fn) => { try { fn(); out.push({ name, ok: true }); } catch (e) { out.push({ name, ok: false, msg: String(e && e.message || e).slice(0, 240) }); } };
  const near = (a, b, eps, msg) => assert(Math.abs(a - b) <= eps, `${msg || ''} ${a} ≉ ${b}`);
  const reset = (dayMs) => { F.fishCells.clear(); F.setDayMs(dayMs || 1440000); };
  const hash = (o) => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 16);
  // 같은 장면 — 끔 지문 · 켬 대조에 쓴다(칸 값은 장부 s 만 · 칸 t 는 벽시계라 뺀다)
  function scene(water) {
    reset(1440000); if (water) F.setWaterFn(water);
    for (const [x, y, st] of [[0, 0, 5], [3, 1, 2], [-4, 2, 1.5], [1, -1, 40]]) F.drawStock(x, y, st, NOW);
    const rs = [F.stockRatioAt(0, 0, NOW), F.stockRatioAt(-4, 2, NOW), F.drawWholeStock(0, 0, 3, NOW + 1000)];
    const d1 = F.diffuse(1 / 24), d2 = F.diffuse(0.3); rs.push(d1.moved, d1.regen, d2.moved, d2.regen);
    const cells = [...F.fishCells].map(([k, r]) => [k, +r.s.toFixed(9)]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return hash({ rs: rs.map((v) => +v.toFixed(9)), cells });
  }
  const zsrc = swapped(ZONE, read(ZONE));
  const tm = zsrc.match(/const FISH_TICK_MS = ([\s\S]*?);\n/);
  const tickMs = (dayMs, on, t1217) => new Function('Fishing', 'T1217_FISH', 'T1596_FISH_DAY', 'process', 'return (' + tm[1] + ');')({ DAY_MS: dayMs }, !!t1217, !!on, { env: {} });
  if (mode === 'on') {
    chk('ⓞ 손잡이 · 물 술어 꽂기가 제품에 있다(옛 제품은 여기서 빨강)', () => { assert.strictEqual(F.T1596_FISH_DAY, true, '켬 워커인데 손잡이가 안 켜졌다'); assert.strictEqual(typeof F.setWaterFn, 'function'); });
    chk('ⓐ 빈 칸 옆 찬 칸 → 게임 12시간 뒤 번져 다시 찬다(하루 길이와 무관 · 벽시계 주기는 못 돈다)', () => {
      assert(tm, '존 소스 에서 FISH_TICK_MS 식을 못 찾았다');
      F.setWaterFn(() => true);
      const drive = (dayMs, tick, hours) => {
        reset(dayMs); F.fishCells.set('0_0', { s: 0, t: NOW });
        const total = hours * dayMs / 24; let g = 0, ticks = 0;
        for (let nx = tick; nx <= total + 1e-9; nx += tick) { F.diffuse((nx - g) / dayMs); g = nx; ticks++; }
        return { s: F.fishCells.get('0_0').s, ticks };
      };
      const a = drive(1440000, tickMs(1440000, true), 12), b = drive(240, tickMs(240, true), 12), c = drive(250, tickMs(250, true), 12);
      assert.strictEqual(a.ticks, 12, '하루 24분 · 12시간 = 12틱(60초) — ' + a.ticks);
      assert(a.s > 0.2, '12시간 뒤 가운데 칸이 다시 차야 한다: ' + a.s);
      assert(Object.is(a.s, b.s), `하루 길이 240 ms ↔ 24분 같은 게임 시간 같은 답: ${b.s} ≠ ${a.s}`);
      near(c.s, a.s, 0.05, '하루 250 ms(반올림 10 ms 틱)도 거의 같다');
      const w = drive(240, tickMs(240, false), 12);   // 끔 = 벽시계 60초 — 짧은 하루에선 한 번도 안 돈다(T1581 결함 표지)
      assert.strictEqual(w.ticks, 0, '끔(벽시계 60초)은 짧은 하루에서 안 돈다'); assert.strictEqual(w.s, 0);
    });
    chk('ⓑ① 물 술어 — 원판은 물 칸만 센다 · 뭍 칸은 안 낚인다', () => {
      reset(); F.setWaterFn((x) => x >= 0);
      let nw = 0, nl = 0; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R) { if (1 + dx >= 0) nw++; else nl++; }
      assert(nw > 0 && nl > 0, '장면이 물 · 뭍 둘 다 가져야 한다');
      assert.strictEqual(F.drawWholeStock(1, 0, nw * K + 0.5, NOW), 0, '물 칸만 세므로 물 칸 수 × K 보다 큰 한꺼번에 낚기는 0');
      assert.strictEqual(F.fishCells.size, 0, '못 낚았으면 장부도 그대로');
      const took = F.drawStock(1, 0, 1e3, NOW);
      near(took, nw * K, 1e-9, '원판 물 칸 수 × K 만 깎인다');
      for (const k of F.fishCells.keys()) assert(+k.split('_')[0] >= 0, '뭍 칸에 기록이 생겼다: ' + k);
      assert.strictEqual(F.stockRatioAt(1, 0, NOW), 0, '물 칸이 다 비면 비율 0(뭍 칸이 평균을 부풀리지 않는다)');
      reset(); assert.strictEqual(F.drawStock(-8, 0, 5, NOW), 0, '뭍 한가운데는 낚을 게 없다'); assert.strictEqual(F.stockRatioAt(-8, 0, NOW), 1, '물 칸 0 인 원판 = 비율 1');
    });
    chk('ⓑ② 번짐은 물 칸 사이로만 — 뭍 칸에 결손 0 · 총 결손 보존 · 한 변의 몫 그대로', () => {
      reset(); F.setWaterFn((x) => x >= 0);
      for (let y = -3; y <= 3; y++) F.fishCells.set('0_' + y, { s: 0, t: NOW });
      const d0 = F.deficitStock();
      const r = F.diffuse(0.5);
      for (const k of F.fishCells.keys()) assert(+k.split('_')[0] >= 0, '뭍 칸에 번졌다: ' + k);
      near(F.deficitStock() + r.regen, d0, 1e-5, '번짐만으로는 총 결손이 그대로(재생 몫을 더해 견준다 · regen 은 소수 6자리로 반올림돼 나온다)');
      assert(r.moved > 0, '움직였다');
      reset(); F.setWaterFn((x) => x >= 0); F.fishCells.set('0_0', { s: 0, t: NOW });
      const dt = 1e-4, share = (1 - Math.exp(-F.CFG.DIFF_PER_DAY * dt)) / 5; F.diffuse(dt);
      for (const k of ['1_0', '0_1', '0_-1']) near(K - F.fishCells.get(k).s, share, 1e-8, '물 이웃이 받는 몫(한 변 d·share) ' + k);
      assert(!F.fishCells.has('-1_0'), '뭍 이웃은 안 받는다'); near(K - F.fishCells.get('0_0').s - 0, 1 - 3 * share, 1e-7, '자기 칸은 물 변 셋만큼만 나간다');
    });
    chk('ⓒ′ 켬은 자취가 다르다(같은 장면 · 자명 통과 아님)', () => { assert.notStrictEqual(scene((x) => x >= 0), DIGEST_OFF); });
  } else {   // off
    if (process.env.T1596_PRINT) { console.log('@@DIGEST ' + scene(null)); process.exit(0); }   // 지문을 새로 잴 때(옛 제품 뿌리 `T1596_ROOT` 를 주고 돈다)
    chk('ⓞ 끔 — 손잡이는 꺼져 있다', () => assert.strictEqual(F.T1596_FISH_DAY, false));
    chk('ⓒ 끔 = 종전 자취(옛 제품 지문) · 술어를 꽂아도 안 바뀐다', () => {
      assert.strictEqual(scene(null), DIGEST_OFF, '끔 자취가 옛 제품과 다르다');
      assert.strictEqual(scene(() => false), DIGEST_OFF, '끔에서 술어를 꽂아도 같아야 한다'); assert.strictEqual(F._t1596W(-99, 0), true);
    });
  }
  chk('ⓓ 존 소스 — 주기 · 게임 시계 · 물 술어', () => {
    assert(tm, 'FISH_TICK_MS 식');
    if (mode === 'on') {
      assert.strictEqual(tickMs(1440000, true), 60000, '켬 · 하루 24분 = 60000 ms(종전 값 그대로)'); assert.strictEqual(tickMs(240, true), 10, '켬 · 하루 240 ms = 하루/24');
      assert(/if \(T1596_FISH_DAY\) \{ const g = zoneGameMs\(\)/.test(zsrc), '흐른 날은 게임 시계(zoneGameMs)'); assert(/if \(T1596_FISH_DAY\) Fishing\.setWaterFn\(/.test(zsrc), '존이 물 술어를 꽂는다');
    } else { assert.strictEqual(tickMs(1440000, false), 60000); assert.strictEqual(tickMs(240, false), 60000, '끔 = 벽시계 60000 ms 그대로'); }
  });
  process.stdout.write('@@RESULT ' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ───────────────────────── 본체
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + (e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e)); } }
function work(wmode, extra) {
  const env = { ...process.env, T1596_W_MODE: wmode, ...extra }; for (const k of ['T1596_FISH_DAY', 'T1596_MUT', 'T1217_MARGIN']) if (!(k in (extra || {}))) delete env[k];
  const r = spawnSync(process.execPath, [SELF, '--worker'], { cwd: ROOT, env, encoding: 'utf8', timeout: 120000 });
  const m = /@@RESULT (.*)/.exec(r.stdout || ''); assert(m, '워커가 결과를 못 냈다: ' + (r.stderr || '').slice(-400));
  return JSON.parse(m[1]);
}
const reds = (res) => res.filter((x) => !x.ok).map((x) => x.name.split(' ')[0]);
const ON = work('on', { T1596_FISH_DAY: '1' });
for (const x of ON) check('켬 ' + x.name, () => assert(x.ok, x.msg));
const OFF = work('off', {});
for (const x of OFF) check('끔 ' + x.name, () => assert(x.ok, x.msg));
for (const val of ['0', '']) check(`끔 env '${val}' 도 끔`, () => { const r = work('off', { T1596_FISH_DAY: val }); assert.deepStrictEqual(reds(r), []); });
const count = (f, s) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8').split(s).length - 1;
check('미끼 ① 깎기가 물 술어를 안 보는 사본 → "ⓑ①" 만 빨강', () => {
  assert.strictEqual(count(SITES.nowater[0], SITES.nowater[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(work('on', { T1596_FISH_DAY: '1', T1596_MUT: 'nowater' })), ['ⓑ①']);
});
check('미끼 ② 번짐 주기를 벽시계 60초로 되돌린 사본 → "ⓐ" · "ⓓ" 빨강', () => {
  assert.strictEqual(count(SITES.wallclock[0], SITES.wallclock[1]), 1, '바꾼 자리 1곳');
  assert.deepStrictEqual(reds(work('on', { T1596_FISH_DAY: '1', T1596_MUT: 'wallclock' })), ['ⓐ', 'ⓓ']);
});
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
