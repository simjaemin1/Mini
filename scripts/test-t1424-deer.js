#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3
// === scripts/test-t1424-deer.js — 사슴(`deer`) VARCO 그림판 (T1424 · ★재민 11-21 "저번 사슴 모델처럼 다른 모델도 클로드 세션이 담당" · 손잡이 `T1424_DEER_SHEET` — T1631 부터 켬 기본 · `'0'` 만 끔) ===
//
// ★왜: 사슴 그림판은 세션이 VARCO 3D 를 직접 몰아 만든 첫 몸이다. 그림판(8방향 × 동작 여섯) · 크기 · 끔 · 켬을 **기계가** 잰다 —
//   "돌려 봤다"가 아니라 이 파일이 말한다. 굽기(블렌더)는 안 돌린다 — 굽기가 남긴 산물과 클라 정본 함수(잘라 와서 vm)를 잰다(test-model-intake 와 같은 길).
//
//  ① 그림판 규격 — 시트 여섯(서기 4 · 걷기 8 · 뛰기 4 · 풀 뜯기 4 · 쓰러짐 6 · 누움 1) · PNG 크기 = 프레임 × 판 수 · 행 여덟 · 칸마다 그림 · 같은 화소 webp 쌍
//  ② ★메타 크기 = 고증 어깨높이 — `설계/고증_짐승.md` 사슴 추신의 어깨 범위(80~100 cm)를 그 파일에서 읽어 와(사본 0) 메타 몸길이에서 셈한 어깨가 범위 안 · 가운데(0.90)
//  ③ 목록 — `index.json` 에 deer 줄(제 폴더) · 이웃(고라니 · 멧돼지) 줄은 그대로
//  ④ ★끔 — 손잡이가 없으면 사슴 · 늑대 그리기가 종전과 호출 · 속성 차례까지 같다(sha1 · test-model-intake 와 같은 자) · 목록 요청 0 · 목록에 deer 줄이 있어도
//  ⑤ 켬 — 사슴 칸이 시트를 읽는다(그림 · 방향 행 · 발밑) · 그림자 = 메타 몸 크기 · 주검 = 쓰러짐 뒤 누운 판 · 멧돼지는 그대로 점선(손잡이는 사슴만)
//  ⑥ 서버 손잡이 글자 · 그림 문(`gimg-map` — webp 쌍 · 해시 주소)
// 실행: node scripts/test-t1424-deer.js   (몇 초 · 서버 안 띄움)
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] 서버 파일(gimg-map)을 부르므로 central 없이 — 닿지 않는 주소
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const say = (m) => console.log(m);

// ── 하네스가 쥔 모델 단위 두 수 — 굽기가 `deer_rig.glb` 에서 잰 것(계측/T1424_검사_varco.json · 보고/T1424 §크기) ──
//   앞 축(코 끝 → 꼬리 끝) 0.9241 · 어깨(등 꼭대기) 0.652. 메타 몸길이(= 앞 축 × 굽기 배)에서 어깨를 셈한다(다른 크기로 구우면 둘이 같이 달라진다).
const MODEL_FRONT = 0.9241, MODEL_SHOULDER = 0.652;
const SHEETS = { body_idle: ['idle', 4], body_walk: ['walk', 8], body_run: ['run', 4], body_eat: ['eat', 4], body_die: ['die', 6], body_lie: ['lie', 1] };
const OLD_SHA = '1d560ddace373c96880d414301b6eb54a532ed56';   // test-model-intake ④ 와 같은 자 — 66bf163d 의 drawMobIso(사슴 · 늑대 갈래)가 그리던 호출 · 속성 쓰기 차례

// 고증 줄(`설계/고증_짐승.md` 사슴 추신)에서 어깨높이 범위 — 사본 0
function shoulderRange() {
  const m = /\| 어깨높이 \| \*\*(\d+)~(\d+) cm\*\*/.exec(rd('설계/고증_짐승.md'));
  return m ? [+m[1] / 100, +m[2] / 100] : null;
}

