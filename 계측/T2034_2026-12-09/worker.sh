#!/bin/bash
cd /home/user/t2034
while read tag seed envs; do mkdir lock-$tag 2>/dev/null || continue; [ -f $tag.done ] && continue; ./srun.sh $tag $1 $seed -- $envs; done < jobs.txt
