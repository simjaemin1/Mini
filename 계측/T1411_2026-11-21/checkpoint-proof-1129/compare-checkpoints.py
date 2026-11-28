#!/usr/bin/env python3
"""Strict stored-state comparison on private SQLite copies; never open an input DB."""
import argparse, hashlib, json, math, shutil, sqlite3, tempfile
from pathlib import Path

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('left',type=Path)
parser.add_argument('right',type=Path)
parser.add_argument('--out',type=Path,required=True)
args=parser.parse_args()
differences=[]
count=0

def digest(data):return hashlib.sha256(data).hexdigest()
def preview(value):
    text=json.dumps(value,ensure_ascii=False,separators=(',',':'),allow_nan=False)
    return dict(type=type(value).__name__,preview=text[:180],sha256=digest(text.encode()))
def difference(path,left,right):
    global count
    count+=1
    if len(differences)<32:differences.append(dict(path=path,left=preview(left),right=preview(right)))
def compare(left,right,path):
    if type(left) is not type(right):difference(path,left,right);return
    if isinstance(left,dict):
        if list(left)!=list(right):difference(path+'/{key-order}',list(left),list(right))
        for key in sorted(left.keys()|right.keys()):
            if key not in left or key not in right:difference(path+'/'+key,dict(present=key in left),dict(present=key in right))
            else:compare(left[key],right[key],path+'/'+key)
    elif isinstance(left,list):
        if len(left)!=len(right):difference(path+'/{length}',len(left),len(right))
        for index,(a,b) in enumerate(zip(left,right)):compare(a,b,path+'/'+str(index))
    elif isinstance(left,float):
        if left.hex()!=right.hex():difference(path,left,right)
    elif left!=right:difference(path,left,right)
def finite_float(text):
    value=float(text)
    if not math.isfinite(value):raise ValueError('Non-finite JSON number')
    return value
def read_json(data):
    return json.loads(data,parse_float=finite_float,
        parse_constant=lambda s:(_ for _ in ()).throw(ValueError('Invalid JSON constant '+s)))
def quote(name):return '"'+name.replace('"','""')+'"'
def cell(value):
    if value is None:return ['null',None]
    if isinstance(value,bytes):return ['blob',value.hex()]
    if isinstance(value,float):
        if not math.isfinite(value):raise ValueError('Non-finite SQLite value')
        return ['real',value.hex()]
    return ['integer' if isinstance(value,int) else 'text',value]
def database(source,private):
    # SQLite may update read marks in -shm even in read-only mode. Copy all three first.
    private.mkdir()
    original={}
    for name in ('w.db','w.db-wal','w.db-shm'):
        p=source/name
        if not p.exists():continue
        st=p.stat();shutil.copyfile(p,private/name)
        assert (p.stat().st_size,p.stat().st_mtime_ns)==(st.st_size,st.st_mtime_ns),'Changing input DB'
        original[name]=digest((private/name).read_bytes())
    assert 'w.db' in original
    connection=sqlite3.connect((private/'w.db').resolve().as_uri()+'?mode=ro',uri=True)
    try:
        connection.execute('PRAGMA query_only=ON')
        assert connection.execute('PRAGMA quick_check').fetchall()==[('ok',)],'SQLite integrity failure'
        schema=connection.execute("SELECT type,name,tbl_name,sql FROM sqlite_master ORDER BY type,name").fetchall()
        tables={}
        for kind,name,_,sql in schema:
            if kind!='table':continue
            with_rowid=True
            try:cursor=connection.execute('SELECT rowid,* FROM '+quote(name))
            except sqlite3.OperationalError as error:
                if 'no such column: rowid' not in str(error):raise
                with_rowid=False;cursor=connection.execute('SELECT * FROM '+quote(name))
            columns=[c[0] for c in cursor.description]
            rows=sorted(json.dumps([cell(v) for v in row],ensure_ascii=False,separators=(',',':')) for row in cursor)
            tables[name]=dict(columns=columns,withRowid=with_rowid,rows=rows)
        return dict(schema=[list(r) for r in schema],tables=tables),original
    finally:connection.close()

result=dict(kind='strict-stored-checkpoint-comparison',worldsLaunched=0,ignoredFields=[],
    scope='All four stored JSON values including object-key/array order, plus SQLite schema and all typed rows (rowid where available). SQLite physical page layout and JSON whitespace are not logical state. No unmanaged memory or continuation claim.',
    left=str(args.left.resolve()),right=str(args.right.resolve()),validInputs=False,sameLogicalCheckpoint=False)
try:
    days=[int((p/'day').read_text()) for p in (args.left,args.right)]
    assert days[0]==days[1],'Checkpoint days differ'
    result['day']=day=days[0]
    files={}
    for name in ('state.json',f'phase-{day}.json',f'keep-{day}.json',f'stop-{day}.json'):
        left=(args.left/name).read_bytes();right=(args.right/name).read_bytes()
        files[name]=dict(leftSha256=digest(left),rightSha256=digest(right),sameBytes=left==right)
        compare(read_json(left),read_json(right),'json/'+name)
    with tempfile.TemporaryDirectory(prefix='t1411-checkpoint-compare-') as td:
        a,ah=database(args.left,Path(td)/'left')
        b,bh=database(args.right,Path(td)/'right')
        compare(a,b,'sqlite')
        result['sqlite']=dict(leftInputHashes=ah,rightInputHashes=bh,
            leftTables={k:len(v['rows']) for k,v in a['tables'].items()},
            rightTables={k:len(v['rows']) for k,v in b['tables'].items()})
    result.update(validInputs=True,sameLogicalCheckpoint=count==0,jsonFiles=files,
        differenceCount=count,firstDifferences=differences)
    code=int(count!=0)
except Exception as error:
    result.update(error=type(error).__name__+': '+str(error),differenceCount=count,firstDifferences=differences)
    code=2
args.out.parent.mkdir(parents=True,exist_ok=True)
args.out.write_text(json.dumps(result,ensure_ascii=False,indent=1,allow_nan=False)+'\n')
print(json.dumps({k:result[k] for k in ('validInputs','sameLogicalCheckpoint','differenceCount')},ensure_ascii=False))
if differences:print('First difference:',differences[0]['path'])
if 'error' in result:print(result['error'])
raise SystemExit(code)
