import {
  BASE_LEVEL1_BUDGET,
  EQUIP_QUALITIES,
  HARD_CAPS,
  ROLE_WEIGHTS,
  TIER_MULTIPLIERS,
} from '../data/constants';
import { getAccessory } from '../data/accessories';
import { EQUIP_BASE_STATS, getEquipmentSet, getMythicSub } from '../data/equipment';
import { getHeroDef } from '../data/heroes';
import type {
  ComputedStats,
  EquipmentInstance,
  EquipSlot,
  HeroDefinition,
  OwnedHero,
} from '../types/game';

/** Level Growth Curve from GDD §2.4 */
export function levelGrowthFactor(level: number): number {
  const lv = Math.max(1, level);
  return 1 + 0.12 * (lv - 1) + 0.008 * Math.pow(lv - 1, 1.8);
}

/** Equipment Star Upgrade Multiplier from GDD §4.1 */
export function equipStarMultiplier(star: number): number {
  const s = Math.max(0, Math.min(10, star));
  const milestone = s >= 10 ? 0.35 : s >= 5 ? 0.15 : 0;
  return 1 + 0.08 * s + milestone;
}

/** Hero Star Upgrade Multiplier (0..10★) */
export function heroStarMultiplier(star: number): number {
  const s = Math.max(0, Math.min(10, star));
  return 1 + s * 0.08 + (s >= 5 ? 0.12 : 0) + (s >= 10 ? 0.2 : 0);
}

export function computeEquipmentStats(eq: EquipmentInstance): {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  effectRes: number;
  substatPct: number;
} {
  const base = EQUIP_BASE_STATS[eq.slot];
  const qMult = EQUIP_QUALITIES[eq.quality].mult;
  const sMult = equipStarMultiplier(eq.star);
  const mult = qMult * sMult;
  return {
    hp: Math.round(base.hp * mult),
    atk: Math.round(base.atk * mult),
    def: Math.round(base.def * mult),
    spd: Math.round(base.spd * (1 + (qMult - 1) * 0.38) * (1 + eq.star * 0.05)),
    effectRes: Number((base.effectRes * (1 + (qMult - 1) * 0.35) * (1 + eq.star * 0.04)).toFixed(3)),
    substatPct: eq.substatBonusPct + (eq.quality >= 2 ? (eq.quality - 1) * 0.03 : 0),
  };
}

export interface ActiveGearSynergies {
  setCounts: Record<string, number>;
  active2PcSets: string[];
  has4PcSetId: string | null;
  has10StarSetId: string | null;
  has10StarMythicSet: boolean;
  mythicSubIds: number[];
  mythicSyncAuraId: number | null;
}

export function analyzeGearSynergies(equipped: EquipmentInstance[]): ActiveGearSynergies {
  const setCounts: Record<string, number> = {};
  const setStars: Record<string, number[]> = {};
  const setQuals: Record<string, number[]> = {};
  const mythicCounts: Record<number, number> = {};
  const mythicSubIds: number[] = [];

  for (const eq of equipped) {
    setCounts[eq.setId] = (setCounts[eq.setId] ?? 0) + 1;
    setStars[eq.setId] = [...(setStars[eq.setId] ?? []), eq.star];
    setQuals[eq.setId] = [...(setQuals[eq.setId] ?? []), eq.quality];
    if (eq.quality === 7 && eq.mythicSubId) {
      mythicSubIds.push(eq.mythicSubId);
      mythicCounts[eq.mythicSubId] = (mythicCounts[eq.mythicSubId] ?? 0) + 1;
    }
  }

  const active2PcSets = Object.entries(setCounts)
    .filter(([, c]) => c >= 2)
    .map(([id]) => id);
  const fourEntry = Object.entries(setCounts).find(([, c]) => c >= 4);
  const has4PcSetId = fourEntry ? fourEntry[0] : null;
  let has10StarSetId: string | null = null;
  let has10StarMythicSet = false;
  if (has4PcSetId) {
    const all10 = (setStars[has4PcSetId] ?? []).every((s) => s >= 10);
    if (all10) {
      has10StarSetId = has4PcSetId;
      has10StarMythicSet = (setQuals[has4PcSetId] ?? []).every((q) => q === 7);
    }
  }

  const syncEntry = Object.entries(mythicCounts).find(([, c]) => c >= 4);
  const mythicSyncAuraId = syncEntry ? Number(syncEntry[0]) : null;

  return {
    setCounts,
    active2PcSets,
    has4PcSetId,
    has10StarSetId,
    has10StarMythicSet,
    mythicSubIds,
    mythicSyncAuraId,
  };
}

