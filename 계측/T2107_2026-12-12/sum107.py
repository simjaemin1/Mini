# T2107 요약: 먹을 것 밖(식단 칸 제외) 당긴 자원마다 — 만든 합(실어 옴 · 되돌림 뺌) · 당김 · % · 다른 나감(쓰임 · 썩음 · 실어 냄 순) · 출력 JSON + 글
import json, glob, sys, re
fs = [json.load(open(f)) for f in glob.glob(sys.argv[1] + '/obs107-*.json')]
d = max(fs, key=lambda x: x['villages'])
TR_IN = re.compile(r'_caravanTrade@economy-sim-v2\.js:2852|_homeDepositV2@economy-sim-v2\.js:2962|_t1080Arrive')
TR_OUT = re.compile(r'tickTradeV2Steps@economy-sim-v2\.js:2208|_caravanTrade@economy-sim-v2\.js:2895|_homeDepositV2@economy-sim-v2\.js:2968|_t1080Pack')
out = {}
for r, R in d['res'].items():
    if r in d['diet']: continue
    sub = sum(v[1] for k, v in R.items() if k.startswith('tickSubsistence@'))
    if sub <= 0: continue
    made = sum(v[0] for k, v in R.items() if not TR_IN.search(k))
    tin = sum(v[0] for k, v in R.items() if TR_IN.search(k)); tout = sum(v[1] for k, v in R.items() if TR_OUT.search(k))
    dec = sum(v[1] for k, v in R.items() if k.startswith('tickDecay@'))
    use = {k: round(v[1], 1) for k, v in R.items() if v[1] > 0 and not TR_OUT.search(k) and not k.startswith('tickDecay@') and not k.startswith('tickSubsistence@')}
    madeBy = {k: round(v[0], 1) for k, v in R.items() if v[0] > 0 and not TR_IN.search(k)}
    out[r] = dict(per=d['subsTab'][r], sub=round(sub, 1), made=round(made, 1), pct=round(100 * sub / made, 1) if made else None,
                  useTot=round(sum(use.values()), 1), use=dict(sorted(use.items(), key=lambda x: -x[1])), decay=round(dec, 1),
                  tradeIn=round(tin, 1), tradeOut=round(tout, 1), start=round(d['start'].get(r, 0), 1), end=round(d['end'].get(r, 0), 1), madeBy=madeBy)
json.dump(dict(days=d['days'], npcDays=d['npcDays'], res=out, terms=d.get('terms')), open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
for r, o in sorted(out.items(), key=lambda x: -x[1]['sub']):
    print(f"{r:10s} {o['per']:.4f} 당김 {o['sub']:>9,.0f} 만든 {o['made']:>9,.0f} ({o['pct'] if o['pct'] is not None else '-'}%) 쓰임 {o['useTot']:>9,.0f} 썩음 {o['decay']:>8,.0f} 실어냄-들임 {o['tradeOut']-o['tradeIn']:>8,.0f} 처음 {o['start']:,.0f} 끝 {o['end']:,.0f}")
    for k, v in list(o['use'].items())[:4]: print(f"      쓰임 {k} {v:,.0f}")
    for k, v in list(sorted(o['madeBy'].items(), key=lambda x:-x[1]))[:2]: print(f"      만듦 {k} {v:,.0f}")
