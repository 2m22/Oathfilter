/* Screenshot reader, text side (Drop Test tab): reads the OCR text of a drop tooltip (rarity, base, item level, affix lines with tiers),
   translates other game languages back to English, and checks the drop against the rules top to bottom.
   No DOM at load: the page part (file drop, progress, result list) stays in app.js; dcLoad / dcPrep only touch the DOM when called. */
import {AFF,BASEN,BASES,BASE_BY_ID,DATA,DC_REV,F,LANG,LEVEL,LINEMAP,LINEN,LINE_IDS,LX,RAR,REDN,UNIQUES,defOf,idolLineId,mlist,mrng,mval,rollOk,setDcRev,typeMatch} from "./filter-engine.js";
import {CDN} from "./config.js";
/* ---- drop screenshot checker (Drop Test tab): local OCR, text parser, top-to-bottom rule check ---- */
const DC={job:0,tess:null,text:"",busy:false};
const DC_RAR={normal:"N",magic:"M",rare:"R",unique:"U",red:"U"};
const DC_KW=[[/\b(?:rings?)\b/i,"ring",""],[/\bamulets?\b/i,"amulet",""],[/\bbelts?\b/i,"belt",""],[/\b(?:gloves|gauntlets|mitts)\b/i,"gloves",""],[/\b(?:boots|greaves|sandals|shoes)\b/i,"boots",""],[/\b(?:helm|helmet|circlet|crown|cap|hood|diadem)\b/i,"helm",""],[/\b(?:shield|ward|buckler|aegis)\b/i,"shield",""],[/\btomes?\b/i,"tome",""],[/\b(?:vest|robe|cuirass|plate|jerkin|vestment|hauberk|garb|coat|brigandine)\b/i,"chest",""],[/\bbows?\b/i,"weapon","bow"],[/\bwands?\b/i,"weapon","wand"],[/\bstaff|staves\b/i,"weapon","staff"],[/\bscythes?\b/i,"weapon","scythe"],[/\bdaggers?\b/i,"weapon","dagger"],[/\bclaws?\b/i,"weapon","claw"]];
const dcNorm=s=>String(s||"").replace(/[‘’´`]/g,"'").replace(/[×]/g,"x").replace(/\s+/g," ").trim().toLowerCase();
let DC_LR=null;
/* per-tier value ranges of every affix (game data), used to check or derive the tier shown as "T3 [7-8]" */
const TIERR_SRC=`life_large|128-144;102-116;79-90;61-69;51-58;38-43;22-25;9-10
life|116-131;93-104;72-81;56-63;46-52;35-39;20-22;8-9
mana|23-25;20-22;17-19;14-16;12-13;10-11;7-8;5-5
es_global|153-172;122-138;95-107;73-83;61-69;46-52;26-29;11-12
es_local|191-215;153-172;118-134;92-103;76-86;57-65;32-37;13-15
defence_inc|49-56;43-48;37-42;32-36;26-30;21-23;15-17;10-11
phys_inc_local|122-138;106-120;90-102;76-85;61-69;46-52;32-36;20-22
phys_added_local|35-39~57-64;27-31~45-51;19-21~32-36;14-16~24-27;11-12~18-20;8-9~14-16;6-7~10-12;3-4~6-6
fire_added_local|35-39~57-64;27-31~45-51;19-21~32-36;14-16~24-27;11-12~18-20;8-9~14-16;6-7~10-12;3-4~6-6
fire_dmg_inc|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
fire_dmg_inc_2h|94-106;70-80;48-54;43-48;38-42;28-32;21-25;16-19
cold_added_local|35-39~57-64;27-31~45-51;19-21~32-36;14-16~24-27;11-12~18-20;8-9~14-16;6-7~10-12;3-4~6-6
cold_dmg_inc|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
cold_dmg_inc_2h|94-106;70-80;48-54;43-48;38-42;28-32;21-25;16-19
lightning_added_local|35-39~57-64;27-31~45-51;19-21~32-36;14-16~24-27;11-12~18-20;8-9~14-16;6-7~10-12;3-4~6-6
lightning_dmg_inc|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
lightning_dmg_inc_2h|94-106;70-80;48-54;43-48;38-42;28-32;21-25;16-19
poison_dmg_inc|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
poison_dmg_inc_2h|94-106;70-80;48-54;43-48;38-42;28-32;21-25;16-19
spell_inc|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
spell_inc_2h|94-106;70-80;48-54;43-48;38-42;28-32;21-25;16-19
skill_level|3-3;2-2;1-1
attack_added_phys|117-131~195-219;42-48~70-78;18-19~29-32;13-14~21-24;8-10~14-16
attack_added_lightning|117-131~195-219;42-48~70-78;18-19~29-32;13-14~21-24;8-10~14-16
fire_res|18-20;16-18;15-17;15-16;14-15;12-14;11-12;9-10
cold_res|18-20;16-18;15-17;15-16;14-15;12-14;11-12;9-10
lightning_res|18-20;16-18;15-17;15-16;14-15;12-14;11-12;9-10
poison_res|18-20;16-18;15-17;15-16;14-15;12-14;11-12;9-10
all_res|6-6;5-6;5-5;4-5;4-5;4-4;3-4;3-3
phys_as_elem|10-11;9-9;7-8;6-7;5-6;4-5;3-3;2-2
str_flat|56-63;48-55;42-47;36-40;29-33;23-26;17-19;11-13
dex_flat|56-63;48-55;42-47;36-40;29-33;23-26;17-19;11-13
int_flat|56-63;48-55;42-47;36-40;29-33;23-26;17-19;11-13
all_attr|38-43;33-38;29-32;24-28;20-23;16-18;12-13;8-9
attack_speed|7-8;5-6;4-4;3-4;3-4;2-3
cast_speed|8-9;6-7;4-5;3-4;3-4;2-3
cast_speed_2h|21-23;15-17;10-12;9-10;8-9;6-7;5-5;4-4
cooldown_recovery|11-12;8-9;6-6;5-5;4-5;3-4;2-3
crit_global|56-64;45-51;30-34;27-30;24-27;18-21;14-16;10-12
crit_multi|20-24;17-19;11-13;10-11;9-10;7-7;6-6;4-5
move_speed|28-32;25-28;21-24;18-20;15-17;12-13;9-10;6-6
life_regen|0.9-1;0.8-0.8;0.7-0.7;0.6-0.6;0.5-0.5;0.4-0.4;0.3-0.3;0.2-0.2
mana_regen|62-70;54-61;47-52;40-45;33-37;26-29;19-22;12-14
mana_leech|1.1-1.2;0.9-1;0.8-0.9;0.7-0.8;0.6-0.6;0.4-0.5;0.3-0.4;0.2-0.3
es_leech|1.7-1.9;1.5-1.7;1.3-1.4;1.1-1.2;0.9-1;0.7-0.8;0.5-0.6;0.3-0.4
life_leech|0.9-1;0.8-0.8;0.7-0.7;0.6-0.6;0.5-0.5;0.4-0.4;0.3-0.3;0.2-0.2
area|26-30;23-26;20-22;17-19;14-16;11-12;8-9;5-6
ignite_chance|16-17;12-13;8-9;7-8;6-7;5-5;4-4;3-3
shock_chance|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
shock_effect|55-62;41-47;28-32;25-28;22-25;16-18;13-14;10-11
bleed_chance|28-31;21-23;14-16;12-14;11-12;9-9;7-8;6-7
dot_multi|20-22;15-17;10-11;9-10;8-9;6-6;5-5;4-4
chill_effect|24-26;20-23;18-20;15-17;12-14;10-11;7-8;5-5
minion_dmg|36-40;28-32;19-22;17-20;15-18;11-13;9-10;7-7
minion_dmg_2h|89-101;70-80;48-54;43-48;38-42;28-32;21-25;16-19
minion_life|9-9;8-8;6-7;5-6;5-5;4-4;3-3;2-2
minion_speed|8-9;6-7;4-5;3-4;3-4;2-3
minion_crit|31-34;24-27;22-25;20-23;19-21;17-19;14-17;12-13
minion_crit_multi|6-7;5-5;4-5;4-4;3-4;3-3;2-3;2-2
curse_effect|22-25;17-19;11-13;10-11;9-10;7-7;5-6;4-4
es_recharge|8-9;7-8;6-7;5-6;4-5;3-4;2-3;1-2
max_fire_res91|2-2;1-1
max_cold_res91|2-2;1-1
max_lightning_res91|2-2;1-1
max_poison_res91|2-2;1-1
idol_life_s|24-28;19-21;12-14;6-7
idol_life_m|39-45;29-33;20-22;9-11
idol_life_l|59-67;44-50;29-33;15-17
idol_life_x|73-85;55-63;36-42;19-21
idol_mana_s|8-8;6-6;4-4;2-2
idol_mana_m|12-14;9-10;6-7;3-3
idol_mana_l|18-20;13-15;9-10;5-5
idol_mana_x|22-26;17-19;11-13;6-6
idol_es_s|45-51;33-39;22-26;11-13
idol_es_m|71-81;53-61;35-41;18-20
idol_es_l|107-123;80-92;53-61;27-31
idol_es_x|133-153;100-116;67-77;33-39
idol_armour_s|26-30;20-22;13-15;7-7
idol_armour_m|42-48;32-36;20-24;10-12
idol_armour_l|62-72;46-54;32-36;16-18
idol_armour_x|78-90;59-67;39-45;20-22
idol_evasion_s|21-25;16-18;10-12;5-6
idol_evasion_m|33-39;25-29;17-19;9-9
idol_evasion_l|50-58;38-44;25-29;13-15
idol_evasion_x|63-73;47-55;32-36;16-18
idol_phys_s|5-5;3-4;2-3;1-1
idol_phys_m|5-6;4-5;3-3;1-2
idol_phys_l|9-10;7-7;5-5;2-3
idol_phys_x|13-15;10-12;7-7;3-4
idol_elemental_l|9-10;7-7;5-5;2-3
idol_elemental_x|13-15;10-12;7-7;3-4
idol_spell_s|5-5;3-4;2-3;1-1
idol_spell_m|5-6;4-5;3-3;1-2
idol_spell_l|9-10;7-7;5-5;2-3
idol_spell_x|13-15;10-12;7-7;3-4
idol_melee_s|5-5;3-4;2-3;1-1
idol_melee_m|5-6;4-5;3-3;1-2
idol_melee_l|9-10;7-7;5-5;2-3
idol_melee_x|13-15;10-12;7-7;3-4
idol_minion_s|5-5;3-4;2-3;1-1
idol_minion_m|5-6;4-5;3-3;1-2
idol_minion_l|9-10;7-7;5-5;2-3
idol_minion_x|13-15;10-12;7-7;3-4
idol_fire_res_s|4-4;3-3;2-2;1-1
idol_fire_res_m|6-7;5-5;3-4;1-2
idol_fire_res_l|9-10;7-7;5-5;2-3
idol_fire_res_x|11-13;9-9;6-6;3-3
idol_cold_res_s|4-4;3-3;2-2;1-1
idol_cold_res_m|6-7;5-5;3-4;1-2
idol_cold_res_l|9-10;7-7;5-5;2-3
idol_cold_res_x|11-13;9-9;6-6;3-3
idol_lightning_res_s|4-4;3-3;2-2;1-1
idol_lightning_res_m|6-7;5-5;3-4;1-2
idol_lightning_res_l|9-10;7-7;5-5;2-3
idol_lightning_res_x|11-13;9-9;6-6;3-3
idol_poison_res_s|4-4;3-3;2-2;1-1
idol_poison_res_m|6-7;5-5;3-4;1-2
idol_poison_res_l|9-10;7-7;5-5;2-3
idol_poison_res_x|11-13;9-9;6-6;3-3
idol_move_s|2-3;2-2;1-1;1-1
idol_move_m|4-4;3-3;2-2;1-1
idol_move_l|6-6;4-5;3-3;1-2
idol_move_x|8-8;6-6;4-4;2-2
idol_regen_s|0.4-0.4;0.3-0.3;0.2-0.2;0.1-0.1
idol_regen_m|0.6-0.7;0.5-0.5;0.3-0.4;0.1-0.2
idol_regen_l|0.9-1.1;0.7-0.8;0.5-0.5;0.2-0.3
idol_regen_x|1.2-1.4;0.9-1;0.6-0.7;0.3-0.3
idol_attack_speed_s|1-2;1-1;1-1;1-1
idol_attack_speed_m|2-2;1-2;1-1;1-1
idol_attack_speed_l|3-4;2-3;1-2;1-1
idol_attack_speed_x|5-5;4-4;2-3;1-2
idol_cast_speed_s|1-2;1-1;1-1;1-1
idol_cast_speed_m|2-2;1-2;1-1;1-1
idol_cast_speed_l|3-4;2-3;1-2;1-1
idol_cast_speed_x|5-5;4-4;2-3;1-2
idol_crit_m|10-11;7-8;5-6;2-2
idol_crit_l|18-21;14-15;9-10;5-5
idol_crit_x|26-30;19-22;14-15;7-7
idol_crit_multi_m|4-4;2-3;2-2;1-1
idol_crit_multi_l|7-7;5-6;3-4;2-2
idol_crit_multi_x|10-11;7-9;5-6;2-3
idol_mana_regen_s|31-35;23-27;15-17;8-8
idol_mana_regen_m|49-57;37-43;24-28;12-14
idol_mana_regen_l|73-85;55-63;37-43;19-21
idol_mana_regen_x|82-94;69-79;46-54;23-27
idol_area_s|9-11;7-8;5-5;2-3
idol_area_m|9-11;7-8;5-5;2-3
idol_area_l|14-16;10-12;7-8;4-4
idol_area_x|20-24;15-17;10-12;5-6
idol_str_s|16-18;11-13;8-9;4-4
idol_str_m|20-24;16-18;10-12;5-6
idol_str_l|38-44;29-33;20-22;9-11
idol_str_x|57-65;43-49;29-33;14-16
idol_dex_s|16-18;11-13;8-9;4-4
idol_dex_m|20-24;16-18;10-12;5-6
idol_dex_l|38-44;29-33;20-22;9-11
idol_dex_x|57-65;43-49;29-33;14-16
idol_int_s|16-18;11-13;8-9;4-4
idol_int_m|20-24;16-18;10-12;5-6
idol_int_l|38-44;29-33;20-22;9-11
idol_int_x|57-65;43-49;29-33;14-16
idol_ballista_speed_l|11-13;9-9;6-6;3-3
idol_ballista_speed_x|17-19;12-14;9-9;4-5
idol_ballista_life_l|4-5;3-3;2-2;1-1
idol_ballista_life_x|5-6;4-4;2-3;1-2
idol_minion_life_l|4-5;3-3;2-2;1-1
idol_minion_life_x|5-6;4-4;2-3;1-2
idol_minion_speed_m|2-2;1-2;1-1;1-1
idol_minion_speed_l|3-4;2-3;1-2;1-1
idol_minion_speed_x|5-5;4-4;2-3;1-2
idol_channel_area_l|11-13;9-9;6-6;3-3
idol_channel_area_x|17-19;12-14;9-9;4-5
idol_slam_damage_l|11-13;9-9;6-6;3-3
idol_slam_damage_x|17-19;12-14;9-9;4-5
idol_slam_area_m|9-11;7-8;5-5;2-3
idol_slam_area_l|14-16;10-12;7-8;4-4
idol_slam_area_x|20-24;15-17;10-12;5-6
idol_chain_damage_l|11-13;9-9;6-6;3-3
idol_chain_damage_x|17-19;12-14;9-9;4-5
idol_orbit_damage_l|11-13;9-9;6-6;3-3
idol_orbit_damage_x|17-19;12-14;9-9;4-5
idol_bow_area_m|9-11;7-8;5-5;2-3
idol_bow_area_l|14-16;10-12;7-8;4-4
idol_bow_area_x|20-24;15-17;10-12;5-6
idol_projectile_damage_l|11-13;9-9;6-6;3-3
idol_projectile_damage_x|17-19;12-14;9-9;4-5
idol_holy_damage_l|11-13;9-9;6-6;3-3
idol_holy_damage_x|17-19;12-14;9-9;4-5
idol_poison_damage_l|11-13;9-9;6-6;3-3
idol_poison_damage_x|17-19;12-14;9-9;4-5
idol_fire_damage_l|11-13;9-9;6-6;3-3
idol_fire_damage_x|17-19;12-14;9-9;4-5
idol_cold_damage_l|11-13;9-9;6-6;3-3
idol_cold_damage_x|17-19;12-14;9-9;4-5
idol_lightning_damage_l|11-13;9-9;6-6;3-3
idol_lightning_damage_x|17-19;12-14;9-9;4-5
idol_movement_damage_l|11-13;9-9;6-6;3-3
idol_movement_damage_x|17-19;12-14;9-9;4-5
idol_trap_damage_l|11-13;9-9;6-6;3-3
idol_trap_damage_x|17-19;12-14;9-9;4-5
idol_shield_damage_l|11-13;9-9;6-6;3-3
idol_shield_damage_x|17-19;12-14;9-9;4-5
idol_bleed_damage_l|34-40;25-29;17-19;9-9
idol_bleed_damage_x|50-58;37-43;25-29;12-14
idol_mana_leech_l|0.4-0.4;0.3-0.3;0.2-0.2;0.1-0.1
idol_mana_leech_x|0.5-0.5;0.4-0.4;0.2-0.3;0.1-0.2
idol_grand_chain_plus|1-1
idol_grand_ballista_plus|1-1
idol_grand_orbit_plus|85-85;63-63;42-42
idol_grand_skeleton_plus|1-1
idol_grand_slam_spike|51-51;38-38;25-25
idol_grand_bow_projectile|85-85;63-63;42-42
idol_grand_channel_ramp|71-71;53-53;35-35
idol_grand_phys_as_fire|6-6;4-5;3-3
idol_grand_phys_as_cold|6-6;4-5;3-3
idol_grand_phys_as_lightning|24-28;18-20;12-14
idol_grand_elemental_pen|4-4;2-3;2-2
idol_grand_life_inc|6-6;4-5;3-3
idol_grand_max_res|2-2;1-2;1-1
idol_grand_melee_afterimage|4.2-4.2;3.1-3.1;2.1-2.1
idol_grand_skeleton_wizard_plus|1-1
idol_grand_eng_totem|17-17;13-13;8-8
idol_grand_eng_afterimage|40-40;30-30;20-20
idol_grand_eng_trap|28-28;21-21;14-14
idol_grand_eng_minion|70-70;52-52;35-35
idol_grand_eng_brand|70-70;53-53;35-35
idol_grand_trap_plus|1-1
idol_grand_spark_plus|1-1
drune_life|48-56;41-47;33-39;26-30;20-22
drune_mana|15-17;12-14;10-12;8-9;6-7
drune_es|89-103;74-86;60-70;48-56;35-41
drune_armour|52-60;44-50;35-41;28-32;20-24
drune_evasion|37-41;33-36;29-33;22-26;17-19
drune_phys|12-14;9-11;6-7;5-5;4-4
drune_elemental|12-14;9-11;6-7;5-5;4-4
drune_spell|12-14;9-11;6-7;5-5;4-4
drune_melee|12-14;9-11;6-7;5-5;4-4
drune_projectile|12-14;9-11;6-7;5-5;4-4
drune_minion|12-14;9-11;6-7;5-5;4-4
drune_fire_res|9-9;7-8;6-6;5-5;3-4
drune_cold_res|9-9;7-8;6-6;5-5;3-4
drune_lightning_res|9-9;7-8;6-6;5-5;3-4
drune_poison_res|9-9;7-8;6-6;5-5;3-4
drune_attack_speed|4-4;3-3;2-2;1-2;1-1
drune_cast_speed|4-4;3-3;2-2;1-2;1-1
drune_crit|24-27;17-20;12-14;9-11;7-8
drune_crit_multi|9-10;7-8;5-5;4-4;3-3
drune_move|5-5;4-4;3-4;2-3;2-2
drune_regen|0.8-0.9;0.7-0.7;0.5-0.6;0.4-0.5;0.3-0.4
drune_area|30-34;25-29;20-24;16-18;12-14
drune_str|17-19;15-17;12-14;9-11;7-8
drune_dex|17-19;15-17;12-14;9-11;7-8
drune_int|17-19;15-17;12-14;9-11;7-8
ring_move_speed|4-4;3-4;3-3;2-3;2-2;1-2;1-2;1-1
poison_pen85_2h|10-11;7-8;5-6;4-5;4-4;3-4;2-3;1-2
poison_pen85_1h|4-4;3-4;2-2;1-2;1-2;1-1
riven95_life_large|145-154
riven95_es_local|216-229
riven95_defence_inc|57-59
riven95_phys_inc_local|139-147
riven95_phys_added_local|40-42~65-69
riven95_fire_added_local|40-42~65-69
riven95_fire_dmg_inc|43-45
riven95_fire_dmg_inc_2h|107-113
riven95_cold_added_local|40-42~65-69
riven95_cold_dmg_inc|43-45
riven95_cold_dmg_inc_2h|107-113
riven95_lightning_added_local|40-42~65-69
riven95_lightning_dmg_inc|43-45
riven95_lightning_dmg_inc_2h|107-113
riven95_poison_dmg_inc|43-45
riven95_poison_dmg_inc_2h|107-113
riven95_spell_inc|43-45
riven95_spell_inc_2h|107-113
riven95_fire_res|21-22
riven95_cold_res|21-22
riven95_lightning_res|21-22
riven95_poison_res|21-22
riven95_phys_as_elem|12-12
riven95_str_flat|64-67
riven95_dex_flat|64-67
riven95_int_flat|64-67
riven95_cast_speed|9-10
riven95_cast_speed_2h|24-25
riven95_crit_global|62-65
riven95_crit_multi|25-25
riven95_life_regen|1.1-1.1
riven95_area|31-32
riven95_minion_dmg|41-43
riven95_minion_dmg_2h|102-107
riven95_max_fire_res91|3-3
riven95_max_cold_res91|3-3
riven95_max_lightning_res91|3-3
riven95_max_poison_res91|3-3
riven95_cooldown_recovery|13-13
riven95_dot_multi|22-24
fire_pen95_2h|14-16;10-12;7-8;6-7;6-6;4-5;3-4;2-3
fire_pen95_1h|6-6;4-5;3-3;2-2;2-2;2-2
cold_pen95_2h|14-16;10-12;7-8;6-7;6-6;4-5;3-4;2-3
cold_pen95_1h|6-6;4-5;3-3;2-2;2-2;2-2
lightning_pen95_2h|14-16;10-12;7-8;6-7;6-6;4-5;3-4;2-3
lightning_pen95_1h|6-6;4-5;3-3;2-2;2-2;2-2
vow_effect98|21-23;16-17;11-12;10-10;9-9;6-7;5-5;4-4
phys_dmg_inc|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
phys_dmg_inc_2h|94-106;70-80;48-54;43-48;38-42;28-32;21-25;16-19
phys_pen85_1h|6-6;4-5;3-3;2-2;2-2;2-2
phys_pen85_2h|14-16;10-12;7-8;6-7;6-6;4-5;3-4;2-3
phys_added_local_2h|45-51~76-85;36-40~60-67;25-28~42-47;19-21~31-35;14-16~23-26;11-12~18-20;8-9~13-15;4-5~7-8
attack_added_fire|117-131~195-219;42-48~70-78;18-19~29-32;13-14~21-24;8-10~14-16
fire_added_local_2h|45-51~76-85;36-40~60-67;25-28~42-47;19-21~31-35;14-16~23-26;11-12~18-20;8-9~13-15;4-5~7-8
attack_added_cold|117-131~195-219;42-48~70-78;18-19~29-32;13-14~21-24;8-10~14-16
cold_added_local_2h|45-51~76-85;36-40~60-67;25-28~42-47;19-21~31-35;14-16~23-26;11-12~18-20;8-9~13-15;4-5~7-8
lightning_added_local_2h|45-51~76-85;36-40~60-67;25-28~42-47;19-21~31-35;14-16~23-26;11-12~18-20;8-9~13-15;4-5~7-8
attack_added_poison|117-131~195-219;42-48~70-78;18-19~29-32;13-14~21-24;8-10~14-16
poison_added_local|35-39~57-64;27-31~45-51;19-21~32-36;14-16~24-27;11-12~18-20;8-9~14-16;6-7~10-12;3-4~6-6
poison_added_local_2h|45-51~76-85;36-40~60-67;25-28~42-47;19-21~31-35;14-16~23-26;11-12~18-20;8-9~13-15;4-5~7-8
shield_damage|122-138;106-120;90-102;76-85;61-69;46-52;32-36;20-22
attack_inc|38-42;28-32;19-22;17-20;15-18;11-13;9-10;7-7
attack_inc_2h|94-106;70-80;48-54;43-48;38-42;28-32;21-25;16-19
minion_added_phys|34-38~57-64;26-30~44-49;18-19~29-32;13-14~21-24;8-10~14-16
minion_added_fire|34-38~57-64;26-30~44-49;18-19~29-32;13-14~21-24;8-10~14-16
minion_added_cold|34-38~57-64;26-30~44-49;18-19~29-32;13-14~21-24;8-10~14-16
minion_added_lightning|34-38~57-64;26-30~44-49;18-19~29-32;13-14~21-24;8-10~14-16
skill_level_attack|3-3;2-2;1-1
skill_level_spell|1-1
half_attack_speed|4-4;3-4;2-3;1-2;1-2
half_attack_speed_2h|10-11;7-8;4-5;4-4;4-4;3-4;2-3;2-2
half_cast_speed|4-5;3-4;2-3;1-2;1-2
half_cast_speed_2h|11-12;8-9;5-6;4-5;4-5;3-4;2-3;2-2
half_crit_global|30-34;22-26;15-18;14-16;12-14;10-11;7-8;6-6
half_crit_global_2h|75-85;57-64;38-43;34-38;30-34;22-26;18-20;14-16
half_crit_multi|11-13;9-10;6-6;5-6;5-5;3-4;2-3;2-2
half_crit_multi_2h|28-32;22-24;14-17;13-14;12-13;8-10;6-7;5-6
half_minion_speed|4-5;3-4;2-3;1-2;1-2
half_minion_speed_2h|11-12;8-9;5-6;4-5;4-5;3-4;2-3;2-2
half_minion_crit|16-17;13-14;11-13;10-11;9-11;8-10;7-8;6-7
half_minion_crit_2h|31-34;25-28;22-25;21-23;19-22;17-20;16-18;15-17
half_minion_crit_multi|3-4;3-3;2-3;2-2;1-2;1-1;1-1;1-1
half_minion_crit_multi_2h|8-9;7-7;5-7;5-6;5-5;4-5;4-4;3-4
crit_global_2h|141-160;113-127;77-86;68-77;60-68;46-50;35-38;26-30
crit_multi_2h|53-60;42-48;29-33;26-29;23-25;17-19;13-14;10-11
attack_speed_2h|18-20;13-15;9-11;8-9;7-8;5-6;4-4;3-4
entropy_inc|75-85;56-64;38-43;34-38;30-34;22-26;17-20;13-15
entropy_inc_2h|188-212;141-159;96-108;85-96;75-85;57-63;44-48;33-37
dot_multi_2h|49-55;37-42;25-28;22-25;19-22;14-17;11-13;9-10
poison_chance|7-8;6-6;4-4;3-4;3-4;2-3;2-2
energy_gain|11-12;8-9;6-6;5-5;4-5;3-4;2-3
energy_gain_2h|27-30;20-23;14-16;12-14;11-12;8-9;6-7;5-5
minion_speed_2h|21-23;15-17;10-12;9-10;8-9;6-7;5-5;4-4
minion_crit_2h|61-68;49-55;44-50;41-46;37-43;34-39;32-36;31-33
minion_pen|4-5;4-4;3-4;3-3;2-3;2-2
minion_pen_2h|11-12;8-9;7-8;7-7;6-7;5-6;4-5;3-4
minion_crit_multi_2h|16-18;13-14;11-13;11-12;10-11;9-10;8-10;7-8
spell_mana_cold114|4.2-4.2;3.2-3.2;2.2-2.2;1.8-1.8;1.4-1.4
spell_mana_fire114|4.2-4.2;3.2-3.2;2.2-2.2;1.8-1.8;1.4-1.4
flat_armour|510-570;420-470;320-360;230-260;160-180;90-100;40-45;3-4
flat_evasion|362-405;298-333;227-255;163-185;114-128;64-71;28-32;2-3
defence_inc_armour|139-157;121-136;104-117;89-100;74-83;58-66;43-49;28-31
defence_inc_mixed|39-44;34-38;29-33;25-28;21-23;16-18;12-14;8-9
taken_over_time|8-9;7-8;6-7;5-6;4-5;3-4;2-3;1-2
recoup|5-6;5-5;4-5;3-4;3-3;2-3;1-2;1-1
life_pct_ng|4-5;4-4;3-4;3-3;2-3;2-2;1-2;1-1
shield_block|5-5;4-5;3-4;3-3;2-3;2-2;1-2;1-1
reservation|9-9;8-8;6-7;5-6;5-5;4-4;3-3;2-2
flask_effect|24-26;20-23;18-20;15-17;12-14;10-11;7-8;5-5
idol_ignite_damage_l|27-31;20-24;14-16;7-8
idol_ignite_damage_x|40-46;30-34;20-22;10-12
idol_block_m|2-2;1-2;1-1;1-1
idol_block_l|3-4;2-3;1-2;1-1
idol_block_x|4-4;3-3;2-2;1-1
idol_entropy_multi_s|3-3;3-3;2-2;1-1
idol_entropy_multi_m|4-5;3-3;3-3;1-2
idol_entropy_sooner_l|22-26;17-19;11-13;6-6
idol_chaospen_x|2-3;2-2;1-2;1-1
idol_spark_damage_l|11-13;9-9;6-6;3-3
idol_spark_damage_x|17-19;12-14;9-9;4-5
idol_thrown_damage_l|11-13;9-9;6-6;3-3
idol_thrown_damage_x|17-19;12-14;9-9;4-5
idol_bow_damage_l|11-13;9-9;6-6;3-3
idol_bow_damage_x|17-19;12-14;9-9;4-5
idol_orb_damage_l|11-13;9-9;6-6;3-3
idol_orb_damage_x|17-19;12-14;9-9;4-5
idol_aura_damage_l|11-13;9-9;6-6;3-3
idol_aura_damage_x|17-19;12-14;9-9;4-5
idol_bomb_damage_l|11-13;9-9;6-6;3-3
idol_bomb_damage_x|17-19;12-14;9-9;4-5
idol_corpse_damage_l|11-13;9-9;6-6;3-3
idol_corpse_damage_x|17-19;12-14;9-9;4-5
idol_minion_added_l|2-3;2-2;1-2;1-1
idol_minion_added_x|3-4;3-3;2-2;1-1
idol_golem_damage_l|11-13;9-9;6-6;3-3
idol_golem_damage_x|17-19;12-14;9-9;4-5
idol_dot_multi_l|8-9;7-7;4-4;2-3
idol_dot_multi_x|12-14;9-11;6-7;3-3
idol_elemental_pen_l|2-2;1-2;1-1;1-1
idol_elemental_pen_x|2-3;2-2;1-2;1-1
idol_physical_pen_l|2-2;1-2;1-1;1-1
idol_physical_pen_x|2-3;2-2;1-2;1-1
idol_energy_l|3-4;2-3;1-2;1-1
idol_energy_x|5-5;4-4;2-3;1-2
idol_totem_speed_l|3-4;2-3;1-2;1-1
idol_totem_speed_x|5-5;4-4;2-3;1-2
idol_minion_crit_l|9-9;6-7;4-5;2-2
idol_minion_crit_x|12-14;9-11;6-7;3-4
idol_minion_crit_chance_l|22-26;17-19;11-13;6-6
idol_minion_crit_chance_x|33-37;24-28;17-19;9-9
idol_minion_pen_l|2-2;1-2;1-1;1-1
idol_minion_pen_x|3-4;2-3;1-2;1-1
idol_crit_multi_chill_l|7-9;6-6;4-4;2-2
idol_crit_multi_chill_x|11-13;8-10;6-6;2-3
idol_crit_multi_shock_l|7-9;6-6;4-4;2-2
idol_crit_multi_shock_x|11-13;8-10;6-6;2-3
idol_crit_multi_burn_l|7-9;6-6;4-4;2-2
idol_crit_multi_burn_x|11-13;8-10;6-6;2-3
idol_crit_multi_sentence_l|7-9;6-6;4-4;2-2
idol_crit_multi_sentence_x|11-13;8-10;6-6;2-3
idol_crit_multi_far_l|12-14;9-10;6-6;3-3
idol_crit_multi_far_x|18-21;14-15;9-10;5-5
idol_engine_armour|0.14-0.14
idol_engine_block|73.93-73.93
idol_engine_block_fire|73.93-73.93
idol_engine_life|1.06-1.06
idol_engine_life_chaos|1.06-1.06
idol_engine_mana|1.59-1.59
idol_engine_shield|0.94-0.94
idol_engine_evasion|0.19-0.19
idol_engine_strength|6.47-6.47
idol_engine_dexterity|7.39-7.39
idol_engine_intelligence|6.47-6.47
idol_engine_fortify|207-207
idol_engine_golem|0.27-0.27
idol_engine_attack_speed|69-69
idol_engine_cast_speed|73.93-73.93
idol_grand_bomb_plus|1-1
idol_grand_ring_plus|1-1
idol_grand_zombie_plus|1-1
idol_grand_holy_elemental_plus|1-1
idol_grand_minion_pen|5-5;3-4;2-3
idol_grand_link_grave|1-1
idol_grand_link_host|19-19
idol_grand_link_debt|1-1
idol_grand_bleed|70-70;53-53;35-35
idol_grand_poison|89-89;67-67;44-44
idol_grand_fire|56-56;42-42;28-28
idol_grand_block|57-57;42-42;28-28
idol_grand_move|42-42;31-31;21-21
idol_grand_grudge|14-16;10-12;7-8
idol_grand_bell|7-8;5-6;3-4
idol_grand_corpse|5-5
idol_grand_debt|1-1
idol_grand_woe|20-24;15-17;10-12
idol_grand_orb|56-56;42-42;28-28
idol_grand_aura|7-8;5-6;3-4
idol_grand_holy|42-42;32-32;21-21
idol_grand_golem|56-56;42-42;28-28
idol_grand_mana|22-26;17-19;11-13
idol_grand_thrown|70-70;53-53;35-35
idol_grand_lightning|85-85;63-63;42-42
drune_dot_multi|10-12;7-8;5-6;4-5;3-4
drune_totem|12-14;9-11;6-7;5-5;4-4
drune_added_fire|5-6;3-4;1-2;1-1;1-1
drune_minion_life|5-5;4-4;3-4;2-3;2-2
life_on_kill132|0.7-0.7;0.6-0.6;0.5-0.5;0.4-0.4;0.3-0.3;0.2-0.2
mana_on_kill132|0.7-0.7;0.6-0.6;0.5-0.5;0.4-0.4;0.3-0.3;0.2-0.2
idol_life_kill132_l|0.3-0.3;0.2-0.3;0.2-0.2;0.1-0.1
idol_life_kill132_x|0.4-0.4;0.3-0.3;0.2-0.2;0.1-0.2
riven95_phys_dmg_inc|43-45
riven95_phys_dmg_inc_2h|107-113
riven95_attack_added_phys|133-141~221-234
riven95_phys_pen85_1h|7-7
riven95_phys_pen85_2h|17-17
riven95_phys_added_local_2h|52-54~86-90
riven95_attack_added_fire|133-141~221-234
riven95_fire_pen95_1h|7-7
riven95_fire_pen95_2h|17-17
riven95_fire_added_local_2h|52-54~86-90
riven95_attack_added_cold|133-141~221-234
riven95_cold_pen95_1h|7-7
riven95_cold_pen95_2h|17-17
riven95_cold_added_local_2h|52-54~86-90
riven95_attack_added_lightning|133-141~221-234
riven95_lightning_pen95_1h|7-7
riven95_lightning_pen95_2h|17-17
riven95_lightning_added_local_2h|52-54~86-90
riven95_attack_added_poison|133-141~221-234
riven95_poison_pen85_1h|5-5
riven95_poison_pen85_2h|12-12
riven95_poison_added_local|40-42~65-69
riven95_poison_added_local_2h|52-54~86-90
riven95_attack_inc|43-45
riven95_attack_inc_2h|107-113
riven95_minion_added_phys|40-42~66-70
riven95_minion_added_fire|40-42~66-70
riven95_minion_added_cold|40-42~66-70
riven95_minion_added_lightning|40-42~66-70
riven95_crit_global_2h|154-163
riven95_crit_multi_2h|60-63
riven95_attack_speed|8-9
riven95_attack_speed_2h|21-22
riven95_entropy_inc|86-90
riven95_entropy_inc_2h|213-226
riven95_dot_multi_2h|56-59
riven95_bleed_chance|32-33
riven95_ignite_chance|18-19
riven95_poison_chance|9-9
riven95_shock_chance|43-45
riven95_shock_effect|63-66
riven95_curse_effect|26-27
riven95_vow_effect98|24-25
riven95_energy_gain|13-13
riven95_energy_gain_2h|31-32
riven95_minion_speed|9-10
riven95_minion_speed_2h|24-25
riven95_minion_crit|34-36
riven95_minion_crit_2h|68-72
riven95_minion_crit_multi|8-8
riven95_minion_pen|5-6
riven95_minion_pen_2h|13-13
riven95_minion_crit_multi_2h|18-19
riven95_spell_mana_cold114|4.5-4.5
riven95_spell_mana_fire114|4.5-4.5
riven95_life|132-139
riven95_flat_armour|575-610
riven95_flat_evasion|407-433
riven95_es_global|173-183
riven95_defence_inc_armour|158-167
riven95_defence_inc_mixed|45-47
riven95_mana|26-27
riven95_taken_over_time|9-10
riven95_all_res|6-7
riven95_all_attr|44-46
riven95_mana_regen|71-75
riven95_life_leech|1.1-1.1
riven95_mana_leech|1.3-1.3
riven95_es_leech|2-2
riven95_recoup|6-7
riven95_es_recharge|9-10
riven95_life_pct_ng|6-6
riven95_shield_block|5-6
riven95_minion_life|10-10
riven95_move_speed|33-34
riven95_ring_move_speed|4-5
riven95_chill_effect|27-28
riven95_reservation|10-10
riven95_flask_effect|27-28`;
let DC_TR=null;
function dcTR(){ /* range key -> [{id,t}] ; riven affixes are tier 0 */
  if(DC_TR)return DC_TR;DC_TR={};TR_BY_ID={};
  TIERR_SRC.split("\n").forEach(l=>{const i=l.indexOf("|");if(i<0)return;const id=l.slice(0,i),riv=/^riven/.test(id);
    TR_BY_ID[id]=l.slice(i+1).split(";");
    TR_BY_ID[id].forEach((k,j)=>{(DC_TR[k]=DC_TR[k]||[]).push({id,t:riv?0:j+1});});});
  return DC_TR;
}
let TR_BY_ID={};
const dcRngKey=str=>{const m=String(str).match(/\[\s*(\d+)\s*(?:-\s*(\d+))?\s*(?:to\s*(\d+)\s*-\s*(\d+))?/i);if(!m)return null;
  return m[1]+"-"+(m[2]||m[1])+(m[3]?"~"+m[3]+"-"+m[4]:"");};
/* Tier check. ids: affix ids the line can belong to (null = unknown line). Returns {tier,unsure,src}. */
function dcResolveTier(ocrTier,key,ids){
  if(!key)return{tier:ocrTier,unsure:false,src:"text"};
  const all=dcTR()[key]||[],pref=ids?all.filter(h=>ids.includes(h.id)):all,hits=pref.length?pref:all,ts=[...new Set(hits.map(h=>h.t))]; /* idol and riven ids are not in the line list, so fall back to every affix with this range */
  if(ts.length===1){
    if(ocrTier!==null&&ocrTier!==ts[0]&&ids){ /* the digit and the range disagree: if the digit's own range also half-fits, we cannot tell which one is misread */
      const half=(a,b)=>{const x=a.split(/[-~]/),y=b.split(/[-~]/);return x.length===y.length&&x.length>=2&&x.some((v,i)=>v===y[i]);};
      for(const id of ids){const r=(TR_BY_ID[id]||[])[ocrTier===0?0:ocrTier-1];if(r&&half(r,key))return{tier:null,unsure:true,src:"conflict",guess:ocrTier};}
    }
    return{tier:ts[0],unsure:false,src:ocrTier===ts[0]||ocrTier===null?"range":"range-fix",was:ocrTier};}
  if(ts.length>1){return ocrTier!==null&&ts.includes(ocrTier)?{tier:ocrTier,unsure:false,src:"text+range"}:{tier:null,unsure:true,src:"ambiguous",guess:ocrTier};}
  /* the range is not in the table: a digit may be misread. Accept the OCR tier only if its range is one digit away. */
  if(ocrTier!==null&&ids){
    const near=(a,b)=>{const x=a.split(/[-~]/),y=b.split(/[-~]/);if(x.length!==y.length)return false;let d=0;for(let i=0;i<x.length;i++){if(x[i]!==y[i]){if(Math.abs(+x[i]-+y[i])>1)return false;d++;}}return d<=1;};
    for(const id of ids){const r=(TR_BY_ID[id]||[])[ocrTier===0?0:ocrTier-1];if(r&&near(r,key))return{tier:ocrTier,unsure:false,src:"text+near"};}
    /* half the range still matches this tier's range (one number misread): the tier digit is corroborated */
    const half=(a,b)=>{const x=a.split(/[-~]/),y=b.split(/[-~]/);return x.length===y.length&&x.length>=2&&x.filter((v,i)=>v===y[i]).length>=Math.ceil(x.length/2)&&x.some((v,i)=>v===y[i]);};
    for(const id of ids){const r=(TR_BY_ID[id]||[])[ocrTier===0?0:ocrTier-1];if(r&&half(r,key))return{tier:ocrTier,unsure:false,src:"text+half"};}
  }
  return{tier:null,unsure:true,src:"no-match",guess:ocrTier};
}
/* fuzzy line match: numbers become #, then a similarity score against every line template */
const dcFzN=t=>t.toLowerCase().replace(/\s*[\u00b7\u2022]\s*(adds|multiplies)\b.*$/,"").replace(/\s+-\s*adds\b.*$/,"").replace(/[+\-]?\d[\d.,]*(?:\s*-\s*\d[\d.,]*)?/g,"#").replace(/[^a-z#%\s]/g," ").replace(/\s+/g," ").trim();
const dcLev=(a,b)=>{const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];};
const DC_FZ_MIN=.86,DC_FZ_GAP=.04;
let DC_FZL=null;const DC_FZC={};
const dcTri=t=>{const o=new Set();for(let i=0;i<t.length-2;i++)o.add(t.slice(i,i+3));return o;};
function dcFuzzy(text){
  const a=dcFzN(text);if((a.match(/[a-z]/g)||[]).length<10)return"";
  if(a in DC_FZC)return DC_FZC[a];
  if(!DC_FZL)DC_FZL=Object.keys(LINE_IDS).map(l=>{const n=dcFzN(l.replace(/\(local\)/i,"").replace(/\b[XY]\b/g,"#"));return{label:l,n,tri:dcTri(n)};});
  const ta=dcTri(a),sc=[];
  for(const x of DC_FZL){ /* cheap trigram filter first, edit distance only for plausible templates */
    let hit=0;for(const g of x.tri)if(ta.has(g))hit++;if(!x.tri.size||hit/x.tri.size<.5)continue;
    let best=0;for(let L=Math.max(3,x.n.length-3);L<=x.n.length+3;L++){const pre=a.slice(0,L),v=1-dcLev(pre,x.n)/Math.max(pre.length,x.n.length);if(v>best)best=v;}
    sc.push([best,x.label]);}
  sc.sort((u,v)=>v[0]-u[0]);
  return DC_FZC[a]=sc.length&&sc[0][0]>=DC_FZ_MIN&&sc[0][0]-(sc[1]?sc[1][0]:0)>=DC_FZ_GAP?sc[0][1]:"";
}
/* Word boxes -> text lines. Right-aligned "T3 [7-8]" markers are split from the text by position and joined with a TAB. */
function dcFromWords(words,W){
  const ws=(words||[]).filter(w=>w&&String(w.t).trim()).map(w=>({t:String(w.t).trim(),x0:w.x0,y0:w.y0,x1:w.x1,y1:w.y1}));
  if(!ws.length)return"";
  W=W||Math.max(...ws.map(w=>w.x1));
  const hs=ws.map(w=>w.y1-w.y0).sort((a,b)=>a-b),mh=hs[hs.length>>1]||10;
  ws.sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1));
  const rows=[];
  for(const w of ws){const yc=(w.y0+w.y1)/2,r=rows[rows.length-1];if(r&&Math.abs(yc-r.yc)<mh*.5){r.w.push(w);r.yc=(r.yc*(r.w.length-1)+yc)/r.w.length;}else rows.push({yc,w:[w]});}
  return rows.map(r=>{
    const a=r.w.sort((p,q)=>p.x0-q.x0);let k=a.findIndex(w=>/^\[\s*\d/.test(w.t)&&w.x0>=W*.3);
    if(k>0&&/^[_\u2014\u2013-]*(?:[Tt])?[0-9OoIl|]{1,2}$/.test(a[k-1].t)&&a[k-1].x0>=W*.3)k--;
    const left=(k<0?a:a.slice(0,k)).map(w=>w.t).join(" "),tail=k<0?[]:a.slice(k).map(w=>w.t).filter(t=>/[A-Za-z0-9]/.test(t));
    return tail.length?left+"\t"+tail.join(" "):left;
  }).join("\n");
}
function dcTextOf(data){ /* tesseract.js result -> text with a column split when word boxes exist */
  try{
    let ws=data.words;
    if(!ws&&data.blocks)ws=data.blocks.flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)));
    if(ws&&ws.length){const m=ws.map(w=>({t:w.text,x0:w.bbox.x0,y0:w.bbox.y0,x1:w.bbox.x1,y1:w.bbox.y1}));const t=dcFromWords(m);if(t.trim())return t;}
  }catch(e){}
  return data.text||"";
}
function dcLineRes(){
  if(DC_LR)return DC_LR;
  DC_LR=Object.keys(LINE_IDS).map(label=>{
    const src=label.replace(/\(local\)/i,"").trim().replace(/[.*+?^${}()|[\]\\]/g,m=>m==="|"||m==="("||m===")"?m:"\\"+m);
    let p=src.replace(/\b[XY]\b/g,"#").replace(/#\|plural\\?\(one=([^,]+),other=([^)]+)\\?\)/g,"(?:$1|$2)").replace(/#/g,"[+\\-]?[\\d.,]+").replace(/\s+/g,"\\s*");
    try{return{label,re:new RegExp("^\\W{0,3}"+p,"i"),len:label.length};}catch(e){return null;}
  }).filter(Boolean).sort((a,b)=>b.len-a.len);
  return DC_LR;
}
const dcLblOf=a=>LINEN[a.id]||LINEN[idolLineId(a.id)]||"";
const dcAff=label=>AFF.find(a=>dcLblOf(a)===label);
/* Screenshot reader in other game languages: the text is translated back to English (affix lines, base and unique names, tooltip words) and then read by the English parser below. */
const DC_OCR={bg:"bul",cs:"ces",da:"dan",de:"deu",el:"ell","es-ES":"spa","es-419":"spa",fi:"fin",fr:"fra",hu:"hun",id:"ind",it:"ita",ja:"jpn",ko:"kor",ms:"msa",nb:"nor",nl:"nld",pl:"pol","pt-BR":"por","pt-PT":"por",ro:"ron",ru:"rus",sv:"swe",th:"tha",tr:"tur",uk:"ukr",vi:"vie","zh-Hans":"chi_sim","zh-Hant":"chi_tra"};
const dcOcrLang=()=>DC_OCR[LANG]?DC_OCR[LANG]+"+eng":"eng";
const dcEsc=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const dcCjk=s=>/[぀-ヿ㐀-鿿가-힯฀-๿]/.test(s);
function dcRev(){
  if(DC_REV)return DC_REV;
  const R={lines:[],names:[],terms:[],tier:null};
  Object.keys(LX.raw).forEach(en=>{
    const loc=LX.raw[en];if(!loc||loc===en)return;
    const parts=String(loc).split("#");if(parts.length>4)return;
    const src=parts.map(p=>dcEsc(p).replace(/\s+/g,"\\s*")).join("([+\\-]?[\\d.,]+)");
    let re;try{re=new RegExp("^(\\W{0,3})"+src,"i");}catch(e){return;}
    R.lines.push({re,en:en.replace(/#\|plural\(one=[^,]*,other=([^)]*)\)/g,"#$1"),len:String(loc).length});
  });
  R.lines.sort((a,b)=>b.len-a.len);
  const add=(arr,loc,en)=>{loc=String(loc||"");if(!loc||(loc.length<2&&!dcCjk(loc)))return;if(loc.toLowerCase()===String(en).toLowerCase())return;arr.push({loc,en,len:loc.length});};
  Object.keys(LX.bases).forEach(id=>add(R.names,LX.bases[id],BASEN[id]));
  Object.keys(LX.reds).forEach(id=>add(R.names,LX.reds[id],REDN[id]));
  Object.keys(LX.ui2).forEach(k=>{if(k==="tier")R.tier=LX.ui2[k];else add(R.terms,LX.ui2[k],k);});
  [R.names,R.terms].forEach(a=>a.sort((x,y)=>y.len-x.len));
  const wr=loc=>{const e=dcEsc(loc);return dcCjk(loc)?new RegExp(e,"giu"):new RegExp("(?<![\\p{L}\\d])"+e+"(?![\\p{L}])","giu");};
  [R.names,R.terms].forEach(a=>a.forEach(x=>{try{x.re=wr(x.loc);}catch(e){}}));
  return setDcRev(R);
}
function dcLocalize(text){
  if(LANG==="en"||!LX.raw)return text;
  const R=dcRev();let t=String(text||"");
  if(R.tier&&R.tier!=="T")try{t=t.replace(new RegExp("(^|[^\\p{L}\\d])"+dcEsc(R.tier)+"(?=\\s?[0-9OoIl|]\\s*\\[)","gmu"),"$1T");}catch(e){}
  t=t.split(/\r?\n/).map(ln=>{
    for(const x of R.lines){const m=ln.match(x.re);if(!m)continue;const nums=m.slice(2);let k=0;
      const eng=x.en.replace(/#/g,()=>nums.length?nums[Math.min(k++,nums.length-1)]:"0");
      return m[1]+eng+ln.slice(m[0].length);}
    return ln;
  }).join("\n");
  R.names.forEach(x=>{if(x.re)t=t.replace(x.re,x.en);});
  R.terms.forEach(x=>{if(x.re)t=t.replace(x.re,x.en);});
  return t;
}
function dcParse(text){
  text=dcLocalize(text);
  const raw=String(text||""),lines=raw.split(/\r?\n/).map(s=>s.replace(/\s*\u2502\s*/g,"\t").replace(/[^\S\t]+/g," ").replace(/ ?\t ?/g,"\t").trim()).filter(Boolean),all=dcNorm(raw);
  const d={rar:null,kind:null,sub:"",def:null,rune:false,rtier:null,gem:false,core:false,truesworn:false,unsworn:null,ilvl:null,req:null,sock:null,grade:null,mods:[],baseId:"",baseName:"",redId:"",redName:"",ruleNo:null,ruleName:"",alt:false,nameHit:[],seen:[]};
  let m;
  for(const ln of lines){ /* rarity + type line, e.g. "Magic Idol 2x1" */
    m=ln.match(/^(normal|magic|rare|unique|red)\b\s+(.+)$/i);
    if(m&&!/^requires/i.test(ln)){d.rar=DC_RAR[m[1].toLowerCase()];break;}
  }
  if(!d.rar){m=raw.match(/\b(Normal|Magic|Rare|Unique|Red)(?=[A-Z\s]|$)/);if(m)d.rar=DC_RAR[m[1].toLowerCase()];}
  if(/\bidols?\b/i.test(raw)&&(/\b\d\s*x\s*\d\b/i.test(raw)||d.rar))d.kind="idol";
  if(/\bdwarven rune\b/i.test(raw)){d.dwarven=true;}
  else if(!/item\s*level/i.test(raw)&&(/\brune\s+\d+\s*of\s*\d+/i.test(raw)||lines.some(l=>/\brune\s*$/i.test(l)&&l.split(/\s+/).length<=3))){d.rune=true;m=raw.match(/\btier\s*([1-6])\b/i)||raw.match(/\bT\s*([1-6])\b/);if(m)d.rtier=+m[1];}
  if(!d.kind&&!d.rune&&/\b(?:skill|support)\s+gem\b|\bgem\b/i.test(raw)&&!/item level/i.test(raw))d.gem=true;
  d.core=/core[- ]?touched/i.test(raw);d.truesworn=/truesworn/i.test(raw);
  if(/\bunsworn\b/i.test(raw))d.unsworn=!/not unsworn/i.test(raw);
  m=raw.match(/[Il1\[|]tem\s*Lev[eo]l\s*[:\-!]?\s*(\d{1,3})/i);if(m)d.ilvl=+m[1];
  m=raw.match(/requires?\s*(?:hero\s*)?level\s*[:\-]?\s*(\d{1,3})/i);if(m)d.req=+m[1];
  m=raw.match(/^\W*sockets?\s*:\s*(.+)$/im);if(m){const t=m[1].split(/[\u00b7\-:|,]+/).map(x=>x.trim()).filter(x=>/[a-z]/i.test(x));if(t.length&&t.length<=6)d.sock=t.length;}else{m=raw.match(/(\d)\s*sockets?\b/i);if(m)d.sock=+m[1];}
  m=raw.match(/grade\s*[:\-]?\s*(\d{2,3})/i);if(m)d.grade=+m[1];
  d.alt=/\balt\s*:/i.test(raw);d.jewel=!/item\s*level/i.test(raw)&&(/^\W*Jewel\s*[\u00b7\-]\s*\S/im.test(raw)||/\bCut\s+[A-Za-z]+\s+Jewel\b/i.test(raw)||/\bFaceted\b.*\bJewel\b/i.test(raw));d.runeBase=d.rar==="N"&&/oathword\s+base/i.test(raw);
  m=raw.match(/(?:loot\s*filter\s*)?\brule\s*(?:#|no\.?|number)?\s*(\d{1,3})\b\s*(?::\s*([^\n]+))?/i);
  if(m){d.ruleNo=+m[1];d.ruleName=(m[2]||"").trim();}
  /* base / unique names: longest name that appears in the text (includes Ashen, Core-Touched and Gnome-made bases) */
  let best=null;Object.values(BASE_BY_ID).forEach(b=>{if(b.kind==="rune")return;const n=dcNorm(b.name);if(n.length>=4&&all.includes(n)&&(!best||n.length>dcNorm(best.name).length))best=b;});
  if(best){d.baseId=best.id;d.baseName=best.name;d.def=defOf(best.tags);if(best.variant==="ct")d.core=true;if(!d.kind||d.kind!=="idol"){d.kind=best.kind;d.sub=best.sub||"";}}
  let ub=null;UNIQUES.forEach(u=>{const n=dcNorm(u.name);if(n.length>=4&&all.includes(n)&&(!ub||n.length>dcNorm(ub.name).length))ub=u;});
  if(ub&&(!d.rar||d.rar==="U")){d.redName=ub.name;d.redId=ub.id||(DATA.reds.find(x=>x[1]===ub.name)||[])[0]||"";d.rar="U";if(!d.baseId){d.baseId=ub.base.id;d.baseName=ub.base.name;d.def=defOf(ub.base.tags);if(ub.base.variant==="ct")d.core=true;}if(!d.kind){d.kind=ub.base.kind;d.sub=ub.base.sub||"";}}
  if(!d.kind&&!d.rune&&!d.gem)for(const k of DC_KW)if(k[0].test(raw)){d.kind=k[1];d.sub=k[2];break;}
  /* lines and tiers. The game puts "T3 [7-8]" right of the affix text or on the next line (uniques: only "[160-190]").
     Long affixes wrap onto a second line. Lines before the first marker (and diamond lines) are implicits. */
  const LR=dcLineRes(),nz=t=>t.replace(/\b(Physical|Fire|Cold|Lightning|Poison|Chaos|Elemental)\s+Damage\s+to\s+(Spells|Attacks)\b/gi,(m,e,k)=>e+(/^s/i.test(k)?" Spell":" Attack")+" Damage"),
    fnd=t=>{t=nz(t);for(const v of [t,t.replace(/^\W{0,3}Damage\s+(?=Penetrates)/i,"")])for(const x of LR)if(x.re.test(v))return x.label;return dcFuzzy(t);};
  const TIERC=s=>{const m=s.match(/^\W{0,2}(?:T|t)?\s?([0-9OoIl|])(?=\s|\[|$)/);if(!m)return null;const v=/[OoQ]/.test(m[1])?0:/[Il|]/.test(m[1])?1:+m[1];return v<=9?v:null;};
  const TIER=s=>{const m=s.match(/(?:^|[^A-Za-z0-9])(?:T|[1Il|])\s?([0-9OoQIl|])\s*\[\s*\d/);if(!m)return null;const v=/[OoQ]/.test(m[1])?0:/[Il|]/.test(m[1])?1:+m[1];return v<=9?v:null;};
  const ents=[];let last=null,prevText=false,pend="";
  for(let ln of lines){
    if(/^if equipped\b/i.test(ln))break;
    let bul=false;const ln2=ln.replace(/^[*\u2022\u00b7\u00a2\u2666\u25c6\u2756]\s*/,"");if(ln2!==ln){bul=true;ln=ln2;}
    let text,mkStr="",hasMk;
    if(ln.includes("\t")){const ti=ln.indexOf("\t");text=ln.slice(0,ti).trim();mkStr=ln.slice(ti+1);hasMk=/\d/.test(mkStr);}
    else{const bi=ln.search(/\[\s*\d/);hasMk=bi>=0;if(hasMk)mkStr=ln.slice(Math.max(0,bi-6));
      text=(hasMk?ln.slice(0,bi).replace(/(?:^|[\s_\u2014\u2013-])(?:T|[1Il|])\s?[0-9OoQIl|]\s*$/,""):ln).trim();}
    const tier=hasMk?TIER(mkStr)??TIERC(mkStr):null,rng=hasMk?dcRngKey(mkStr):null,riven=hasMk&&/riven/i.test(mkStr);
    if(hasMk&&!/[A-Za-z]{3}/.test(text)){ /* marker-only line belongs to the entry above */
      if(last&&!last.mk){last.mk=true;last.tier=tier;last.rng=rng;last.riven=riven;}
      prevText=false;continue;
    }
    const lab=fnd(text);
    if(lab){last={label:lab,text,tier,rng,riven,mk:hasMk,bul};ents.push(last);prevText=true;pend="";continue;}
    if(last&&prevText){ /* wrapped second line: join only if it gives a better label */
      const j=fnd(last.text+" "+text);
      if(j&&j!==last.label){last.label=j;last.text+=" "+text;if(hasMk&&!last.mk){last.mk=true;last.tier=tier;last.rng=rng;last.riven=riven;}pend="";continue;}
    }
    if(pend){const j=fnd(pend+" "+text);if(j){last={label:j,text:pend+" "+text,tier,rng,riven,mk:hasMk,bul};ents.push(last);prevText=true;pend="";continue;}}
    if(hasMk){last={label:"",text,tier,rng,riven,mk:true,bul};ents.push(last);prevText=true;pend="";continue;}
    pend=/[A-Za-z]{3}/.test(text)?text:"";prevText=false;
  }
  const first=ents.findIndex(e=>e.mk);
  d.implicit=ents.filter((e,i)=>e.bul||(first>0&&i<first)).map(e=>e.label);
  ents.forEach((e,i)=>{if(e.bul||(first>0&&i<first))return;
    const ids=e.label?(LINE_IDS[e.label]||null):null,
      r=d.rar==="U"||d.kind==="idol"?{tier:e.tier,unsure:false,src:"text"}  /* uniques have no tiers; idol ranges in the tooltip are scaled and do not match the table */
       :e.riven?{tier:0,unsure:false,src:"riven"}:dcResolveTier(e.tier,e.rng,ids);
    d.mods.push({label:e.label,tier:r.tier,unsure:!!r.unsure,src:r.src,rng:e.rng||null,fixed:r.src==="range-fix"});});
  d.riven=d.mods.some(x=>x.tier===0);
  d.mods.forEach(x=>{const a=x.label?dcAff(x.label):null;x.tiers=a?a.n:0;x.pre=a?(a.type==="P"?1:2):null;x.lines=a?(LINEMAP[a.group]||[]):[];});
  for(let i=0;i<F.rules.length;i++){const n=(F.rules[i].name||"").trim();if(n.length>=3&&all.includes(dcNorm(n)))d.nameHit.push(i);}
  return d;
}
/* three-way check of one rule: yes / no / maybe (a needed detail is not visible in the screenshot) */
function dcRule(r,d){
  const why=[],soft=[],miss=[];let no=false;
  const fail=cat=>{no=true;if(cat&&!miss.includes(cat))miss.push(cat);}; /* miss: what does not fit, words like ruleMisses(), screenshots know a few more */
  const need=(c,msg,cat)=>{if(c===null)why.push(msg);else if(!c)fail(cat);};
  const rt=+mval(r,"rt")||0;
  if(d.rune){need(rt?(d.rtier===null?null:d.rtier<=rt):false,"Rune tier not visible","rune tier");return dcOut(no,why,soft,miss);}
  if(rt){return{s:"no",why:[],soft:[],miss:["rune tier"]};}
  if(d.gem){return{s:r.type===17&&r.rarity===0&&r.level===0&&!r.line&&!r.quality&&!r.count&&!r.m.length?"yes":"no",why:[],soft:[],miss:["item type"]};}
  need(d.rar===null?null:!!(RAR[r.rarity]&&RAR[r.rarity].includes(d.rar)),"Rarity not detected","rarity");
  const t=r.type,kinds={5:"helm",6:"chest",7:"gloves",8:"boots",10:"ring",11:"amulet",12:"belt",14:"idol"};
  if(t===0)need(d.kind==="idol"?false:true,"","item type");
  else if(t===13)need(d.core,"Core-touched not detected","item type");
  else if(t===15)need(d.sock===null?null:d.sock>=4,"Sockets not visible","sockets");
  else if(t===16)need(d.grade===null?(d.truesworn?true:null):d.grade>=90,"Grade not visible (Truesworn = grade 90+)","grade");
  else if(t===17)need(false,"","item type");
  else if(t===4)need(d.runeBase?true:(d.rar&&d.kind?false:null),"Rune base not detectable","item type");
  else if(d.kind===null)why.push("Item type not detected");
  else need(typeMatch(t,{kind:d.kind,sub:d.sub,runebase:!!d.runeBase,core:d.core,sockets4Plus:d.sock>=4,truesworn:d.truesworn}),"","item type");
  const lv=LEVEL[r.level]||LEVEL[0];
  if(r.level)need(d.ilvl===null?null:(d.ilvl>=lv[0]&&d.ilvl<=lv[1]),"Item Level not visible","item level");
  const labelled=d.mods.filter(x=>x.label),unl=d.mods.filter(x=>!x.label).length;
  if(r.line||r.quality||r.count){
    if(!d.mods.length)why.push("No affixes read from the screenshot");
    else{
      const n=d.mods.filter(x=>(!r.line||x.lines.includes(r.line))&&(!r.quality||(x.tier!==null&&x.tiers&&rollOk(r.quality,{tier:x.tier,tiers:x.tiers})))).length;
      if(n<r.count+1){if(unl||d.mods.some(x=>x.tier===null&&r.quality))why.push("Some affixes were not recognised");else fail("affixes");}
    }
  }
  const dd=+mval(r,"d")||0;
  if(dd){
    const def=d.def!==undefined&&d.def!==null?d.def:(d.baseId&&BASE_BY_ID[d.baseId]?defOf(BASE_BY_ID[d.baseId].tags):null);
    if(def!==null)need(def===dd,"","defence type");
    else need(d.kind&&!BASES.some(b=>b.kind===d.kind&&defOf(b.tags)===dd)?false:null,"Defence type not detected","defence type");
  }
  const tt=+mval(r,"t")||0,nn=+mval(r,"n")||0,kk=(tt||nn)?+mval(r,"k")||0:0,as=mlist(r,"a");
  const tierOk=x=>!tt||(x.tier!==null&&(tt===6?x.tier===0:x.tier<=tt)),tierSure=x=>!tt||x.tier===null||tierOk(x);
  const kOk=x=>!kk||x.pre===kk,kSure=x=>!kk||x.pre===null||x.pre===undefined||x.pre===kk;
  /* t and n belong to the named lines when the rule has some (same reading as moreMatch in rule-match.js); only without named lines they run over every line */
  if(!as.length&&(tt||nn)){
    if(!d.mods.length)why.push("No affixes/tiers read from the screenshot");
    else{
      const c=d.mods.filter(x=>tierOk(x)&&kOk(x)).length;
      if(c<Math.max(1,nn)){
        const cMaybe=d.mods.filter(x=>tierSure(x)&&kSure(x)).length;
        if(cMaybe>=Math.max(1,nn))why.push(tt&&d.mods.some(x=>x.tier===null)?"Some tiers not readable":"Some affixes were not recognised");
        else fail("affixes");
      }
    }
  }
  const s=+mval(r,"s")||0;if(s)need(d.sock===null?null:d.sock>=s,"Sockets not visible","sockets");
  const g=+mval(r,"g")||0,gx=+mval(r,"gx")||0;
  if(g)need(d.grade===null?null:d.grade>=g,"Grade not visible","grade");if(gx)need(d.grade===null?null:d.grade<gx,"Grade not visible","grade");
  const rd=+mval(r,"r")||0;if(rd===1)need(d.rar===null?null:d.rar==="U","","reds");if(rd===2)need(d.rar&&d.rar!=="U"?false:null,"Chase red cannot be told from the screenshot","reds");
  const u=+mval(r,"u")||0;if(u===1)need(d.unsworn===null?null:!d.unsworn,"Unsworn state not visible","unsworn");if(u===2)need(d.unsworn===null?null:d.unsworn,"Unsworn state not visible","unsworn");
  const[il,ih]=mrng(r,"i");if(il||ih)need(d.ilvl===null?null:!((il&&d.ilvl<il)||(ih&&d.ilvl>ih)),"Item Level not visible","item level");
  const[ql,qh]=mrng(r,"q");if(ql||qh)need(d.req===null?null:!((ql&&d.req<ql)||(qh&&d.req>qh)),"Required Level not visible","required level");
  const bs=mlist(r,"b"),nb=mval(r,"nb")==="1";if(bs.length)need(d.baseId?(nb?!bs.includes(d.baseId):bs.includes(d.baseId)):null,"Base not recognised","bases");
  const rs=mlist(r,"rn"),nr=mval(r,"nr")==="1";if(rs.length)need(d.rar&&d.rar!=="U"?nr:(d.redId?(nr?!rs.includes(d.redId):rs.includes(d.redId)):null),"Red not recognised","named reds");
  if(as.length){
    const an=+mval(r,"an")||0,all=mval(r,"all")==="1";
    const hit=id=>labelled.some(x=>x.label===LINEN[id]&&tierOk(x)&&kOk(x)),maybeHit=id=>labelled.some(x=>x.label===LINEN[id]&&tierSure(x)&&kSure(x));
    const done=n=>all?n===as.length:n>=Math.max(1,an,nn);
    if(!done(as.filter(hit).length)){
      if(unl||!labelled.length)why.push("Some affixes were not recognised");
      else if((tt||kk)&&done(as.filter(maybeHit).length))why.push(tt&&labelled.some(x=>x.tier===null)?"Some tiers not readable":"Some affixes were not recognised");
      else fail("named affixes");
    }
  }
  const nas=mlist(r,"na");
  if(nas.length){
    if(nas.some(id=>labelled.some(x=>x.label===LINEN[id])))fail("excluded affixes");
    else if(unl)why.push("Some affixes were not recognised");
    else if(!d.mods.length&&d.rar!=="N")why.push("No affixes read from the screenshot");
  }
  return dcOut(no,why,soft,miss);
}
const dcOut=(no,why,soft,miss=[])=>({s:no?"no":(why.filter(Boolean).length?"maybe":"yes"),why:[...new Set(why.filter(Boolean))],soft,miss});
function dcCheck(d){
  const res={d,win:null,maybe:[],stated:null,notes:[],none:false,near:[],offAbove:[]};
  if(d.rune||d.dwarven||d.jewel){res.notes.push((d.jewel?"Jewels":"Runes")+" are not checked here. Only gear, idols and rune bases (Normal items with an Oathword line) are.");return res;}
  const near=[];
  F.rules.forEach((r,i)=>{if(res.win)return;const c=dcRule(r,d);
    if(!r.on){if(c.s==="yes")res.offAbove.push(i);return;}
    if(c.s==="yes"){res.win={i,c};}else if(c.s==="maybe")res.maybe.push({i,c});else near.push({i,misses:c.miss.length?c.miss:["other conditions"]});});
  if(!res.win&&!res.maybe.length)res.near=near.sort((a,b)=>a.misses.length-b.misses.length||a.i-b.i).slice(0,5);
  const guard=i=>(F.rules[i].action===0||F.rules[i].action===4||F.rules[i].action===5)&&d.rar==="U";
  if(res.win){res.win.guard=guard(res.win.i);}
  if(d.ruleNo!==null){
    const i=d.ruleNo-1;
    if(i>=0&&i<F.rules.length){const c=dcRule(F.rules[i],d);res.stated={i,c,name:d.ruleName,agree:res.win?res.win.i===i:null};}
    else res.notes.push("The tooltip names rule "+d.ruleNo+", but your filter has only "+F.rules.length+" rules. Paste the filter you used in the game.");
  }else if(d.nameHit.length){const i=d.nameHit[0];res.stated={i,c:dcRule(F.rules[i],d),byName:true};}
  if(!res.win&&!res.maybe.length&&!res.stated)res.none=true;
  const uns=d.mods.map((x,i)=>x.unsure?i+1:0).filter(Boolean);
  uns.forEach(n=>res.notes.push("The tier of affix "+n+" does not fit the affix table (a digit may be misread), so it is treated as unknown. Fix the text and check again."));
  if(d.mods.some(x=>x.fixed))res.notes.push("A tier was corrected from its value range in brackets.");
  if(d.alt)res.notes.push("The tooltip is not expanded (Alt: compare, rules). Hold Alt in the game and scan again to see the rule details.");
  if(d.rar&&d.rar==="U")res.notes.push("Uniques and Reds are never hidden.");
  return res;
}
const DC_DET=d=>{
  const p=[];
  p.push(d.rar?{N:"Normal",M:"Magic",R:"Rare",U:"Unique / Red"}[d.rar]:"Rarity: unknown");
  p.push(d.jewel?"Jewel":d.rune?"Rune"+(d.rtier?" T"+d.rtier:""):d.gem?"Gem":d.kind==="idol"?"Idol":d.kind?(d.baseName||d.kind):"Type: unknown");
  p.push("Item level: "+(d.ilvl!==null?d.ilvl:"?"));
  if(d.req!==null)p.push("Requires level: "+d.req);
  if(d.sock!==null)p.push(d.sock+" sockets");
  if(d.grade!==null)p.push("Grade: "+d.grade);
  if(d.core)p.push("Core-touched");if(d.truesworn)p.push("Truesworn");
  const tiers=d.mods.map(x=>x.tier!==null?"T"+x.tier:"T?");
  p.push(d.mods.length?"Affixes: "+d.mods.length+" ("+tiers.join(", ")+")":"No affixes read");
  return p;
};
/* OCR library URL: CDN.tesseract in config.js, loaded on first use */
const dcLoad=()=>window.Tesseract?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src=CDN.tesseract;s.async=true;s.onload=ok;s.onerror=()=>no(new Error("load"));document.head.appendChild(s);});
function dcPrep(file){ /* bigger, grayscale, dark background inverted: helps the OCR with light text on dark tooltips */
  return new Promise(res0=>{
    let done=false;const res=v=>{if(!done){done=true;res0(v);}};setTimeout(()=>res(file),5000); /* never hang if the image cannot be decoded */
    try{const img=new Image(),url=URL.createObjectURL(file);
      img.onload=()=>{try{const sc=Math.min(3,Math.max(1,1600/Math.max(img.width,1))),c=document.createElement("canvas");c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);
        const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(img,0,0,c.width,c.height);const im=x.getImageData(0,0,c.width,c.height),p=im.data;let sum=0;
        for(let i=0;i<p.length;i+=4){const g=.299*p[i]+.587*p[i+1]+.114*p[i+2];p[i]=p[i+1]=p[i+2]=g;sum+=g;}
        const inv=sum/(p.length/4)<128;if(inv)for(let i=0;i<p.length;i+=4){p[i]=p[i+1]=p[i+2]=255-p[i];}
        x.putImageData(im,0,0);URL.revokeObjectURL(url);c.toBlob(b=>res(b||file),"image/png");}catch(e){URL.revokeObjectURL(url);res(file);}};
      img.onerror=()=>{URL.revokeObjectURL(url);res(file);};img.src=url;}catch(e){res(file);}
  });
}

export {DC,DC_RAR,DC_KW,dcNorm,DC_LR,TIERR_SRC,DC_TR,dcTR,TR_BY_ID,dcRngKey,dcResolveTier,dcFzN,dcLev,DC_FZ_MIN,DC_FZ_GAP,DC_FZL,DC_FZC,dcTri,dcFuzzy,dcFromWords,dcTextOf,dcLineRes,dcLblOf,dcAff,DC_OCR,dcOcrLang,dcEsc,dcCjk,dcRev,dcLocalize,dcParse,dcRule,dcOut,dcCheck,DC_DET,dcLoad,dcPrep};
