// (@regress 없음 — 계측 훅 · 러너 밖 · T1926 덧 · 판정 0 · 제품 파일 무접촉) — 메모리 안 글자 바꿈(랩 `t17-metrics.js` 판).
//   NODE_OPTIONS 맨 앞 `--require`. T1926_AT30 = 열쇠(쉼표 · `T1419_SITE` 의 열쇠) — seen 판에서 그 자리가 깊어진 목표 대신 종전 30날을 읽는다.
//   T1926_SUB = 'dyn' — 열쇠 대신 한 줄만: `computeDynReserve` 의 식량 4류 30일치 비축(`t1419Days(v, null, 30, 'ref')`)을 30 으로(그 밖 ref 자리는 깊어진 목표 그대로).
//   T1926_SUB = 'v2' — v2 생존 목표 날(`t1419Subs` · ref 열쇠)만 30 으로(v1 의 ref 자리는 그대로).
//   T1926_SUB = 'v2t' — v2 생존 목표 한 줄만(`_t1725Subs` 의 `subs * _t1419Sub(v, r, 'ref')` → `subs * 30` · 값 · 결정층 목표 · 가격 앞날 몫 939 · 1188 은 그대로).
//   T1926_META = 바꾼 자리 JSON(바꾼 번 수가 1 이 아니면 rc 3).
'use strict';
const SUB = process.env.T1926_SUB || '';
const AT = (process.env.T1926_AT30 || '').split(',').map((x) => x.trim()).filter(Boolean);
if ((AT.length || SUB) && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const V1F = path.join(process.cwd(), 'sim', 'economy-sim.js'), V2F = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const meta = { at30: AT, sub: SUB, n: null };
  const A = "  const _dd = day == null ? ((v && v._world && v._world.day) || 0) : day, _d = foodNeedDays(v, _dd);\n";
  const B = "  if (" + JSON.stringify(AT) + ".indexOf(tag) >= 0) return 30;   // [T1926 훅]\n" + A;
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === V2F && SUB === 'v2t') { const X = ": subs * _t1419Sub(v, r, 'ref'); }"; const n = content.split(X).length - 1; meta.n = n; if (n !== 1) { process.stderr.write('[T1926] 바꾼 수 ' + n + '\n'); process.exit(3); } content = content.split(X).join(': subs * 30; }'); }
    if (filename === V1F && SUB === 'dyn') { const X = "dailyCons * (T1419_FOOD4[resourceKey] ? t1419Days(v, null, 30, 'ref') : 30)"; const n = content.split(X).length - 1; meta.n = n; if (n !== 1) { process.stderr.write('[T1926] 바꾼 수 ' + n + '\n'); process.exit(3); } content = content.split(X).join('dailyCons * 30'); }
    else if (filename === V1F && SUB === 'v2') { const X = "function t1419Subs(v, r, tag) { return T1419_FOOD4[r] ? t1419Days(v, null, 30, tag) : 30; }"; const n = content.split(X).length - 1; meta.n = n; if (n !== 1) { process.stderr.write('[T1926] 바꾼 수 ' + n + '\n'); process.exit(3); } content = content.split(X).join("function t1419Subs(v, r, tag) { return T1419_FOOD4[r] && tag !== 'ref' ? t1419Days(v, null, 30, tag) : 30; }"); }
    else if (filename === V1F) { const n = content.split(A).length - 1; meta.n = n; if (n !== 1) { process.stderr.write('[T1926] 바꾼 수 ' + n + '\n'); process.exit(3); } content = content.split(A).join(B); }
    return _c.call(this, content, filename);
  };
  process.on('exit', () => { if (process.env.T1926_META) try { fs.writeFileSync(process.env.T1926_META, JSON.stringify(meta)); } catch (e) {} });
}
