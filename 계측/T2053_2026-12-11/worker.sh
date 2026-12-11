#!/bin/bash
# worker.sh <portbase>
D=/home/user/t2053
while read -r tag seed envs; do
  mkdir $D/lock-$tag 2>/dev/null || continue
  [ -f $D/$tag.done ] && continue
  env $envs $D/srun.sh $tag $1 $seed -- $envs
done < $D/jobs.txt
echo WORKER-END >> $D/w$1.log
