#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2175-dir-screen.js — 방위 글 = 화면에서 보는 쪽 (T2175 · PM 결정 · 손잡이 없음 · 낱말 그대로) ==========
// ★왜 [지시 T2175] 정본 `public/dir-word.js` 머리는 "dx, dy = 화면 좌표 차"라 적었는데 부르는 자리 일곱이 다 **세계 좌표 차**를 넣었다 —
//   그래서 세계 북(화면 오른쪽 위)을 "북쪽"이라 했고, 화면대로 읽어 W(화면 위 = 세계 북서)를 누른 손님이 45° 빗나갔다(목표 열 중 열 · 16걸음에 12걸음 빗나감).
//   고침 = 정본 한 곳에서 세계 차를 화면 차로 돌린 뒤 낱말을 고른다(`dirWord` = 세계 차 · `dirWordScreen` = 화면 차 몸 그대로).
// 판(서버 · 클라 안 띄움 — 순수 함수 · 소스 읽기):
//   ① 키 여덟(W · D · S · A · 두 키 넷)이 세계로 가는 쪽(`public/client/31-m-move.js` 의 키 벡터를 글자에서 읽음) → `dirWord` = 그 키를 화면대로 읽은 낱말
//      (하네스가 따로: 화면 투영은 `00-const.js` `w2i` 글자에서 확인 · 화면 쪽 여덟 표는 여기 따로 적음)
//   ② 세계 차 2,000개(고정 씨앗) — `dirWord` = 하네스가 따로 돌린 화면 쪽 낱말 · `dirWordScreen` 은 화면 차 몸 그대로(옛 여덟 각)
//   ③ 부르는 자리 일곱이 다 세계 차를 넣는다(글자 확인 · 새 자리가 생기면 이 표가 먼저 안다) · 깨어난 알림 물 줄은 정본 낱말(`_T1392_DIR` 안 씀)
// 미끼: ㉠ 정본의 돌림을 뺌(세계 차를 화면 차로 그대로 읽음 = 종전) → ① ② 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // 존은 안 띄우나(소스만 읽음) 린트 ⑯d 규약 그대로
const path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const DWSRC = rd('public/dir-word.js');
const load = (src) => { const ctx = { module: { exports: {} } }; ctx.globalThis = ctx; vm.runInNewContext(src, ctx); return ctx.module.exports; };
const BAIT = ['const s = worldToScreen(dx, dy); return dirWordScreen(s.x, s.y);', 'return dirWordScreen(dx, dy);'];
// 하네스 따로: 화면 투영 · 화면 쪽 여덟(오른쪽부터 시계 방향 · 화면 y 아래)
const SCR = ['해 뜨는 쪽', '해 뜨는 남쪽', '남쪽', '해 지는 남쪽', '해 지는 쪽', '해 지는 북쪽', '북쪽', '해 뜨는 북쪽'];
const scrWord = (wx, wy) => { const sx = wx - wy, sy = (wx + wy) / 2; const o = ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8; return SCR[o]; };
// 키 벡터 — 클라 글자에서
const MV = rd('public/client/31-m-move.js');
const KV = {}; for (const k of ['w', 'd', 's', 'a']) { const m = new RegExp(`if \\(${k}\\) \\{ wx \\+= +(-?1); wy \\+= +(-?1); \\}`).exec(MV); if (m) KV[k] = [+m[1], +m[2]]; }
// 화면대로 읽은 키(카드 T2175 ②): 북쪽 = W · 남쪽 = S · 해 뜨는 쪽 = D · 해 지는 쪽 = A · 사이 = 두 키
const KS = { w: '북쪽', s: '남쪽', d: '해 뜨는 쪽', a: '해 지는 쪽', wd: '해 뜨는 북쪽', wa: '해 지는 북쪽', sd: '해 뜨는 남쪽', sa: '해 지는 남쪽' };
function verdicts(DW) {
  const r = {};
  r.keys = Object.entries(KS).map(([ks, want]) => { let x = 0, y = 0; for (const k of ks) { x += KV[k][0]; y += KV[k][1]; } return { ks, want, got: DW.dirWord(x, y) }; });
  let seed = 2175; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  let same = 0, n = 0, bad = null;
  for (let i = 0; i < 2000; i++) { const dx = (rnd() - 0.5) * 4000, dy = (rnd() - 0.5) * 4000; const sx = dx - dy, sy = (dx + dy) / 2;
    const a = Math.abs(((Math.atan2(sy, sx) / (Math.PI / 4)) % 1 + 1) % 1 - 0.5); if (a < 0.002) continue;   // 경계 바로 위는 뺌(반올림 갈래)
    n++; if (DW.dirWord(dx, dy) === scrWord(dx, dy)) same++; else if (!bad) bad = [Math.round(dx), Math.round(dy), DW.dirWord(dx, dy), scrWord(dx, dy)]; }
  r.rand = { same, n, bad };
  return r;
}
console.log('\n=== 방위 글 = 화면에서 보는 쪽 (T2175) ===');
const DW = require(path.join(ROOT, 'public', 'dir-word.js'));
ok(/function w2i\(wx, wy, wz = 0\) \{\s*return \{ x: \(wx - wy\), y: \(wx \+ wy\) \* 0\.5 - wz \};/.test(rd('public/client/00-const.js')), '[전제] 화면 투영 `w2i` = (x − y, (x + y)/2) — 하네스 따로 돌림이 이것과 같다');
ok(Object.keys(KV).length === 4, '[전제] 클라 키 벡터 넷을 글자에서 읽음', JSON.stringify(KV));
const V = verdicts(DW);
const K_ = (v) => v.keys.every((k) => k.got === k.want);
const R_ = (v) => v.rand.n > 1900 && v.rand.same === v.rand.n;
ok(K_(V), '① ★키 여덟이 세계로 가는 쪽 → `dirWord` = 그 키를 화면대로 읽는 낱말(W = 북쪽 · D = 해 뜨는 쪽 …)', V.keys.map((k) => `${k.ks}:${k.got}`).join(' · '));
ok(R_(V), '② ★세계 차 2,000 — `dirWord` = 하네스 따로 돌린 화면 쪽', JSON.stringify(V.rand));
{ const got = SCR.map((_, i) => DW.dirWordScreen(Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)));
  ok(JSON.stringify(got) === JSON.stringify(SCR), '② `dirWordScreen` = 화면 차 몸 그대로(옛 여덟 각 · 낱말 무변)', got.join(' · ')); }
