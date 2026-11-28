#!/usr/bin/env python3
"""Tiny file/SQLite controls only: no product import, native zone or simulation."""
import hashlib, json, shutil, sqlite3, subprocess, tempfile
from pathlib import Path

root=Path(__file__).resolve().parent
tool=root/'compare-checkpoints.py'
controls=[]
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
with tempfile.TemporaryDirectory(prefix='t1411-state-comparator-controls-') as temp:
    temp=Path(temp)
    left=temp/'left';left.mkdir()
    (left/'day').write_text('680\n')
    initial={
        'state.json':{'body':{'id':7,'x':1.25},'time':123456},
        'phase-680.json':{'clock':17,'rng':[5,9]},
        'keep-680.json':{'events':[{'at':18,'id':'a'},{'at':18,'id':'b'}]},
        'stop-680.json':{'days':680,'done':False},
    }
    for name,value in initial.items():(left/name).write_text(json.dumps(value))
    db=sqlite3.connect(left/'w.db')
    db.execute('CREATE TABLE bodies(id INTEGER PRIMARY KEY, name TEXT, data BLOB, x REAL)')
    db.execute('INSERT INTO bodies VALUES(7,?,?,?)',('body',bytes([0,255]),1.25))
    db.execute('CREATE TABLE keyed(k TEXT PRIMARY KEY, value INTEGER) WITHOUT ROWID')
    db.execute('INSERT INTO keyed VALUES(?,?)',('key',3));db.commit();db.close()
    def run(name,expected,edit=None):
        right=temp/name;shutil.copytree(left,right)
        if edit:edit(right)
        out=temp/(name+'.json')
        process=subprocess.run(['python3',str(tool),str(left),str(right),'--out',str(out)],capture_output=True,text=True)
        report=json.loads(out.read_text())
        assert process.returncode==expected,(name,process.returncode,process.stdout,process.stderr)
        controls.append(dict(name=name,expectedExit=expected,exit=process.returncode,
            validInputs=report['validInputs'],sameLogicalCheckpoint=report['sameLogicalCheckpoint'],
            differenceCount=report['differenceCount'],
            firstDifference=report.get('firstDifferences',[None])[0] if report.get('firstDifferences') else None))
    run('same',0)
    for name in initial:
        def edit(right,name=name):
            value=json.loads((right/name).read_text());value['bait']=True
            (right/name).write_text(json.dumps(value))
        run('changed-'+name,1,edit)
    def reverse_queue(right):
        value=json.loads((right/'keep-680.json').read_text());value['events'].reverse()
        (right/'keep-680.json').write_text(json.dumps(value))
    run('event-order',1,reverse_queue)
    def reverse_keys(right):
        value=json.loads((right/'state.json').read_text())
        (right/'state.json').write_text(json.dumps(dict(reversed(list(value.items())))))
    run('object-key-order',1,reverse_keys)
    def alter_schema(right):
        connection=sqlite3.connect(right/'w.db')
        connection.execute('CREATE INDEX body_names ON bodies(name)');connection.commit();connection.close()
    run('schema-change',1,alter_schema)
    run('invalid-json',2,lambda right:(right/'state.json').write_text('{"x":NaN}'))
    # Keep the right connection open so its committed update stays in WAL.
    # The input main DB remains byte-identical: omitting WAL would falsely pass.
    right=temp/'wal-only';shutil.copytree(left,right)
    connection=sqlite3.connect(right/'w.db')
    connection.execute('PRAGMA journal_mode=WAL');connection.execute('PRAGMA wal_autocheckpoint=0')
    connection.execute('PRAGMA wal_checkpoint(TRUNCATE)')
    # WAL mode itself changes the header. Copy that base into left before the update.
    shutil.copyfile(right/'w.db',left/'w.db')
    connection.execute('UPDATE bodies SET x=2.5 WHERE id=7');connection.commit()
    assert sha(left/'w.db')==sha(right/'w.db'),'WAL bait must leave identical main DB bytes'
    inputs={p:sha(right/p) for p in ('w.db','w.db-wal','w.db-shm')}
    out=temp/'wal-only.json'
    process=subprocess.run(['python3',str(tool),str(left),str(right),'--out',str(out)],capture_output=True,text=True)
    report=json.loads(out.read_text())
    assert process.returncode==1,(process.stdout,process.stderr)
    assert all(sha(right/p)==value for p,value in inputs.items()),'Comparator mutated an input SQLite file'
    assert report['firstDifferences'][0]['path'].startswith('sqlite/tables/bodies/rows/')
    controls.append(dict(name='wal-only-committed-cell',expectedExit=1,exit=1,
        mainDatabaseBytesIdentical=True,allThreeInputFilesUnchanged=True,
        differenceCount=report['differenceCount'],firstDifference=report['firstDifferences'][0]))
    connection.close()
result=dict(scope='Tiny file/SQLite controls only; no product, native world, real short-interval comparison or equivalence proof.',
    worldsLaunched=0,productHarnessesRun=0,toolSha256=sha(tool),controls=controls)
(root/'state-comparator-controls.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(controls=len(controls),allExpected=True,worldsLaunched=0)))