const png = (() => { try { return require('pngjs').PNG; } catch (e) { return null; } })();
const ihdr = (p) => { const b = fs.readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

// ══ ① ② ③ 산물(루트 = public/assets/animals 또는 그 사본) ══════════════════════════════
function artifactChecks(A) {
  const R = [];
  const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  let idx = null, m = null;
  try { idx = JSON.parse(fs.readFileSync(path.join(A, 'index.json'), 'utf8')); } catch (e) { /* 아래에서 빨강 */ }
  add('idx', idx && idx.deer === 'deer/deer_meta.json' && idx.water_deer === 'water_deer/water_deer_meta.json' && idx.wild_boar === 'wild_boar/wild_boar_meta.json',
    '③ 목록 — deer 는 제 폴더 · 이웃(고라니 · 멧돼지) 줄은 그대로', idx ? Object.keys(idx).filter((k) => k !== '_').join(' ') : '목록 못 읽음');
  try { m = JSON.parse(fs.readFileSync(path.join(A, 'deer', 'deer_meta.json'), 'utf8')); } catch (e) { /* 아래에서 빨강 */ }
  if (!m) { add('meta', false, '① 사슴 메타를 못 읽음'); return R; }
  const names = Object.keys(m.sheets || {}).sort();
  add('sheets', names.join(' ') === Object.keys(SHEETS).sort().join(' ') && names.every((k) => m.sheets[k].clip === SHEETS[k][0]
    && m.clips[SHEETS[k][0]] && m.clips[SHEETS[k][0]].frames === SHEETS[k][1]), '① 시트 여섯 · 클립별 판 수(서기 4 · 걷기 8 · 뛰기 4 · 풀 뜯기 4 · 쓰러짐 6 · 누움 1)', names.join(' '));
  const dimBad = Object.keys(SHEETS).filter((k) => {
    const p = path.join(A, 'deer', k + '.png'); if (!fs.existsSync(p)) return true;
    const [w, h] = ihdr(p); return w !== m.frameW * SHEETS[k][1] || h !== m.frameH * 8;
  });
  add('dims', dimBad.length === 0, '① PNG 크기 = 프레임 × 판 수 · 행 여덟(방향)', dimBad.join(' ') || `${m.frameW}×${m.frameH} px`);
  // 칸(방향 × 판)마다 그림이 있고 한 클립 안 크기가 한 짐승
  let cellBad = [];
  if (png) {
    for (const k of Object.keys(SHEETS)) {
      const p = path.join(A, 'deer', k + '.png'); if (!fs.existsSync(p)) { cellBad.push(k); continue; }
      const im = png.sync.read(fs.readFileSync(p)), n = SHEETS[k][1], cells = [];
      for (let r = 0; r < 8; r++) for (let f = 0; f < n; f++) {
        let c = 0; for (let y = r * m.frameH; y < (r + 1) * m.frameH; y++) for (let x = f * m.frameW; x < (f + 1) * m.frameW; x++) if (im.data[(y * im.width + x) * 4 + 3] > 128) c++;
        cells.push(c);
      }
      const lo = Math.min(...cells), hi = Math.max(...cells);
      if (!(lo > 100 && hi / lo < 4)) cellBad.push(`${k} ${lo}~${hi}`);
    }
  } else cellBad = ['pngjs 없음'];
  add('cells', cellBad.length === 0, '① 칸(방향 × 판)마다 그림이 있고 한 클립 안 크기가 한 짐승(가장 큰 ÷ 가장 작은 < 4)', cellBad.join(' · '));
  try {
    const AL = require('./asset-lock.js');
    const tw = Object.keys(SHEETS).map((k) => { const p = path.join(A, 'deer', k + '.png'), w = p.replace(/\.png$/, '.webp'); return fs.existsSync(w) && AL.pixelHash(p) === AL.pixelHash(w); });
    add('webp', tw.length === 6 && tw.every(Boolean), '① 시트 여섯 다 같은 화소 webp 쌍둥이(잠금 자 화소 해시)');
  } catch (e) { add('webp', false, '① webp 쌍둥이', e.message); }
  // ② 크기 = 고증 어깨
  const rg = shoulderRange(), sh = m.lengthM * MODEL_SHOULDER / MODEL_FRONT, mid = rg ? (rg[0] + rg[1]) / 2 : NaN;
  add('size-shoulder', rg && sh >= rg[0] && sh <= rg[1] && Math.abs(sh - mid) < 0.02, '② ★크기 = 고증 어깨높이 — 메타 몸길이에서 셈한 어깨가 고증 줄(80~100 cm) 안 · 가운데 ±2 cm', rg ? `어깨 ${sh.toFixed(3)} m · 범위 ${rg.join(' ~ ')}` : '고증 줄을 못 읽음');
  const sc = m.source && m.source.scale;
  add('size-consistent', sc && Math.abs(m.lengthM - MODEL_FRONT * sc) < 0.002 && Math.abs(m.heightM - 0.998 * sc) < 0.005 && m.source.sizeSrc && /고증_짐승/.test(m.source.sizeSrc)
    && m.clips.walk.strideM > 0.5 && m.clips.run.strideM > m.clips.walk.strideM, '② 몸 전체가 한 배(길이 = 앞 축 × 굽기 배 · 키 = 뿔 끝 × 배) · 출처 글에 고증 줄 · 보폭도 그 배', `배 ${sc} · 길이 ${m.lengthM} · 키 ${m.heightM}`);
  add('stride', m.clips.walk.frames === 8 && m.clips.run.frames === 4 && Object.values(m.clips.walk.slipCm || {}).length === 4 && Object.values(m.clips.run.slipCm || {}).length === 4 && Math.max(...Object.values(m.clips.run.slipCm)) < 10,
    '② 걷기 8 · 뛰기 4(T1631 — 속보 `deer_trot` · 질주 13 m/s 에서 판마다 1.3 장 이상) · 발 넷의 미끄러짐 칸 · 뛰기 미끄러짐 10 cm 밑(옛 갤럽 18.8)', m.clips.walk && `보폭 ${m.clips.walk.strideM} · ${m.clips.run.strideM} m`);
  return R;
}

// ══ ④ ⑤ 클라(정본 함수를 잘라 vm 에서) ══════════════════════════════════════════════════
const ANIM = require(path.join(ROOT, 'public', 'animals.js')).ANIMALS;
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error('표식 없음: ' + a); return src.slice(i, j); };
const S42 = rd('public/client/42-r2-char.js');
const DIR = cut(S42, '  function charDirRow(fx, fy) {', '\n  }\n') + '\n  }\n';
function world(S40, files, ui, sets) {
  const calls = [], fetched = [], clock = { t: 1000 };
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? (...a) => { calls.push([k, ...a]); } : undefined)), set: (t, k, v) => { if (sets) calls.push(['=' + String(k), v]); else t[k] = v; return true; } });
  const sandbox = {
    ctx, uiCfg: Object.assign({}, ui || {}), Math, JSON, console, Promise, performance: { now: () => clock.t },
    window: { Animals: { ANIMALS: ANIM } },
    fetch: (u) => { fetched.push(u); const f = files[u]; return Promise.resolve({ ok: !!f, json: () => Promise.resolve(f ? JSON.parse(JSON.stringify(f)) : null) }); },
    _gfetch: (u, o) => sandbox.fetch(u, o),
    _gsrc: (im, u) => { im.src = u; },
    Image: function () { const self = this; Object.defineProperty(this, 'src', { set(v) { self._src = v; Promise.resolve().then(() => self.onload && self.onload()); }, get() { return self._src; } }); },
  };
  vm.createContext(sandbox);
  const BLOCK = cut(S40, '  // ═══ ★[T1194 모델 시트]', '  // ═══ ★[T1194] 끝 ═══'), MOB = cut(S40, '  function drawMobIso(x, y, mob) {', '  // Phase 5-8: 입체 나무');
  vm.runInContext(DIR + '\n' + BLOCK + '\n' + MOB + '\nthis.drawMobIso = drawMobIso; this.charDirRow = charDirRow; this.drawModelCorpse = drawModelCorpse;', sandbox);
  return { sb: sandbox, calls, fetched, clock };
}
const settle = () => new Promise((r) => setTimeout(r, 0));
const sha = (x) => require('crypto').createHash('sha1').update(JSON.stringify(x)).digest('hex');
const MOBS4 = [
  { mid: 1, type: 'deer', _fvx: 1, _fvy: 0, hp: 30, maxHp: 30 },
  { mid: 2, type: 'deer', _fvx: -1, _fvy: 1, hp: 12, maxHp: 30, vx: -40, vy: 40 },
  { mid: 3, type: 'deer', _fvx: 0, _fvy: -1, hp: 30, maxHp: 30, tameOwner: 'p1', tameOwnerName: '재민' },
  { mid: 4, type: 'wolf', _fvx: 1, _fvy: 1, hp: 5, maxHp: 20 },
];
const draw4 = (W) => MOBS4.map((mb) => { const n0 = W.calls.length; W.sb.drawMobIso(100, 100, JSON.parse(JSON.stringify(mb))); return W.calls.slice(n0); });

