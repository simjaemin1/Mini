# T2253 — 앞 · 뒤 판 견줌: 싸움 창(닿음 = 몸 수 132 → 254 · 끝 = 388 → 줄어듦)의 50 ms 넘는 막힘 수 · 합 · 가장 긴 것 + 싸움 결과(끝 공지 · 끝난 초)
#   python3 cmp.py /tmp/t2253/b1 /tmp/t2253/b2 …
import json, sys, re
for run in sys.argv[1:]:
    G = [json.loads(l) for l in open(run + '/guest.jsonl')]
    arr = end = None; prev = 0
    for g in G:
        w = g['war']
        if arr is None and prev and w > prev and prev < 200 and w >= 200: arr = g['t']
        if arr is not None and end is None and w < prev and prev >= 300: end = g['t']
        prev = w
    B = [json.loads(l) for l in open(run + '/lag/blocks.jsonl')]
    W = [b for b in B if arr and end and arr - 5000 <= b['wall'] <= end + 2000] if arr else []
    pre = [b for b in B if arr and arr - 605000 <= b['wall'] < arr - 5000]
    lines = [l for l in open(run + '/guest.log') if '←' in l and ('막혀' in l or '막아' in l)]
    res = [re.sub(r'^.*← ', '', l).strip()[:60] for l in lines]
    print(json.dumps({'run': run.split('/')[-1], 'warSec': round((end - arr) / 1000, 1) if arr and end else None,
      'n50': len(W), 'sumMs': sum(b['ms'] for b in W), 'max': max([b['ms'] for b in W] or [0]), 'big': sorted([b['ms'] for b in W], reverse=True)[:5],
      'pre_n50': len(pre), 'pre_max': max([b['ms'] for b in pre] or [0]), 'res': res}, ensure_ascii=False))
