#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t1631-beasts.js — 호랑이(`tiger`) · 여우(`red_fox`) VARCO 그림판 (T1631 · ★재민 12-04 "사슴 좋아. 계속 만들어도 될듯" · 손잡이 `T1631_TIGER_SHEET` — '1' 만 켬 · `T1631_FOX_SHEET` — T1904 부터 켬 기본 · `'0'` 만 끔) ===
//
// ★왜: test-t1424-deer 와 같은 자를 종마다 댄다 — 굽기(블렌더)는 안 돌린다 · 굽기가 남긴 산물과 클라 정본 함수(잘라 와서 vm)를 잰다.
//  ① 그림판 규격 — 종마다 시트 여섯(서기 4 · 걷기 8 · 뛰기 8 · 풀 뜯기 4 · 쓰러짐 6 · 누움 1) · PNG 크기 = 프레임 × 판 수 · 행 여덟 · 칸마다 그림 · 같은 화소 webp 쌍
//  ② ★메타 크기 = 고증 어깨 가운데(`설계/고증_짐승.md` 추신 T1631 — 호랑이 1.00 m · 여우 0.35 m · ±2 cm) · 발 넷 미끄러짐 칸
//  ③ 목록 — `index.json` 에 tiger · red_fox 줄(제 폴더) · 이웃(사슴 · 고라니 · 멧돼지) 줄 그대로
//  ④ ★끔 — 손잡이가 없으면(사슴 손잡이는 켬 기본이어도) 호랑이 · 여우 그리기가 T1631 전(main 66bf… 길과 같은 갈래)과 호출 · 속성 차례까지 같다(sha1) · 요청 0
//  ⑤ 켬 — 종마다 시트를 읽는다(방향 여덟 = 행 0 ~ 7) · 한 종 손잡이는 그 종만
//  ⑥ 서버 손잡이 글자(종마다 읽는 자리 하나 · 호랑이 '1' 만 켬 · 여우 '0' 만 끔(T1904)) · 그림 문(`gimg-map` — webp 쌍 · 해시 주소)
// 실행: node scripts/test-t1631-beasts.js   (몇 초 · 서버 안 띄움)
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

// ── 종 표 — 모델 단위 두 수는 굽기 전에 `*_rig.glb` 에서 잰 것(앞 축 = 코 끝 → 꼬리 끝 · 어깨 = 앞다리 위 등 꼭대기 · 보고/T1631 §크기) ──
//   어깨 가운데는 `설계/고증_짐승.md` 추신 T1631(호랑이 약 100 cm · 여우 0.35 m)
const SP = {
  tiger: { knob: 'tigerSheet', env: 'T1631_TIGER_SHEET', on: false, front: 0.9987, shoulder: 0.5824, mid: 1.00, hp: 130 },
  red_fox: { knob: 'foxSheet', env: 'T1631_FOX_SHEET', on: true, front: 0.9967, shoulder: 0.5328, mid: 0.35, hp: 18 },
};
const SHEETS = { body_idle: ['idle', 4], body_walk: ['walk', 8], body_run: ['run', 8], body_eat: ['eat', 4], body_die: ['die', 6], body_lie: ['lie', 1] };
const OLD_SHA = { tiger: null, red_fox: null };   // 아래 ④ — T1631 전 클라(git 의 손잡이 없는 modelSpriteOn 줄)로 그린 차례를 같은 판에서 셈한다

