// 한 판 요약 — node sum.js <태그> <scratch> <판>  → <판>/<태그>.sum.json (작은 파일 · 저장소에 든다)
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const { flows, sum } = require('./an.js');
const [T, S, P] = process.argv.slice(2);
const rdz = (f) => zlib.gunzipSync(fs.readFileSync(f)).toString('utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.d != null);
const L = rdz(path.join(S, T + '.why.jsonl.gz')), z = flows(L, 1, 1e9), last = L[L.length - 1];
let F = []; try { F = fs.readFileSync(path.join(S, T + '.t1632.fh.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) {}
const f = F[F.length - 1] || {}; let dn = {}; try { dn = JSON.parse(fs.readFileSync(path.join(P, T + '.done'), 'utf8')); } catch (e) {}
const out = { tag: T, lastDay: last.d, popEnd: sum(last.pop), popMean: z.popMean, empty: last.pop.filter((x) => !x).length, foodEnd: z.food, meatEnd: z.meat, fd: z.fd, nat: z.nat, dead: z.dead, emig: z.emig,
  huntFood: +(f.huntMeat || 0).toFixed(1), huntOther: f.huntOther || 0, meatUwhy: z.meatU, farmFood: +((f.farmCred || 0) + (f.farmAbs || 0)).toFixed(1), farmCred: f.farmCred || 0, farmAbs: f.farmAbs || 0, farmN: f.farmN || 0, fhDay: f.d, sec: dn.sec != null ? +dn.sec : null,
  popCurve: [10, 25, 50, 75, 100, 125, 150, 175, 199].map((d) => { const r = L.find((x) => x.d === d); return r ? [d, sum(r.pop)] : null; }).filter(Boolean) };
let VJ = null, WJ = [];
try { VJ = JSON.parse(fs.readFileSync(path.join(S, T + '.t1632.vil.json'), 'utf8')); } catch (e) {}
try { WJ = fs.readFileSync(path.join(S, T + '.t1632.win.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) {}
if (VJ) { out.cpuPerDay = VJ.cpuPerDay; out.capEnvSeenByZone = VJ.capEnvSeenByZone; out.maxBodies = VJ.maxBodies; fs.writeFileSync(path.join(P, T + '.vil.json'), JSON.stringify(VJ)); }
if (WJ.length) fs.writeFileSync(path.join(P, T + '.win.json'), JSON.stringify(WJ));
fs.writeFileSync(path.join(P, T + '.sum.json'), JSON.stringify(out, null, 1));
