#!/usr/bin/env python3
# T2451 — 판 기록에서 덜기 ↔ 도로 가져오기 되돌이를 센다. 쓰는 법: python3 loop-tab.py 이름=<run.json> …   (몇 초)
# 되돌이 = 덜라던 품목과 같은 품목을 다음 덜기 앞에 도로 가져오라고 한 번. 선 분 = 그 두 칸(덜기 · 가져오기)이 화면에 선 분 합
import json, re, sys
for a in sys.argv[1:]:
    name, f = a.split('=', 1)
    for g in json.load(open(f))['guests']:
        last, back, sec, first, drops = None, 0, 0.0, None, 0
        S = g['segs']
        for i, s in enumerate(S):
            it, gd = s['item'], s['guide']; end = S[i + 1]['start'] if i + 1 < len(S) else s.get('end') or s['start']
            m = re.search(r'([가-힣 ]+?) (\d+)개를 (?:여기 내 집터에 내려놓|집터에 두고|내려놓)', gd) if re.search('짐 덜기|내려놓기', it) else None
            if m: last = m.group(1).split('. ')[-1].strip(); drops += 1; sec += end - s['start']; continue
            k = re.match(r'둔 (.+) 가져오기', it)
            if k:
                sec += end - s['start']
                if last and k.group(1) == last:
                    back += 1; first = first or s['start']; last = None
        tr = [s['start'] for s in S if re.search('이웃 마을 부탁 —|마을로 가기$', s['item'])]
        ms = g['ms']
        print(f"| {name} {g['vname']} | {ms.get('집터', 0)/60:.1f} | {ms.get('움집', ms.get('움집터', 0))/60:.1f} | {drops} | {back} | {sec/60:.1f} | {first/60 if first else 0:.1f} | {tr[0]/60 if tr else 0:.1f} | {g['end']['hunger']} |")
