# 둔 곡식을 주운 수 · 든 무게 가장 큰 값 · 둔 뒤 먹을 것 분 · 도로 놓은 번.  python3 tab13.py <이름>=<run.json> …
import json, re, sys
NEW = re.compile(r'물가로 가기|물고기 낚기|낚싯대|굽기|굽는 중|받기|받으러|베리|버섯|열매|채집|먹을 것 (마련|구|찾)|^둔 .*가져오기|먹을 것 먹기|남은 것 내려놓기')
for a in sys.argv[1:]:
    name, f = a.split('=', 1); r = json.load(open(f)); r = r if 'segs' in r else r['guests'][0] if 'guests' in r else r[0]
    at = r.get('stashAt') or 0; st = r['stash']; end = st[-1][0]; segs = r['segs']; food = 0
    for i, s in enumerate(segs):
        x = max(s['start'], at); y = min(segs[i + 1]['start'] if i + 1 < len(segs) else end, end)
        if y > x and NEW.search(s['item']): food += y - x
    pick = [(round(q['sec'] / 60, 1), t) for q in r['acts'] for t in q['acts'] if re.search(r'단추 .*(줍기|꺼내기)', t)]
    back = [(round(q['sec'] / 60, 1), t) for q in r['acts'] for t in q['acts'] if t.startswith('내려놓기 food') and q['sec'] > at]
    first = pick[0][0] * 60 if pick else None
    kg = [(s[1]['kg'], s[0]) for s in r['sick'] if s[0] >= at]
    near = [(s[1]['kg'], s[0]) for s in r['sick'] if first is not None and 0 <= s[0] - (first - 3) <= 60]
    sm = lambda k: (f"{max(k)[0]} kg({max(k)[1] / 60:.1f}분)" if k else '-')
    print(f"{name}: 둠 {at / 60:.1f}분 · 주움 {pick} · 도로 놓음 {len(back)}번 {back} · 가장 무거운 짐 주운 뒤 1분 {sm(near)} / 둔 뒤 통틀어 {sm(kg)} · 둔 뒤 먹을 것 {food / 60:.1f}분 · 허기 둔 뒤 낮음 {min(s[3] for s in st)} 끝 {st[-1][3]} · 쓰러짐 {r['downs']}")
    print('   집터 곡식 · 가방 곡식:', [(round(s[0] / 60, 1), s[1], s[2]) for i, s in enumerate(st) if i == 0 or s[1:3] != st[i - 1][1:3]])
