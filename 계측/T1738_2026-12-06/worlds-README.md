# 서버 끔 세계 · 시드 1020 · 날 730 체크포인트 (T1738 · S9 · 2026-12-07) — tgz 79 MB · 풀면 548 MB

**무엇:** 서버 기준선 판틀(`계측/서버기준선_2026-11-18.json` 의 cond — `VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0` · 몸 상한 1 · 하루 250 ms · 가상 시계) 그대로 끈 세계를 날 1 부터 730 까지 돌린 뒤 `scripts/t1308-long-run.js` 가 남긴 체크포인트(날 730 끝 · 다음 마디는 날 731 부터).
- 코드: `batch/birth-governors-1206`(= main 74b65f2e4 무렵 + 판 자 스크립트만 · 제품 코드 0 줄). 날 1 ~ 400 경제 날 지문 = 기준선 400/400 같음.
- ★**광부 없는 판틀**(S2 T1737): 몸 1 판틀이라 광부에게 몸이 없고 원석 식 문 · 일괄 문이 닫혀 캔 원석 0 — 청동은 부팅 원석 + 교역뿐. 청동 · 광부 수를 읽는 판에 그대로 쓰지 않는다.

## 파일
`sbc-1020-d730-ck.tgz` = `ck/`(w.db · w.db-wal · w.db-shm · state.json · stop-730.json · phase-730.json · keep-730.json · day) + `progress.json`(날 730 까지의 마디 · env).

## 쓰는 법
```bash
mkdir -p /tmp/myarm && tar -C /tmp/myarm -xzf sbc-1020-d730-ck.tgz
# progress.json 고치기 — 절대 경로 · 판 날 · 끊는 날 · 손잡이
node -e '
const fs=require("fs"),f="/tmp/myarm/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir="/tmp/myarm"; p.tag="myarm"; p.ck=730; p.done=false; p.tries=0;
p.days=1095; p.cuts=[250,500,730,852,974];          // 한 마디 한 시간 밑(서버 끔 판 하루 약 14초 · 둘 나란히면 더)
p.segs=p.segs.filter(s=>s.to<=730);
p.env.NODE_OPTIONS="";                                // 관찰기가 있으면 여기(절대 경로) · 원래 값은 /home/user/bg 경로라 다른 상자에선 지운다
p.env.T1708_ORE_DEMAND="1";                           // ← 켤 손잡이(모듈 상수여도 된다 — 마디마다 새 아이 프로세스)
fs.writeFileSync(f,JSON.stringify(p,null,1));'
cd <레포 루트> && node scripts/t1308-long-run.js --resume /tmp/myarm      # 턴 안에서 지켜봄 · Bash timeout 7200000
```
- `--resume` 은 부르는 쪽 env 를 버리고 `progress.json` 의 `env` 만 쓴다(`ENV_KEEP` = `T\d+_*` · `VILLAGE_*` · `ENABLE_*` · `WAR_*` · `BODY_*` · `NODE_OPTIONS`). 그 밖(`SBC_HOOK` 등)은 부를 때 env 로 준다.
- `T699_ROUTE_CACHE` 가 가리키는 /tmp 캐시가 없으면 첫 마디가 길을 다시 판다(값 같음 · 몇 분 더).
- 끝 마디는 체크포인트를 안 남긴다 — 그 세계를 또 쓰려면 뜰 날을 `cuts` 에 넣고 판 날을 더 길게.
- 마디마다 관찰기 JSON 은 `seg-<시작 날>.*` 로 따로 쓰인다 — `t1308 merge()` 는 서버 기준선 지문 꼴을 못 묶으니 `scripts/t1736-compare.js` · `scripts/t1738-table.js` 꼴로 조각을 잇는다.

## 주의
- **몸 층 칸 `vil._bxQ`(몸이 줄어드는 까닭 줄)는 메모리 전용이라 재기동에 빈다**(T1736) · `_site` 도 일부만 실린다. 경제 지문엔 안 번지지만 몸 층 수(시체 · 떠난 몸)를 날 731 직후에 읽지 않는다.
- 이 길은 판 자 훅(`t1308-keep-hook.js`)이 econ 캐시 넷을 옮겨 "한 번에 돈 판과 같게" 잇는다 — 라이브 재기동 그대로가 아니다.
- 마디 첫날(날 731)은 관찰기가 출생을 못 센다(처음 본 몸 기준이 없음).

## 팔 체크포인트(날 852)
- `arm-off-d852-ck.tgz` — 위 세계를 청동 가지 코드(`origin/batch/bronze-chain-why-1206` 1867acffc)로 날 731 ~ 852 끔 이어 돌림.
- `arm-on-T1708-d852-ck.tgz` — 같은 코드 · `T1708_ORE_DEMAND=1` 켬.
- 둘 다 `progress.json` 이 날 1,095 · 끊는 날 852 · 974 로 적혀 있다(경로 /tmp/t1738/OFF · ON · 관찰기 /home/user/bg · /home/user/bcw — 다른 상자에선 고쳐 쓴다). 날 852 → 974 → 1,095 는 T1738 에서 벽시계 끊음으로 못 돌았다.
