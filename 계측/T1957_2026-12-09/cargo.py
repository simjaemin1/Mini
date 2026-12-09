#!/usr/bin/env python3
# T1957 짐 종류 표 — 집에 닿은 짐(_homeDepositV2 부름) 먹을 것 F / 그 밖 N · x = 버린 · 안 판 짐(먹을 것 셈 0) · 떠날 때 실은 짐(giveRes) · 받아 올 짐(returnRes) 먹을 것 몫
import json, glob, sys, os, collections
ROOT = os.environ.get('T_ROOT', '/tmp/t1957'); FOOD = {'food', 'cooked_food', 'fish', 'meat'}
for a in sys.argv[1:]:
    f = glob.glob(ROOT + '/%s/sbc-*/*.t1948.jsonl' % a)[0]
    H = collections.defaultdict(lambda: [0, 0.0]); give = collections.Counter(); ret = collections.Counter(); nc = 0
    for l in open(f):
        if not l.startswith('{"day"'): continue
        o = json.loads(l)
        for k, (n, amt) in (o.get('home') or {}).items():
            _, cls, slot = k.split('|'); H[cls][0] += n; H[cls][1] += amt
        for c in o['nc']:
            nc += 1
            if len(c) > 5: give['F' if c[5] in FOOD else 'N'] += 1; ret['F' if c[7] in FOOD else ('-' if c[7] is None else 'N')] += 1
    print(json.dumps(dict(arm=a, home={k: [v[0], round(v[1])] for k, v in sorted(H.items())}, departs=nc, give=dict(give), ret=dict(ret)), ensure_ascii=False))
