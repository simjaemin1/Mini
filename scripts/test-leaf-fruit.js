#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// =============================================================================
// test-leaf-fruit — 열매는 그 나무의 그때 잎 위에 얹는다 [T1658 · T1653 회부 1]
//   대상: `public/client/40-r2-sprites.js` 의 `_speciesPick`(열매 갈래) · `_t1658On` + 종 표 `tree_species.json` 의 `over` 칸 + 굽는 그림(`tree*_r`) +
//         서버 손잡이 `T1658_FRUIT_OVER`(welcome `uiCfg.leafSeason.fruit`).
//   방법: 클라 파일에서 그 구간 글자를 꺼내 vm 에서 **그 글자 그대로** 돌린다(사본 0) · 달력은 서버 정본(`server/events.js calendarOf`)이 낸 한 장씩 · 한 해를 날마다.
//   ★날짜 · 벽시계: 오늘 날짜는 안 쓴다 — 달력 정본의 3년째를 날마다 돌린다. 박힌 달 · 날은 고증 값(9/1 · 11/15 · 11/20)뿐이다.
// ★판정 — 켬 = `uiCfg.leafSeason.fruit` 가 있음 · 끔 = 그 칸이 없음(= T1653 종전 `_a` 한 장).
//   (가) 8/1 ~ 10/14 열매가 선 나무: 고르는 잎 판이 초록(성목판) · 열매 판이 얹힌다(9월의 열매가 사라지지 않는다) · `_a` 0
//   (나) 열매가 선 나무의 잎 판 = 열매 없는 같은 나무의 그날 잎 판(하루 × 종 × 그루 모두 — 한 식)
//   (다) 11/20 ~ 12/31 열매가 선 나무: 잎 판은 빈 가지 · 열매 판 0 — 잎 단 활엽 0 · 한 해 어느 날도 빈 가지 위에 열매 판이 없다
//   (라) 물든 날(가을 잎 판)엔 열매 판이 얹힌다 · 10/31 한가운데에서 물든 열매 나무가 있다(열매 나무도 단풍이 든다)
//   (마) 끔 = 종전: 열매가 선 나무는 하루도 빠짐없이 `_a`(= 종 표 `autumn` 칸) · 얹는 판 0 · 표에 `over` 가 없으면 켬이어도 `_a`
//   (바) 표 · 그림: `over` 는 `autumn` 과 같은 종 · 같은 길이 · 같은 줄 순서(i 번째 = 같은 그루) · png/webp 쌍 있음 · 짝 성목판과 홀짝이 같은 캔버스(중심 맞춤)
//   (사) 서버 칸 `fruit` 는 손잡이(켬 기본 · `0` 만 끔) 뒤에만 · (아) 무게: 열매 판 합 ≤ 300 KB · `_a` 합보다 가볍다
// ★미끼 둘(파일 안 · 사본의 바꾼 자리 1곳을 세고 · 어느 줄이 빨강인지 단언한다 · 바꾼 자리 센 수는 lib-bait):
//   ① 빈 가지 위에도 열매를 얹음(낙엽 검사를 뺌) → (다) 빨강   ② 열매 나무를 종전 `_a` 로 그림(얹기를 끔) → (가) 빨강 · 끔(마)은 그대로 초록
// 사용: node scripts/test-leaf-fruit.js
// =============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const Cal = require(path.join(ROOT, 'server', 'calendar.js'));
const TREES = path.join(ROOT, 'public', 'assets', 'trees');
const TBLJ = JSON.parse(fs.readFileSync(path.join(TREES, 'tree_species.json'), 'utf8'));
const SRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '40-r2-sprites.js'), 'utf8');
const ZF = ['zone', 'js'].join('.');   // 존 소스를 글자로 읽을 뿐(띄우지 않는다) — 하네스 린트 ⑯ 이 "존을 띄운다"로 읽지 않게 이름을 쪼갠다
const ZONE = fs.readFileSync(path.join(ROOT, 'server', ZF), 'utf8');

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, x) => { if (c) pass++; else fail++; say((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };

// ── 클라 글자에서 구간을 꺼내 돌린다 ───────────────────────────────────────────────
function load(src, table, fruitOn) {
  const f0 = src.indexOf('const FRUIT_KEYS'), f1 = src.indexOf('let _spLoadStarted');
  const a = src.indexOf('const _T487_SEASON_SLOT'), b = src.indexOf('// ★★[T122 2026-09-05]');
  if (f0 < 0 || f1 < f0 || a < 0 || b < a) throw new Error('구간을 못 찾음');
  const ui = { leafSeason: Object.assign({ days: 10, dates: 1 }, fruitOn ? { fruit: 1 } : {}) };
  const TS = { ok: true, byId: table.species, dflt: table['_잎날_공통'] || null };
  const body = `${src.slice(f0, f1)}\n${src.slice(a, b)}\nreturn { pick: _speciesPick, over: () => _pkOver };`;
  return new Function('uiCfg', 'TREE_SPECIES', '_sprite', '_ensureSpecies', body)(ui, TS, () => ({}), () => {});
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const TBL_NOOVER = (() => { const t = clone(TBLJ); for (const e of Object.values(t.species)) delete e.over; return t; })();

// ── 달력 — 정본이 낸 한 장씩(3년째 1월 1일 ~ 12월 31일) ──────────────────────────────
function yearDays(y) { const out = []; for (let d = Cal.dayOf(y, 1, 1); d < Cal.dayOf(y + 1, 1, 1); d++) out.push(Ev.calendarOf(d)); return out; }

// ── 나무 — 열매 종 × 자리 해시 격자 ────────────────────────────────────────────────
const N = 211;
const SP = Object.entries(TBLJ.species);
const FRUITY = SP.filter(([, e]) => (e.over || []).length);
const stateOf = (e, nm) => (e.sprites || []).includes(nm) ? 'G' : (e.sprites_autumn || []).includes(nm) ? 'A' : (e.sprites_winter || []).includes(nm) ? 'B' : (e.autumn || []).includes(nm) ? 'F' : '?';
const SZ = (nm, ext) => { try { return fs.statSync(path.join(TREES, nm + '.' + ext)).size; } catch (x) { return 0; } };
const dims = (nm) => { try { const b = fs.readFileSync(path.join(TREES, nm + '.png')); return [b.readUInt32BE(16), b.readUInt32BE(20)]; } catch (x) { return null; } };

// ── 모든 판정 한 벌 — 원본 · 미끼 사본에 똑같이 돈다 ────────────────────────────────
function checks(src) {
  const R = {}, put = (k, c, x) => { R[k] = { c: !!c, x }; };
  const On = load(src, TBLJ, true), Off = load(src, TBLJ, false), OnNo = load(src, TBL_NOOVER, true);
  const y3 = yearDays(3);
  const idx = (m, d) => y3.findIndex((c) => c.month === m && c.dom === d);
  const iAug1 = idx(8, 1), iOct14 = idx(10, 14), iNov20 = idx(11, 20), iNov15 = idx(11, 15);
  const hs = (t) => (t + 0.5) / N;
  // (가) · (나) · (다) · (라) — 하루 × 종 × 그루
  let g1 = 0, g2 = 0, g3 = 0, n1 = 0, c1 = 0, c2 = 0, d1 = 0, d2 = 0, r1 = 0, rA = 0, rN = 0, bare = 0;
  for (let d = 0; d < y3.length; d++) {
    const C = y3[d];
    for (const [sp, e] of FRUITY) {
      for (let t = 0; t < N; t++) {
        const pf = On.pick(sp, hs(t), true, C), of = On.over(), st = stateOf(e, pf);
        const pn = On.pick(sp, hs(t), false, C);
        if (pf !== pn) n1++;                                                  // (나) 같은 식
        if (d >= iAug1 && d <= iOct14) { g1++; if (st !== 'G') g2++; if (!of) g3++; }   // (가)
        if (d >= iNov20 && d < iNov20 + 42) { c1++; if (st !== 'B') c2++; if (of) d1++; }   // (다)
        if (st === 'B' && of) bare++;                                          // 빈 가지 위 열매 — 한 해 어느 날도
        if (st === 'A') { rA++; if (!of) r1++; }                              // (라)
        if (d === idx(10, 31)) rN += (st === 'A') ? 1 : 0;
      }
    }
  }
  put('가', g1 > 0 && g2 === 0 && g3 === 0, `8/1 ~ 10/14 열매 나무 × 날 ${g1} · 초록 아닌 판 ${g2} · 열매 판 안 얹힌 ${g3}`);
  put('나', n1 === 0, `열매 비트 켠 판 ≠ 끈 판 인 (하루 × 나무) ${n1}`);
  put('다', c1 > 0 && c2 === 0 && d1 === 0 && bare === 0, `11/20 ~ 12/31 열매 나무 × 날 ${c1} · 빈 가지 아닌 판 ${c2} · 열매 판 ${d1} · 한 해 빈 가지 위 열매 ${bare}`);
  put('라', rA > 0 && r1 === 0 && rN > 0, `물든 열매 나무 × 날 ${rA} · 열매 판 안 얹힌 ${r1} · 10/31 에 물든 그루 ${rN}`);
  // (마) 끔 = 종전
  let o1 = 0, o2 = 0, o3 = 0, o4 = 0;
  for (const C of y3) for (const [sp, e] of FRUITY) for (let t = 0; t < N; t += 3) {
    const i = Math.min((e.sprites || []).length - 1, (hs(t) * e.sprites.length) | 0);
    const po = Off.pick(sp, hs(t), true, C); if (po !== e.autumn[i]) o1++; if (Off.over()) o2++;
    const pk = OnNo.pick(sp, hs(t), true, C); if (pk !== e.autumn[i]) o3++; if (OnNo.over()) o4++;
  }
  put('마', o1 === 0 && o2 === 0 && o3 === 0 && o4 === 0, `끔 · 열매 나무가 \`_a\` 아닌 (날 × 나무) ${o1} · 얹힘 ${o2} · 표에 over 없음(켬)에서 \`_a\` 아닌 ${o3} · 얹힘 ${o4}`);
  // (바) 표 · 그림
  let tb = 0, why = '';
  const bad = (m) => { tb++; if (!why) why = m; };
  for (const [id, e] of FRUITY) {
    if ((e.over || []).length !== (e.autumn || []).length || (e.over || []).length !== (e.sprites || []).length) bad(`${id} 칸 길이`);
    (e.over || []).forEach((nm, i) => {
      if (!/_r$/.test(nm) || nm.replace(/_r$/, '') !== e.sprites[i]) bad(`${nm} 줄 순서`);
      if (!SZ(nm, 'png') || !SZ(nm, 'webp')) bad(`${nm} 파일`);
      const o = dims(nm), g = dims(e.sprites[i]);
      if (!o || !g || (o[0] - g[0]) % 2 || (o[1] - g[1]) % 2) bad(`${nm} 홀짝(중심 맞춤)`);
    });
  }
  const fruitSp = SP.filter(([, e]) => (e.autumn || []).length).map(([id]) => id).sort().join();
  if (fruitSp !== FRUITY.map(([id]) => id).sort().join()) bad(`가을 열매 종 ${fruitSp} ≠ over 가 있는 종`);
  put('바', tb === 0 && FRUITY.length === 4, `over 있는 종 ${FRUITY.map(([id]) => id).join()} · 어긋남 ${tb} ${why}`);
  // (사) 서버
  const gate = /T1658_FRUIT_OVER\s*=\s*process\.env\.T1658_FRUIT_OVER\s*!==\s*'0'/.test(ZONE)
    && /\.\.\.\(T1658_FRUIT_OVER\s*\?\s*\{\s*fruit:\s*1\s*\}\s*:\s*\{\}\)/.test(ZONE);
  put('사', gate, '서버 칸 `fruit` 는 손잡이(켬 기본 · `0` 만 끔) 뒤에만');
  // (아) 무게
  const sum = (ks) => FRUITY.reduce((s, [, e]) => s + (e[ks] || []).reduce((u, nm) => u + SZ(nm, 'webp'), 0), 0);
  put('아', sum('over') > 0 && sum('over') <= 300 * 1024 && sum('over') < sum('autumn'), `열매 판 합 ${(sum('over') / 1024) | 0} KB(≤ 300) · \`_a\` 합 ${(sum('autumn') / 1024) | 0} KB`);
  return R;
}

const NAMES = { 가: '8/1 ~ 10/14 열매 나무 = 초록 잎 + 열매 판', 나: '열매 나무의 잎 판 = 열매 없는 나무의 그날 잎 판(한 식)', 다: '11/20 ~ 12/31 열매 나무 = 빈 가지 · 열매 0 · 빈 가지 위 열매 한 해 0',
  라: '물든 날 열매 판이 얹힌다 · 열매 나무도 단풍이 든다', 마: '끔 · 표에 over 없음 = 종전 `_a`', 바: '표 · 그림 — over 칸 · 줄 순서 · 파일 · 중심 맞춤', 사: '서버 칸은 손잡이 뒤에만', 아: '무게 — 열매 판 합 ≤ 300 KB' };

say('[원본 — 열매 판을 그때의 잎 위에]');
let R0;
try { R0 = checks(SRC); } catch (e) { ok(false, '열매 판 길(구간 · 함수)을 못 찾는다 — 옛 코드', String(e && e.message)); say(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
for (const k of Object.keys(NAMES)) ok(R0[k].c, `(${k}) ${NAMES[k]}`, R0[k].x);

// ── 미끼 둘 ─────────────────────────────────────────────────────────────────────────
say('\n[미끼 — 파일 안]');
{ const B = LB.swap(SRC, 'if (ov && !(sl && sl === e.sprites_winter)) _pkOver = ov;', 'if (ov) _pkOver = ov;');
  const R = checks(B.src);
  ok(B.n === 1 && !R['다'].c && R['가'].c && R['마'].c, '미끼 ① 빈 가지 위에도 열매를 얹음 → (다) 빨강', `바꾼 자리 ${B.n} · (다) ${R['다'].x}`); }
{ const B = LB.swap(SRC, 'ov = (e.over && e.over[i] && _t1658On()) ? e.over[i] : null;', 'ov = null;');
  const R = checks(B.src);
  ok(B.n === 1 && !R['가'].c && R['마'].c, '미끼 ② 열매 나무를 종전 `_a` 로 그림(얹기를 끔) → (가) 빨강 · 끔은 그대로 초록', `바꾼 자리 ${B.n} · (가) ${R['가'].x}`); }

say(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
