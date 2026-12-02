#!/usr/bin/env node
// session-tokens — 이 세션이 쓴 토큰을 대화 기록에서 읽어 한 줄로 낸다(어림이 아니라 기록의 수).
//   ★재민 12-03 "세션들에게 그 카드 수행하는 데 토큰을 얼마나 사용했는지 함께 보고하라고"
//
// 쓰는 법:
//   node scripts/session-tokens.js                      # 지금 세션 기록 전체(/clear 뒤면 그 뒤부터)
//   node scripts/session-tokens.js --since 2026-12-03T01:20   # 카드를 연 시각부터(UTC · `date -u +%FT%R` 로 적어 둔 것)
//   node scripts/session-tokens.js --file <기록.jsonl>   # 기록 파일을 손으로 짚을 때
//
// 읽는 곳(읽기만 한다 · 아무것도 고치지 않는다 · 대화 글은 내지 않는다 — 수만 낸다):
//   Claude(Claude Code · Cowork): ~/.claude/projects/<작업 폴더>/<세션>.jsonl + 그 세션의 하위 에이전트 기록
//   Codex(GPT): ~/.codex/sessions/**/rollout-*.jsonl 의 마지막 total_token_usage(★꼴은 확인 못 했다 — 못 읽으면 "못 잼")
//
// 한계: 환경이 바뀌면(리셋) 기록이 잘린다 — 그때는 남은 기록의 수만 나온다(줄 끝에 "기록 시작 시각"을 같이 낸다).
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

const argv = process.argv.slice(2);
const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const sinceRaw = arg('--since');
const since = sinceRaw ? Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(sinceRaw) ? sinceRaw : sinceRaw + 'Z') : null;
if (sinceRaw && !Number.isFinite(since)) { console.log('토큰: 못 잼(--since 시각을 못 읽음: ' + sinceRaw + ')'); process.exit(0); }

const walk = (dir, out, depth) => {
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (depth > 0) walk(p, out, depth - 1); }
    else if (e.name.endsWith('.jsonl')) { try { out.push({ p, m: fs.statSync(p).mtimeMs }); } catch (_) {} }
  }
  return out;
};
const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);

