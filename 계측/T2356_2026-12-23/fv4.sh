#!/bin/bash
/home/user/lanes/e2e.sh on1
T2261_BERRY_SEASON=0 T2316_WINTER_TWIG=0 /home/user/lanes/e2e.sh off
/home/user/lanes/e2e.sh on2; /home/user/lanes/e2e.sh on3
touch /home/user/onb/done-fv
