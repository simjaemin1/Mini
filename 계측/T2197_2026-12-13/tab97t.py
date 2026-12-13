#!/usr/bin/env python3
# (T2197) tick97 두 판 → 막힘 표. 창 = 손님이 든 뒤 첫 분 줄(s ≥ bootS + 10) ~ 끝 줄(존 본 줄만 · 일꾼 스레드 줄 뺌). 쓰는 법: python3 tab97t.py <tick-off> <tick-on>
import json, sys
print('| 판 | 군락 | 창(초) | 50 ms 넘는 막힘 | 100 ms 넘음 | 500 ms 넘음 | 분당 50 ms 넘음 | 끝 줄 가운데 · p99(ms · 판 전체) | 손님이 본 버섯밭 · 벌통 · 나물밭 |')
print('|---|---|---|---|---|---|---|---|---|')
for d in sys.argv[1:]:
    r = json.load(open(d + '/rec.json')); L = [json.loads(l) for l in open(d + '/lag.jsonl') if '"main":true' in l]
    a = next(o for o in L if o['s'] >= r['bootS'] + 10); b = L[-1]; sec = b['s'] - a['s']
    n = {k: b[k] - a[k] for k in ['n50', 'n100', 'n500']}; sn = r.get('seen', {})
    print(f"| {d.split('/')[-1]} | {'켬' if r['on'] else '끔'} | {sec} | {n['n50']} | {n['n100']} | {n['n500']} | {n['n50'] / sec * 60:.1f} | {b['p50']} · {b['p99']} | {sn.get('mushroom_patch', 0)} · {sn.get('beehive', 0)} · {sn.get('greens_patch', 0)} |")
