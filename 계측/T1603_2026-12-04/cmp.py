# T1603 견줌 — 두 판(봇 폴더 · 판 폴더): 봇별 받은 묶음 해시(10초 창) · 첫 갈림 창 · 저장 patch · 끝 해시 · 날 지문(T1554 cmp30)
import json, sys, subprocess, os
a, b = sys.argv[1], sys.argv[2]   # /tmp/t1603/offA /tmp/t1603/on3
def win(d):
    W = {}
    for x in open(d + '-b/win.jsonl'):
        r = json.loads(x)
        if 'b' in r: W[(r['v'], r['b'])] = r
    return W
A, B = win(a), win(b)
keys = sorted(set(A) | set(B))
first = None; same = 0
for k in keys:
    x, y = A.get(k), B.get(k)
    if x and y and x['h'] == y['h'] and x['n'] == y['n']: same += 1; continue
    first = (k, x and {kk: x[kk] for kk in ('n', 'bytes', 'h', 'ty')}, y and {kk: y[kk] for kk in ('n', 'bytes', 'h', 'ty')}); break
print(f"받은 묶음 창: {same}/{len(keys)} 같음" + ("" if not first else f" · 첫 갈림 v={first[0][0]}s 봇 {first[0][1]}\n  A {first[1]}\n  B {first[2]}"))
sa, sb = json.load(open(a + '-b/sum.json')), json.load(open(b + '-b/sum.json'))
hb = {x['b']: x['h'] for x in sa['bots']}; hd = [x['b'] for x in sb['bots'] if hb.get(x['b']) != x['h']]
print(f"끝 해시: 봇 {len(sb['bots']) - len(hd)}/{len(sb['bots'])} 같음 {hd[:5]} · 저장 patch 해시 {'같음' if sa['saveHash'] == sb['saveHash'] else '다름'}({sa['saveN']}/{sb['saveN']}) · 떠날 때 행 {sum(1 for k in sa['lastSave'] if sa['lastSave'][k] == sb['lastSave'].get(k))}/{len(sa['lastSave'])} · 들어오기 시한 넘김 {sa['gateTO']}/{sb['gateTO']}")
for k in ('ticksNoBot', 'ticksBots', 'save'):
    x, y = sa[k], sb[k]
    if x and y: print(f"{k}: 평균 {x['avgMs']:.3f} → {y['avgMs']:.3f} ms · p50 {x['p50']:.3f} → {y['p50']:.3f} · p99 {x['p99']:.3f} → {y['p99']:.3f} · n {x['n']}/{y['n']}")
def bps(d):
    t = 0; n = 0
    for x in open(d + '-b/win.jsonl'):
        r = json.loads(x)
        if 'b' in r and r['on']: t += r['wb']
        if 'live' in r and r['live'] >= 20: n += 1
    return t / max(n * 10, 1) / 1024
print(f"방송(봇 스물 다 붙은 창): {bps(a):.1f} → {bps(b):.1f} KB/초(봇 합 · 가상 초)")
print(subprocess.run(['python3', '/home/claude/durango-mini/계측/T1554_2026-12-02/cmp30.py', a, b], capture_output=True, text=True).stdout.strip())
