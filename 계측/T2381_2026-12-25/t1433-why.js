// t1433-why.js <하네스 임시 폴더> — 부팅마다(A 끔 · B 켬 · C 끔 다시 · D 켬 다시) 존 로그의 하루 마감 · 자정 줄과, DB 의 씨앗 날 · 부팅이 더 적은 행 종류
const fs = require('fs'), path = require('path');
const W = process.argv[2], { DatabaseSync } = require('node:sqlite');
const q = (f) => { try { const d = new DatabaseSync(path.join(W, f)); const r = { t: d.prepare('SELECT type, COUNT(*) n, MAX(id) m FROM village_buildings GROUP BY type').all(), day: d.prepare('SELECT MIN(day) a, MAX(day) b FROM villages').get() }; d.close(); return r; } catch (e) { return { err: e.message }; } };
const base = q('fat.db'); if (base.err) { console.log('DB 없음', base.err); process.exit(0); }
const by = (r) => Object.fromEntries((r.t || []).map((x) => [x.type, x.n]));
console.log('씨앗 날', JSON.stringify(base.day), '행', JSON.stringify(by(base)));
for (const f of ['A', 'B', 'D']) { const r = q(f + '.db'), a = by(base), b = by(r), o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'terr' && k !== 'terrseq' && a[k] !== b[k]) o[k] = [a[k] || 0, b[k] || 0]; console.log(f, '날', JSON.stringify(r.day || r.err), '다른 행', JSON.stringify(o)); }
for (const t of ['A-off', 'B-on', 'C-off', 'D-on']) { let L = []; try { L = fs.readFileSync(path.join(W, t + '.log'), 'utf8').split('\n'); } catch (e) {} const J = JSON.parse(fs.readFileSync(path.join(W, t + '.json'), 'utf8'));
  console.log(t, 'up', J.upS, '줄', L.length); for (const l of L.filter((l) => /T731\]|마을 econ day|econ day|신축|집을|이주|확장|하루/.test(l)).slice(0, 8)) console.log('   ', l.slice(0, 260)); }
