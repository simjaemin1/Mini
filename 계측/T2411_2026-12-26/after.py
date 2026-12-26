# 곡식을 둔 뒤만 — 두고도 새 먹을 것을 찾은 번 · 분 · 둔 것을 가져온 번 · 낮은 허기.  python3 after.py run.json …
import json, re, sys
NEW = re.compile(r'물가로 가기|물고기 낚기|낚싯대|굽기|굽는 중|받기|받으러|베리|버섯|열매|채집|먹을 것 (마련|구|찾)')
for f in sys.argv[1:]:
    r = json.load(open(f)); r = r if 'segs' in r else r['guests'][0] if 'guests' in r else r[0]
    at = r.get('stashAt') or 0; st = r['stash']; end = st[-1][0] if st else 0
    def lot(t):
        v = 0
        for s in st:
            if s[0] <= t: v = s[1]
        return v
    segs = r['segs']; ep = sec = took = 0; prev = False; seen = {}
    for i, s in enumerate(segs):
        a = max(s['start'], at); b = min(segs[i + 1]['start'] if i + 1 < len(segs) else end, end)
        if b <= a: continue
        new = bool(NEW.search(s['item'])) and '마을' not in s['item'] and lot(a + 5) > 0
        if new:
            sec += b - a; ep += not prev; seen[s['item']] = seen.get(s['item'], 0) + b - a
        if s['item'] != '먹을 것 먹기': prev = new
        took += s['item'] == '둔 곡식 가져오기'
    low = min((s[3] for s in st), default=None)
    print(f"{f.split('/')[-2]}: 둠 {at/60:.1f}분 · 두고 새로 찾은 번 {ep} · {sec/60:.1f}분 · 둔 것 가져오기 칸 {took} · 둔 뒤 낮은 허기 {low} · 쓰러짐 {r['downs']}")
    print('  ', sorted(((k, round(v)) for k, v in seen.items()), key=lambda x: -x[1]))
