// cls245.js <live.jsonl.gz> — 땔감 덮음 < 1 마을-날의 임자 갈래(닫힌 날 100 ~ 129)
//   고리 모자람: 그날 고리 kg < 그날 모자람 kg(def × 3) · 쉬는 몸 없음: 그날 곁일 물음 표(vil)에 쉬는 몸 0 ·
//   현장 못 닿음: 고리 넉넉 · 쉬는 몸 있음 · 나무 갈래 열림인데 그날 벤 0 · 그 밖: 그날 조금 벰(모자람 덜 참) / 나무 갈래 닫힘 / 표 없음
const zlib = require('zlib'), fs = require('fs');
const RAW = fs.readFileSync(process.argv[2]); const L = (process.argv[2].endsWith('.gz') ? zlib.gunzipSync(RAW) : RAW).toString().trim().split('\n').map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
const U = 3, seen = new Set(), rows = [];
for (const r of L) if (r.v && r.closedDay >= 100 && r.closedDay <= (+process.env.D1 || 129) && !seen.has(r.closedDay)) { seen.add(r.closedDay); rows.push(r); }
const vilBy = new Map(); for (const r of L) if (r.vil && r.closedDay >= 0) vilBy.set(r.closedDay, r.vil);   // 그 날(d)의 곁일 물음 표
const C = {}, byV = {}; let n = 0;
for (const r of rows) {
  const vt = vilBy.get(r.closedDay) || null;
  for (const name in r.v) { const o = r.v[name]; if (!(o.cov != null && o.cov < 1)) continue; n++;
    const w = o.wb || {}, def = (w.def || 0) * U, ringKg = (o.ring || {}).kg || 0, got = w.got || 0, t = vt && vt[name];
    let k;
    if (ringKg < Math.max(def, 1)) k = '고리 모자람';
    else if (t && !(t.idle > 0)) k = '쉬는 몸 없음';
    else if (!t) k = vt ? '쉬는 몸 없음' : '그 밖(그날 물음 표 없음)';
    else if (t.f && t.f.wood && t.f.wood !== '열림') k = '그 밖(나무 갈래 닫힘: ' + t.f.wood + ')';
    else if (!(got > 0)) k = '현장 못 닿음(쉬는 몸 · 고리 있음 · 벤 0)';
    else k = '그 밖(그날 조금 벰)';
    C[k] = (C[k] || 0) + 1; const b = byV[name] || (byV[name] = {}); b[k] = (b[k] || 0) + 1; }
}
console.log(JSON.stringify({ n, C, byV }, null, 0));
