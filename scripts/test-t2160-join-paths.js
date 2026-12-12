#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T2160] 미끼 둘(권함 받아들임에 문턱 12 되살림 · 권함 받아들임에서 쿨타임 걷음 — 미끼 판정 줄 2개 · 바꾼 자리 각 1)
// === scripts/test-t2160-join-paths.js — T2160 「마을 가입」 단추(= 채팅 `/소속`)가 어느 권함 길로 떴든 가입된다 ===
//
// ★재는 것 — 제품 `server/membership.js` 를 라이브 진입점 그대로(test-membership 꼴 · econ 세계 · 장부 · 온보딩 DB) 올리고,
//   존 채팅 차례(`zone.js _t1137Chat`: `firstJoinChat` → `handleChat`)로 단추가 보내는 `/소속` 을 보낸다. 기여 1 인 새 손님:
//   ⓐ 땅 넓힘 막힘 권유(T1447 ⑧ `_t1447OfferSend` — 권함 칸 `_memberOfferVid` 만)가 먼저 선 손님 → 가입 · "마을 부탁을 11건 더" 인정 줄
//   ⓑ 첫 의뢰 권함(`offerFirst` — `_t1086Offer` 표지)이 선 손님 → 가입(종전 `firstJoinChat`)
//   ⓒ 권함 없는 손님(촌장 · 마을 창 = `/가입` 과 같은 문) → 마을 곁이면 가입 · 멀면 "너무 멉니다"
//   ⓓ 탈퇴 뒤 1시간 안 권함 → 쿨타임 거절 그대로 ⓔ 원한(해코지)으로 막힌 마을 → 거절 그대로 ⓕ 권함 없이 그 마을로 우기면(accept) 문턱 12 그대로
// 실행: node scripts/test-t2160-join-paths.js
'use strict';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');

if (process.env.T2160_CHILD) {
  process.env.ENABLE_VILLAGES = '0'; process.env.ONB_ENABLE = '1';
  process.env.DB_PATH = `/tmp/test-t2160-${process.pid}.db`;
  const R = (p) => require(path.join(ROOT, p));
  const econV2 = R('sim/economy-sim-v2'), Events = R('server/events'), Villages = R('server/villages'), Onb = R('server/onboarding');
  const M = require(path.join(ROOT, 'server', process.env.T2160_M || 'membership'));
  const quiet = (f) => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };
  const world = quiet(() => { const w = econV2.createWorldV2({ seed: 7, villageCount: 5, picker: 'rational', infoRange: 5000, raidPer100: 0.005 }); for (let d = 0; d < 60; d++) econV2.tickWorldV2(w); return w; });
  const L = Events.createLedger({ econV2, vidOf: (v, i) => i, depositMap: Villages.playerVillageDepositMap() }); L.prime(world);
  const P = Villages.__labProbe._memberProbe;
  const vils = world.villages.map((e, i) => ({ name: `랩마을${i}`, ccx: 100 + i * 40, ccy: 100, dbId: i, econ: e }));
  P.setup(L, vils);
  const VID = 0, AT = P.anchorPx(vils[VID]), FAR = { x: AT.x + P.BRIEF_PX * 3, y: AT.y };
  const db = new (require('better-sqlite3'))(process.env.DB_PATH);
  Onb.init({ db, gameDay: () => (world.day | 0) });
  const sent = []; const host = { SimVillages: Villages, ZONE_ID: 'lab', players: new Map(), gameDay: () => world.day | 0, send: (ws, m) => sent.push({ who: ws.who, m }) };
  M.init(host);
  const mk = (id, at) => { const p = { playerId: id, name: id, x: (at || AT).x, y: (at || AT).y, ws: { who: id }, inventory: {}, member: null, isNpc: false };
    const s = Onb.stateOf(id); s.start_vid = VID; s.arrived = 1; s.contrib = 0; s.lot_ok = 0; Onb.__probe.save(id, s); return p; };
  const deliver1 = (p) => Onb.onDeliver(p, { ok: true, done: true, req: { item: 'food' } }, VID);
  const button = (p) => { const t = '/소속'; return M.firstJoinChat(p, t) || M.handleChat(p, t); };   // 존 `_t1137Chat` 차례 그대로
  const last = (p) => { const a = sent.filter((x) => x.who === p.playerId).map((x) => x.m && (x.m.text || (x.m.lines || []).join(' '))); return a[a.length - 1] || ''; };
  const out = { T1137: !!M.T1137, N: M.CFG.N_MEMBER };
  // ⓐ T1447 권유가 먼저
  { const p = mk('a'); deliver1(p); p._memberOfferVid = VID; p._memberOfferAt = Date.now();   // `_t1447OfferSend` 가 하는 그 두 칸
    out.a = { k: M.contribOf('a'), handled: button(p), member: p.member ? p.member.vid : null, msg: last(p), offer: p._memberOfferVid }; }
  // ⓑ 첫 의뢰 권함
  { const p = mk('b'); deliver1(p); const s = Onb.stateOf('b'); s.first_done = 1; s.lot_ok = 1; Onb.__probe.save('b', s); const of = M.offerFirst(p, VID);
    out.b = { offered: of, t1086: p._t1086Offer, handled: button(p), member: p.member ? p.member.vid : null, msg: last(p) }; }
  // ⓒ 권함 없음 — 곁 · 멂
  { const p = mk('c'); deliver1(p); out.c = { handled: button(p), member: p.member ? p.member.vid : null, msg: last(p) };
    const q = mk('c2', FAR); deliver1(q); button(q); out.c2 = { member: q.member ? q.member.vid : null, msg: last(q) }; }
  // ⓓ 쿨타임
  { const p = mk('d'); deliver1(p); p._memberOfferVid = VID; button(p); M.handleChat(p, '/탈퇴'); p._memberOfferVid = VID;
    button(p); out.d = { member: p.member ? p.member.vid : null, msg: last(p), cool: M.coolLeft(p) > 0 }; }
  // ⓔ 원한 막음
  { const p = mk('e'); deliver1(p); p._memberOfferVid = VID; host.t1447JoinErr = () => '랩마을0은(는) 당신을 받아들이지 않습니다.';
    button(p); delete host.t1447JoinErr; out.e = { member: p.member ? p.member.vid : null, msg: last(p) }; }
  // ⓕ 권함 없이 우김
  { const p = mk('f'); deliver1(p); const r = M.accept(p, VID); out.f = { ok: r.ok, err: r.err || '' }; }
  try { db.close(); fs.unlinkSync(process.env.DB_PATH); } catch (e) {}
  process.stdout.write('\n@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}

if (require.main === module) require('./lib-port').noCentral();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const child = (mod) => { const s = execFileSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2160_CHILD: '1', T2160_M: mod || '' }), encoding: 'utf8', maxBuffer: 1 << 26 });
  const l = s.split('\n').filter((x) => x.startsWith('@@')).pop(); return JSON.parse(l.slice(2)); };
