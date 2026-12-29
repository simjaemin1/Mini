#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2444-lot-move.js — 밭에 다 덮인 어귀 빈터는 가까운 빈 들로 옮긴다 (T2444) ===
// ★왜 [지시 T2444 · 보고/T2442] 겨울 광산4 손님이 36.8분에 빈터 권리를 받고 가 보니 아홉 칸 자리가 0 이라 칸이 멎었다. 저장 세계 51마을 가운데 가을 8 · 겨울 12 마을이 그랬다.
// 존 아이(새 세계 · 진짜 땅 · 서버 문). 마을 타일 표에 마당 줄을 바로 넣어 빈터를 덮는다 — 청크는 안 깨우니 `buildings` 에는 없다(제품에서 손님이 멀리 있을 때와 같은 꼴):
//   ① 자리가 있으면(아홉 칸 하나라도) 빈터 답이 글자까지 그대로
//   ② 자리 0 → 틱이 스스로 옮김 · 도착 자리에서 155걸음 안 · 가운데 자리는 비고 마을 땅 아님 · 움집 문 됨 · 터 잡기 문 · 길 안내 · 화면에 보낸 자리가 다 같은 곳
//   ③ 옮긴 자리에서 정말 아홉 칸이 잡힘 · 다시 봐도 안 옮김(하루 한 번)
//   ④ 옛 빈터에 터를 잡은 사람: 거기서 계속 넓힘 · 화면도 옛 빈터 · 다 해제하면 새 빈터
//   ⑤ 옮긴 빈터까지 덮이고 처음 빈터가 비면 처음 자리로
//   ⑥ 다시 켜도 같은 답 · 끔(`T2444_LOT_MOVE=0`)은 옮긴 줄이 있어도 종전 자리
//   ⑦ 화면: 빈터가 옮겨지면 앞 빈터로 가는 길 답을 버림
// 미끼: ㉠ 셈이 잠든 밭을 안 봄 → 안 옮김 · ㉡ 옮긴 자리를 안 적음 → 다시 켜면 다름 · ㉢ 옛 빈터를 문에서 뺌 → 넓히기 거절
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), OFILE = path.join(ROOT, 'server', 'onboarding.js'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const BAITS = { sleep: [ZFILE, 'for (const t of SimVillages.farmTilesInRect(x0, y0, x1, y1)) put(t);\n      for (const r of db', 'for (const r of db'],
  memold: [OFILE, /const d = _db\(\); if \(d\) try \{ d\.prepare\('INSERT OR REPLACE INTO onboarding_lot/, "const d = null; if (d) try { d.prepare('INSERT OR REPLACE INTO onboarding_lot", 'return mine.length ? mine : L;', 'return [z];'] };

if (process.env.T2444_CHILD) {
  const [arm, TMP] = process.env.T2444_CHILD.split('|'), out = {}, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46444)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '1' });
  if (arm === 'offre') process.env.T2444_LOT_MOVE = '0'; else delete process.env.T2444_LOT_MOVE;
  if (BAITS[arm]) { const M = require('module'), c0 = M.prototype._compile, [bf, ...ab] = BAITS[arm]; M.prototype._compile = function (src, f) { if (f === bf) { const r = LB.chain(src, ab.length > 2 ? [ab.slice(0, 2), ab.slice(2)] : [ab]); out.spots = r.ns; src = r.src; } return c0.call(this, src, f); }; }
  console.log = console.warn = console.error = () => {};
  try {
    const H = require(ZFILE).__testBind(), O = H.Onboarding, v = H.SimVillages.clientVillages().find((q) => H.Onboarding.arrivalOf(q.id)), Z = () => O.vacantZoneOf(v.id), z0 = Z();
    out.z = z0; if (arm === 'on') out.first = J(z0);
    if (arm === 'offre') { const g = { playerId: 'q', id: 'q', name: 'q', x: z0.x, y: z0.y, isNpc: false, inventory: {}, ws: { readyState: 1, send() {} } }; H.players.set('q', g); O.stateOf('q').start_vid = v.id; for (let i = 0, t = Date.now(); i < 4000; i++) { t += 1100; H._t2444Tick(t, 2); } out.at = J(Z()); out.st = H._t2444Stat; }
    if (arm !== 're' && arm !== 'offre') {
      const d = new (require('node:sqlite').DatabaseSync)(TMP), a = O.arrivalOf(v.id), day = Date.now();
      const cover = (cx, cy, skip) => { const q = d.prepare("INSERT INTO village_buildings (village_id, type, cx, cy, created_at) VALUES (?, 'yard', ?, ?, ?)"); d.exec('BEGIN'); for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) if (Math.hypot(x, y) <= 11.5 && !(skip && Math.abs(cx + x - skip[0]) < 2 && Math.abs(cy + y - skip[1]) < 2)) q.run(v.id, cx + x, cy + y, day); d.exec('COMMIT'); };
      const clear = (c) => d.prepare("DELETE FROM village_buildings WHERE village_id = ? AND type = 'yard' AND created_at = ? AND ABS(cx - ?) < 2 AND ABS(cy - ?) < 2").run(v.id, day, c[0], c[1]);
      const all = (g) => { let r; do r = g.next(); while (!r.done); return r.value; }, check = () => all(H._t2444Check(v.id)), sites = () => { const h = H._t2444Held(); return all(H._t2424Sites(Z())).filter(([x, y]) => !H._t2444Nine(h, x, y)); };
      const body = (id, x, y) => { const g = { playerId: id, id, name: id, x, y, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, floor: 0, inventory: { wood: 40, stone: 30 }, toolItems: [], ws: { readyState: 1, send: (s) => got.push(Object.assign(JSON.parse(s), { who: id })) } }; H.players.set(id, g); const s = O.stateOf(id); s.start_vid = v.id; s.lot_ok = 1; return g; };
      const plant = (id, c) => { for (let i = 0; i < 9; i++) { const k = id + '_' + i; H.claims.set(k, { id: k, ownerPid: id, ownerName: id, x: (c[0] - 1 + i % 3) * 32, y: (c[1] - 1 + F(i / 3)) * 32, w: 32, h: 32, kind: 'personal' }); } }, mine = (id) => [...H.claims.values()].filter((c) => c.ownerPid === id);
      const claim = (g) => { const n = got.length; H.handlePlayerInput(g, J({ type: 'claim', kind: 'personal' })); for (let i = 0; i < 400; i++) { H._t1440Tick(); const q = got.slice(n).find((m) => m.type === 't1440_choose' && !m.did); if (q) { q.did = 1; H.handlePlayerInput(g, J(Object.assign({}, q.msg || {}, { t1440road: 'avoid:' + q.sig }))); } if (!H._t1440Q.length && !q) break; } };
      const near = sites(), keep = near[0];
      check(); out.open = [near.length, J(Z()) === J(z0)];
      cover(a.cx, a.cy, keep); check(); out.one = [sites().length, J(Z()) === J(z0)];
      cover(a.cx, a.cy); out.zero = sites().length; const wake = H.buildings.size;
      const g = body('new', C(a.cx), C(a.cy));
      let t = Date.now(); const st = H._t2444Stat; for (let i = 0; i < 4000 && !st.moves && !(st.checks > 1e9); i++) { t += 1100; H._t2444Tick(t, 2); }   // 틱이 스스로
      const z = Z(), dl = Math.hypot(z.cx - a.cx, z.cy - a.cy) || 1, OL = [a.cx - Math.round((z.cx - a.cx) / dl * 6), a.cy - Math.round((z.cy - a.cy) / dl * 6)];   // OL = 옛 손님 터(새 빈터 반대쪽)
      const old = body('old', C(OL[0]), C(OL[1])); plant('old', OL);
      const lot = (id) => { const l = O.publicState(id).lot; return [l.x, l.y]; }, c = [F(z.x / 32), F(z.y / 32)], h = H._t2444Held();
      out.moved = { is: !!z.moved, d: Math.hypot(z.cx - a.cx, z.cy - a.cy), free: !H._t2444Nine(h, c[0], c[1]) && H._t1392Cells('new', c[0], c[1]).every((q) => !q.why), vil: [0, 1, 2, 3, 4, 5, 6, 7, 8].some((i) => H.SimVillages.villageOfCell(c[0] - 1 + i % 3, c[1] - 1 + F(i / 3))), hut: !!H._t2438HutNo(c[0], c[1]), n: sites().length, wake: H.buildings.size - wake };
      out.same = { door: O.vacantLotAllows(g, z.x, z.y), state: J(lot('new')) === J([z.x, z.y]), push: got.filter((m) => m.who === 'new' && m.type === 'onboarding_state').map((m) => [m.state.lot.x, m.state.lot.y]).pop(), at: [z.x, z.y] };
      const Q = H._t2424Field(v.id); while (Q && Q.mk) if (Q.mk.next().done) Q.mk = null; out.same.way = Q ? [...Q.site].every((k) => { const x = F(k / 131072); return Math.hypot(C(x) - z.x, C(k - x * 131072) - z.y) <= z.rPx; }) && Q.site.size > 0 : null;
      const checks = st.checks; for (let i = 0; i < 50; i++) { t += 1100; H._t2444Tick(t, 2); } check(); out.hold = [J(Z()) === J(z), st.checks - checks];   // 틱 0 + 손으로 부른 1
      out.old = { door: O.vacantLotAllows(old, C(OL[0]), C(OL[1])), lot: J(lot('old')) === J([z0.x, z0.y]) }; for (const q of mine('old')) H.claims.delete(q.id); out.old.after = J(lot('old')) === J([Z().x, Z().y]);
      if (arm === 'on') { g.x = z.x; g.y = z.y; claim(g); out.claim = [mine('new').length, (got.filter((m) => m.who === 'new' && m.type === 'notice').pop() || {}).text]; for (const q of mine('new')) H.claims.delete(q.id); }
      out.at = J(Z());
      if (arm === 'on') { fs.copyFileSync(TMP, TMP + '.re'); if (fs.existsSync(TMP + '-wal')) fs.copyFileSync(TMP + '-wal', TMP + '.re-wal'); cover(z.cx, z.cy); clear(near.sort((p, q) => Math.hypot(q[0] - z.cx, q[1] - z.cy) - Math.hypot(p[0] - z.cx, p[1] - z.cy))[0]); check(); const b = Z(); out.back = [b.cx === a.cx && b.cy === a.cy, sites().length]; }
      d.close();
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const DIR = require('./lib-tmp').dir('t2444'), W = (n) => path.join(DIR, `${n}-${process.pid}.db`);
const run = (arm, db) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2444_CHILD: arm + '|' + db }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
(async () => {
  const arms = ['on', 'sleep', 'memold'], [N, S, M] = await Promise.all(arms.map((a) => run(a, W(a))));
  const cp = (s) => { for (const x of ['', '-wal']) try { fs.copyFileSync(W('on') + '.re' + x, W(s) + x); } catch (e) {} }; cp('re'); cp('offre');
  const [R, X, MR] = await Promise.all([run('re', W('re')), run('offre', W('offre')), run('re', W('memold'))]);
  for (const f of fs.readdirSync(DIR)) if (f.includes(`-${process.pid}.db`)) try { fs.unlinkSync(path.join(DIR, f)); } catch (e) {}
  if (process.argv.includes('-v')) console.log(J({ N, S, M, R, X, MR }, null, 1));
  let bad = 0; for (const [k, r] of Object.entries({ 켬: N, '미끼 ㉠': S, '미끼 ㉡㉢': M, 다시: R, '끄고 다시': X, '미끼 ㉡ 다시': MR })) if (r.err) { bad++; ok(false, `존 아이 ${k}`, r.err); }
  if (bad) { console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(1); }
  ok(N.open[0] > 1 && N.open[1] && N.one[0] === 1 && N.one[1], '★① 자리가 있으면(하나만 남아도) 빈터 답이 글자까지 그대로', J([N.open, N.one]));
  ok(N.zero === 0 && N.moved.is && N.moved.d > 10 && N.moved.d <= 155, '★② 자리 0 → 틱이 빈터를 옮긴다(도착 자리에서 155걸음 안)', `곧은 ${N.moved.d.toFixed(0)}칸 · 자리 ${N.moved.n}`);
  ok(N.moved.free && !N.moved.vil && !N.moved.hut && N.moved.n > 1 && N.moved.wake === 0, '② 옮긴 가운데는 비고 마을 땅이 아니며 움집 문이 된다 · 청크를 안 깨운다', J(N.moved));
  ok(N.same.door && N.same.state && J(N.same.push) === J(N.same.at) && N.same.way === true, '★② 터 잡기 문 · 화면에 보낸 자리 · 길 안내가 다 같은 곳', J(N.same));
  ok(N.claim[0] === 9, '★③ 옮긴 자리에서 아홉 칸이 잡힌다', J(N.claim));
  ok(N.hold[0] && N.hold[1] === 1, '③ 옮긴 자리를 붙든다 · 틱은 하루에 한 번만 본다', J(N.hold));
  ok(N.old.door && N.old.lot && N.old.after, '★④ 옛 빈터에 터를 잡은 사람은 거기서 넓히고 화면도 그 빈터 · 다 해제하면 새 빈터', J(N.old));
  ok(N.back[0] && N.back[1] === 1, '⑤ 옮긴 빈터까지 덮이고 처음 빈터가 비면 처음 자리로', J(N.back));
  ok(J(R.z) === N.at && R.z.moved, '★⑥ 다시 켜도 같은 답', J(R.z));
  ok(J(X.z) === N.first && X.at === N.first && X.st.checks === 0, '★⑥ 끔 = 종전 자리(옮긴 줄이 있는 세계에서도)', J(X.z));
  const src = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), fn = /function onbLotMovedNote\([\s\S]*?\n}\n/.exec(src), run7 = (b) => { const x = vm.createContext({ ONB_REACH_LOT: 'lot', onbReach: { lot: 1, home: 2 }, onbReachAsk: { lot: 1 } }); vm.runInContext(fn[0] + `onbLotMovedNote({ lot: { x: 1, y: 1 } }, ${J(b)})`, x); return J([x.onbReach, x.onbReachAsk]); };
  ok(fn && run7({ lot: { x: 2, y: 1 } }) === '[{"home":2},{}]' && run7({ lot: { x: 1, y: 1 } }) === '[{"lot":1,"home":2},{"lot":1}]' && (src.match(/onbLotMovedNote\(onbState, msg\.state\)/g) || []).length === 2, '⑦ 화면: 빈터가 옮겨지면 앞 길 답을 버리고, 그대로면 안 버린다');
  ok(S.spots[0] === 1 && !S.moved.is, '미끼 ㉠ 셈이 잠든 밭을 안 보면 ② 가 빨강(안 옮김)', `바꾼 자리 ${S.spots[0]}`);
  ok(M.spots[0] === 1 && M.moved.is && !MR.z.moved, '미끼 ㉡ 옮긴 자리를 안 적으면 ⑥ 이 빨강(다시 켜면 다름)', `바꾼 자리 ${M.spots[0]}`);
  ok(M.spots[1] === 1 && M.moved.is && !M.old.door, '미끼 ㉢ 옛 빈터를 문에서 빼면 ④ 가 빨강(넓히기 거절)', `바꾼 자리 ${M.spots[1]}`);
  console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
