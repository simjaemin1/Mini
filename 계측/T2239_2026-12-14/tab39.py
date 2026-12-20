# T2239 — 첫 해(날 1 ~ 400) 팔마다 수 · argv: 판 뿌리(/tmp/t2239) · 시드 · 출력 json · [팔 …]
# 관찰 = $ROOT/obs-s<시드>-<팔>/w-*.jsonl (t2143-hook) · 사람 = 판 로그의 판 폴더 sbc-<시드>.json
import json, sys, os, re, collections, glob, statistics as St
ROOT, S, OUTF = sys.argv[1], sys.argv[2], sys.argv[3]; ARMS = sys.argv[4:] or ['off', 'free', 'freega', 'freena']
OUT = {}
for arm in ARMS:
    d = '%s/obs-s%s-%s' % (ROOT, S, arm)
    if not os.path.isdir(d): continue
    ev = []
    for f in glob.glob(d + '/w-*.jsonl'):
        for l in open(f):
            try: ev.append(json.loads(l))
            except Exception: pass
    ev.sort(key=lambda e: e.get('day', 0))
    D = [e for e in ev if e['k'] == 'decl' and 1 <= e.get('day', 0) <= 400]
    B = [e for e in ev if e['k'] == 'battle' and 1 <= e.get('day', 0) <= 400]
    L = [e for e in ev if e['k'] == 'log' and 1 <= e.get('day', 0) <= 400]
    cap = sum(int(m.group(1)) for e in L for m in [re.match(r'포로 (\d+)명', e['m'])] if m)
    loot = sum(float(m.group(1)) for e in L if '노획을 짐에' in e['m'] for m in [re.search(r'곳간 몫 ([\d.]+)', e['m'])] if m)
    fA = [b['res']['atkStart'] for b in B if b.get('res')]; fB = [b['res']['defStart'] for b in B if b.get('res')]
    tl = [b['res'].get('tick') for b in B if b.get('res') and b['res'].get('tick') is not None]
    why = collections.Counter(re.sub(r'^미달·', '', x.get('capReason') or '?') for x in D)
    dF = [x.get('force') for x in D if x.get('force') is not None]
    res = None
    log = open('%s/s%s-%s.log' % (ROOT, S, arm)).read()
    m = re.search(r'판 (/tmp/sbc-\w+)', log); same = re.search(r'=== (같음|다름) (\d+)/(\d+).*판 (\d+)초', log)
    f = m and os.path.join(m.group(1), 'sbc-%s.json' % S)
    slow = None
    if f and os.path.exists(f):
        j = json.load(open(f)); names = j['names']; rows = j['rows']
        pick = lambda d: dict(zip(names, min(rows, key=lambda r: abs(r[0] - d))[1]))
        p0, p4 = pick(365), pick(400)
        drop = sorted(((p4.get(v, 0) - p0.get(v, 0), v, p0.get(v), p4.get(v)) for v in names if isinstance(p0.get(v), (int, float))))[:3]
        res = dict(eight=j.get('eight'), empty=j.get('empty'), starve=(j.get('eight') or {}).get('dead'), drop3=drop)
    t740 = f and f.replace('.json', '.json.t740.json')
    if t740 and os.path.exists(t740):
        try:
            tj = json.load(open(t740)); secs = [r.get('sec') for r in (tj.get('days') or []) if isinstance(r, dict) and r.get('sec') is not None]
            slow = sum(1 for s in secs if s > 60) if secs else None
        except Exception: slow = None
    PF = os.path.join(ROOT, 'poll.txt')   # poll.sh: 5초마다 "벽시계 판이름 T731 닫은 창" → 날마다 벽시계 초(5초 눈금 · 재기 시작 앞 날은 없음)
    if os.path.exists(PF):
        first = {}
        for l in open(PF):
            q = l.split()
            if len(q) == 3 and q[1] == 's%s-%s' % (S, arm) and q[2].isdigit():
                dd = int(q[2]) - 7068902400
                if dd not in first: first[dd] = int(q[0])
        ks = sorted(first); secs = [(k, first[k] - first[p]) for p, k in zip(ks, ks[1:]) if k == p + 1]
        if secs: slow = dict(n=sum(1 for _, x in secs if x > 60), seen=len(secs), d0=ks[0], maxS=max(x for _, x in secs), maxD=max(secs, key=lambda t: t[1])[0])
    md = lambda a: round(St.median(a), 1) if a else None
    OUT[arm] = dict(decl=len(D), n=len(B), atkWin=sum(1 for b in B if b.get('atkWin')), atkDead=sum(b.get('atkCas', 0) for b in B), defDead=sum(b.get('defCas', 0) for b in B),
                    cap=cap, loot=round(loot, 1), declForceMed=md(dF), declForceMax=max(dF) if dF else None, capWhy=dict(why),
                    atkMed=md(fA), atkMax=max(fA) if fA else None, defMed=md(fB), defMax=max(fB) if fB else None, lenMed=md(tl), lenMax=round(max(tl), 1) if tl else None,
                    slowDays=slow, same=same and same.groups(), res=res)
    o = OUT[arm]
    print(S, arm, '선포', o['decl'], '싸움', o['n'], '공승', o['atkWin'], '죽음', o['atkDead'], o['defDead'], '포로', cap, '노획', round(loot), '| 선포 병력 가운데·최대', o['declForceMed'], o['declForceMax'],
          '| 나선 치는', o['atkMed'], o['atkMax'], '막는', o['defMed'], o['defMax'], '| cap 문', o['capWhy'], '| 길이 초', o['lenMed'], o['lenMax'], '| 60초+날', slow, '|', o['same'], res)
json.dump(OUT, open(OUTF, 'w'), ensure_ascii=False)