const png = (() => { try { return require('pngjs').PNG; } catch (e) { return null; } })();
const ihdr = (p) => { const b = fs.readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

// ══ ① ② ③ 산물 ══════════════════════════════
function artifactChecks(A) {
  const R = [];
  const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  let idx = null;
  try { idx = JSON.parse(fs.readFileSync(path.join(A, 'index.json'), 'utf8')); } catch (e) { /* 아래에서 빨강 */ }
  add('idx', idx && idx.tiger === 'tiger/tiger_meta.json' && idx.red_fox === 'red_fox/red_fox_meta.json' && idx.deer === 'deer/deer_meta.json'
    && idx.water_deer === 'water_deer/water_deer_meta.json' && idx.wild_boar === 'wild_boar/wild_boar_meta.json',
    '③ 목록 — tiger · red_fox 는 제 폴더 · 이웃(사슴 · 고라니 · 멧돼지) 줄은 그대로', idx ? Object.keys(idx).filter((k) => k !== '_').join(' ') : '목록 못 읽음');
  const gz = rd('설계/고증_짐승.md');
  for (const [key, S] of Object.entries(SP)) {
    let m = null;
    try { m = JSON.parse(fs.readFileSync(path.join(A, key, key + '_meta.json'), 'utf8')); } catch (e) { /* 아래 */ }
    if (!m) { add('meta-' + key, false, `① ${key} 메타를 못 읽음`); continue; }
    const names = Object.keys(m.sheets || {}).sort();
    add('sheets-' + key, m.species === key && names.join(' ') === Object.keys(SHEETS).sort().join(' ') && names.every((k) => m.sheets[k].clip === SHEETS[k][0]
      && m.clips[SHEETS[k][0]] && m.clips[SHEETS[k][0]].frames === SHEETS[k][1]), `① ${key} 시트 여섯 · 클립별 판 수(서기 4 · 걷기 8 · 뛰기 8 · 풀 뜯기 4 · 쓰러짐 6 · 누움 1)`, names.join(' '));
    const dimBad = Object.keys(SHEETS).filter((k) => {
      const p = path.join(A, key, k + '.png'); if (!fs.existsSync(p)) return true;
      const [w, h] = ihdr(p); return w !== m.frameW * SHEETS[k][1] || h !== m.frameH * 8;
    });
    add('dims-' + key, dimBad.length === 0, `① ${key} PNG 크기 = 프레임 × 판 수 · 행 여덟`, dimBad.join(' ') || `${m.frameW}×${m.frameH} px`);
    let cellBad = [];
    if (png) {
      for (const k of Object.keys(SHEETS)) {
        const p = path.join(A, key, k + '.png'); if (!fs.existsSync(p)) { cellBad.push(k); continue; }
        const im = png.sync.read(fs.readFileSync(p)), n = SHEETS[k][1], cells = [];
        for (let r = 0; r < 8; r++) for (let f = 0; f < n; f++) {
          let c = 0; for (let y = r * m.frameH; y < (r + 1) * m.frameH; y++) for (let x = f * m.frameW; x < (f + 1) * m.frameW; x++) if (im.data[(y * im.width + x) * 4 + 3] > 128) c++;
          cells.push(c);
        }
        const lo = Math.min(...cells), hi = Math.max(...cells);
        if (!(lo > 30 && hi / lo < 4)) cellBad.push(`${k} ${lo}~${hi}`);
      }
    } else cellBad = ['pngjs 없음'];
    add('cells-' + key, cellBad.length === 0, `① ${key} 칸(방향 × 판)마다 그림 · 한 클립 안 크기가 한 짐승(큰 ÷ 작은 < 4)`, cellBad.join(' · '));
    try {
      const AL = require('./asset-lock.js');
      const tw = Object.keys(SHEETS).map((k) => { const p = path.join(A, key, k + '.png'), w = p.replace(/\.png$/, '.webp'); return fs.existsSync(w) && AL.pixelHash(p) === AL.pixelHash(w); });
      add('webp-' + key, tw.length === 6 && tw.every(Boolean), `① ${key} 시트 여섯 다 같은 화소 webp 쌍둥이`);
    } catch (e) { add('webp-' + key, false, `① ${key} webp 쌍둥이`, e.message); }
    const sh = m.lengthM * S.shoulder / S.front, sc = m.source && m.source.scale;
    add('size-' + key, /추신 T1631/.test(gz) && Math.abs(sh - S.mid) < 0.02 && sc && Math.abs(m.lengthM - S.front * sc) < 0.002 && m.source.sizeSrc && /고증_짐승/.test(m.source.sizeSrc),
      `② ★${key} 크기 = 고증 어깨 가운데 ${S.mid} m ± 2 cm(메타 몸길이에서 셈) · 몸 전체 한 배 · 출처 글에 고증 줄`, `어깨 ${sh.toFixed(3)} m · 길이 ${m.lengthM} · 배 ${sc}`);
    add('gait-' + key, ['walk', 'run'].every((c) => m.clips[c] && Object.values(m.clips[c].slipCm || {}).length === 4) && m.clips.run.strideM > m.clips.walk.strideM,
      `② ${key} 걷기 · 뛰기 발 넷 미끄러짐 칸 · 뛰기 보폭 > 걷기`, m.clips.run && `걷기 ${m.clips.walk.strideM} · 뛰기 ${m.clips.run.strideM} m · 뛰기 미끄러짐 최대 ${Math.max(...Object.values(m.clips.run.slipCm || { a: 0 }))} cm`);
  }
  return R;
}

// ══ ④ ⑤ 클라(정본 함수를 잘라 vm 에서) — test-t1424-deer 와 같은 틀 ══════════════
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
  vm.runInContext(DIR + '\n' + BLOCK + '\n' + MOB + '\nthis.drawMobIso = drawMobIso; this.charDirRow = charDirRow;', sandbox);
  return { sb: sandbox, calls, fetched, clock };
}
const settle = () => new Promise((r) => setTimeout(r, 0));
const sha = (x) => require('crypto').createHash('sha1').update(JSON.stringify(x)).digest('hex');
const mobs = (key) => [
  { mid: 1, type: key, _fvx: 1, _fvy: 0, hp: SP[key].hp, maxHp: SP[key].hp },
  { mid: 2, type: key, _fvx: -1, _fvy: 1, hp: 5, maxHp: SP[key].hp, vx: -40, vy: 40 },
  { mid: 3, type: key, _fvx: 0, _fvy: -1, hp: SP[key].hp, maxHp: SP[key].hp, tameOwner: 'p1', tameOwnerName: '재민' },
];
const drawAll = (W, key) => mobs(key).map((mb) => { const n0 = W.calls.length; W.sb.drawMobIso(100, 100, JSON.parse(JSON.stringify(mb))); return W.calls.slice(n0); });
// T1631 전 클라 — modelSpriteOn 줄에서 호랑이 · 여우 손잡이를 뺀 글(그 밖은 한 글자도 같다)
const BEFORE = (S40) => S40.replace(" || (uiCfg.tigerSheet && type === 'tiger') || (uiCfg.foxSheet && type === 'red_fox')", '');

