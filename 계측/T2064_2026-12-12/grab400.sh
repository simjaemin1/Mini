#!/bin/bash
# 정본 판의 날 400 체크포인트를 덧붙임 폴더로 떠 둔다(다음 마디가 ck 를 덮기 전)
until node -e "const p=require('/tmp/t2064/canon/progress.json');process.exit(p.ck>=400?0:1)" 2>/dev/null; do sleep 10; done
A=/tmp/t2064/add; mkdir -p $A/ck; cp /tmp/t2064/canon/ck/* $A/ck/; cp /tmp/t2064/canon/progress.json $A/progress.base.json
node -e "const p=require('/tmp/t2064/canon/progress.json');console.log('ck',p.ck)" > $A/grab.txt; ls -la $A/ck >> $A/grab.txt
