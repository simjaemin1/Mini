#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 1   ← [T2292] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2292-k1625-bridge.js — 아는 것 장부 내보냄 → 들임 → 20날 = 안 끈 20날(T2292 · T2269 곁에서 본 것) ==========
//
// ★왜: `t1625Export → t1625Import` 로 장부를 되살린 랩 세계가 안 끈 세계와 날 18 째(되살린 뒤 둘째 날 · 8마을)부터 갈렸다(S14 T2269 · test-t1420-eq ① 17/20).
//   뿌리 = 내보냄이 **길 위 캐러밴이 든 소식**(`_t1625S` · `_t1625K` · `_t1625B`)을 안 실었다 — 그 캐러밴이 닿는 날 도착 마을이 들을 것을 잃는다.
//   (서버 다시 뜸 길 `_t2073Pack` 은 이 셋을 실어 왔다 — 랩 · 하네스 길만 빠졌다.)
// 하는 것(econ 엔진만 · 8마을 · 시드 1020 · 아이 프로세스 둘 — 모듈 난수가 판마다 새로 서게):
//   U = 40날 안 끊고 · R = 20날 → 장부를 JSON 으로 내보냄 → 세계에서 장부 · 캐러밴 칸 · 장부 문을 지움 → 들임 → 20날.
//   날마다 값 지문(마을 사람 · 곳간 · 값표 · 아는 것 표(누가 누구를 며칠 소식으로) · 캐러밴 수)을 견준다.
// 지키는 것: ① [전제] 내보낼 때 소식을 든 길 위 캐러밴이 있다(0 이면 ② 가 자명 통과) ② R 날 21 ~ 40 = U 20/20
//   ③ 미끼(바꾼 자리 하나 — 내보낸 `car` 를 지운 사본 = 종전 꼴)는 ② 가 빨강
// 실행: node scripts/test-t2292-k1625-bridge.js   (약 10초)
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const NV = 8, SAVE = 20, MORE = 20;

if (process.argv[2] === '--child') {
  const V = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  const w = V.createWorldV2({ seed: 1020, villageCount: NV, picker: 'rational', infoRange: 5000, raidPer100: 0.005 });
  require(path.join(ROOT, 'server', 'trees')).attachToWorld(w);
  const vf = (W) => { const o = []; for (const v of W.villages) o.push([v.name, v.npcs.length, JSON.stringify(v.storage), JSON.stringify(v.prices || null)]);
    const L = W._t1625; let k = ''; if (L) for (const [a, r] of [...L.know].sort()) for (const [b, s] of [...r].sort()) k += a + '>' + b + ':' + s.day + ';';
    return { d: W.day, v: JSON.stringify(o), k, car: (W.caravans || []).length }; };
  const mode = process.argv[3], out = [], info = {};
  for (let d = 0; d < SAVE + MORE; d++) {
    V.tickWorldV2(w); out.push(vf(w));
    if (mode !== 'u' && w.day === SAVE) {
      const X = JSON.parse(JSON.stringify(V.t1625Export(w)));
      info.car = (X.car || []).length; info.pool = X.pool.length;
      if (mode === 'bait') { delete X.car; info.bait = 1; }   // @bait 미끼 — 캐러밴 칸을 안 싣는 사본(종전 내보냄 꼴)
      delete w._t1625; delete w._t1625C; delete w._t1625Ws;
      for (const c of (w.caravans || [])) { delete c._t1625S; delete c._t1625K; delete c._t1625B; }
      V.t1625Import(w, X);
    }
  }
  fs.writeFileSync(process.argv[4], JSON.stringify({ out, info }));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const T = require('./lib-tmp').dir('t2292k');
const child = (mode) => { const f = path.join(T, mode + '.json'); const r = spawnSync(process.execPath, [__filename, '--child', mode, f], { cwd: ROOT, encoding: 'utf8', env: Object.assign({}, process.env, { T1625_KNOWN_WORLD: '' }) });
  try { return Object.assign({ code: r.status }, JSON.parse(fs.readFileSync(f, 'utf8'))); } catch (e) { return { code: r.status, err: (r.stderr || '').split('\n').slice(-3).join(' / ') }; } };
const same = (U, R) => { if (!U.out || !R.out) return { n: 0, s: 0 }; const m = new Map(U.out.map((r) => [r.d, r])); let n = 0, s = 0, first = null;
  for (const r of R.out) { if (r.d <= SAVE) continue; n++; const a = m.get(r.d); if (a && a.v === r.v && a.k === r.k && a.car === r.car) s++; else if (first == null) first = r.d; }
  return { n, s, first }; };

console.log(`[T2292] 아는 것 장부 내보냄 → 들임 → ${MORE}날 = 안 끈 ${MORE}날 (마을 ${NV} · 날 ${SAVE} 에 끊음)`);
const U = child('u'), R = child('r'), B = child('bait');
ok(U.code === 0 && R.code === 0 && B.code === 0, '아이 판 셋이 끝까지 돌았다', `${U.code} · ${R.code} · ${B.code} ${U.err || R.err || B.err || ''}`);
ok(R.info && R.info.car > 0, '① [전제] 내보낼 때 소식을 든 길 위 캐러밴이 있다(0 이면 ② 가 자명 통과)', R.info ? `캐러밴 ${R.info.car} · 스냅 ${R.info.pool}` : '');
const c = same(U, R);
ok(c.n === MORE && c.s === MORE, `② 들인 세계 날 ${SAVE + 1} ~ ${SAVE + MORE} = 안 끈 세계(사람 · 곳간 · 값표 · 아는 것 표 · 캐러밴 수)`, `${c.s}/${c.n}${c.first != null ? ' · 첫 갈림 날 ' + c.first : ''}`);
const cb = same(U, B);
ok(B.info && B.info.bait === 1 && cb.n === MORE && cb.s < MORE, '[미끼] 바꾼 자리 1 — 캐러밴 칸(car)을 안 싣는 사본은 ② 가 빨강', `${cb.s}/${cb.n}${cb.first != null ? ' · 첫 갈림 날 ' + cb.first : ''}`);
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
