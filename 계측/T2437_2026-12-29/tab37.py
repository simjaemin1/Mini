#!/usr/bin/env python3
# T2437 — 손님 판 하나(part-<마을>.json) 마다 한 줄: 곡괭이 만든 · 깨진 자루 · 다시 만드는 분 · 캔 덩이 · 광석 · 부탁 · 집터 · 허기 · 쓰러짐
#   쓰는 법: python3 -I tab37.py 이름=<part.json> …   (다시 만드는 분 = 깨진 뒤 다음 곡괭이를 만들 때까지의 초 합 — picks.py 의 자와 같음 · 도구 분 = 칸 이름이 곡괭이 · 돌괭이 만들기 · 재료인 분 전부)
import json, re, sys
print('| 판 | 만든 곡괭이 | 깨진 곡괭이 | 다시 만든 분 | 도구 칸 분 | 캔 타 | 덩이(kg) | 가려낸 광석 | 첫 부탁 채움 분 | 낸 광석 | 집터 분 | 움집 분 | 낮은 허기(분) | 끝 허기 | 쓰러짐 | 끝 분 |\n|' + '---|' * 16)
for a in sys.argv[1:]:
    n, f = a.split('=', 1); d = json.load(open(f)); d = d['guests'][0] if 'guests' in d else d; N, S = d['notices'], d['segs']; last = d.get('now') or d['end']; end = last.get('sec') or max(q['end'] for q in S)
    mk = [s for s, t in N if '곡괭이을(를) 만들' in t and '조잡' not in t]; br = [s for s, t in N if re.search(r'(pickaxe|곡괭이)이\(가\) 깨졌', t)]
    again = sum(next((m for m in mk if m > b), end) - b for b in br)
    tool = sum(s['end'] - s['start'] for s in S if re.search(r'곡괭이|돌괭이', s['item']))
    ch = [float(m[1]) for _, t in N if (m := re.search(r'돌덩이 ([\d.]+)kg', t))]; sw = sum('캐는 중' in t for _, t in N) + len(ch)
    ore = [m[1] for _, t in N if (m := re.search(r'흙 [\d.]+kg을 골라 (.*?)(?: 맥석| 눈대중|$)', t))]
    done = [(round(s / 60, 1), t[:60]) for s, t in N if re.search(r'에 (구리|금|은|납|철|주석|옥|흑요석)[^ ]* \d+을\(를\) 바쳤', t)]
    G = [(g['hunger'], g['sec']) for g in d['gauges'] if g['sec'] > 0]; lo = min(G); M = d['ms']; mn = lambda k: f'{M[k]/60:.1f}' if k in M else '-'
    print(f"| {n} | {len(mk)} | {len(br)} | {again/60:.1f} | {tool/60:.1f} | {sw} | {len(ch)}개 {sum(ch):.1f} | {len(ore)}번 | {mn('부탁 채움')} | {len(done)}번 | {mn('집터')} | {mn('움집')} | {lo[0]}({lo[1]/60:.0f}) | {last['hunger']} | {d['downs']} | {end/60:.1f} |")
    print(f'  <!-- {n}: 광석 {ore} · 낸 것 {done} · 이정표 {M} -->')
