# T2265 사실 표 — seen-hook(s-*.jsonl) + t2143 관찰(w-*.jsonl) → 전쟁마다 한 줄
# python3 tab.py <이름>=<seen 폴더>:<obs 폴더> … [--from 365 --to 730]
import json, glob, sys, statistics as S
opt = {}; args = []
_a = sys.argv[1:]; _i = 0
while _i < len(_a):
    if _a[_i].startswith('--'): opt[_a[_i]] = _a[_i + 1]; _i += 2
    else: args.append(_a[_i]); _i += 1
LO, HI = int(opt.get('--from', 365)), int(opt.get('--to', 730))
rows = []
for a in args:
    name, dirs = a.split('=', 1); sd, od = dirs.split(':')
    E = {}
    for f in sorted(glob.glob(sd + '/s-*.jsonl')):
        for l in open(f):
            o = json.loads(l)
            if 'id' in o: E.setdefault(o['id'], {}).setdefault(o['k'], o)
    B = {}
    for f in sorted(glob.glob(od + '/w-*.jsonl')):
        for l in open(f):
            o = json.loads(l)
            if o.get('k') == 'battle': B.setdefault(o['id'], o)
    for i, e in sorted(E.items()):
        w = e.get('war'); g = e.get('geo', {})
        if not w or w['born'] is None or not (LO <= w['born'] <= HI): continue
        h = lambda k: e[k]['h'] if k in e else None
        arr = h('arrive'); land = h('land'); seen = h('seen'); cmd = e.get('cmdIn')
        first = min([x for x in (land, seen) if x is not None], default=None)
        adv = None if (arr is None or first is None) else round(arr - first, 2)
        mus = h('muster'); madv = None if (arr is None or mus is None) else round(arr - mus, 2)
        b = B.get(i)
        sv = e.get('seen'); bo = e.get('bodies')
        where = None
        if sv and bo: where = round(((sv['qx'] - bo['cx']) ** 2 + (sv['qy'] - bo['cy']) ** 2) ** 0.5 / 32)   # 보는 이 ↔ 선포 날 원정군 한가운데(칸)
        qc = (sv or {}).get('qc')
        merch = bool(sv) and (qc if qc is not None else (where is not None and where <= 40 and not sv.get('act')))   # 상단 몸(새 관찰기 칸 qc · 옛 판은 치는 마을 한가운데 40칸 안 + 생활 걸음 없음)
        pre = adv is not None and adv > 0; mpre = madv is not None and madv > 0
        cls = ('소집 먼저' if mpre else '') + ('·' if mpre and pre else '') + (('상단이 봄' if merch and seen is not None and seen < arr else '마을 사람 · 땅') if pre else '')
        rows.append(dict(cls=cls or '닿을 때 앎', merch=merch, run=name, id=i, born=w['born'], eta=w['eta'], md=w['marchDays'], atk=w['atk'], df=w['def'], force=w['force'],
                         hallDist=g.get('hallDist'), hallToLand=g.get('hallToLand'), lenC=round(g['len'] / 32) if g.get('len') else None,
                         entryC=round(g['entry'] / 32) if g.get('entry') is not None else None, campC=round(g['camp'] / 32) if g.get('camp') is not None else None,
                         campIn=g.get('campIn'), cross=g.get('cross', []), cmdInDay=cmd['day'] if cmd else None,
                         arrH=arr, landH=land, seenH=seen, musterH=h('muster'), adv=adv, madv=madv, nDef=e.get('defN', {}).get('n'),
                         seenAct=e.get('seen', {}).get('act'), seenFromHome=where, seenPhase=(sv or {}).get('phase'), landPhase=e.get('land', {}).get('phase'), win=(b or {}).get('atkWin'), live=(b or {}).get('live')))
json.dump(rows, open(opt.get('--json', '/tmp/t2265/tab.json'), 'w'), ensure_ascii=False, indent=0)
print('| 판 | id | 선포 날 | 닿음 날 | 행군 일 | 치는 → 막는 | 병력 | 회관 사이 칸 | 치는 회관 → 막는 땅 칸 | 길 칸 | 길이 땅에 드는 칸 | 진 칸 · 땅 안 | 지나는 남의 땅 | 닿음 h | 땅 h | 시야 h | 소집 h | 미리 h(땅 · 시야) | 소집이 닿음보다 h | 갈래 |')
print('|' + '---|' * 21)
for r in rows:
    print('| {run} | {id} | {born} | {eta} | {md} | {atk} → {df} | {force} | {hallDist} | {hallToLand} | {lenC} | {entryC} | {campC} · {ci} | {cr} | {arrH} | {landH} | {seenH} | {musterH} | {adv} | {madv} | {cls} |'.format(ci='안' if r['campIn'] else '밖', cr=('·'.join(r['cross']) or '0') + ' (' + str(len(r['cross'])) + ')', **r))
adv = [max(0, r['adv']) if r['adv'] is not None else 0 for r in rows if r['arrH'] is not None]
madv = [max(0, r['madv']) if r['madv'] is not None else 0 for r in rows if r['arrH'] is not None]
near = [r for r in rows if r['hallDist'] is not None and r['hallDist'] <= 180]
print('회관 사이 ≤ 180칸(war-live WAR_ALERT_R) 전쟁', len(near), '· 그중 소집이 닿음보다 먼저', sum(1 for r in near if (r['madv'] or 0) > 0), '· 180칸 넘는 전쟁 중 소집이 먼저', sum(1 for r in rows if r['hallDist'] and r['hallDist'] > 180 and (r['madv'] or 0) > 0))
if madv: print('소집 앞섬 h(없음 = 0) 가운데', S.median(madv), '가장 짧은', min(madv), '가장 긴', max(madv), '· 0', sum(1 for x in madv if x <= 0), '/', len(madv))
print('\n전쟁', len(rows), '· 미리 h 잰 것', len(adv))
if adv: print('미리 h(땅 · 시야 · 없음 = 0) 가운데', S.median(adv), '가장 짧은', min(adv), '가장 긴', max(adv), '· 0', sum(1 for x in adv if x <= 0), '/', len(adv))
cr = [len(r['cross']) for r in rows]
if cr: print('지나는 남의 땅 수 가운데', S.median(cr), '가장 적은', min(cr), '가장 많은', max(cr))
import collections
print('갈래', dict(collections.Counter(r['cls'] for r in rows)))
print('행군 일 분포', {d: sum(1 for r in rows if r['md'] == d) for d in sorted(set(r['md'] for r in rows))})
