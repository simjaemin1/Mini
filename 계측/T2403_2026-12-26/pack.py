#!/usr/bin/env python3
# T2403 — 손님 판(part-<마을>.json) 하나에서: 캔 덩이 · 짐 때문에 선 초 · 문의 "가득" · 광석 칸에 있던 초 · 짐 kg · 지게 · 채운 부탁
#   쓰는 법: python3 -I pack.py 이름=<part.json> …
import json, re, sys
for a in sys.argv[1:]:
    n, f = a.split('=', 1); d = json.load(open(f)); S, N = d['segs'], d['notices']
    ch = [float(m[1]) for _, t in N if (m := re.search(r'돌덩이 ([\d.]+)kg', t))]; sw = sum('캐는 중' in t for _, t in N) + len(ch)
    hv = [s for s in S if '짐이 무거워' in s['guide']]; full = [t for _, t in N if '짐이 가득' in t]
    dig = sum(s['end'] - s['start'] for s in S if re.search(r'광맥입니다|광맥 위에', s['guide']) and '짐이 무거워' not in s['guide'])
    kgs = [m for s in hv if (m := re.search(r'지금 ([\d.]+) kg · ([\d.]+) kg까지', s['guide']))]
    mk = sum('만들' in t and '곡괭이' in t and '조잡' not in t for _, t in N); br = sum(bool(re.search(r'(pickaxe|곡괭이).*깨졌', t)) for _, t in N)
    print(f"== {n} · 끝 {d['now']['sec']}초")
    print(f"캔 타 {sw} · 덩이 {len(ch)}개 {sum(ch):.1f} kg · 광맥 칸 {dig/60:.1f}분 · 짐 덜라는 칸 {len(hv)}번 {sum(s['end']-s['start'] for s in hv)}초 · 문 '가득' {len(full)}번 · 곡괭이 만듦 {mk} 부서짐 {br}")
    print('덜라 할 때 짐:', ' '.join(f'{m[1]}/{m[2]}' for m in kgs)); print('문 글:', sorted(set(full))[:6])
    print('지게:', [t for _, t in N if '지게' in t][:4], sum('지게' in s['guide'] for s in S), '· 납품:', [(s, t[:90]) for s, t in N if re.search(r'납품|부탁.*(채|받)|삯', t)][:8], '· 쓰러짐', d['downs'])
