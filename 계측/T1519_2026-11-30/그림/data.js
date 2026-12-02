// 그림 자료 — bridge-share.js 를 그대로 부른다. 매개(V · h · S · P 곡선)는 argv[2] JSON(판에서 뽑은 가운데 마을) 또는 기본.
const BS = require('/home/claude/mini/server/bridge-share.js');
const prm = process.argv[2] ? JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')) : {};
const delta = prm.delta || 1 / (15 * 365), r = 1 / 365, rho = prm.rho || 1 / 600;
const tgt = prm.target || 100, Pc = (S) => Math.min(50, Math.max(0.2, tgt / Math.max(0.1, S)));
const base = { D: prm.D != null ? prm.D : 0.15, V: prm.V || 3, c: prm.c || 0, h: prm.h != null ? prm.h : 0.05, S: prm.S || 120 };
const xs = []; for (let i = 0; i <= 200; i++) xs.push(i * 0.6);
const curve = (o) => { const q = { V: o.V, c: o.c, delta, r }; return { mb: xs.map((x) => rho * BS.mbUnit(o.D + rho * x, q)), mc: xs.map((x) => o.h + Pc(o.S - x)), x: BS.solveX({ D: o.D, rho, q, h: o.h, S: o.S, P: Pc, pile: 0, transit: 0 }).x }; };
const panels = {
  D: [0.05, 0.1, 0.15, 0.2, 0.3].map((D) => Object.assign({ lab: 'D ' + D }, curve(Object.assign({}, base, { D })))),
  V: [1, 2, 3, 5, 8].map((V) => Object.assign({ lab: 'V ' + V }, curve(Object.assign({}, base, { V })))),
  h: [0, 0.2, 0.5, 1, 2].map((h) => Object.assign({ lab: 'h ' + h }, curve(Object.assign({}, base, { h })))),
  S: [40, 80, 120, 200, 400].map((S) => Object.assign({ lab: 'S ' + S }, curve(Object.assign({}, base, { S })))),
};
// 열 해 — 마을 셋(자주 · 가끔 · 멀고 자주) · 실제 빠르기
const U = prm.users || [{ name: '자주 쓰는 마을(곳간 얇음)', V: 4, h: 0.05, S: 60, inc: 0.02 }, { name: '가끔 쓰는 마을', V: 1.2, h: 0.05, S: 200 }, { name: '멀고 자주 쓰는 마을', V: 4, h: 1.2, S: 200 }];
const sim = BS.simBridge(U.map((u) => ({ q: { V: u.V, c: 0 }, h: u.h, S: u.S, P: Pc, walkDays: u.walk || 0.02, load: prm.load || 8, income: u.inc != null ? u.inc : 0.3 })), { D0: prm.D0 != null ? prm.D0 : 0.5, rho, delta, r, days: 3650 });
const users = U.map((u) => ({ q: { V: u.V, c: 0, delta, r }, mc: u.h + Pc(u.S) }));
process.stdout.write(JSON.stringify({ xs, base, panels, ten: { D: sim.D, given: sim.given, names: U.map((u) => u.name), cut: sim.cutDay, dPriv: BS.privateD(users, rho), dSoc: BS.socialD(users, rho), rest: users.map((u) => BS.restD(u, rho)) } }));