async function clientChecks(A, S40, SREF) {
  const R = [];
  const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  let idx = null; const M = {};
  try { idx = JSON.parse(fs.readFileSync(path.join(A, 'index.json'), 'utf8')); for (const k of Object.keys(SP)) M[k] = JSON.parse(fs.readFileSync(path.join(A, k, k + '_meta.json'), 'utf8')); } catch (e) { /* 아래 */ }
  if (!idx || Object.keys(M).length !== 2) { add('off-bytes', false, '④ 산물을 못 읽음'); add('on-reads', false, '⑤ 산물을 못 읽음'); return R; }
  const FILES = { '/assets/animals/index.json': idx };
  for (const k of Object.keys(SP)) if (typeof idx[k] === 'string') FILES['/assets/animals/' + idx[k]] = M[k];
  // ④ 끔 — 손잡이 없음(사슴 켬 기본 · 시간이 지나도): T1631 전 클라와 같은 차례 · 요청 0
  {
    const offBad = [];
    for (const key of Object.keys(SP)) {
      const Wr = world(SREF, FILES, { deerSheet: true }, true), ref = sha(drawAll(Wr, key));
      const W0 = world(S40, FILES, { deerSheet: true }, true), off = drawAll(W0, key);
      for (let k = 0; k < 3; k++) { W0.sb.drawMobIso(100, 100, mobs(key)[0]); for (let i = 0; i < 6; i++) await settle(); }
      W0.calls.length = 0; const off2 = drawAll(W0, key);
      const other = Object.keys(SP).find((k) => k !== key), W1 = world(S40, FILES, { deerSheet: true, [SP[other].knob]: true }, true), o1 = drawAll(W1, key);
      OLD_SHA[key] = ref;
      if (!(sha(off) === ref && sha(off2) === ref && sha(o1) === ref && W0.fetched.length === 0 && Wr.fetched.length === 0)) offBad.push(`${key} ${sha(off).slice(0, 8)}↔${ref.slice(0, 8)} 요청 ${W0.fetched.length}`);
    }
    add('off-bytes', offBad.length === 0, '④ ★끔 — 손잡이 없으면(사슴 켬 · 시간이 지나도 · 다른 종 손잡이만 켜도) 호랑이 · 여우 그리기가 T1631 전 클라와 호출 · 속성 차례까지 같다(sha1) · 요청 0',
      offBad.join(' · ') || Object.entries(OLD_SHA).map(([k, v]) => `${k} ${v.slice(0, 8)}`).join(' · '));
  }
  // ⑤ 켬 — 종마다 시트를 읽는다 · 방향 여덟 = 행 0 ~ 7 · 그 종만
  {
    const bad = [];
    for (const key of Object.keys(SP)) {
      const W = world(S40, FILES, { [SP[key].knob]: true });
      for (let k = 0; k < 3; k++) { W.sb.drawMobIso(100, 100, mobs(key)[0]); for (let i = 0; i < 6; i++) await settle(); }
      const facings = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], got = [];
      for (const [fx, fy] of facings) {
        W.calls.length = 0;
        W.sb.drawMobIso(200, 150, { mid: 2, type: key, _fvx: fx, _fvy: fy, hp: SP[key].hp, maxHp: SP[key].hp });
        const di = W.calls.filter((c) => c[0] === 'drawImage').pop();
        got.push(di ? di[3] / M[key].frameH : null);
      }
      const other = Object.keys(SP).find((k) => k !== key);
      for (let k = 0; k < 3; k++) { W.calls.length = 0; W.sb.drawMobIso(100, 100, mobs(other)[0]); for (let i = 0; i < 6; i++) await settle(); }
      const otherImg = W.calls.some((c) => c[0] === 'drawImage');
      const fine = W.fetched.includes('/assets/animals/' + idx[key]) && got.join(',') === '0,1,2,3,4,5,6,7' && got.every((r, i) => r === W.sb.charDirRow(...facings[i])) && !otherImg;
      if (!fine) bad.push(`${key} 행 ${got.join('')}${otherImg ? ' · 다른 종도 시트' : ''}`);
    }
    add('on-reads', bad.length === 0, '⑤ 켬 — 종마다 시트를 읽는다(목록 → 메타 → 그림) · 방향 여덟 = 시트 행 0 ~ 7(사람과 같은 함수) · 한 종 손잡이는 그 종만', bad.join(' · '));
  }
  return R;
}

