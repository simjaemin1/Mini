# T1969 표: python3 tab69.py [t1969.jsonl] [t1924 1101~1130 jsonl.gz] — 임업1 ↔ 광산2 날마다 전환 문 칸 + 뿌리 표(㉠ ~ ㉥)
import json, sys, gzip
A = sys.argv[1] if len(sys.argv) > 1 else 't1969.jsonl'
B = sys.argv[2] if len(sys.argv) > 2 else 't1924-1101-1130.jsonl.gz'
R = [json.loads(l) for l in open(A)]; R = [o for o in R if 'v' in o]
off = [o for o in R if o.get('off')]
body = {}
for l in gzip.open(B, 'rt'):
    o = json.loads(l)
    for r in o.get('rows', []):
        if r['n'] in ('임업1', '광산2'): body[(r['n'], o['d'])] = r
print('## 날마다(임업1 ↔ 광산2)\n')
print('| 날 | 마을 | 사람 | 사냥꾼 | 문 열림(간격) | 피커 need | did(옮긴 사람 일 → 갈 일) | 옮긴 사람 떠날 값 | need 값 · ×1.3 문 | 사냥꾼 떠날 값 `_t1936Opp` ↔ `opportunityCost` | 사냥꾼 쿨다운 · 촌장 표지 | 고기 EMA | `_t1936Game` ↔ land.game | 몸 사냥꾼-날 · 빈손 · 몫 없음 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for o in R:
    if o.get('off'): continue
    b = o['B'][0] if o['B'] else None
    hu = b['hunt'] if b else []
    hv = sorted({(h[2], h[3]) for h in hu if h[1] == 'ok'})
    cool = sum(1 for h in o['hl'] if h[1] < 30); chief = sum(h[3] for h in o['hl'])
    s = o['S'][0] if o['S'] else None
    bo = body.get((o['v'], o['d']), {})
    print(f"| {o['d']} | {o['v']} | {o['N']} | {o['c'].get('hunter',0)} | {'열림' if o['call'] else '닫힘'}({o['iv']}) | {o['A'][0][1] if o['A'] else '-'} | {(s[2]+' → '+s[3]) if s else (b and b.get('did')) or '-'} | {b['bJob']+' '+str(b['bc']) if b else '-'} | {(str(b['nv'])+' · '+str(b['gate'])) if b else '-'} | {' · '.join(f'{a} ↔ {c}' for a,c in hv) if hv else '-'} | {cool} · {chief} | {o['meat']} | {o['g36']} ↔ {o['game']} | {bo.get('hb')} · {bo.get('hEmpty')} · {bo.get('hNoBud')} |")
print('\n## 전환 문 날(B) — 일마다 가장 싼 떠날 값 [가장 싼 값, 사람, 값 0 인 사람]\n')
for o in R:
    for b in o['B']: print(f"- {o['v']} 날 {b['day']}: need {b['need']} · 고른 사람 {b['bJob']}({b['bc']}) · 일마다 {json.dumps(b['byJob'], ensure_ascii=False)}")
print('\n## 뿌리 표 — 사냥꾼이 안 빠진 날(날 1,101 ~ 1,130)\n')
print('| 갈래 | 임업1 날 | 광산2 날 | 자리(파일 : 줄 · 가지 2c3411a3f) |')
print('|---|---|---|---|')
cnt = {}
for o in R:
    if o.get('off'): continue
    v = o['v']; moved = any(s[2] == 'hunter' for s in o['S'])
    if moved: k = 'moved'
    elif not o['call']: k = 'gap'
    else:
        b = o['B'][0] if o['B'] else None
        if not o['A'] or not o['A'][0][1]: k = 'a'
        elif b and isinstance(b.get('did'), str) and b['did'].startswith('hold'): k = 'b'
        else: k = 'f'
    cnt.setdefault(k, {}).setdefault(v, 0); cnt[k][v] += 1
lab = [('a', '㉠ 피커가 모자란 일을 안 냄', 'economy-sim.js:9300'), ('b', '㉡ 값 문(hold · hold545)', 'economy-sim.js:9357 · 9366'), ('c', '㉢ 자리 · 도구 문', '—'), ('d', '㉣ 촌장 지정', '—'), ('e', '㉤ 전환 뒤 되돌아옴', '—'),
       ('f', '㉥ 문은 열렸는데 사냥꾼보다 싼 사람이 있음(가장 싼 한 명만 옮김)', 'economy-sim.js:9347 (`cost < bestCost`) ← :2129 (`e.meat > 0` — 고기 EMA 0.013 이 0 이 아님)'),
       ('gap', '㉥ 그날 전환 문이 안 열림(서버 세계 간격 21날)', 'economy-sim.js:7643 ← economy-sim-v2.js:3585'), ('moved', '(사냥꾼이 옮긴 날)', 'economy-sim.js:9347 — 사냥꾼 값 0 · 같은 0 가운데 맨 앞')]
for k, t, f in lab: print(f"| {t} | {cnt.get(k,{}).get('임업1',0)} | {cnt.get(k,{}).get('광산2',0)} | {f} |")
print(f"\n다른 길로 바뀐 일(switchNPCJob 훅 · 두 마을 · 문 밖): {len(off)} 건")
