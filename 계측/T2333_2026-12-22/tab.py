# T2333 판 표 — python3 tab.py <이름=run.json> …   (첫 먹기 · 허기 0 · 잔가지에 쓴 분 · 마을 부탁 글에 쓴 분 · 첫 먹기 앞 글마다 분)
import json, re, sys
def kind(s):
    g, it = s.get('guide') or '', s.get('item') or ''
    if '촌장이 맞아' in g: return '마을로 들어가기'
    if '부탁' in g or '게시판' in g or '납품' in g: return '마을 부탁'
    if '잔가지' in it or '잔가지' in g: return '잔가지'
    if '갈대' in g or '풀' in it: return '풀'
    if '목이 마' in g or '물 마' in it: return '물'
    if '낚싯대' in it or '낚싯대' in g: return '낚싯대'
    if '낚' in g or 'Shift F' in g: return '낚기'
    if '구워' in g or '굽' in it or '화덕' in g or '모닥불' in g: return '굽기'
    if '드십시오' in g: return '먹기'
    if '산딸기' in g or '덤불' in g or '열매' in g: return '열매'
    return '그 밖'
sums, det = [], []
for a in sys.argv[1:]:
    n, p = a.split('=', 1)
    for r in json.load(open(p))['guests']:
        if r.get('err'): sums.append(f"| {n} | {r['vname']} | 오류 {r['err'][:80]} | | | | | | |"); continue
        eat = r['ms'].get('먹기'); cap = eat if eat is not None else 3600
        z = next((round(g['sec'] / 60, 1) for g in r['gauges'] if g['hunger'] <= 0), '없음')
        by, txt = {}, {}
        S = r['segs']
        for i, s in enumerate(S):
            e = S[i + 1]['start'] if i + 1 < len(S) else s['start'] + (s.get('dur') or 0)
            d = min(e, cap) - s['start']
            if d <= 0: continue
            k = kind(s); by[k] = by.get(k, 0) + d
            t = re.sub(r'[0-9]+', '#', s.get('guide') or '(빈 칸)'); txt[(k, t)] = txt.get((k, t), 0) + d
        m = lambda k: round(by.get(k, 0) / 60, 1)
        first = next((x for x in r['notices'] if '먹었습니다' in x[1]), [0, '못 먹음'])
        sums.append(f"| {n} | {r['vname']} | {round(eat / 60, 1) if eat is not None else '못 먹음'} | {first[1][:40]} | {z} | {min(g['hunger'] for g in r['gauges'])} | {r['end'].get('hunger')} | {m('잔가지')} | {m('마을 부탁')} | {r.get('downs')} |")
        for (k, t), d in sorted(txt.items(), key=lambda x: -x[1]):
            if d >= 6: det.append(f"| {n} | {r['vname']} | {k} | {d / 60:.1f} | {t[:150]} |")
print('| 판 | 마을 | 첫 먹기 분 | 첫 먹은 것 | 허기 0 분 | 가장 낮은 허기 | 끝 허기 | 잔가지 글 분 | 마을 부탁 글 분 | 쓰러짐 |\n|---|---|---|---|---|---|---|---|---|---|'); print('\n'.join(sums))
print('\n첫 먹기 앞 글마다(6초 넘는 것)\n\n| 판 | 마을 | 갈래 | 분 | 글 |\n|---|---|---|---|---|'); print('\n'.join(det))