const TMPS = [];   // 미끼 사본 임시 폴더 — 판 끝에 지운다(㉑)
function copyArt() {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 't1631-')); TMPS.push(T);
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
  const S40 = rd('public/client/40-r2-sprites.js'), SREF = BEFORE(S40), AREAL = path.join(ROOT, 'public', 'assets', 'animals');
  ok(SREF !== S40 && SREF.split('function modelSpriteOn').length === 2, '⓪ T1631 전 클라 사본 — modelSpriteOn 줄에서 두 손잡이만 뺀 글(바꾼 자리 1)');

  say('\n① ② ③ 그림판 · 크기 · 목록');
  for (const r of artifactChecks(AREAL)) ok(r.ok, r.m, r.x);

  say('\n④ ⑤ 클라 — 끔 · 켬');
  for (const r of await clientChecks(AREAL, S40, SREF)) ok(r.ok, r.m, r.x);

  say('\n⑥ 서버 손잡이 · 그림 문');
  {
    const Z = rd('server/zone.js');
    for (const [key, S] of Object.entries(SP)) {
      const reads = Z.split('process.env.' + S.env).length - 1;
      const want = S.on ? `...(process.env.${S.env} === '0' ? {} : { ${S.knob}: true })` : `...(process.env.${S.env} === '1' ? { ${S.knob}: true } : {})`;   // [T1904] 여우 켬 기본(`'0'` 만 끔) · 호랑이 끔 기본('1' 만 켬)
      ok(reads === 1 && Z.includes(want), `⑥ ${key} — 읽는 자리 하나 · ${S.on ? "'0' 만 끔(켬 기본 · T1904)" : "'1' 만 켬(끔 기본)"} · 끄면 칸이 없다(welcome 바이트 동일)`, `${reads}곳`);
    }
    ok(/function modelSpriteOn\(type\) \{ return !!\([^\n]*\(uiCfg\.tigerSheet && type === 'tiger'\) \|\| \(uiCfg\.foxSheet && type === 'red_fox'\)\); \}/.test(S40), '⑥ 클라 — 두 손잡이는 `modelSpriteOn` 한 곳(산 몸 · 그림자 · 주검이 다 그 문을 지난다)');
    const G = require(path.join(ROOT, 'server', 'gimg-map.js')), map = G.build().map;
    const bad = [];
    for (const key of Object.keys(SP)) {
      for (const k of Object.keys(SHEETS)) if (!new RegExp(`^/assets/animals/${key}/${k}\\.webp\\?v=[0-9a-f]{10}$`).test(map[`/assets/animals/${key}/${k}.png`] || '')) bad.push(`${key}/${k}`);
      if (!/\?v=[0-9a-f]{10}$/.test(map[`/assets/animals/${key}/${key}_meta.json`] || '')) bad.push(`${key} 메타`);
    }
    ok(bad.length === 0, '⑥ 그림 문 — 종마다 시트 여섯이 webp 쌍둥이 주소 + 내용 해시로 · 메타도 해시 주소', bad.join(' '));
  }

  say('\n⑦ 미끼 — 같은 자를 다른 몸에 대어 빨강이어야 한다(자명 통과 금지 · 사본은 임시 폴더)');
  {
    // 미끼 1 — 호랑이를 머리–몸(1.95 m)에 맞춰 구운 꼴(몸길이 → 2.6 m · 어깨 1.52 m) → 크기 줄 빨강 · 규격 · 목록 · 여우는 초록
    const A1 = copyArt(), mf = path.join(A1, 'tiger', 'tiger_meta.json'), L = JSON.parse(fs.readFileSync(mf, 'utf8')).lengthM;
    const s1 = swap(mf, `"lengthM": ${L}`, '"lengthM": 2.6');
    const r1 = redIds(artifactChecks(A1));
    ok(s1 === 1 && r1.join(' ') === 'size-tiger', '미끼 1 — 다른 크기로 구운 호랑이 메타(몸길이 → 2.6 m) → 호랑이 크기 줄만 빨강 · 바꾼 자리 ' + s1, r1.join(' '));
    // 미끼 2 — 끔인데 호랑이를 시트로 그리는 사본(손잡이를 안 보는 modelSpriteOn) → 끔 줄 빨강 · 켬 줄 초록
    const from = "(uiCfg.tigerSheet && type === 'tiger')", S2 = S40.replace(from, "(type === 'tiger')"), s2 = S40.split(from).length - 1;
    const c2 = redIds(await clientChecks(AREAL, S2, SREF));
    ok(s2 === 1 && c2.includes('off-bytes'), '미끼 2 — 손잡이를 안 보고 호랑이를 시트로 그리는 사본 → 끔 줄 빨강 · 바꾼 자리 ' + s2, c2.join(' '));
  }

  for (const T of TMPS) fs.rmSync(T, { recursive: true, force: true });
  say(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