function claude(file) {
  const root = path.join(os.homedir(), '.claude', 'projects');
  let main = file;
  if (!main) {
    const enc = process.cwd().replace(/[^A-Za-z0-9]/g, '-');
    let tops = walk(path.join(root, enc), [], 0);
    if (!tops.length) { // 작업 폴더 이름으로 못 찾으면: 모든 폴더에서 가장 최근에 쓰인 맨 위 기록
      let dirs; try { dirs = fs.readdirSync(root); } catch (_) { return null; }
      for (const d of dirs) walk(path.join(root, d), tops, 0);
    }
    if (!tops.length) return null;
    tops.sort((a, b) => b.m - a.m);
    main = tops[0].p;
  }
  // 하위 에이전트 기록: <세션>/ 아래의 jsonl 과, 같은 폴더의 agent-*.jsonl 가운데 sessionId 가 같은 것
  const sid = path.basename(main, '.jsonl');
  const files = [main];
  for (const f of walk(path.join(path.dirname(main), sid), [], 4)) files.push(f.p);
  for (const f of walk(path.dirname(main), [], 0)) if (/^agent-/.test(path.basename(f.p))) files.push(f.p);

  const seen = new Map(); // message.id → 그 요청의 마지막(가장 큰) usage
  let first = null, last = null;
  for (const f of [...new Set(files)]) {
    let txt; try { txt = fs.readFileSync(f, 'utf8'); } catch (_) { continue; }
    const isMain = f === main;
    for (const line of txt.split('\n')) {
      if (!line || line.indexOf('"usage"') < 0) continue;
      let d; try { d = JSON.parse(line); } catch (_) { continue; }
      if (!isMain && d.sessionId && d.sessionId !== sid) continue;
      const m = d.message; const u = m && m.usage; if (!u) continue;
      const t = Date.parse(d.timestamp || '');
      if (since && Number.isFinite(t) && t < since) continue;
      if (Number.isFinite(t)) { if (first === null || t < first) first = t; if (last === null || t > last) last = t; }
      const id = m.id || d.requestId || d.uuid;
      const rec = {
        inp: u.input_tokens | 0, cw: u.cache_creation_input_tokens | 0, cr: u.cache_read_input_tokens | 0, out: u.output_tokens | 0,
        model: String(m.model || '?'), sub: !isMain || !!d.isSidechain,
      };
      const old = seen.get(id);
      if (!old || rec.out >= old.out) seen.set(id, rec);
    }
  }
  if (!seen.size) return null;
  const tot = { inp: 0, cw: 0, cr: 0, out: 0, n: 0, subN: 0, subAll: 0 };
  const byModel = {};
  for (const r of seen.values()) {
    tot.inp += r.inp; tot.cw += r.cw; tot.cr += r.cr; tot.out += r.out; tot.n++;
    const all = r.inp + r.cw + r.cr + r.out;
    if (r.sub) { tot.subN++; tot.subAll += all; }
    const k = r.model.replace(/^claude-/, '');
    byModel[k] = (byModel[k] || 0) + all;
  }
  const all = tot.inp + tot.cw + tot.cr + tot.out;
  const models = Object.entries(byModel).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + fmt(v)).join(' · ');
  const iso = (t) => t === null ? '?' : new Date(t).toISOString().slice(0, 16) + 'Z';
  return '토큰: 모두 ' + fmt(all) + '(새 입력 ' + fmt(tot.inp) + ' · 캐시 씀 ' + fmt(tot.cw) + ' · 캐시 읽음 ' + fmt(tot.cr) + ' · 출력 ' + fmt(tot.out) + ')'
    + ' · 요청 ' + tot.n + '번(하위 에이전트 ' + tot.subN + '번 ' + fmt(tot.subAll) + ')'
    + ' · 모델 ' + models + ' · 기록 ' + iso(first) + ' ~ ' + iso(last) + (since ? '(--since)' : '');
}

function codex() {
  const root = path.join(os.homedir(), '.codex', 'sessions');
  const fsx = walk(root, [], 6).filter((f) => /rollout-/.test(path.basename(f.p)));
  if (!fsx.length) return null;
  fsx.sort((a, b) => b.m - a.m);
  let txt; try { txt = fs.readFileSync(fsx[0].p, 'utf8'); } catch (_) { return null; }
  let lastU = null;
  for (const line of txt.split('\n')) {
    if (line.indexOf('total_token_usage') < 0) continue;
    try {
      const d = JSON.parse(line);
      const find = (o) => { if (!o || typeof o !== 'object') return null; if (o.total_token_usage) return o.total_token_usage; for (const k of Object.keys(o)) { const r = find(o[k]); if (r) return r; } return null; };
      const u = find(d); if (u) lastU = u;
    } catch (_) {}
  }
  if (!lastU) return null;
  const g = (k) => lastU[k] | 0;
  return '토큰(Codex · 세션 누계 — 카드 앞뒤로 두 번 재서 빼라): 모두 ' + fmt(g('total_tokens') || (g('input_tokens') + g('output_tokens')))
    + '(입력 ' + fmt(g('input_tokens')) + ' · 그중 캐시 ' + fmt(g('cached_input_tokens')) + ' · 출력 ' + fmt(g('output_tokens')) + ' · 생각 ' + fmt(g('reasoning_output_tokens')) + ')';
}

let line = null;
try { line = claude(arg('--file')); } catch (_) {}
if (!line) { try { line = codex(); } catch (_) {} }
console.log(line || '토큰: 못 잼(대화 기록을 못 찾음 — ~/.claude/projects · ~/.codex/sessions)');
