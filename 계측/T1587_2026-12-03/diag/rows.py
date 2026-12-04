import sqlite3,json,sys
# rows.py <판id> — cut.db(저장 순간)의 마을 _t747Body 줄: 마을 이름 · 줄 수 · $p 앞 몇 · 줄 안 null 수 · econ.npcs 수
i=sys.argv[1]
c=sqlite3.connect(f'file:/tmp/t1587-a/runs/{i}/ck/w.db',uri=True)
tot=0
for id_,name,es,day in c.execute("select id,name,econ_state,day from villages order by id"):
    e=json.loads(es); B=e.get('_t747Body'); n=len(e.get('npcs',[]))
    rows=B['rows'] if B else None
    if rows is None: print(id_,name,'no body',n); continue
    ps=[(r or {}).get('$p') for r in rows]
    tot+=len(rows)
    if len(rows)>1 or n>1 and len(sys.argv)>2: print(id_,name,'day',day,'rows',len(rows),'null',sum(r is None for r in rows),'econN',n,ps[:6],'..',ps[-3:], 'np',B.get('np'))
print('rows total',tot)