console.log('\n③ 부르는 자리');
const onb = rd('server/onboarding.js'), res = rd('server/rescue.js'), vil = rd('server/villages.js'), zone = rd('server/zone.js'), lob = rd('public/client/70-lobby.js'), pan = rd('public/client/50-i-panel.js'), rnd = rd('public/client/34-m-renderloop.js');
const SITES = [
  ['촌장 대사(도착 방향 · 세계 단위 벡터)', onb, '_DIRWORD(-a.faceX, -a.faceY)', 2],
  ['촌장 쉼터 줄', onb, '_DIRWORD(_sh.x - a.x, _sh.y - a.y)', 1],
  ['쓰러짐 외침', res, 'H.dirWord(toX - fromX, toY - fromY)', 1],
  ['흔적 소식', vil, '_DirWord(o.x - a.x, o.y - a.y)', 1],
  ['/어디', zone, 'const dx = there.x - player.x, dy = there.y - player.y;', 1],
  ['깨어난 알림 물 줄', zone, 'const dir = Onboarding.dirWord(ax, ay);', 1],
  ['물 줄 마디(T2182 · 세계 칸 단위 벡터)', zone, 'dir: Onboarding.dirWord(dx, dy)', 1],
  ['물 줄 글 읽기 키 표(T2182 · 세계 칸 단위 벡터 → 낱말 거꾸로)', zone, 'Onboarding.dirWord(v[0], v[1])', 1],
  ['첫 집터 아홉 칸 막힘 글(T2182 덧 · 세계 칸 차)', zone, '(dx || dy) ? Onboarding.dirWord(dx, dy)', 1],
  ['계단 놓기 거절 글(T2190 · 세계 단위 벡터 넷 — 남 · 북 · 동 · 서)', zone, '계단은 ${Onboarding.dirWord(0, 1)}에서 ${Onboarding.dirWord(0, -1)}으로, 또는 ${Onboarding.dirWord(1, 0)}에서 ${Onboarding.dirWord(-1, 0)}으로만', 1],
  ['집 문 앞 막힘 글(T2190 · 세계 남)', zone, 'text: `문 앞(${Onboarding.dirWord(0, 1)} 벽 가운데', 1],
  ['집터 잡기 문 앞 막힘 글(T2438 · 세계 남)', zone, '움집 문 앞(${Onboarding.dirWord(0, 1)} 벽 가운데', 1],
  ['곳간 자리 안내(T2190 · 세계 북 — 서버 폴백 gy − 3)', pan, 'DirWord.dirWord(0, -1)', 1],
  ['이웃 존 화살 이름표(T2190 · 세계 동 · 서 · 북 · 남)', rnd, "_nbW(1, 0, '동')", 1],
  ['칸 물음 답 쪽(T2262 · 세계 칸 차 — 걸어서 곧게 보이는 길 마디 − 손님 칸)', zone, 'const dir = (vx || vy) ? Onboarding.dirWord(vx, vy) : null;', 1],
  ['붙든 먼 잔가지 길 답 쪽(T2315 · 세계 칸 차 — 곧게 보이는 가장 먼 길 칸 − 손님 칸)', zone, 'far: true, dir: (vx || vy) ? Onboarding.dirWord(vx, vy) : null', 1],
  ['붙든 화덕 길 답 쪽(T2320 · 세계 칸 차 — 곧게 보이는 가장 먼 길 칸 − 손님 칸)', zone, 'return { ok: true, dir: (vx || vy) ? Onboarding.dirWord(vx, vy) : null, steps, around: j < last,', 1],
  ['이웃 마을 길 답 쪽(T2394 · 세계 칸 차 — 곧게 보이는 가장 먼 길 칸 − 손님 칸)', zone, 'return { ok: true, dir: (vx || vy) ? Onboarding.dirWord(vx, vy) : null, steps: Math.max(1, Math.round(h.cum[last]', 1],
  ['붙든 마을 길 · 빈터 길 답 쪽(T2461 · 세계 px 차 — 다시 고른 길 칸 − 손님)', zone, 'return { ok: true, dir: (vx || vy) ? Onboarding.dirWord(vx, vy) : null, steps: Math.max(1, Math.round(a.d))', 1],
  ['둔 먹을 것 먼 답 쪽(T2411 · 세계 px 차 — 둔 자리 − 손님)', zone, 'dir: Onboarding.dirWord(s.x - p.x, s.y - p.y)', 1],
  ['게시판 이웃 마을 쪽(T2394 · 세계 칸 차 — 그 마을 한가운데 − 제 마을 한가운데)', vil, '_DirWord(x.u.ccx - vil.ccx, x.u.ccy - vil.ccy)', 1],
  ['먼 부탁 마을 쪽(T2410 · 세계 칸 차 — 그 마을 한가운데 − 손님 칸)', zone, 'dir: Onboarding.dirWord(r.vx, r.vy)', 1],
  ['빈터 길 낱말마다 폭의 가운데(T2424 · 세계 단위 벡터 예순넷)', zone, 'w = Onboarding.dirWord(u, v), o = A.get(w)', 1],
  ['빈터 길 곧은 쪽(T2424 · 세계 px 차 — 빈터 가운데 − 손님)', zone, 'const w = Onboarding.dirWord(z.x - x, z.y - y)', 1],
  ['빈터 길 물굽이 토막(T2424 · 세계 px 차 — 곧게 보이는 끝 칸 − 손님)', zone, 'w: Onboarding.dirWord(C(cx) - x, C(cy) - y)', 1],
  ['「지금 할 일」 칸', lob, 'const dx = t.x - I.me.x, dy = t.y - I.me.y;', 1],
  ['말한 쪽 붙들기(T2459 · 세계 px 차 — 목표 − 손님 · `I.words` 가 받은 차 그대로)', lob, 'const w = now || DirWord.dirWord(dx, dy);', 1],
];
for (const [nm, src, needle, k] of SITES) { const c = src.split(needle).length - 1; ok(c === k, `${nm} — 세계 차를 넣는다`, `${c}곳`); }
const calls = [onb, res, vil, zone, lob, pan, rnd].map((s) => s.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'))
  .map((s) => (s.match(/(_DIRWORD|_DirWord|H\.dirWord|Onboarding\.dirWord|\bDirWord\.dirWord|\bW(?=\(dx))\(/g) || []).length).reduce((a, b) => a + b, 0);
ok(calls === 31, '부르는 곳 수 = 표 그대로(늘면 새 자리 — 세계 차인지 이 표에 더할 것)', String(calls));
ok(!/_T1392_DIR\[oy \+ 1\]\[ox \+ 1\]/.test(zone.slice(zone.indexOf('function _t2161WaterLine'), zone.indexOf('function tickDowned'))) && /마실 물은 (\$\{FAR\})?\$\{dir\}으로 \$\{steps\}걸음쯤에 있습니다\./.test(zone), '물 줄 = 정본 낱말("마실 물은 <방위>으로 n걸음쯤") · `_T1392_DIR` 안 씀');
console.log('\n미끼');
const k1 = DWSRC.split(BAIT[0]).length - 1;
const M1 = k1 === 1 ? verdicts(load(DWSRC.split(BAIT[0]).join(BAIT[1]))) : null;
ok(k1 === 1 && M1 && !K_(M1) && !R_(M1), '미끼 ㉠ — 바꾼 자리 1곳(정본의 돌림을 뺌 = 종전) → ① ② 빨강', `${k1} · ${M1 && M1.keys.map((k) => k.got).join(',')}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