async function clientChecks(A, S40) {
  const R = [];
  const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  let idx = null, M = null;
  try { idx = JSON.parse(fs.readFileSync(path.join(A, 'index.json'), 'utf8')); M = JSON.parse(fs.readFileSync(path.join(A, 'deer', 'deer_meta.json'), 'utf8')); } catch (e) { /* 아래 */ }
  if (!idx || !M) { add('off-bytes', false, '④ 산물을 못 읽음'); add('on-reads', false, '⑤ 산물을 못 읽음'); return R; }
  const FILES = { '/assets/animals/index.json': idx };
  if (typeof idx.deer === 'string') FILES['/assets/animals/' + idx.deer] = M;
  // ④ 끔 — 손잡이 없음(목록에 deer 줄이 있어도): 종전 바이트 · 요청 0 / 고라니 손잡이만 켜도 같다
  {
    const W0 = world(S40, FILES, {}, true), off = draw4(W0);
    for (let k = 0; k < 3; k++) { W0.sb.drawMobIso(100, 100, { mid: 9, type: 'deer', _fvx: 1, _fvy: 0, hp: 30, maxHp: 30 }); for (let i = 0; i < 6; i++) await settle(); }
    W0.calls.length = 0; const off2 = draw4(W0);
    const W1 = world(S40, FILES, { waterDeer: true }, true), wd = draw4(W1);
    add('off-bytes', sha(off) === OLD_SHA && sha(off2) === OLD_SHA && W0.fetched.length === 0 && sha(wd) === OLD_SHA && W1.fetched.length === 0,
      '④ ★끔 — 손잡이 없으면(목록에 deer 줄이 있어도 · 시간이 지나도) 사슴 · 늑대 그리기가 종전과 호출 · 속성 차례까지 같다(sha1) · 요청 0 · 고라니 손잡이만 켜도 같다', `${sha(off).slice(0, 8)} · 요청 ${W0.fetched.length}`);
  }
  // ⑤ 켬 — 사슴이 시트로
  {
    const W = world(S40, FILES, { deerSheet: true });
    for (let k = 0; k < 3; k++) { W.sb.drawMobIso(100, 100, { mid: 1, type: 'deer', _fvx: 1, _fvy: 0, hp: 30, maxHp: 30 }); for (let i = 0; i < 6; i++) await settle(); }
    const facings = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], got = [];
    W.calls.length = 0;
    for (const [fx, fy] of facings) {
      W.calls.length = 0;
      W.sb.drawMobIso(200, 150, { mid: 2, type: 'deer', _fvx: fx, _fvy: fy, hp: 30, maxHp: 30 });
      const di = W.calls.filter((c) => c[0] === 'drawImage').pop();
      got.push(di ? di[3] / M.frameH : null);
    }
    W.calls.length = 0;
    W.sb.drawMobIso(200, 150, { mid: 2, type: 'deer', _fvx: 1, _fvy: 0, hp: 30, maxHp: 30 });
    const di = W.calls.filter((c) => c[0] === 'drawImage')[0], el = W.calls.filter((c) => c[0] === 'ellipse')[0];
    const reads = W.fetched.includes('/assets/animals/' + idx.deer) && !!di && got.join(',') === '0,1,2,3,4,5,6,7' && got.every((r, i) => r === W.sb.charDirRow(...facings[i]))
      && di[4] === M.frameW && di[5] === M.frameH && di[6] === Math.round(200 - M.anchorX) && di[7] === Math.round(155 - M.anchorY);
    add('on-reads', reads, '⑤ 켬 — 사슴 칸이 시트를 읽는다(목록 → 메타 → 그림) · 방향 여덟 = 시트 행 0 ~ 7(사람과 같은 함수) · 발밑 = 옛 사슴 그림자 가운데(y + 5) · 프레임 크기는 메타', di ? `(${di[6]}, ${di[7]}) · 행 ${got.join('')}` : '그림 0');
    // 그림자 = 메타 몸 크기 — 반지름 곱 = (길이 × 16) × (폭 × 16)(특잇값 곱 = 행렬식 · 방향에 안 달림)
    const want = M.lengthM * 16 * M.widthM * 16;
    add('on-shadow', el && Math.abs(el[3] * el[4] - want) < 0.5, '⑤ 그림자 = 메타 몸 크기(길이 × 폭)의 땅 위 타원 — 옛 사슴 타원(10 × 4)이 아니다', el ? `${(el[3] * el[4]).toFixed(1)} ↔ ${want.toFixed(1)} px²` : '타원 0');
    // 주검 = 쓰러짐 뒤 누운 판(마지막 판)
    W.calls.length = 0;
    W.sb.drawModelCorpse(300, 200, { cid: 'c1', mobType: 'deer', x: 1e6, y: 1e6 });   // 곁에 몸이 없다 = 처음부터 누운 판
    const c0 = W.calls.filter((c) => c[0] === 'drawImage').pop();
    W.clock.t += 60000; W.calls.length = 0;
    W.sb.drawModelCorpse(300, 200, { cid: 'c2', mobType: 'deer', x: 1e6, y: 1e6 });
    const cL = W.calls.filter((c) => c[0] === 'drawImage').pop(), nD = M.clips.die.frames;
    add('on-corpse', cL && cL[2] === (nD - 1) * M.frameW && c0 && c0[2] === (nD - 1) * M.frameW && cL[1] && cL[1]._src && /body_die/.test(cL[1]._src), '⑤ 주검 = 쓰러짐 시트의 마지막 판(누운 몸) · 곁에 몸이 없으면 처음부터 그 판', cL ? `열 ${cL[2] / M.frameW}/${nD - 1}` : '그림 0');
    // 켬이어도 멧돼지(T1194 미리보기 길)는 점선 · 늑대는 도형 — 손잡이는 사슴 하나
    W.calls.length = 0;
    for (let k = 0; k < 3; k++) { W.sb.drawMobIso(100, 100, { mid: 7, type: 'wild_boar', _fvx: 1, _fvy: 0, hp: 60, maxHp: 60 }); for (let i = 0; i < 6; i++) await settle(); }
    const nb = W.calls.length;
    W.sb.drawMobIso(100, 100, JSON.parse(JSON.stringify(MOBS4[3])));
    const wolf = W.calls.slice(nb);
    add('on-only-deer', !W.calls.slice(0, nb).some((c) => c[0] === 'drawImage') && wolf.some((c) => c[0] === 'ellipse') && !wolf.some((c) => c[0] === 'drawImage'), '⑤ 손잡이는 사슴 하나 — 멧돼지는 점선 칸 · 늑대는 옛 도형 그대로');
  }
  return R;
}

