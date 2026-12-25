#!/usr/bin/env python3
# T2396 — 손님 판 기록(part-<마을>.json)에서 곡괭이 한 자루마다: 만든 때 · 깨진 때 · 친 타 · 나온 덩이(kg) · 깨진 뒤 다시 들 때까지 걸린 초와 그 몫
import json, re, sys
d = json.load(open(sys.argv[1])); N = d['notices']; S = d['segs']
mk = [s for s, t in N if '곡괭이을(를) 만들' in t and '조잡' not in t]; br = [s for s, t in N if re.search(r'(pickaxe|곡괭이)이\(가\) 깨졌', t)]
sw = [s for s, t in N if '캐는 중' in t]; ch = [(s, float(re.search(r'돌덩이 ([\d.]+)kg', t)[1])) for s, t in N if re.search(r'돌덩이 [\d.]+kg', t)]
end = d['now']['sec']; tot = 0; tk = 0
part = lambda a, b, pat: sum(max(0, min(b, s['end']) - max(a, s['start'])) for s in S if re.search(pat, s['item']))
print('자루\t만든초\t깨진초\t캔타\t덩이\tkg\t다시드는초\t나무\t돌\t그밖')
for i, m in enumerate(mk):
    b = next((x for x in br if x > m and (i + 1 >= len(mk) or x <= mk[i + 1])), None); e = b or end
    k = [c for c in ch if m < c[0] <= e]; n = sum(m < x <= e for x in sw) + len(k); nx = mk[i + 1] if i + 1 < len(mk) else None
    g = (nx - b + 2) if b and nx else None
    w = part(b, nx, '벌목|도끼') if g else 0; r = part(b, nx, '바위|돌괭이|자갈') if g else 0
    if g: tot += g; tk += 1
    print(i + 1, m, b or '안 깨짐', n, len(k), round(sum(c[1] for c in k), 1), g or '-', w, r, (g - w - r) if g else '-', sep='\t')
print(f'만든 {len(mk)} · 깨진 {len(br)} · 다시 드는 데 {tot}초({tk}번 · 가운데 {tot/max(1,tk):.0f}초) · 덩이 {len(ch)}개 {sum(c[1] for c in ch):.1f} kg · 캔 타 {len(sw)+len(ch)}')
print('곡괭이 만들기 걸음', sum('곡괭이 만들기' in s['item'] for s in S), '· 돌괭이 만들기', sum('돌괭이 만들기' in s['item'] for s in S))
print('내려놓기(나무 · 돌):', [(s['start'], re.search(r'(나무|돌|곡식|잔가지|자갈)[^.]*?\d+개를 (내려|집터)', s['guide'])[0]) for s in S if re.search(r'(나무|돌) \d+개를 내려', s['guide']) and s['start'] > 600])
