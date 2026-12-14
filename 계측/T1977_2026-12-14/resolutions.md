# T1977 合침

고정 main:d6cf0c9ea4fe1c24a920485ed0921c876bf81e91. 카드예고75676보다뒤/현재정본12-13_form. Git충돌5파일14구간,뜻갈림0.

- villages.js3구간: T2200의작은저장키/시작점저장에우리bodyExit를더싣고,같은차례로둘다복원. t325목록별칭복원도보존. onGameTick의try안에main의t2200Rebuild를첫Restamp앞그대로둠;finally는onGameTick끝유지.
- zone.js1구간: NPC건물행선택보존/제거를하는기존beginNpcRebuild와main의바닥메모전체무효화t2002Drop를둘다유지.
- zone-local-db.js1구간: main의행/일지/사람빚트랜잭션updateVillageState·pdRowTx는통째로유지하고우리농지읽기/중복쓰기방지helper를별도함수로그뒤에보존.
- ci-class.json8구간: Git이이웃한서로다른이름행을겹쳐인식. 이름별3방향합침577/582/676→681,같은행양쪽다른변경0,우리전용5행과main전용행모두보존.
- regress-unit.yml1구간: main의생성블록밖설정을유지하고681행표에서core6/srv3공식재생성.

protected-main-regions.json: S4prepareBodies함수전체및OreOff/Vein두등록구간이main과바이트같음. 해당길직접수정0. 서버133파일Node22문법통과. CI목록검사결과별도파일.