/** Combat Power (CP) Formula from GDD §2.4 */
export function calculateCP(
  hp: number,
  atk: number,
  def: number,
  spd: number,
  totalSubstatPct: number,
): number {
  return Math.round(hp * 0.2 + atk * 2.5 + def * 1.8 + spd * 15 + totalSubstatPct * 120);
}

export function computeHeroStats(
  heroDef: HeroDefinition,
  level: number,
  star: number,
  awakening: 0 | 1 | 2 | 3 = 0,
  equippedItems: EquipmentInstance[] = [],
  accessoryIds: number[] = [],
  formationLevel = 1,
): { stats: ComputedStats; synergies: ActiveGearSynergies } {
  const roleW = ROLE_WEIGHTS[heroDef.role];
  const tierM = TIER_MULTIPLIERS[heroDef.tier];
  const lvFactor = levelGrowthFactor(level);
  const starMult = heroStarMultiplier(star);
  const formBonus = 1 + (formationLevel - 1) * 0.006;

  let hp = BASE_LEVEL1_BUDGET.hp * roleW.hp * tierM.mult * lvFactor * starMult * formBonus;
  let atk = BASE_LEVEL1_BUDGET.atk * roleW.atk * tierM.mult * lvFactor * starMult * formBonus;
  let def = BASE_LEVEL1_BUDGET.def * roleW.def * tierM.mult * lvFactor * starMult * formBonus;
  let spd = heroDef.baseSpd + tierM.spdBonus + (star >= 10 ? 5 : 0);

  let critRate = 0.15;
  let critDmg = 0; // added to base 1.5 in formula
  let critDmgRes = 0;
  let effectHit = awakening >= 3 ? 0.2 : 0;
  let effectRes = awakening >= 3 ? 0.2 : 0;
  let dodge = 0.05;
  let acc = 0.05;
  let armorPen = 0;
  let flatArmorPen = 0;
  let dmgUp = 0;
  let dmgRed = 0;
  let lifesteal = 0;
  let healingBoost = 0;
  let reflect = 0;
  let startRage = 0;
  let rageCap: number = HARD_CAPS.baseRageCap;
  let aoeDmgRed = 0;
  let totalSubstatPct = 0;

  let pctHp = 0;
  let pctAtk = 0;
  let pctDef = 0;
  let pctSpd = 0;

  // Flat passive bonuses
  if (heroDef.passiveTags.includes('crit_20')) critRate += 0.2;
  if (heroDef.passiveTags.includes('dodge_20')) dodge += 0.2;
  if (heroDef.passiveTags.includes('dodge_15')) dodge += 0.15;
  if (heroDef.passiveTags.includes('hp_15')) pctHp += 0.15;
  if (heroDef.passiveTags.includes('def_15')) pctDef += 0.15;
  if (heroDef.passiveTags.includes('spd_15pct')) pctSpd += 0.15;
  if (heroDef.passiveTags.includes('eff_res_25')) effectRes += 0.25;
  if (heroDef.passiveTags.includes('eff_hit_15')) effectHit += 0.15;
  if (heroDef.passiveTags.includes('heal_15')) healingBoost += 0.15;
  if (heroDef.passiveTags.includes('crit_dmg_res_30')) critDmgRes += 0.3;
  if (heroDef.passiveTags.includes('crit_dmg_res_25')) critDmgRes += 0.25;

  // Equipment flat stats
  for (const eq of equippedItems) {
    const es = computeEquipmentStats(eq);
    hp += es.hp;
    atk += es.atk;
    def += es.def;
    spd += es.spd;
    effectRes += es.effectRes;
    totalSubstatPct += es.substatPct;
  }

  // Equipment set 2pc bonuses & mythic sub-effects
  const synergies = analyzeGearSynergies(equippedItems);
  for (const setId of synergies.active2PcSets) {
    const set = getEquipmentSet(setId);
    if (set.pc2Stat.hp) pctHp += set.pc2Stat.hp;
    if (set.pc2Stat.atk) pctAtk += set.pc2Stat.atk;
    if (set.pc2Stat.def) pctDef += set.pc2Stat.def;
    if (set.pc2Stat.spd) pctSpd += set.pc2Stat.spd;
    if (set.pc2Stat.critRate) critRate += set.pc2Stat.critRate;
    if (set.pc2Stat.critDmg) critDmg += set.pc2Stat.critDmg;
    if (set.pc2Stat.dodge) dodge += set.pc2Stat.dodge;
    if (set.pc2Stat.healingBoost) healingBoost += set.pc2Stat.healingBoost;
    if (set.pc2Stat.effectRes) effectRes += set.pc2Stat.effectRes;
    if (set.pc2Stat.effectHit) effectHit += set.pc2Stat.effectHit;
    totalSubstatPct += 0.18;
  }

  for (const subId of synergies.mythicSubIds) {
    const sub = getMythicSub(subId);
    if (!sub?.statBonus) continue;
    if (sub.statBonus.dmgUp) dmgUp += sub.statBonus.dmgUp;
    if (sub.statBonus.armorPen) armorPen += sub.statBonus.armorPen;
    if (sub.statBonus.critDmg) critDmg += sub.statBonus.critDmg;
    if (sub.statBonus.lifesteal) lifesteal += sub.statBonus.lifesteal;
    if (sub.statBonus.dmgRed) dmgRed += sub.statBonus.dmgRed;
    if (sub.statBonus.reflect) reflect += sub.statBonus.reflect;
    if (sub.statBonus.critDmgRes) critDmgRes += sub.statBonus.critDmgRes;
    if (sub.statBonus.aoeDmgRed) aoeDmgRed += sub.statBonus.aoeDmgRed;
    if (sub.statBonus.spd) spd += sub.statBonus.spd;
    if (sub.statBonus.effectHit) effectHit += sub.statBonus.effectHit;
    if (sub.statBonus.effectRes) effectRes += sub.statBonus.effectRes;
    if (sub.statBonus.dodge) dodge += sub.statBonus.dodge;
    if (sub.statBonus.acc) acc += sub.statBonus.acc;
    if (sub.statBonus.startRage) startRage += sub.statBonus.startRage;
    if (sub.statBonus.healingBoost) healingBoost += sub.statBonus.healingBoost;
    totalSubstatPct += 0.08;
  }

  // Mythic 4/4 Sync Aura stat boosts
  if (synergies.mythicSyncAuraId === 2) armorPen += 0.35;
  if (synergies.mythicSyncAuraId === 17) spd += 35;
  if (synergies.mythicSyncAuraId === 20) dodge += 0.25;
  if (synergies.mythicSyncAuraId === 25) startRage += 100;

  // Unique Accessories (max 3)
  const uniqueAccIds = Array.from(new Set(accessoryIds)).slice(0, 3);
  for (const accId of uniqueAccIds) {
    const a = getAccessory(accId);
    if (a.stats.hp) pctHp += a.stats.hp;
    if (a.stats.atk) pctAtk += a.stats.atk;
    if (a.stats.def) pctDef += a.stats.def;
    if (a.stats.spd) spd += a.stats.spd;
    if (a.stats.critRate) critRate += a.stats.critRate;
    if (a.stats.critDmg) critDmg += a.stats.critDmg;
    if (a.stats.dodge) dodge += a.stats.dodge;
    if (a.stats.healingBoost) healingBoost += a.stats.healingBoost;
    if (a.stats.effectRes) effectRes += a.stats.effectRes;
    if (a.stats.effectHit) effectHit += a.stats.effectHit;
    if (a.stats.armorPen) armorPen += a.stats.armorPen;
    if (a.stats.startRage) startRage += a.stats.startRage;
    if (a.stats.dmgRed) dmgRed += a.stats.dmgRed;
    if (a.stats.reflect) reflect += a.stats.reflect;
    if (a.stats.dmgUp) dmgUp += a.stats.dmgUp;
    if (a.stats.acc) acc += a.stats.acc;
    if (a.stats.critDmgRes) critDmgRes += a.stats.critDmgRes;
    if (a.stats.lifesteal) lifesteal += a.stats.lifesteal;
    if (accId === 50) flatArmorPen += 50;
    if (accId === 60) startRage += 25;
    if (accId === 86) rageCap = HARD_CAPS.overflowSealCap;
    totalSubstatPct += a.quality * 0.08;
  }

  // Apply Ring of 72 Seals (#95) to passive percentage boosts
  if (uniqueAccIds.includes(95)) {
    if (heroDef.passiveTags.includes('crit_20')) critRate += 0.05;
    if (heroDef.passiveTags.includes('dodge_20')) dodge += 0.05;
    if (heroDef.passiveTags.includes('hp_15')) pctHp += 0.0375;
    if (heroDef.passiveTags.includes('def_15')) pctDef += 0.0375;
  }

  hp = Math.round(hp * (1 + pctHp));
  atk = Math.round(atk * (1 + pctAtk));
  def = Math.round(def * (1 + pctDef));
  spd = Math.round(spd * (1 + pctSpd));

  // Enforce Hard Caps from GDD §2.4
  const cappedDmgRed = Math.min(HARD_CAPS.maxDamageReduction, Math.max(0, dmgRed));
  const cappedDodge = Math.min(HARD_CAPS.maxDodgeRate, Math.max(0, dodge));
  const cappedCritRate = Math.min(1, Math.max(0, critRate));

  const cp = calculateCP(hp, atk, def, spd, totalSubstatPct);

  return {
    stats: {
      hp,
      atk,
      def,
      spd,
      critRate: cappedCritRate,
      critDmg,
      critDmgRes,
      effectHit,
      effectRes,
      dodge: cappedDodge,
      acc,
      armorPen: Math.min(0.95, armorPen),
      flatArmorPen,
      dmgUp,
      dmgRed: cappedDmgRed,
      lifesteal,
      healingBoost,
      reflect,
      startRage,
      rageCap,
      aoeDmgRed,
      cp,
      totalSubstatPct,
    },
    synergies,
  };
}

export function getEquippedItemsForHero(
  owned: OwnedHero,
  inventory: EquipmentInstance[],
): EquipmentInstance[] {
  const slots: EquipSlot[] = ['weapon', 'armor', 'helm', 'boots'];
  const list: EquipmentInstance[] = [];
  for (const s of slots) {
    const uid = owned.equipment[s];
    if (!uid) continue;
    const found = inventory.find((e) => e.uid === uid);
    if (found) list.push(found);
  }
  return list;
}

export function computeOwnedHeroCP(
  owned: OwnedHero,
  inventory: EquipmentInstance[],
  formationLevel = 1,
): number {
  const def = getHeroDef(owned.heroId);
  const eq = getEquippedItemsForHero(owned, inventory);
  return computeHeroStats(def, owned.level, owned.star, owned.awakening, eq, owned.accessories, formationLevel).stats.cp;
}
