# (러너 밖 · T2166) 봇 rec → 표 ㉯: python3 tabt166.py <rec.json> <농부 하루>
import json, sys
r = json.load(open(sys.argv[1])); fd = float(sys.argv[2])
items = []
for p in r['per']:
    for x in p['rows']:
        if x['item'] not in items: items.append(x['item'])
print('| 품목 | ' + ' | '.join(p['vil'] for p in r['per']) + ' |'); print('|---|' + '---|' * len(r['per']))
for it in items:
    cells = []
    for p in r['per']:
        rows = sorted([x for x in p['rows'] if x['item'] == it], key=lambda x: x['round'])
        g = [round(x['gotFood']) for x in rows]
        why = '' if g and g[0] > 0 else (rows[0]['exec'] or rows[0]['quoteNotice'] or '?')[:28] if rows else ''
        cut = ' (낸 %g/%g)' % (rows[0]['gave'], rows[0]['qty']) if rows and g and g[0] > 0 and rows[0]['gave'] < rows[0]['qty'] else ''
        cells.append(('%s%s · 농부 %.0f날' % (' → '.join(map(str, g)), cut, g[0] / fd)) if g and g[0] > 0 else ('0 «%s»' % why))
    print('| %s | %s |' % (it, ' | '.join(cells)))
