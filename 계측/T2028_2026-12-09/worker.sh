#!/bin/bash
# worker.sh <port> — jobs.txt 에서 아직 안 잡힌 줄을 차례로(잠금 = mkdir)
cd /home/user/t2028
while read tag seed envs; do
  mkdir lock-$tag 2>/dev/null || continue
  [ -f $tag.done ] && continue
  ./srun.sh $tag $1 $seed -- $envs
  d=$(grep -o "/tmp/sbc-[A-Za-z0-9]*" $tag.txt | head -1); mkdir -p sbc/$tag && cp $d/* sbc/$tag/ 2>/dev/null
done < jobs.txt