const judge = (o) => ({
  a: o.a.k < o.N && o.a.member === 0 && o.a.offer == null && /오늘부터 자네는 우리 마을 사람일세/.test(o.a.msg) && new RegExp(`마을 부탁을 ${o.N - o.a.k}건 더 채우면 구성원으로 인정됩니다`).test(o.a.msg),
  b: o.b.offered && o.b.t1086 === 0 && o.b.member === 0,
  c: o.c.member === 0 && o.c2.member == null && /너무 멉니다/.test(o.c2.msg),
  d: o.d.member == null && o.d.cool && /다시 들 수/.test(o.d.msg),
  e: o.e.member == null && /받아들이지 않습니다/.test(o.e.msg),
  f: !o.f.ok && /기여가 1만큼 쌓였고 12이 되어야/.test(o.f.err),
});
console.log('\nⓐ ~ ⓕ 「마을 가입」 단추(`/소속`) — 권함 길마다 (제품 membership · 존 채팅 차례)');
const O = child(''), J = judge(O);
ok(O.T1137, '[상황] T1137 켬(가입 언제든 · 인정 12)');
ok(J.a, '★ⓐ T1447 땅 넓힘 권유가 먼저 선 기여 1 손님 — 단추로 가입 · 인정까지 부탁 n건 줄', O.a.msg);
ok(J.b, 'ⓑ 첫 의뢰 권함 — 단추로 가입(종전 `firstJoinChat`)', O.b.msg.slice(0, 60));
ok(J.c, 'ⓒ 권함 없음 — 마을 곁이면 가입 · 멀면 "너무 멉니다"(`/가입` 문)', O.c2.msg);
ok(J.d, '★ⓓ 탈퇴 뒤 1시간 안 권함 — 쿨타임 거절 그대로', O.d.msg);
ok(J.e, '★ⓔ 원한으로 막힌 마을의 권함 — 거절 그대로', O.e.msg);
ok(J.f, 'ⓕ 권함 없이 그 마을로 우기면 문턱 12 그대로(인정 문턱 안 바뀜)', O.f.err);
const SRC = fs.readFileSync(path.join(ROOT, 'server', 'membership.js'), 'utf8');
const bait = (tag, a, b) => {
  const n = SRC.split(a).length - 1, f = path.join(ROOT, 'server', `_t2160_bait_${tag}_${process.pid}.js`);
  fs.writeFileSync(f, SRC.split(a).join(b));
  try { return { n, J: judge(child(path.basename(f))) }; } finally { try { fs.unlinkSync(f); } catch (e) {} }
};
{
  const r = bait('a', '  if (k < CFG.N_MEMBER && !_offered) return', '  if (k < CFG.N_MEMBER) return');
  ok(r.n === 1 && !r.J.a && r.J.e && r.J.f, '★미끼 ① 권함 받아들임에 문턱 12 를 되살리면(바꾼 자리 1) ⓐ 가 "기여 12 가 되어야"로 막혀 빨강', `바꾼 자리 ${r.n}`);
}
{
  const a = "  const _ce = _coolErr(player); if (_ce) return { ok: false, err: _ce };   // ★[T1137] 다시 들기 1시간(끔 = 늘 null)\n  const v = (vid == null) ? player._memberOfferVid : (vid | 0);\n";
  const r = bait('d', a, "  const v = (vid == null) ? player._memberOfferVid : (vid | 0);\n");
  ok(r.n === 1 && !r.J.d && r.J.a, '★미끼 ② 권함 받아들임에서 쿨타임을 걷으면(바꾼 자리 1) ⓓ 가 1시간 안에 다시 들어 빨강', `바꾼 자리 ${r.n}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
