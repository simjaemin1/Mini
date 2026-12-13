#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2043-game-preserve.js — 사냥 고기 훈제(T2043 · 손잡이 `T2043_GAME_PRESERVE` 켬 기본 · `=0` = 종전) · 가죽 붙이 곳간 줄(`T2043_HIDE_LINES=1` 만 켬 · 끔 기본) · 정본 모듈 · 자식 판 · 미끼 둘 ======
//
// ★왜 [T2043 · T2036 봇 판 갈 곳 4/11] 주운 사냥 고기가 훈제를 못 탔고(`spoil.PRESERVE.smoke_meat` `from: 'meat_raw'`) ·
//   가죽 붙이는 곳간 넣기 표(`villages.PV_DEPOSIT_MAP`)에 줄이 없어 곳간 · 거래소 · 게시판이 안 받았다.
//   ① [상황] 켬(미설정) — 훈제 `from` 에 사냥 고기(`game-meat.RAW` 키) · 산출 = 넣은 고기의 훈제 품목 · `meat_raw` 는 종전 훈제육 그대로
//   ② ★식량 환산 비 같음 — 훈제 품목 열량 ÷ 원물 열량 = 훈제육 ÷ 날고기(= 1 · 공짜로 안 분다) · 곳간 단위 비도 같다 · 무게 비 = 훈제 잔량비
//   ③ ★곳간 줄(가죽 붙이는 `T2043_HIDE_LINES=1` 판 · 기본 판은 가죽 줄 0 — 정본 게시 수가 갈려 끔 기본) — 훈제 사냥 고기 → econ `smoked_meat`(대표 품목은 종전 훈제육) · econ 재화가 있는 가죽 붙이(leather · fur · bone · feather)는 항등 ·
//      econ 에 없는 것(horn · ivory)은 줄 없음 · 실제 넣기(`playerVillageDeposit`)가 받고 / 거절한다 · 게시판 · 거래소 파생(`events.buildDeliverable`)에 든다
//   ⑤ [T2051] 훈제 두 품목 그림 = 훈제육 그림 빌림(`icons.lock.json` `_가공같은그림` · 새 PNG 0) · ⑥ [T2051] 거절 글 둘(곳간 종류는 표에서 · 거래 표 밖 물건 = "거래하지 않습니다")
//   ④ 되돌림 `=0` — `from` 이 종전 글자('meat_raw') · `outBy` 없음 · 새 품목 0 · 표에 새 줄 0 · 사냥 고기로는 훈제를 못 푼다
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리 하나씩): flat(산출을 종전 훈제육으로 — 1,200 kcal 고기가 1,500 kcal 훈제육 → ②) · horn(econ 에 없는 뿔에 줄 → ③)
// 실행: node scripts/test-t2043-game-preserve.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2043_TB_MODE || '';
const MUT_SWAP = {
  flat: ['game-meat.js', "for (const raw of Object.keys(RAW)) o[raw] = smokedId(raw); return o; }", "for (const raw of Object.keys(RAW)) o[raw] = 'smoked_meat'; return o; }"],
  horn: ['villages.js', "for (const k of ['leather', 'fur', 'bone', 'feather'])", "for (const k of ['leather', 'fur', 'bone', 'feather', 'horn'])"],
};
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2043_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) { if (src.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + MUT); src = src.split(needle).join(rep); } return orig.call(this, src, fn); };
  }
  const S = require(path.join(ROOT, 'server/spoil.js')), K = require(path.join(ROOT, 'server/kcal.js')), W = require(path.join(ROOT, 'server/weights.js'));
  const GM = require(path.join(ROOT, 'server/game-meat.js')), V = require(path.join(ROOT, 'server/villages.js')), Ev = require(path.join(ROOT, 'server/events.js'));
  const r = S.PRESERVE.smoke_meat, M = V.playerVillageDepositMap(), D = Ev.buildDeliverable(M);
  const out = { from: r.from, outBy: r.outBy || null, raws: Object.keys(GM.RAW), items: {}, res: {}, pv: {}, dep: {}, deliv: {} };
  for (const raw of ['meat_raw', ...Object.keys(GM.RAW)]) { const x = S.resolveFrom(r, { [raw]: 3 }); out.res[raw] = x ? { from: x.from, out: x.out } : null; }
  const rows = ['meat_raw', 'smoked_meat', ...Object.keys(GM.RAW), ...Object.keys(r.outBy || {}).map((k) => r.outBy[k])];
  for (const id of rows) out.items[id] = { kcal: K.kcalOf(id), kg: W.kgOf(id), u: K.econUnitsOf(id, 1), shelf: S.PRESERVED_ITEMS[id] ? S.PRESERVED_ITEMS[id].shelf : null, ko: S.PRESERVED_ITEMS[id] ? S.PRESERVED_ITEMS[id].ko : null };
  for (const k of ['smoked_meat', ...Object.keys(GM.smokeItems()), 'smoked_meat_game', 'leather', 'fur', 'bone', 'feather', 'horn', 'ivory', 'hide']) out.pv[k] = M[k] || null;
  const uo = (item, n) => { const b = K.econUnitsOf(item, n); return b > 0 ? b : n; };
  for (const [k, n] of [['leather', 2], ['fur', 1], ['bone', 3], ['feather', 2], ['horn', 2], ['ivory', 1], ['smoked_meat_game', 2], ['smoked_meat', 2]]) {
    const vil = { econ: { storage: {} } }, inv = { [k]: n };
    const d = V.playerVillageDeposit(vil, inv, { [k]: n }, uo);
    out.dep[k] = { ok: !!d.ok, st: vil.econ.storage, left: inv[k] };
  }
  out.deliv = { smokedItems: D.items.get('smoked_meat') || [], toEconSmoked: D.toEcon.get('smoked_meat') || null, fromEcon: ['leather', 'fur', 'bone', 'feather', 'horn', 'ivory'].filter((k) => D.fromEcon.has(k)) };
  // ★[T2051] 그림 빌림 · 거절 글 둘
  const fs = require('fs'), LOCK = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/icons.lock.json'), 'utf8'));
  out.icon = { tbl: LOCK['_가공같은그림'] || {}, png: {}, client: /L\['_가공같은그림'\]/.test(fs.readFileSync(path.join(ROOT, 'public/client/43-i-icon.js'), 'utf8')) };
  for (const id of [...Object.keys(GM.smokeItems()), 'smoked_meat']) out.icon.png[id] = fs.existsSync(path.join(ROOT, 'public/assets/icons', id + '.png'));
  out.kinds = V.pvKindsText();
  { const r = V.playerVillageDeposit({ econ: { storage: {} } }, { horn: 1 }, { horn: 1 }); out.depErr = r.err || ''; }
  const T = require(path.join(ROOT, 'server/trade.js')), L = { deliverable: D };
  out.trErr = {}; for (const k of ['horn', 'leather', 'smoked_meat']) { const r = T.exchange({ ledger: L, econV2: null, vil: { econ: { storage: {} } }, vid: 0, inventory: { [k]: 1 }, giveRes: k, takeRes: 'food', giveQty: 3 }); out.trErr[k] = r.err || ''; }
  out.qErr = {}; for (const k of ['horn']) { let r = {}; try { r = T.quote(L, null, { econ: { storage: {} } }, 0, k, 'food', 1) || {}; } catch (e) { r = { err: 'THROW ' + e.message }; } out.qErr[k] = r.err || ''; }   // ★[T2054] 견적 쪽 같은 말
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };
  const env0 = Object.assign({}, process.env); delete env0.T2043_GAME_PRESERVE; delete env0.T2043_HIDE_LINES; delete env0.NODE_OPTIONS;
  const run = (extra) => {
    const p = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, env0, { T2043_TB_MODE: '1' }, extra || {}), encoding: 'utf8', maxBuffer: 16 << 20, timeout: 120000 });
    const line = (p.stdout || '').split('\n').find((l) => l.startsWith('@@'));
    if (!line) { console.log((p.stderr || '').slice(-1500)); return null; }
    return JSON.parse(line.slice(2));
  };
  const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);
  const verdicts = (R) => {   // 판정 넷 — 본 판과 미끼 판이 같은 함수를 부른다
    const v = {};
    const ob = R.outBy || {};
    v.on = Array.isArray(R.from) && R.from[0] === 'meat_raw' && R.raws.every((x) => R.from.indexOf(x) >= 0) && R.raws.every((x) => ob[x]) &&
      R.res.meat_raw && R.res.meat_raw.out === 'smoked_meat' && R.raws.every((x) => R.res[x] && R.res[x].from === x && R.res[x].out === ob[x]);
    const base = R.items.smoked_meat.kcal / R.items.meat_raw.kcal, baseU = R.items.smoked_meat.u / R.items.meat_raw.u, baseKg = R.items.smoked_meat.kg / R.items.meat_raw.kg;
    v.ratio = R.raws.every((x) => { const o = R.items[ob[x]]; return o && near(o.kcal / R.items[x].kcal, base) && near(o.u / R.items[x].u, baseU) && near(o.kg / R.items[x].kg, baseKg) && o.shelf === R.items.smoked_meat.shelf; });
    v.pv = R.raws.every((x) => R.pv[ob[x]] === 'smoked_meat') && ['leather', 'fur', 'bone', 'feather'].every((k) => R.pv[k] === k) && !R.pv.horn && !R.pv.ivory &&
      R.dep.leather.ok && R.dep.leather.st.leather === 2 && R.dep.bone.ok && R.dep.fur.ok && R.dep.feather.ok && !R.dep.horn.ok && R.dep.horn.left === 2 && !R.dep.ivory.ok &&
      R.dep.smoked_meat_game.ok && near(R.dep.smoked_meat_game.st.smoked_meat / R.dep.smoked_meat.st.smoked_meat, R.items.meat_game.kcal / R.items.meat_raw.kcal, 1e-4) &&
      R.deliv.toEconSmoked === 'smoked_meat' && R.raws.every((x) => R.deliv.smokedItems.indexOf(ob[x]) >= 0) && R.deliv.fromEcon.join() === 'leather,fur,bone,feather';
    return v;
  };

  console.log('\n[① 켬(미설정) — 사냥 고기가 훈제를 탄다]');
  const A0 = run();
  ok(A0 && ['leather', 'fur', 'bone', 'feather', 'horn', 'ivory'].every((k) => !A0.pv[k]) && !A0.dep.leather.ok && A0.deliv.fromEcon.length === 0, '기본 판 — 가죽 붙이 줄 0(끔 기본 · 게시판 `fromEcon` 무변)', A0 && JSON.stringify(A0.deliv.fromEcon));
  ok(A0 && Object.keys(A0.outBy || {}).length > 0 && A0.raws.every((x) => A0.pv[A0.outBy[x]] === 'smoked_meat'), '기본 판 — 훈제 줄은 켬(econ 칸 `smoked_meat` 은 종전부터 있어 `fromEcon` 무변)');
  const A = run({ T2043_HIDE_LINES: '1' });
  if (!A) { ok(false, '자식 판 실패'); return done(); }
  const ob = A.outBy || {};
  ok(Array.isArray(A.from) && A.from[0] === 'meat_raw', '훈제 `from` 첫 칸은 종전 날고기(훈제육 열량의 기준 — `kcal._preservedKcal`)', JSON.stringify(A.from));
  for (const x of A.raws) ok(A.from.indexOf(x) >= 0 && ob[x], `★${x} 로 훈제를 건다 → ${ob[x]}(${A.items[ob[x]] && A.items[ob[x]].ko})`);
  ok(A.res.meat_raw && A.res.meat_raw.out === 'smoked_meat', '날고기는 종전 훈제육 그대로', JSON.stringify(A.res.meat_raw));
  for (const x of A.raws) ok(A.res[x] && A.res[x].from === x && A.res[x].out === ob[x], `손에 ${x} 만 있으면 그것으로 푼다(정본 \`resolveFrom\`)`, JSON.stringify(A.res[x]));

  console.log('\n[② ★식량 환산 비 같음 — 공짜로 안 분다]');
  const b = A.items.smoked_meat.kcal / A.items.meat_raw.kcal;
  ok(near(b, 1), '훈제육 ÷ 날고기 열량 = 1(보존은 수분만 뺀다)', `${A.items.smoked_meat.kcal} ÷ ${A.items.meat_raw.kcal}`);
  for (const x of A.raws) {
    const o = A.items[ob[x]];
    ok(o && near(o.kcal / A.items[x].kcal, b), `★${ob[x]} ÷ ${x} 열량 = 같은 비`, o ? `${o.kcal} ÷ ${A.items[x].kcal}` : '없음');
    ok(o && near(o.u / A.items[x].u, A.items.smoked_meat.u / A.items.meat_raw.u), `곳간 단위 비 같음(\`kcal.econUnitsOf\`)`, o ? `${o.u} ÷ ${A.items[x].u}` : '');
    ok(o && near(o.kg / A.items[x].kg, A.items.smoked_meat.kg / A.items.meat_raw.kg) && o.shelf === A.items.smoked_meat.shelf, '무게 = 훈제 잔량비 · 보관일 = 훈제육 곡선', o ? `${o.kg.toFixed(3)} kg · ${o.shelf}일` : '');
  }

  console.log('\n[③ ★곳간 · 거래소 · 게시판 줄]');
  for (const x of A.raws) ok(A.pv[ob[x]] === 'smoked_meat', `${ob[x]} → econ smoked_meat(열량으로 접힘)`);
  for (const k of ['leather', 'fur', 'bone', 'feather']) ok(A.pv[k] === k && A.dep[k].ok && A.dep[k].left === 0, `★${k} — econ 재화 있음 → 항등 줄 · 실제 넣기 됨`, JSON.stringify(A.dep[k].st));
  for (const k of ['horn', 'ivory']) ok(!A.pv[k] && !A.dep[k].ok && A.dep[k].left > 0, `${k} — econ 재화 없음 → 줄 없음 · 넣기 거절 · 짐 그대로`);
  ok(A.dep.smoked_meat_game.ok && near(A.dep.smoked_meat_game.st.smoked_meat / A.dep.smoked_meat.st.smoked_meat, A.items.meat_game.kcal / A.items.meat_raw.kcal, 1e-4),
    '★훈제 사슴·들짐승고기 2 = 훈제육 2 의 1,200/1,500 어치', `${A.dep.smoked_meat_game.st.smoked_meat} ↔ ${A.dep.smoked_meat.st.smoked_meat}`);
  ok(A.deliv.toEconSmoked === 'smoked_meat', '`smoked_meat` 칸 대표 품목(보상 · 꺼내기)은 종전 훈제육');
  ok(A.deliv.fromEcon.join() === 'leather,fur,bone,feather' && A.raws.every((x) => A.deliv.smokedItems.indexOf(ob[x]) >= 0), '게시판 · 거래소 파생(`events.buildDeliverable`)에 든다', A.deliv.fromEcon.join());

  console.log('\n[④ 되돌림 `T2043_GAME_PRESERVE=0` — 종전]');
  const O = run({ T2043_GAME_PRESERVE: '0', T2043_HIDE_LINES: '1' });
  ok(O && O.from === 'meat_raw' && !O.outBy, '`from` = 종전 글자 · `outBy` 없음', O && JSON.stringify(O.from));
  ok(O && Object.keys(O.items).every((k) => !/^smoked_meat_/.test(k)), '새 품목 0');
  ok(O && ['leather', 'fur', 'bone', 'feather', 'horn', 'ivory'].every((k) => !O.pv[k]) && !O.dep.leather.ok, '곳간 표 새 줄 0 · 가죽 넣기 종전대로 거절(`T2043_HIDE_LINES=1` 을 줘도 — 큰 손잡이가 먼저)');
  ok(O && O.raws.every((x) => !O.res[x] || O.res[x].from !== x), '사냥 고기로는 훈제를 못 푼다(종전)', O && JSON.stringify(O.res.meat_game));

  console.log('\n[⑤ [T2051] 훈제 두 품목 그림 — 훈제육 그림을 빌린다(새 PNG 0)]');
  const smk = Object.keys(A.outBy || {}).map((x) => A.outBy[x]);
  ok(smk.length > 0 && smk.every((id) => A0.icon.tbl[id] === 'smoked_meat') && Object.keys(A0.icon.tbl).filter((k) => k !== '_' && A0.icon.tbl[k] === 'smoked_meat').length === smk.length /* [T2187] 구운 어종 줄(→ fish_cooked)은 test-t2187 이 본다 */, '★`icons.lock.json` `_가공같은그림` = 훈제 품목 표(`game-meat.smokeItems`) 그대로 → smoked_meat', JSON.stringify(A0.icon.tbl).slice(0, 120));
  ok(smk.every((id) => !A0.icon.png[id]) && A0.icon.png.smoked_meat, '제 PNG 0 · 빌릴 그림 smoked_meat.png 있음(새 그림판 0)');
  ok(A0.icon.client, '클라가 그 표를 읽는다(`43-i-icon.js` 한 줄 — 손 칸 · 곳간 · 거래소 다 `itemPic`)');

  console.log('\n[⑥ [T2051] 거절 글 — 맞는 말]');
  ok(/곳간은 .+만 받습니다/.test(A0.depErr) && A0.depErr.indexOf(A0.kinds) >= 0 && A0.kinds.indexOf('무두질 가죽') < 0, '★곳간 거절 — 받는 종류를 표에서 읽어 말한다(기본 판: 가죽 붙이 넷 없음)', A0.depErr);
  ok(['무두질 가죽', '모피', '뼈', '깃털'].every((w) => A.kinds.indexOf(w) >= 0), '가죽 줄 켠 판은 그 말에 넷이 든다(표가 넓어지면 말도 따라)', A.kinds);
  ok(A0.trErr.horn === '이 마을은 그 물건을 거래하지 않습니다.', '★거래 표에 없는 물건(뿔)을 팔 때 — "거래하지 않습니다"(종전 "그만큼 갖고 있지 않습니다" 는 1 개를 쥔 사람에게 틀린 말)', A0.trErr.horn);
  ok(A0.qErr.horn === '이 마을은 그 물건을 거래하지 않습니다.', '★[T2054] 견적 쪽도 같은 말(종전 "곳간이 받지 않는 물건입니다.")', A0.qErr.horn);
  ok(A0.trErr.smoked_meat === '그만큼 갖고 있지 않습니다.', '거래 표에 있는 물건을 가진 것보다 많이 — 종전 글 그대로', A0.trErr.smoked_meat);

  console.log('\n[미끼 — 빨강이어야 한다 · 바꾼 자리 하나씩]');
  const vA = verdicts(A);
  ok(vA.on && vA.ratio && vA.pv, '본 판 판정 셋 다 참', JSON.stringify(vA));
  const F = run({ T2043_MUTANT: 'flat', T2043_HIDE_LINES: '1' }), vF = F ? verdicts(F) : null;
  ok(vF && !vF.ratio, '미끼 flat(산출을 종전 훈제육으로 — 1,200 kcal 고기가 1,500 kcal) → ② 빨강 · 바꾼 자리 `game-meat.smokeOutBy`', JSON.stringify(vF));
  const H = run({ T2043_MUTANT: 'horn', T2043_HIDE_LINES: '1' }), vH = H ? verdicts(H) : null;
  ok(vH && !vH.pv && vH.ratio, '미끼 horn(econ 에 없는 뿔에 줄) → ③ 빨강 · 바꾼 자리 `villages.js` T2043 가죽 줄', JSON.stringify(vH));
  done();
  function done() { console.log(`\n=== T2043 사냥 고기 훈제 · 가죽 붙이 줄: ${pass} 통과 / ${fail} 실패 ===`); process.exit(fail ? 1 : 0); }
}
