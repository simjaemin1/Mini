
## server/zone.js — 후보 239(맨 위 줄이 그 선언보다 먼저 닿을 수 있음 · 보수)
| 이름 | 선언 줄 | 먼저 닿는 맨 위 줄 | 길 | 사슬 |
|---|---|---|---|---|
| `ZONE` | 2032 | 528 | 바로 |  |
| `chunkManager` | 2034 | 1279 | 부름 | isPositionActive |
| `_t678G` | 2141 | 1309 | 바로 |  |
| `_savesInFlight` | 2017 | 2012 | 부름 | _t916Flush → _t916Resend |
| `_savesDoneAt` | 2017 | 2012 | 부름 | _t916Flush → _t916Resend |
| `ZONE_ID` | 2026 | 2012 | 부름 | _t916Flush → _t916Resend |
| `ITEM_LABEL_SERVER` | 15031 | 3448 | 바로 |  |
| `https` | 22041 | 4019 | 부름 | postJSON |
| `_e2eDayFrozen` | 11422 | 6718 | 부름 | _t566OnPaved → gameDayNow → zoneGameDay |
| `_e2eDayOffset` | 11423 | 6718 | 부름 | _t566OnPaved → gameDayNow → zoneGameDay |
| `_e2eClock` | 11533 | 6718 | 부름 | _t566OnPaved → gameDayNow |
| `Weights` | 12046 | 6734 | 부름 | lootOfResource → _t1135Sap → _t1135W |
| `SHELTER_BACKFILL_MS` | 7758 | 7191 | 부름 | _t969ShelterDay |
| `_shBackfillTries` | 7759 | 7191 | 부름 | _t969ShelterDay |
| `_t969Sh` | 7787 | 7191 | 부름 | _t969ShelterDay |
| `T823_FREEZE_SHELL` | 8487 | 7191 | 부름 | _t1423Hostile → _t1441ExpelCheck → savePlayer |
| `T526_VILLAGE_INDOOR` | 11398 | 7191 | 부름 | _spawnGroundItems → _placeKeyOfGround → isIndoorAt |
| `T732_MOMENT` | 11446 | 7191 | 부름 | _spawnGroundItems |
| `_perfRing` | 11461 | 7191 | 부름 | perfMark |
| `Specialty` | 11932 | 7191 | 부름 | _oreRec |
| `minedCells` | 11942 | 7191 | 부름 | _oreRec |
| `_ORE_DAY_MS` | 11973 | 7191 | 부름 | _oreRec |
| `_oreSaveN` | 11982 | 7191 | 부름 | _oreSave |
| `_oreSaveNpc` | 11982 | 7191 | 바로 |  |
| `_vein` | 12011 | 7191 | 부름 | _oreSave |
| `Body` | 12042 | 7191 | 부름 | _t1423Hostile → _t1441ExpelCheck → savePlayer → _savePatch → serializeBody |
| `Carry` | 12047 | 7191 | 부름 | _deathDrop |
| `Lots` | 12048 | 7191 | 부름 | _deathDrop |
| `Fishing` | 12051 | 7191 | 바로 |  |
| `_fishSeaCtx` | 12106 | 7191 | 부름 | _fishSea |
| `T1294_LIFE_MEMO` | 12134 | 7191 | 부름 | _t1294Cast |
| `_t1294CastM` | 12135 | 7191 | 부름 | _t1294Cast |
| `_t1294CastStat` | 12135 | 7191 | 부름 | _t1294Cast |
| `Facility` | 12571 | 7191 | 부름 | _facilityNearDep |
| `_facIdx` | 12576 | 7191 | 부름 | _facilityNearDep → _facilities |
| `T1066_VILLAGE_FIRE` | 12583 | 7191 | 부름 | _facilityNearDep → _facilities |
| `HutHearth` | 12584 | 7191 | 부름 | _facilityNearDep → _facilities |
| `_t1066Ent` | 12585 | 7191 | 부름 | _facilityNearDep → _facilities → _t1066Hearths |
| `_t1402Off` | 13842 | 7191 | 부름 | _t1438Up |
| `_t1332Clock` | 13844 | 7191 | 부름 | _t1438Now |
| `_t1438Meta` | 13874 | 7191 | 바로 |  |
| `_t1438S` | 13875 | 7191 | 부름 | _t1438RemoveTag |
| `_t1438Ctr` | 13927 | 7191 | 부름 | _t1438RemoveTag |
| `_T1438_KO` | 14129 | 7191 | 부름 | _facilityNearDep → _t1454Slow → _t1438Name |
| `T1441_DOOR_OWNER` | 15193 | 7191 | 바로 |  |
| `T1441_NPC_EXPEL` | 15196 | 7191 | 부름 | _t1423Hostile |
| `_T1441_MEM` | 15201 | 7191 | 부름 | _t1441ClaimOwner → _t1441VidOfId → _t1441MemBoot |
| `_t1441Z` | 15203 | 7191 | 부름 | _t1441ClaimOwner |
| `_t1441Wv` | 15205 | 7191 | 바로 |  |
| `_t1441VilAt` | 15206 | 7191 | 부름 | _t1441PassBlock → _t1441DoorKind |
| `_t1441Mem` | 15244 | 7191 | 부름 | _t1441ClaimOwner → _t1441VidOfId |
| `_T1441_KEY` | 15245 | 7191 | 부름 | _t1441ClaimOwner → _t1441VidOfId → _t1441MemBoot |
| `_t1441MemBooted` | 15246 | 7191 | 부름 | _t1441ClaimOwner → _t1441VidOfId → _t1441MemBoot |
| `_t1423Idx` | 15464 | 7191 | 부름 | _t1423Has |
| `_t1423Owe` | 15465 | 7191 | 부름 | _t1423Hostile |
| `_t1423Z` | 15466 | 7191 | 부름 | _t1423StepHit |
| `_t1423K` | 15483 | 7191 | 부름 | _t1423StepHit → _t1423Fence |
| `_t1423RowQ` | 15497 | 7191 | 부름 | _t1423Info → _t1423Live |
| `_t1447Z` | 15606 | 7191 | 부름 | _t1447ClaimIdx |
| `_t1447Owe` | 15630 | 7191 | 부름 | _t1447Hostile → _t1447Say |
| `_t1520Z` | 15834 | 7191 | 부름 | _t1520News |
| `_t1447OfferQ` | 15940 | 7191 | 부름 | _t1447Offer |
| `_t1494Z` | 15975 | 7191 | 부름 | _t1447Depart → _t1494Learn |
| `_t1494D` | 15976 | 7191 | 부름 | _t1447Depart → _t1494Told |
| `_T1494_SRC` | 16014 | 7191 | 부름 | _t1447Depart → _t1494Learn → _t1494Soon → _t1494Send → _t1494MeRows |
| `_T1238V2` | 16611 | 7191 | 부름 | _t1238TrapVillage → _t1238Trap |
| `_t1238Z` | 16613 | 7191 | 부름 | _t1238TrapVillage |
| `_T1238_NOT_USE` | 16618 | 7191 | 부름 | _t1238BuiltCells |
| `T1238_TRAP_PAD` | 16816 | 7191 | 부름 | _t1238TrapVillage |
| `_BLOCKED_STAND` | 19168 | 7191 | 부름 | _standCellNear |
| `_roomPending` | 19759 | 7191 | 부름 | _t1438RemoveTag → roomsTouchBuilding → roomsTouchEdge → _roomQueue |
| `T1126_ROCK_YIELD` | 19897 | 7191 | 부름 | _physicalStoneHit → _npcGatherResource → _t1126HitYield |
| `_t1126Stat` | 19919 | 7191 | 부름 | _physicalStoneHit → _npcGatherResource → _t1126Note |
| `T1146_ROCK` | 19941 | 7191 | 부름 | _physicalStoneHit → _npcGatherResource |
| `T1146_K_BED` | 19943 | 7191 | 부름 | _physicalStoneHit → _npcGatherResource → _t1146Cut |
| `_t1146Chip` | 19944 | 7191 | 부름 | _physicalStoneHit → _npcGatherResource → _t1146Cut |
| `_t1146Last` | 19945 | 7191 | 부름 | _physicalStoneHit → _npcGatherResource → _t1146Cut |
| `_t1146Stat` | 19997 | 7191 | 부름 | _physicalStoneHit → _npcGatherResource → _t1146Cut |
| `T1392_SIDE` | 13436 | 7362 | 부름 | damagePlayer → listRespawnOptions → _t1428HomeOf → _t1402HutOk → _t1402HutCells |
| `T1402_SPLIT` | 14342 | 7362 | 부름 | damagePlayer → listRespawnOptions |
| `deedHome` | 14424 | 7362 | 부름 | damagePlayer → listRespawnOptions → _t1428HomeOf |
| `_BLOCKED_WAKE` | 19167 | 7362 | 부름 | damagePlayer → listRespawnOptions → nearestVillageWake |
| `WATER_SUPPLY_STEPS` | 9936 | 7390 | 부름 | spawnVillagers → buildVillageFarmland → _waterSupplyAt |
| `Forage` | 12565 | 7451 | 부름 | _t1341NearRes → _t1403WalkNear |
| `_T1341_RAD` | 12783 | 7451 | 부름 | _t1341NearRes → _t1341Straight |
| `T1403_WALK_ARROW` | 12789 | 7451 | 부름 | _t1341NearRes |
| `CLAIM_COST` | 13413 | 7451 | 바로 |  |
| `T1392_FIRST_LOT` | 13435 | 7451 | 바로 |  |
| `T1392_MULT` | 13436 | 7451 | 부름 | _t1392Cost |
| `T1441_EXIT_GRACE` | 15197 | 7517 | 부름 | _t1441AfterLeave |
| `_T1441_GRACE_MS` | 15202 | 7517 | 부름 | _t1441AfterLeave |
| `_t1441MemDirty` | 15246 | 7517 | 부름 | _t1441AfterSeat → _t1441MemSync |
| `T1132_HALL_VIEW` | 17413 | 7517 | 부름 | tryVillageDonate → tryVillageDeposit |
| `T725_HALL` | 17482 | 7517 | 부름 | tryVillageDonate → tryVillageDeposit |
| `T769` | 17492 | 7517 | 부름 | tryVillageDonate |
| `GL` | 17617 | 7517 | 부름 | _afterWithdraw |
| `_t732Got` | 17710 | 7517 | 부름 | _afterWithdraw |
| `JOB_KR_NPC` | 22641 | 7532 | 바로 |  |
| `deedChunks` | 14289 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Advance |
| `deedOthers` | 14290 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Arm |
| `_t1332Key` | 14291 | 7540 | 부름 | _t1332Dwell → _t1332Use |
| `deedDebt` | 14315 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1386Rec |
| `_t1386Login` | 14316 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Advance |
| `T1402_NOHOME` | 14343 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Advance → _t1402SplitNote → _t1402GrowSet |
| `T1402_HOME_COOL_MS` | 14344 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Send |
| `_t1343Stat` | 14500 | 7540 | 부름 | _t1332Dwell → _t1332Use |
| `_t1343Timer` | 14504 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Arm |
| `_t1343Due` | 14504 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Arm |
| `_T1389_BUDGET_MS` | 14531 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Advance → _t1389Later |
| `_t1389Pending` | 14532 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Advance → _t1389Later |
| `_t1389Timer` | 14532 | 7540 | 부름 | _t1332Dwell → _t1332Use → _t1343Advance → _t1389Later |
| `T1125_BIG` | 8368 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → sendWelcome |
| `T866_PROMOTE_SAVE` | 8468 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage |
| `T512_GHOST_EXTRAP` | 8474 | 7806 | 바로 |  |
| `T518_ONE_JUDGE` | 8477 | 7806 | 바로 |  |
| `T868_PROMOTE_BODY` | 8494 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage |
| `VILLAGE_BOOK_MSG` | 9300 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `T1243_CLR_STROKE_MS` | 9971 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryHarvest … |
| `WEAPON_EQUIP_ATK_SCALE` | 11361 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryAttack |
| `TOOL_EQUIP_EFF_SCALE` | 11362 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryGather … |
| `_loopMon` | 11450 | 7806 | 부름 | loopDelayStats |
| `T486_PONG_SPLIT` | 11474 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage |
| `_t486Now` | 11475 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage |
| `_t486LoopP95` | 11476 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → _t486Pong |
| `T728_CLOCK` | 11485 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → _t486Pong |
| `_wxHint` | 11537 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `T487_SNOW` | 11544 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → weatherNow |
| `_e2eSnow` | 11545 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `T500_WINTER_FX` | 11558 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → weatherNow |
| `SHOP_RANGE_PX` | 11734 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → doSellIronRelic |
| `EQUIP_TYPE_QKEY` | 11735 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → doShopBuy |
| `RELIC_MATS` | 11809 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → doSellIronRelic |
| `RegionProfiles` | 12054 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryFishCast … |
| `T1217_FISH` | 12069 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryFishCast |
| `Fresh` | 12112 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryFishCast … |
| `Sea` | 12113 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryFishCast … |
| `PLANT_SEEDS` | 12937 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryPlantTree |
| `_fruitStore` | 13041 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → updateActiveChunks → activateChunk → _fruitStamp |
| `CLAIM_SLOT_TEMPORARY_START` | 13411 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryClaim |
| `CLAIM_SLOT_GUILD_START` | 13412 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryClaim |
| `_T1392_DIR` | 13450 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → _t1392Check |
| `_T1392_WHY` | 13451 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → _t1392Check |
| `_t1402Wall` | 14345 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → _t1402SetHome |
| `T1402_CHEST_WORK` | 14617 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryClaim |
| `T1332_USE` | 14618 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `T1402_WORLD` | 14629 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `T1402_TRACK` | 14630 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `_t1332Sig` | 14633 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `T1402_REV_MS` | 14646 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → _t1402Revert |
| `T1402_REV_N` | 14646 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → _t1402Revert |
| `T1423_NO_BUILD` | 15162 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryClaim |
| `_T1423_WHERE` | 15163 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryClaim … |
| `_t1423A` | 15176 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryClaim … |
| `T1441_NO_OUTSIDER_BUILD` | 15192 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput |
| `T1441_WAR_GATE` | 15194 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryAttack |
| `T1441_CHIEF_BREAK` | 15195 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryAttack |
| `T1441_VIL_FIRST` | 15198 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryGather … |
| `T1441_PASSAGE` | 15200 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryBuild … |
| `_t1441IsMem` | 15207 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryClaim … |
| `_t1447Told` | 15941 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryAttack … |
| `HUT_STAGES` | 16359 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryHutStart |
| `PSITE_COST` | 16456 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryRequestVillageHouse |
| `T1207_REACH_PX` | 16537 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryTerrWork |
| `T1207_STROKE_MAX_MS` | 16538 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryTerrWork |
| `_T1238Cost` | 16612 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryTerrWork … |
| `_t1238Busy` | 16616 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryT1238Pull |
| `T1238_BUSY_MS` | 16617 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryT1238Pull |
| `FURNACE_KINDS` | 16936 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → _promoteWelcome → zonePublicMeta |
| `FURNACE_FUEL_PER_ORE` | 16937 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryFurnaceSmelt |
| `CHARCOAL_KILN_WOOD` | 16945 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryKilnBurn |
| `CHARCOAL_KILN_YIELD` | 16946 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryKilnBurn |
| `KILN_BATCH_MAX` | 16949 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryKilnBurn |
| `SMELT_BASE_MS` | 16964 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryFurnaceSmelt … |
| `SMELT_MIN_MS` | 16965 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryFurnaceSmelt … |
| `KILN_BURN_MS` | 16966 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryKilnBurn |
| `KILN_BATCH_MS_PER` | 16967 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryKilnBurn |
| `KILN_SPEC` | 17184 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryKilnStart |
| `T509_WELL` | 17208 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryWellStart |
| `WELL_SPEC` | 17239 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryWellStart |
| `VILLAGE_SPEC` | 17286 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryVillageStart |
| `SHELTER_SPEC` | 17327 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryShelterStart |
| `_T1085_WHY` | 17781 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryAssignJob |
| `GRANARY_COST` | 18258 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryBuildGuildGranary |
| `guildVpCache` | 18872 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryAttack … |
| `activeWarsCache` | 18887 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryChestTake … |
| `_T1186_JOB` | 19953 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryGather … |
| `_T1186_GEN` | 19954 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryGather … |
| `_t1186Stat` | 19955 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → doCraft … |
| `_t1186TreeMemo` | 19956 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → attachPlayerHandlers → handlePlayerInput → tryGather … |
| `T461_WALK_WASM` | 20060 | 7806 | 부름 | walkPerf |
| `_wwStat` | 20064 | 7806 | 부름 | walkPerf |
| `T672_WALK_CUT` | 20075 | 7806 | 부름 | walkPerf |
| `_wwTC` | 20078 | 7806 | 부름 | walkPerf |
| `T1467_STILL` | 20119 | 7806 | 부름 | walkPerf |
| `_t67st` | 20126 | 7806 | 부름 | walkPerf |
| `DT_MAX` | 20445 | 7806 | 바로 |  |
| `TICK_DEBT_MAX` | 20456 | 7806 | 바로 |  |
| `TICK_DEBT_ON` | 20458 | 7806 | 바로 |  |
| `_tick` | 20461 | 7806 | 바로 |  |
| `_tickMs` | 20519 | 7806 | 부름 | _tickMsStats |
| `T1125_LEAN_PROMOTE` | 22102 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → _promoteWelcome |
| `_t1125Sha` | 22104 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → _promoteWelcome → _t1125Sig |
| `_t1125HtSig` | 22105 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → _promoteWelcome → _t1125Sig |
| `T1125_WEL_HEAD` | 22143 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → sendWelcome |
| `T1125_WEL_KBPS` | 22144 | 7806 | 부름 | attachObserverHandlers → handleObserverMessage → sendWelcome |
| `T890_TAKEOVER_BODY` | 8495 | 8407 | 부름 | _acceptConnection |
| `T1068_GUEST_NICK` | 8503 | 8407 | 부름 | _acceptConnection |
| `E2E_CONN_FAIL` | 8504 | 8407 | 부름 | _acceptConnection → _connFailPoint |
| `E2E_CONN_HANG` | 8505 | 8407 | 부름 | _acceptConnection → _connHangPoint |
| `_t1454Told` | 14155 | 8407 | 부름 | _acceptConnection → _t1454Back |
| `T1125_KEEP_PRED` | 22103 | 8407 | 부름 | _acceptConnection |
| `T1163_WELCOME_SIG` | 22122 | 8407 | 부름 | _acceptConnection → _t1163Skip |
| `TerrainSig` | 22123 | 8407 | 부름 | _acceptConnection → _t1163Skip → _t1163FileSig |
| `_t1163Hf` | 22124 | 8407 | 부름 | _acceptConnection → _t1163Skip → _t1163FileSig |
| `shuttingDown` | 22219 | 12090 | 바로 |  |
| `_downedTickAt` | 19639 | 18256 | 부름 | __testBind → tickDowned |
| `ROCK_COLLIDER_R` | 19884 | 18256 | 부름 | __testBind → _t1126RockStones |
| `T1126_ROCK_HP0` | 19909 | 18256 | 부름 | __testBind |
| `_realYield` | 20326 | 18256 | 부름 | __testBind → npcStep → decideNpcBehavior → decideCanadiaBehavior → canadiaWorkProduce … |
| `TICK_MS` | 20442 | 18256 | 부름 | __testBind → _t1438Slice |
| `_fishStats2` | 21770 | 18256 | 부름 | __testBind |
| `_fishNow` | 21771 | 18256 | 부름 | __testBind → _fishPoll |
| `_saveStats` | 21806 | 18256 | 부름 | __testBind |
| `JOB_WORK_OFFSET` | 22820 | 18256 | 부름 | __testBind → npcStep → decideNpcBehavior → decideCanadiaBehavior → assignCanadiaWorkArea |
| `_canadiaDiagAt` | 22950 | 18256 | 부름 | __testBind → npcStep → decideNpcBehavior → decideCanadiaBehavior |
| `PLAYER_BODY_R` | 19882 | 19168 | 부름 | isBlockedByTree → treeBlockerAt |
| `TRUNK_COLLIDER_MAX` | 19883 | 19168 | 부름 | isBlockedByTree → treeBlockerAt |
| `_treeScratch` | 20026 | 19168 | 부름 | isBlockedByTree → treeBlockerAt |
| `_saveCursor` | 21805 | 20528 | 부름 | _periodicSave |
| `canadiaState` | 22279 | 22275 | 부름 | initCanadiaPrototype |
| `HOUSE_FLOOR_CAPACITY` | 22290 | 22275 | 부름 | initCanadiaPrototype → syncCanadiaTerritories |
| `HOUSE_CENTER_SLOT` | 22292 | 22275 | 부름 | initCanadiaPrototype → syncCanadiaTerritories |
| `VILLAGE_HOUSE_SLOTS` | 22293 | 22275 | 부름 | initCanadiaPrototype → syncCanadiaTerritories |
| `FARM_GROW_MS` | 22351 | 22275 | 부름 | initCanadiaPrototype → tickFarmlandStages |
| `canadiaNpcsByVillage` | 22605 | 22275 | 부름 | initCanadiaPrototype |
| `canadiaCaravanNpcs` | 22607 | 22275 | 부름 | initCanadiaPrototype → syncCanadiaEconomy → syncCanadiaCaravans |
| `canadiaActiveCaravans` | 22609 | 22275 | 부름 | initCanadiaPrototype → syncCanadiaEconomy → syncCanadiaCaravans |
| `NPC_CAP_PER_VILLAGE` | 22640 | 22275 | 부름 | initCanadiaPrototype → syncCanadiaEconomy → syncCanadiaNpcs |
| `JOB_NPC_COLOR` | 22643 | 22275 | 부름 | initCanadiaPrototype → syncCanadiaEconomy → syncCanadiaNpcs |