// ══ 미끼 사본 — 바꿀 자리 정확히 1곳(센다) · 사본으로 같은 자를 다시 돌려 어느 줄이 빨강인가 단언 ══════════════
const TMPS = [];   // 미끼 사본 임시 폴더 — 판 끝에 지운다(㉑)
function copyArt() {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 't1424-')); TMPS.push(T);
  fs.cpSync(path.join(ROOT, 'public', 'assets', 'animals'), path.join(T, 'animals'), { recursive: true });
  return path.join(T, 'animals');
}
function swap(file, from, to) {
  const s = fs.readFileSync(file, 'utf8'), sites = s.split(from).length - 1;
  fs.writeFileSync(file, s.replace(from, () => to));
  return sites;
}
const redIds = (R) => R.filter((r) => !r.ok).map((r) => r.id).sort();

(async () => {
  const S40 = rd('public/client/40-r2-sprites.js'), AREAL = path.join(ROOT, 'public', 'assets', 'animals');

  say('\n① ② ③ 그림판 · 크기 · 목록');
  const art = artifactChecks(AREAL);
  for (const r of art) ok(r.ok, r.m, r.x);

  say('\n④ ⑤ 클라 — 끔 · 켬');
  const cli = await clientChecks(AREAL, S40);
  for (const r of cli) ok(r.ok, r.m, r.x);

  say('\n⑥ 서버 손잡이 · 그림 문');
  {
    const Z = rd('server/zone.js');
    const reads = Z.split('process.env.T1424_DEER_SHEET').length - 1;
    ok(reads === 1 && Z.includes("...(process.env.T1424_DEER_SHEET === '0' ? {} : { deerSheet: true })"), "⑥ 읽는 자리 하나 · '0' 만 끔(켬 기본 · T1631) · 끄면 칸이 없다(welcome 바이트 동일)", `${reads}곳`);
    ok(/function modelSpriteOn\(type\) \{ return !!\(uiCfg\.modelSprites \|\| \(uiCfg\.waterDeer && type === 'water_deer'\) \|\| \(uiCfg\.deerSheet && type === 'deer'\)(?: \|\| \(uiCfg\.\w+Sheet && type === '\w+'\))*\); \}/.test(S40), '⑥ 클라 — 사슴 손잡이는 `modelSpriteOn` 한 곳(산 몸 · 그림자 · 주검이 다 그 문을 지난다)');
    const G = require(path.join(ROOT, 'server', 'gimg-map.js')), map = G.build().map;
    const bad = Object.keys(SHEETS).filter((k) => !new RegExp('^/assets/animals/deer/' + k + '\\.webp\\?v=[0-9a-f]{10}$').test(map['/assets/animals/deer/' + k + '.png'] || ''));
    ok(bad.length === 0 && /\?v=[0-9a-f]{10}$/.test(map['/assets/animals/deer/deer_meta.json'] || ''), '⑥ 그림 문 — 사슴 시트 여섯이 webp 쌍둥이 주소 + 내용 해시로 · 메타도 해시 주소', bad.join(' '));
  }

  say('\n⑦ 미끼 — 같은 자를 다른 몸에 대어 빨강이어야 한다(자명 통과 금지 · 사본은 임시 폴더)');
  {
    // 미끼 1 — 다른 크기로 구우면(머리–몸 1.6 m 에 맞춘 `--length 1.648` 꼴 · 어깨 1.16 m) 크기 줄이 빨강
    const A1 = copyArt(); const s1 = swap(path.join(A1, 'deer', 'deer_meta.json'), '"lengthM": 1.276', '"lengthM": 1.648');
    const r1 = redIds(artifactChecks(A1));
    ok(s1 === 1 && r1.includes('size-shoulder') && r1.includes('size-consistent') && !r1.includes('idx') && !r1.includes('sheets'),
      '미끼 1 — 다른 크기로 구운 메타(몸길이 1.276 → 1.648) → 크기 줄 빨강 · 규격 · 목록은 그대로 초록 · 바꾼 자리 ' + s1, r1.join(' '));
    // 미끼 2 — 목록(index.json)에서 사슴 줄을 빼면 목록 줄 빨강 · 켬에서 사슴이 시트를 못 읽는다
    const A2 = copyArt(); const s2 = swap(path.join(A2, 'index.json'), ' "deer": "deer/deer_meta.json",\n', '');
    const r2 = redIds(artifactChecks(A2)), c2 = redIds(await clientChecks(A2, S40));
    ok(s2 === 1 && r2.includes('idx') && c2.includes('on-reads') && !c2.includes('off-bytes'),
      '미끼 2 — 목록에서 deer 줄을 뺀 사본 → 목록 줄 · 켬에서 시트 읽기 줄 빨강 · 끔 줄은 초록 · 바꾼 자리 ' + s2, `${r2.join(' ')} | ${c2.join(' ')}`);
    // 미끼 3 — 끔인데 그림판을 읽으면(`modelSpriteOn` 이 손잡이를 안 보는 사본) 끔 줄 빨강
    const S3 = S40.replace("(uiCfg.deerSheet && type === 'deer')", "(type === 'deer')"), s3 = S40.split("(uiCfg.deerSheet && type === 'deer')").length - 1;
    const c3 = redIds(await clientChecks(AREAL, S3));
    ok(s3 === 1 && S3 !== S40 && c3.includes('off-bytes') && c3.includes('on-only-deer') === false && c3.includes('on-reads') === false,
      '미끼 3 — 손잡이를 안 보고 사슴을 시트로 그리는 사본 → 끔 줄 빨강 · 켬 줄은 초록 · 바꾼 자리 ' + s3, c3.join(' '));
  }

  for (const T of TMPS) fs.rmSync(T, { recursive: true, force: true });
  say(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
