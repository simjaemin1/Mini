#!/usr/bin/env node
// probe.js <하네스 파일> <표식> — `test-t2415-line-keep` 한 판을 자취와 함께 돌려 한 줄(JSON)을 낸다 [T2434]
//   하네스 · 존은 **사본**에만 자취를 심는다(판정 줄 · 제품 글자 무접촉). 자취: 서버 = 승계 · 채기 닿음 · 낚음 쪽지 보냄 / 하네스 = 쪽지 도착
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), [src, tag] = process.argv.slice(2);
const one = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('자리 ' + (s.split(a).length - 1) + ': ' + a); return s.replace(a, () => b); };
const zf = `_probe_t2434_${process.pid}.js`, hf = `_probe_t2434_${process.pid}.js`;
const tr = `/tmp/t2434-${process.pid}.jsonl`;
const W = (o) => `require('fs').appendFileSync(${JSON.stringify(tr)}, JSON.stringify(${o}) + '\\n');`;
let z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
z = one(z, "  if (from._fish) { player._fish = from._fish; from._fish = null; }", `  if (from._fish) { player._fish = from._fish; from._fish = null; ${W("{ k: 'over', t: Date.now(), biteAt: player._fish.biteAt }")} }`);
z = one(z, "  if (now < f.biteAt) {   // 성급한 챔질", `  ${W("{ k: 'strike', t: now, biteAt: f.biteAt, endAt: _fishEndAt(f, f.seenAt), seenAt: f.seenAt }")}\n  if (now < f.biteAt) {   // 성급한 챔질`);
let h = fs.readFileSync(src, 'utf8');
h = one(h, "    let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }", `    let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
    if (/^(fish_state|fish_catch|notice)$/.test(m.type)) { ${W("{ k: 'got', t: performance.timeOrigin + performance.now(), type: m.type, state: m.state, port, tok: token ? 1 : 0 }")} }`);
h = one(h, "run(36400, 'zone.js', false)", `run(36400, '${zf}', false)`);
h = one(h, "const c1 = B.catches;", `const c1 = B.catches; ${W("{ k: 'count', key, t: performance.timeOrigin + performance.now(), c1 }")}`);
fs.writeFileSync(path.join(ROOT, 'server', zf), z); fs.writeFileSync(path.join(ROOT, 'scripts', hf), h);
let r; try { r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', hf)], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }); }
finally { fs.unlinkSync(path.join(ROOT, 'server', zf)); fs.unlinkSync(path.join(ROOT, 'scripts', hf)); }
const L = fs.existsSync(tr) ? fs.readFileSync(tr, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []; try { fs.unlinkSync(tr); } catch (e) {}
// ① 만: 첫 승계 → 첫 채기 → 그 뒤 첫 idle · fish_catch
const ov = L.find((e) => e.k === 'over'), st = L.find((e) => e.k === 'strike'), ct = L.find((e) => e.k === 'count' && e.key === 36400);
const after = (type, state) => st && L.find((e) => e.k === 'got' && e.t >= st.t - 1 && e.type === type && (!state || e.state === state) && e.tok);
const idle = after('fish_state', 'idle'), cat = after('fish_catch'), d = (a, b) => (a && b ? +(a - b).toFixed(2) : null);
console.log(JSON.stringify({ tag, rc: r.status, red: (r.stdout.match(/^  ✗ .*/gm) || []).map((s) => s.trim().slice(0, 160)), c1: ct && ct.c1,
  문때부터_승계: ov && d(ov.t, ov.biteAt), 문때부터_채기: st && d(st.t, st.biteAt), 문때부터_창끝: st && d(st.endAt, st.biteAt),
  채기부터_idle: idle && d(idle.t, st.t), idle부터_낚음: cat && idle && d(cat.t, idle.t), idle부터_셈: idle && ct && d(ct.t, idle.t) }));