## server/villages.js — 후보 11(맨 위 줄이 그 선언보다 먼저 닿을 수 있음 · 보수)
| 이름 | 선언 줄 | 먼저 닿는 맨 위 줄 | 길 | 사슬 |
|---|---|---|---|---|
| `state` | 835 | 162 | 바로 |  |
| `_probe` | 13805 | 7227 | 부름 | villageWait |
| `WAITQ_MAX` | 14591 | 7227 | 부름 | villageWait |
| `_lifeVL` | 14937 | 8545 | 바로 |  |
| `JOB_RES` | 17573 | 15441 | 부름 | _t347KeepOf → _t347ActItems |
| `_t347Items` | 17832 | 15441 | 부름 | _t347KeepOf → _t347ActItems |
| `_t347ItemsOf` | 17832 | 15441 | 부름 | _t347KeepOf → _t347ActItems |
| `_t347PairsC` | 17872 | 15441 | 부름 | _t374Held → _t347HandsOf |
| `_T374_WOOD` | 18046 | 15441 | 바로 |  |
| `PV_DEPOSIT_MAP` | 18957 | 15441 | 부름 | _t347KeepOf → _t347ActItems → _econSameOf |
| `_Kc` | 19038 | 15441 | 부름 | _t347KeepOf → _t347ActItems → _econSameOf → _kcal |

## server/bandits.js — 후보 0(맨 위 줄이 그 선언보다 먼저 닿을 수 있음 · 보수)
| 이름 | 선언 줄 | 먼저 닿는 맨 위 줄 | 길 | 사슬 |
|---|---|---|---|---|
