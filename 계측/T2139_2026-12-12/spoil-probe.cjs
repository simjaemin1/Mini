// T2139 계측 — spoil.js 누적표 창 다시 세움 셈(메모리 안 글자 덧붙임 · 값 무변) → /root/t2103/cur/spoil.jsonl
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), M = require('module'), C0 = M.prototype._compile;
  const OUT = '/root/t2103/cur/spoil.jsonl';
  const S = global.__t2139sp = { init: 0, jump: 0, push: 0, newT: 0, ex: 0, lo: 0, hi: 0, who: {} };
  global.__t2139spNote = (kind, d, a) => { S[kind]++; if (kind !== 'push') { if (d < 1e6) S.lo++; else S.hi++; if (S.jump + S.init < 4000 || (S.jump % 97) === 0) { const st = new Error().stack.split('\n').slice(3, 9).map((x) => x.trim().replace(/^at /, '').replace(/\(.*[\/\\]/, '(')).join(' < '); S.who[st] = (S.who[st] || 0) + 1; } } };
  setInterval(() => { const o = Object.assign({ t: Date.now() }, S, { who: Object.entries(S.who).sort((a, b) => b[1] - a[1]).slice(0, 8) }); fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); }, 30000).unref();
  M.prototype._compile = function (content, filename) {
    if (/server[\/\\]spoil\.js$/.test(filename)) {
      const a = "if (t.a === null) { t.a = d - SPAN; t.c = [0]; }";
      const b = "    t.a = d - SPAN; t.c = [base];";
      const c = "    t.c.push(t.c[t.c.length - 1] + dayExposure(last, t.e, t.w));";
      if (content.includes(a) && content.includes(b) && content.includes(c)) {
        content = content.replace(a, "if (t.a === null) { global.__t2139spNote('init', d, t.a); t.a = d - SPAN; t.c = [0]; }")
          .replace(b, "    global.__t2139spNote('jump', d, t.a); t.a = d - SPAN; t.c = [base];")
          .replace(c, "    S2139p(); t.c.push(t.c[t.c.length - 1] + dayExposure(last, t.e, t.w));")
          .replace("function cumExposure(", "function S2139p() { global.__t2139sp.push++; }\nfunction cumExposure(");
        fs.appendFileSync(OUT, JSON.stringify({ hooked: filename }) + '\n');
      } else if (content.includes('const x = _t2139Dx(t, last);')) {
        content = content.replace("if (t.a === null) { t.a = d - SPAN; t.c = [0]; t.dx = []; }", "if (t.a === null) { global.__t2139spNote('init', d, t.a); t.a = d - SPAN; t.c = [0]; t.dx = []; }")
          .replace("    t.a = d - SPAN; t.c = [base]; t.dx = [];", "    global.__t2139spNote('jump', d, t.a); t.a = d - SPAN; t.c = [base]; t.dx = [];")
          .replace("    const x = _t2139Dx(t, last);", "    global.__t2139sp.push++; const x = _t2139Dx(t, last);")
          .replace("  return dayExposure(day, t.e, t.w);\n}", "  global.__t2139sp.ex++; return dayExposure(day, t.e, t.w);\n}");
        fs.appendFileSync(OUT, JSON.stringify({ hooked2: filename }) + '\n');
      } else fs.appendFileSync(OUT, JSON.stringify({ hookMiss: filename }) + '\n');
    }
    return C0.call(this, content, filename);
  };
}
