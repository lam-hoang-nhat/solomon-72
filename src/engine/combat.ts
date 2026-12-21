import { ELEMENT_COUNTERS, HARD_CAPS } from '../data/constants';
import { getFormation } from '../data/formations';
import { getHeroDef } from '../data/heroes';
import type {
  BattleActionFrame,
  BattleEvent,
  BattleResult,
  BattleUnit,
  ElementType,
  EquipmentInstance,
  FormationId,
  HeroDefinition,
  SkillEffect,
  StatusEffectId,
  StatusInstance,
  TargetPattern,
} from '../types/game';
import { computeHeroStats } from './stats';

// ===================== PURE MATH FORMULAS (GDD §2.1–2.4) =====================

export function getElementalMultiplier(
  attacker: ElementType,
  defender: ElementType,
): { dmgMult: number; effectHitBonus: number } {
  if (
    (attacker === 'Light' && defender === 'Dark') ||
    (attacker === 'Dark' && defender === 'Light')
  ) {
    return { dmgMult: 1.2, effectHitBonus: 0.15 };
  }
  if (ELEMENT_COUNTERS[attacker] === defender) {
    return { dmgMult: 1.2, effectHitBonus: 0.15 };
  }
  if (ELEMENT_COUNTERS[defender] === attacker) {
    return { dmgMult: 0.85, effectHitBonus: -0.1 };
  }
  return { dmgMult: 1.0, effectHitBonus: 0 };
}

/** Rage Overflow bonus: every 25 Rage above 100 grants +10% (+15% with #86 Overflow Seal) */
export function getRageOverflowBonus(rage: number, hasOverflowSeal = false): {
  mult: number;
  bonusPct: number;
  isOverflow: boolean;
} {
  const cap = hasOverflowSeal ? HARD_CAPS.overflowSealCap : HARD_CAPS.baseRageCap;
  const clamped = Math.min(cap, Math.max(0, rage));
  if (clamped <= 100) return { mult: 1.0, bonusPct: 0, isOverflow: false };
  const steps = Math.floor((clamped - 100) / 25);
  const perStep = hasOverflowSeal ? 0.15 : 0.1;
  const bonusPct = Number((steps * perStep).toFixed(2));
  return { mult: 1 + bonusPct, bonusPct, isOverflow: steps > 0 };
}

export interface DamageInput {
  atk: number;
  skillMult: number;
  targetDef: number;
  targetLevel: number;
  armorPenPct: number;
  flatArmorPen: number;
  isCrit: boolean;
  critDmgBonus: number;
  targetCritDmgRes: number;
  elemMult: number;
  rageMult: number;
  dmgUp: number;
  targetDmgRed: number;
  rand: number; // [0.95, 1.05]
  trueDamage?: boolean;
}

/** Exact Standard & True Damage Formula from GDD §2.3 */
export function calculateDamage(input: DamageInput): number {
  const defEff = Math.max(0, input.targetDef * (1 - Math.min(0.95, input.armorPenPct)) - input.flatArmorPen);
  const K = 200 + 25 * Math.max(1, input.targetLevel);
  const defFactor = input.trueDamage ? 1 : 1 - defEff / (defEff + K);
  const mCrit = input.isCrit
    ? Math.max(1.25, 1.5 + input.critDmgBonus - input.targetCritDmgRes)
    : 1.0;
  const cappedDmgRed = Math.min(HARD_CAPS.maxDamageReduction, Math.max(0, input.targetDmgRed));
  const mBonus = Math.max(0.2, 1 + input.dmgUp - cappedDmgRed);
  const r = Math.min(1.05, Math.max(0.95, input.rand));
  return Math.max(1, Math.round(input.atk * input.skillMult * defFactor * mCrit * input.elemMult * input.rageMult * mBonus * r));
}

/** Exact Status Effect Hit Rate Formula from GDD §2.3 */
export function calculateStatusHitRate(
  baseProb: number,
  effectHit: number,
  effectRes: number,
): number {
  const raw = baseProb * ((1 + Math.max(0, effectHit)) / (1 + Math.max(0, effectRes)));
  return Math.min(HARD_CAPS.maxStatusHit, Math.max(HARD_CAPS.minStatusHit, raw));
}

// ===================== UNIT CREATION =====================

export interface UnitSpec {
  uid: string;
  side: 'ally' | 'enemy';
  slotIndex: number;
  heroId: number;
  level: number;
  star: number;
  awakening?: 0 | 1 | 2 | 3;
  equipment?: EquipmentInstance[];
  accessories?: number[];
  formationLevel?: number;
  bossHpMult?: number;
}

export function createBattleUnit(spec: UnitSpec): BattleUnit {
  const def = getHeroDef(spec.heroId);
  const awakening = spec.awakening ?? (spec.star >= 10 ? 3 : spec.star >= 8 ? 2 : spec.star >= 5 ? 1 : 0);
  const { stats, synergies } = computeHeroStats(
    def,
    spec.level,
    spec.star,
    awakening,
    spec.equipment ?? [],
    spec.accessories ?? [],
    spec.formationLevel ?? 1,
  );
  const maxHp = Math.round(stats.hp * (spec.bossHpMult ?? 1));
  const finalStats = { ...stats, hp: maxHp };
  const startRage = Math.min(stats.rageCap, Math.max(0, stats.startRage));

  return {
    uid: spec.uid,
    side: spec.side,
    slotIndex: spec.slotIndex,
    heroId: def.id,
    name: def.name,
    tier: def.tier,
    role: def.role,
    element: def.element,
    level: spec.level,
    star: spec.star,
    awakening,
    maxHp,
    hp: maxHp,
    shield: 0,
    rage: startRage,
    rageCap: stats.rageCap,
    stats: finalStats,
    alive: true,
    statuses: [],
    rageCastsThisTurn: 0,
    hitRageThisTurn: 0,
    baalATKStacks: 0,
    asmodeusCritStacks: 0,
    valeforDodgeStacks: 0,
    glasyaStacks: 0,
    ragnarokStacks: 0,
    berserkStacks: 0,
    swordIntentStacks: 0,
    acc75Stacks: 0,
    extraRageKillUsedThisTurn: false,
    belialSurviveUsed: false,
    phenexReviveUsed: false,
    phenexPendingRevive: false,
    immortalHeartUsed: false,
    mythicImmortalUsed: false,
    valhallaUsed: false,
    diceOfFateCd: 0,
    edenBlockCd: 0,
    lastActionWasRage: false,
    absorbAtkBonus: 0,
    activeSetIds: synergies.active2PcSets,
    has4PcSetId: synergies.has4PcSetId,
    has10StarSetId: synergies.has10StarSetId,
    has10StarMythicSet: synergies.has10StarMythicSet,
    mythicSubIds: synergies.mythicSubIds,
    mythicSyncAuraId: synergies.mythicSyncAuraId,
    accessories: Array.from(new Set(spec.accessories ?? [])).slice(0, 3),
    turn1Applied: false,
    skillOverride: def,
  };
}

// ===================== HELPERS =====================

const STATUS_META: Record<
  StatusEffectId,
  { label: string; isBuff: boolean; isCC: boolean; isDoT: boolean }
> = {
  burn: { label: 'Burn', isBuff: false, isCC: false, isDoT: true },
  poison: { label: 'Poison', isBuff: false, isCC: false, isDoT: true },
  bleed: { label: 'Bleed', isBuff: false, isCC: false, isDoT: true },
  infection: { label: 'Infection', isBuff: false, isCC: false, isDoT: true },
  ghostfire: { label: 'Ghostfire', isBuff: false, isCC: false, isDoT: true },
  stun: { label: 'Stun', isBuff: false, isCC: true, isDoT: false },
  silence: { label: 'Silence', isBuff: false, isCC: true, isDoT: false },
  charm: { label: 'Charm', isBuff: false, isCC: true, isDoT: false },
  panic: { label: 'Panic', isBuff: false, isCC: true, isDoT: false },
  blind: { label: 'Blind', isBuff: false, isCC: false, isDoT: false },
  paralyze: { label: 'Paralyze', isBuff: false, isCC: false, isDoT: false },
  freeze: { label: 'Freeze', isBuff: false, isCC: true, isDoT: false },
  polymorph: { label: 'Bird', isBuff: false, isCC: true, isDoT: false },
  taunt: { label: 'Taunt', isBuff: true, isCC: false, isDoT: false },
  stealth: { label: 'Stealth', isBuff: true, isCC: false, isDoT: false },
  invincible: { label: 'Invincible', isBuff: true, isCC: false, isDoT: false },
  shield: { label: 'Shield', isBuff: true, isCC: false, isDoT: false },
  hot: { label: 'HoT', isBuff: true, isCC: false, isDoT: false },
  atk_up: { label: 'ATK+', isBuff: true, isCC: false, isDoT: false },
  atk_down: { label: 'ATK-', isBuff: false, isCC: false, isDoT: false },
  def_up: { label: 'DEF+', isBuff: true, isCC: false, isDoT: false },
  def_down: { label: 'DEF-', isBuff: false, isCC: false, isDoT: false },
  spd_up: { label: 'SPD+', isBuff: true, isCC: false, isDoT: false },
  spd_down: { label: 'SPD-', isBuff: false, isCC: false, isDoT: false },
  crit_up: { label: 'Crit+', isBuff: true, isCC: false, isDoT: false },
  crit_dmg_up: { label: 'CDmg+', isBuff: true, isCC: false, isDoT: false },
  dodge_up: { label: 'Dodge+', isBuff: true, isCC: false, isDoT: false },
  eff_res_up: { label: 'Res+', isBuff: true, isCC: false, isDoT: false },
  eff_res_down: { label: 'Res-', isBuff: false, isCC: false, isDoT: false },
  acc_down: { label: 'Acc-', isBuff: false, isCC: false, isDoT: false },
  dmg_red: { label: 'Guard', isBuff: true, isCC: false, isDoT: false },
  reflect: { label: 'Reflect', isBuff: true, isCC: false, isDoT: false },
  armor_pen_up: { label: 'Pen+', isBuff: true, isCC: false, isDoT: false },
  heal_block: { label: 'NoHeal', isBuff: false, isCC: false, isDoT: false },
  disease: { label: 'Disease', isBuff: false, isCC: false, isDoT: false },
  wound: { label: 'Wound', isBuff: false, isCC: false, isDoT: false },
  rage_block: { label: 'NoRage', isBuff: false, isCC: false, isDoT: false },
  cc_immune: { label: 'Ward', isBuff: true, isCC: false, isDoT: false },
  buff_block: { label: 'NoBuff', isBuff: false, isCC: false, isDoT: false },
  fate: { label: 'Fate', isBuff: false, isCC: false, isDoT: false },
  betrayal: { label: 'Betray', isBuff: false, isCC: false, isDoT: false },
  gem_shield: { label: 'GemWard', isBuff: true, isCC: false, isDoT: false },
  sword_intent: { label: 'Intent', isBuff: true, isCC: false, isDoT: false },
  dmg_taken_up: { label: 'Vuln', isBuff: false, isCC: false, isDoT: false },
};

const TIER_ORDER: Record<string, number> = { SSS: 1, 'SSS+': 2, UR: 3, SP: 4 };

function hasStatus(u: BattleUnit, id: StatusEffectId): boolean {
  return u.statuses.some((s) => s.id === id && s.duration > 0);
}

function getStatusSum(u: BattleUnit, id: StatusEffectId): number {
  return u.statuses
    .filter((s) => s.id === id && s.duration > 0)
    .reduce((acc, s) => acc + s.value * s.stacks, 0);
}

function cloneUnits(units: BattleUnit[]): BattleUnit[] {
  return units.map((u) => ({
    ...u,
    stats: { ...u.stats },
    statuses: u.statuses.map((s) => ({ ...s })),
  }));
}

function effectiveSpd(u: BattleUnit, turn: number): number {
  let spd = u.stats.spd;
  const def = getHeroDef(u.heroId);
  if (turn === 1) {
    if (def.passiveTags.includes('seere_turn1')) spd += u.star >= 7 ? 40 : 30;
    if (def.passiveTags.includes('eligos_turn1')) spd += 30;
    if (def.passiveTags.includes('bathin_turn1')) spd += 15;
    if (u.accessories.includes(36)) spd += 10;
  }
  const up = getStatusSum(u, 'spd_up');
  const down =
    u.mythicSyncAuraId === 17
      ? 0
      : getStatusSum(u, 'spd_down') + getStatusSum(u, 'paralyze');
  return Math.max(20, Math.round(spd * (1 + up - Math.min(0.6, down))));
}

function effectiveAtk(u: BattleUnit, allUnits: BattleUnit[]): number {
  let atk = u.stats.atk;
  let pct = getStatusSum(u, 'atk_up') - getStatusSum(u, 'atk_down') - getStatusSum(u, 'disease');
  pct += u.baalATKStacks * 0.15 + u.valeforDodgeStacks * 0.1 + u.glasyaStacks * 0.1 + u.acc75Stacks * 0.15;
  pct += u.swordIntentStacks * 0.05;
  if (u.has4PcSetId === 'valhalla_warsoul') {
    const missing = 1 - u.hp / u.maxHp;
    pct += missing * 0.45;
  }
  const def = getHeroDef(u.heroId);
  if (def.passiveTags.includes('marchosias_berserk')) {
    pct += (1 - u.hp / u.maxHp) * 0.45;
  }
  if (def.passiveTags.includes('amy_high_hp') && u.hp / u.maxHp > 0.7) pct += 0.15;
  if (def.passiveTags.includes('kimaris_low_hp') && u.hp / u.maxHp < 0.5) pct += 0.2;
  if (def.passiveTags.includes('amon_adj_atk')) {
    const hasAdj = allUnits.some(
      (a) => a.side === u.side && a.alive && a.uid !== u.uid && (a.element === 'Fire' || a.element === 'Dark'),
    );
    if (hasAdj) pct += 0.2;
  }
  // Paimon suppression aura against lower-tier enemies
  const enemyPaimon = allUnits.some((e) => e.side !== u.side && e.alive && e.heroId === 9);
  if (enemyPaimon && TIER_ORDER[u.tier] < TIER_ORDER.SP) {
    pct -= 0.1;
  }
  // Murmur fallen ally buff
  const deadAllies = allUnits.filter((a) => a.side === u.side && !a.alive).length;
  if (allUnits.some((a) => a.side === u.side && a.alive && a.heroId === 54)) {
    pct += deadAllies * 0.15;
  }
  // Mythic 29 Resonance Aura
  if (allUnits.some((a) => a.side === u.side && a.alive && a.mythicSyncAuraId === 29)) {
    pct += 0.15;
  }
  return Math.max(10, Math.round(atk * Math.max(0.3, 1 + pct) + u.absorbAtkBonus));
}

function effectiveDef(u: BattleUnit, allUnits: BattleUnit[]): number {
  let pct = getStatusSum(u, 'def_up') - getStatusSum(u, 'def_down');
  if (hasStatus(u, 'polymorph')) pct -= 0.3;
  if (getHeroDef(u.heroId).passiveTags.includes('marbas_low_hp') && u.hp / u.maxHp < 0.5) pct += 0.15;
  if (u.mythicSubIds.includes(16) && u.hp / u.maxHp < 0.3) pct += 0.12;
  if (allUnits.some((a) => a.side === u.side && a.alive && a.mythicSyncAuraId === 29)) pct += 0.15;
  return Math.max(0, Math.round(u.stats.def * Math.max(0.15, 1 + pct)));
}

// ===================== COMBAT SIMULATION ENGINE =====================

export interface SimulateBattleOptions {
  allies: UnitSpec[];
  enemies: UnitSpec[];
  allyFormationId: FormationId;
  enemyFormationId?: FormationId;
  allyFormationLevel?: number;
  allyFormationEngraving?: number;
  rng?: () => number;
  maxTurns?: number;
}

export function simulateBattle(opts: SimulateBattleOptions): BattleResult {
  const rng = opts.rng ?? Math.random;
  const maxTurns = opts.maxTurns ?? HARD_CAPS.maxTurns;
  const units: BattleUnit[] = [
    ...opts.allies.map((s) => createBattleUnit(s)),
    ...opts.enemies.map((s) => createBattleUnit(s)),
  ];

  const log: BattleEvent[] = [];
  const frames: BattleActionFrame[] = [];
  let allyRingEnergy = 0;
  let enemyRingEnergy = 0;
  let totalAllyDamage = 0;
  let totalEnemyDamage = 0;

  const pushFrame = (
    turn: number,
    actorUid: string,
    skillType: BattleActionFrame['skillType'],
    skillName: string,
    frameEvents: BattleEvent[],
  ) => {
    log.push(...frameEvents);
    frames.push({
      turn,
      actorUid,
      skillType,
      skillName,
      events: frameEvents,
      snapshot: cloneUnits(units),
      allyRingEnergy,
      enemyRingEnergy,
    });
  };

  const addRage = (u: BattleUnit, amount: number, turn: number, events: BattleEvent[], isHit = false) => {
    if (!u.alive || amount === 0) return 0;
    const def = getHeroDef(u.heroId);
    if (amount < 0 && def.passiveTags.includes('immune_rage_drain')) return 0;
    if (amount > 0 && hasStatus(u, 'rage_block')) return 0;
    if (isHit) {
      const rem = 30 - u.hitRageThisTurn;
      if (rem <= 0) return 0;
      const gain = Math.min(amount, rem);
      u.hitRageThisTurn += gain;
      const before = u.rage;
      u.rage = Math.min(u.rageCap, u.rage + gain);
      const diff = u.rage - before;
      if (diff > 0) {
        events.push({ type: 'rage_change', turn, targetUid: u.uid, targetName: u.name, amount: diff, text: `${u.name} +${diff} Rage` });
      }
      return diff;
    }
    const before = u.rage;
    u.rage = Math.max(0, Math.min(u.rageCap, u.rage + amount));
    const diff = u.rage - before;
    if (diff !== 0) {
      events.push({
        type: 'rage_change',
        turn,
        targetUid: u.uid,
        targetName: u.name,
        amount: diff,
        text: `${u.name} ${diff > 0 ? '+' : ''}${diff} Rage`,
      });
    }
    return diff;
  };

  const addShield = (u: BattleUnit, amount: number, turn: number, events: BattleEvent[]) => {
    if (!u.alive || amount <= 0) return;
    let finalAmt = Math.round(amount * (u.accessories.includes(77) ? 1.25 : 1));
    if (hasStatus(u, 'betrayal')) finalAmt = 0;
    u.shield += finalAmt;
    events.push({ type: 'shield', turn, targetUid: u.uid, targetName: u.name, amount: finalAmt, text: `${u.name} gains ${finalAmt} Shield` });
  };

  const addHeal = (source: BattleUnit | null, u: BattleUnit, amount: number, turn: number, events: BattleEvent[]) => {
    if (!u.alive || amount <= 0) return;
    if (hasStatus(u, 'heal_block')) {
      events.push({ type: 'status_add', turn, targetUid: u.uid, targetName: u.name, text: `${u.name} healing blocked!` });
      return;
    }
    let mult = 1 + (source ? source.stats.healingBoost : 0);
    if (hasStatus(u, 'wound')) mult *= 1 - Math.min(0.6, getStatusSum(u, 'wound'));
    if (hasStatus(u, 'disease')) mult *= 0.65;
    // Asmodeus passive anti-heal vs burned
    if (hasStatus(u, 'burn') && units.some((e) => e.side !== u.side && e.alive && e.heroId === 32)) mult *= 0.65;
    // Mythic 23 Soul-Lock
    if (units.some((e) => e.side !== u.side && e.alive && e.mythicSyncAuraId === 23)) mult *= 0.65;

    const finalAmt = Math.max(1, Math.round(amount * mult));
    if (hasStatus(u, 'betrayal')) {
      u.hp = Math.max(1, u.hp - finalAmt);
      events.push({ type: 'damage', turn, targetUid: u.uid, targetName: u.name, amount: finalAmt, isTrueDmg: true, text: `Betrayal! ${u.name} takes ${finalAmt} from heal` });
      return;
    }
    const over = Math.max(0, u.hp + finalAmt - u.maxHp);
    u.hp = Math.min(u.maxHp, u.hp + finalAmt);
    events.push({ type: 'heal', turn, targetUid: u.uid, targetName: u.name, amount: finalAmt, text: `${u.name} +${finalAmt} HP` });
    if (over > 0 && (u.has10StarSetId === 'abyssal_atlantis' || u.mythicSyncAuraId === 5)) {
      addShield(u, over, turn, events);
    }
    if (source && source.uid !== u.uid && source.accessories.includes(89)) {
      applyStatus(source, u, 'atk_up', 1, 0.15, 1, turn, events, false);
      addRage(u, 15, turn, events);
    }
    if (source && source.accessories.includes(68)) {
      cleanseUnit(u, 1, turn, events);
    }
  };

  const applyStatus = (
    source: BattleUnit | null,
    target: BattleUnit,
    id: StatusEffectId,
    duration: number,
    value: number,
    baseChance: number,
    turn: number,
    events: BattleEvent[],
    uncleansable = false,
  ): boolean => {
    if (!target.alive) return false;
    const meta = STATUS_META[id];
    const tDef = getHeroDef(target.heroId);

    // Buff block / betrayal
    if (meta.isBuff && hasStatus(target, 'buff_block')) return false;

    // Immunities
    if (!meta.isBuff) {
      if ((id === 'poison' || id === 'burn') && tDef.passiveTags.includes('immune_poison_burn')) return false;
      if (id === 'stun' && tDef.passiveTags.includes('immune_stun')) return false;
      if ((id === 'charm' || id === 'taunt') && tDef.passiveTags.includes('immune_charm_taunt')) return false;
      if ((id === 'charm' || id === 'panic') && tDef.passiveTags.includes('immune_charm_panic')) return false;
      if ((id === 'panic' || id === 'silence') && tDef.passiveTags.includes('immune_panic_silence')) return false;
      if (meta.isCC) {
        if (hasStatus(target, 'cc_immune')) return false;
        if (hasStatus(target, 'gem_shield')) {
          target.statuses = target.statuses.filter((s) => s.id !== 'gem_shield');
          events.push({ type: 'status_remove', turn, targetUid: target.uid, targetName: target.name, statusId: 'gem_shield', text: `${target.name}'s Gem Shield blocks ${meta.label}!` });
          return false;
        }
        if (target.has4PcSetId === 'eden_radiance' && target.edenBlockCd <= 0) {
          target.edenBlockCd = 2;
          addRage(target, 25, turn, events);
          events.push({ type: 'status_remove', turn, targetUid: target.uid, targetName: target.name, text: `Eden Radiance blocks ${meta.label} (+25 Rage)!` });
          return false;
        }
        if (target.mythicSyncAuraId === 19 && turn <= 2 && (id === 'stun' || id === 'silence' || id === 'charm')) return false;
      }
    }

    // Calculate Hit Chance
    if (!meta.isBuff && source && baseChance < 1) {
      const elem = getElementalMultiplier(source.element, target.element);
      const babelBonus = source.has4PcSetId === 'chaos_babel' && meta.isCC ? 0.15 : 0;
      const hitStat = source.stats.effectHit + elem.effectHitBonus + babelBonus;
      const resStat = target.stats.effectRes + getStatusSum(target, 'eff_res_up') - (units.some((e) => e.side !== target.side && e.alive && e.mythicSyncAuraId === 18) ? 0.2 : 0);
      const prob = calculateStatusHitRate(baseChance, hitStat, Math.max(0, resStat));
      if (rng() > prob) {
        // #63 Hex Lantern: Failed CC still drains 20 Rage & -15% SPD
        if (meta.isCC && source.accessories.includes(63)) {
          addRage(target, -20, turn, events);
          target.statuses.push({ id: 'spd_down', label: 'SPD-', duration: 1, value: 0.15, stacks: 1, isBuff: false, isCC: false, isDoT: false });
        }
        return false;
      }
    }

    let finalDur = duration;
    let finalUncleansable = uncleansable;
    if (meta.isDoT && source && source.mythicSyncAuraId === 22) finalDur += 1;
    if (meta.isBuff && source && source.accessories.includes(74) && (id === 'atk_up' || id === 'def_up')) finalDur += 1;

    const existing = target.statuses.find((s) => s.id === id);
    if (existing && (meta.isDoT || id === 'sword_intent')) {
      existing.stacks = Math.min(5, existing.stacks + 1);
      existing.duration = Math.max(existing.duration, finalDur);
      if (finalUncleansable) existing.uncleansable = true;
    } else if (existing) {
      existing.duration = Math.max(existing.duration, finalDur);
      existing.value = Math.max(existing.value, value);
    } else {
      target.statuses.push({
        id,
        label: meta.label,
        duration: finalDur,
        value,
        stacks: 1,
        sourceId: source?.uid,
        isBuff: meta.isBuff,
        isCC: meta.isCC,
        isDoT: meta.isDoT,
        uncleansable: finalUncleansable,
      });
    }

    events.push({ type: 'status_add', turn, targetUid: target.uid, targetName: target.name, statusId: id, text: `${target.name} afflicted with ${meta.label}` });

    // #87 Immortal Ash: DoT double stack & uncleansable
    if (meta.isDoT && source?.accessories.includes(87) && rng() < 0.5) {
      const s = target.statuses.find((st) => st.id === id);
      if (s) {
        s.stacks = Math.min(5, s.stacks + 1);
        s.uncleansable = true;
      }
    }
    // #94 Usurper Crown: successful CC inverts buffs
    if (meta.isCC && source?.accessories.includes(94)) {
      invertUnitBuffs(target, turn, events);
    }
    // Chaos of Babel 10★ Aura: CC drains 20 Rage & blocks buffs
    if (meta.isCC && source?.has10StarSetId === 'chaos_babel') {
      addRage(target, -20, turn, events);
      target.statuses.push({ id: 'buff_block', label: 'NoBuff', duration: 1, value: 1, stacks: 1, isBuff: false, isCC: false, isDoT: false });
    }
    // Solomon's Mirror (#90): mirror buff to self
    if (meta.isBuff && source && target.uid !== source.uid && source.accessories.includes(90)) {
      if (!hasStatus(source, id)) {
        source.statuses.push({ id, label: meta.label, duration: finalDur, value, stacks: 1, isBuff: true, isCC: false, isDoT: false });
      }
    }
    // Furfur Passive: Follow-up lightning whenever any enemy is Stunned!
    if (id === 'stun' && source) {
      const furfurs = units.filter((a) => a.side === source.side && a.alive && a.heroId === 34);
      for (const ff of furfurs) {
        const bolt = calculateDamage({
          atk: effectiveAtk(ff, units),
          skillMult: 0.8,
          targetDef: effectiveDef(target, units),
          targetLevel: target.level,
          armorPenPct: ff.stats.armorPen,
          flatArmorPen: ff.stats.flatArmorPen,
          isCrit: false,
          critDmgBonus: 0,
          targetCritDmgRes: 0,
          elemMult: getElementalMultiplier(ff.element, target.element).dmgMult,
          rageMult: 1,
          dmgUp: ff.stats.dmgUp,
          targetDmgRed: target.stats.dmgRed,
          rand: 1,
        });
        applyRawDamage(ff, target, bolt, turn, events, false, true, 'Tempest Follow-up');
      }
    }
    return true;
  };

  const cleanseUnit = (target: BattleUnit, count: number, turn: number, events: BattleEvent[]) => {
    let removed = 0;
    const next: StatusInstance[] = [];
    for (const s of target.statuses) {
      if (!s.isBuff && !s.uncleansable && removed < count) {
        removed += 1;
        events.push({ type: 'status_remove', turn, targetUid: target.uid, targetName: target.name, statusId: s.id, text: `Cleansed ${s.label} on ${target.name}` });
      } else {
        next.push(s);
      }
    }
    target.statuses = next;
    if (removed > 0 && target.accessories.includes(78)) {
      addHeal(target, target, target.maxHp * 0.08, turn, events);
      addRage(target, 10, turn, events);
    }
    return removed;
  };

  const invertUnitBuffs = (target: BattleUnit, turn: number, events: BattleEvent[]) => {
    const buffs = target.statuses.filter((s) => s.isBuff && s.id !== 'invincible');
    if (buffs.length === 0) return;
    target.statuses = target.statuses.filter((s) => !s.isBuff || s.id === 'invincible');
    for (const b of buffs) {
      const debuffId: StatusEffectId =
        b.id === 'atk_up' ? 'atk_down' : b.id === 'def_up' ? 'def_down' : b.id === 'spd_up' ? 'spd_down' : 'dmg_taken_up';
      target.statuses.push({
        id: debuffId,
        label: STATUS_META[debuffId].label,
        duration: 1,
        value: Math.max(0.15, b.value),
        stacks: 1,
        isBuff: false,
        isCC: false,
        isDoT: false,
      });
    }
    events.push({ type: 'status_add', turn, targetUid: target.uid, targetName: target.name, text: `Inverted ${buffs.length} buff(s) on ${target.name}!` });
  };

  const handleDeath = (killer: BattleUnit | null, victim: BattleUnit, turn: number, events: BattleEvent[]) => {
    victim.alive = false;
    victim.hp = 0;
    victim.shield = 0;
    events.push({ type: 'death', turn, actorUid: killer?.uid, targetUid: victim.uid, targetName: victim.name, text: `${victim.name} falls!` });

    if (victim.side === 'ally') allyRingEnergy = Math.min(100, allyRingEnergy + 25);
    else enemyRingEnergy = Math.min(100, enemyRingEnergy + 25);

    // Phenex rebirth passive
    if (victim.heroId === 37 && !victim.phenexReviveUsed) {
      victim.phenexReviveUsed = true;
      victim.phenexPendingRevive = true;
      events.push({ type: 'status_add', turn, targetUid: victim.uid, targetName: victim.name, text: `Phenex's ashes stir — rebirth imminent!` });
    }

    // Killer bonuses
    if (killer && killer.alive) {
      addRage(killer, 25, turn, events);
      if (killer.has4PcSetId === 'ragnarok_apocalypse') {
        addRage(killer, 45, turn, events);
      }
      if (killer.heroId === 8) {
        addRage(killer, 50, turn, events); // total +75 Rage on kill for Barbatos!
      }
    }

    // Death listeners on all units
    for (const u of units) {
      if (!u.alive || u.uid === victim.uid) continue;
      if (u.side === victim.side && u.heroId === 1) {
        // Baal SP: +15% ATK & Lifesteal stack on ally death
        u.baalATKStacks += 1;
        events.push({ type: 'status_add', turn, targetUid: u.uid, targetName: u.name, text: `Baal absorbs fallen ally (+15% ATK, +12% Lifesteal)!` });
      }
      if (u.side === victim.side && u.heroId === 4) addRage(u, 25, turn, events);
      if (u.side === victim.side && u.accessories.includes(43)) addRage(u, 15, turn, events);
      if (u.heroId === 26) {
        addRage(u, 35, turn, events);
        u.maxHp = Math.round(u.maxHp * 1.1);
        u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.1));
      }
      if (u.heroId === 46) addRage(u, 20, turn, events);
      if (u.side !== victim.side && u.heroId === 25) {
        u.glasyaStacks += 1;
        addHeal(u, u, u.maxHp * 0.2, turn, events);
      }
      if (u.accessories.includes(73)) {
        units.filter((a) => a.side === u.side && a.alive).forEach((a) => addShield(a, a.maxHp * 0.1, turn, events));
      }
    }
  };

  const applyRawDamage = (
    attacker: BattleUnit | null,
    target: BattleUnit,
    rawDmg: number,
    turn: number,
    events: BattleEvent[],
    isCrit = false,
    isTrueDmg = false,
    skillName?: string,
    ignoreShield = false,
    ignoreImmortality = false,
  ): boolean => {
    if (!target.alive) return false;
    if (hasStatus(target, 'invincible') && !ignoreImmortality) {
      events.push({ type: 'damage', turn, targetUid: target.uid, targetName: target.name, amount: 0, text: `${target.name} is Invincible!` });
      return false;
    }

    let dmg = Math.max(1, Math.round(rawDmg));
    if (target.mythicSyncAuraId === 9) {
      dmg = Math.min(dmg, Math.round(target.maxHp * 0.35));
    }

    // Track total damage
    if (attacker?.side === 'ally') totalAllyDamage += dmg;
    else if (attacker?.side === 'enemy') totalEnemyDamage += dmg;

    // Shield absorption
    const prevShield = target.shield;
    if (!ignoreShield && target.shield > 0) {
      const shieldMult = attacker?.mythicSyncAuraId === 2 ? 2 : 1;
      const absorbed = Math.min(target.shield, dmg * shieldMult);
      target.shield = Math.max(0, target.shield - absorbed);
      dmg = Math.max(0, dmg - Math.round(absorbed / shieldMult));
      if (prevShield > 0 && target.shield === 0) {
        if (target.heroId === 39) {
          // Malphas shield break explosion
          units.filter((e) => e.side !== target.side && e.alive && e.slotIndex < 3).forEach((e) => {
            e.hp = Math.max(1, e.hp - Math.round(target.maxHp * 0.15));
          });
        }
        if (target.mythicSyncAuraId === 11 && attacker) {
          applyStatus(target, attacker, 'stun', 1, 1, 1, turn, events);
        }
      }
    }

    target.hp = Math.max(0, target.hp - dmg);
    events.push({
      type: 'damage',
      turn,
      actorUid: attacker?.uid,
      actorName: attacker?.name,
      targetUid: target.uid,
      targetName: target.name,
      amount: dmg,
      isCrit,
      isTrueDmg,
      skillName,
      text: `${attacker?.name ?? 'Effect'} hits ${target.name} for ${dmg}${isCrit ? ' CRIT!' : ''}${isTrueDmg ? ' [TRUE]' : ''}`,
    });

    if (target.hp > 0) {
      addRage(target, 15, turn, events, true);
      if (target.mythicSyncAuraId === 15) {
        target.absorbAtkBonus = Math.min(target.stats.atk, target.absorbAtkBonus + Math.round(dmg * 0.15));
      }
      // Reflect
      const refPct = target.stats.reflect + getStatusSum(target, 'reflect');
      if (attacker && attacker.alive && refPct > 0 && !isTrueDmg) {
        const refDmg = Math.max(1, Math.round(dmg * Math.min(0.45, refPct) * (target.accessories.includes(70) ? 1.3 : 1)));
        attacker.hp = Math.max(1, attacker.hp - refDmg);
        events.push({ type: 'damage', turn, actorUid: target.uid, targetUid: attacker.uid, targetName: attacker.name, amount: refDmg, isTrueDmg: true, text: `${target.name} reflects ${refDmg} to ${attacker.name}` });
      }
      return false;
    }

    // Lethal hit saves (unless Fate-Severing Blade #93)
    if (!ignoreImmortality) {
      if (target.heroId === 68 && !target.belialSurviveUsed) {
        target.belialSurviveUsed = true;
        target.hp = 1;
        target.statuses.push({ id: 'invincible', label: 'Invincible', duration: 1, value: 1, stacks: 1, isBuff: true, isCC: false, isDoT: false });
        addRage(target, 100, turn, events);
        events.push({ type: 'status_add', turn, targetUid: target.uid, targetName: target.name, text: `Belial defies death at 1 HP & gains 100 Rage!` });
        return false;
      }
      if (target.accessories.includes(91) && !target.immortalHeartUsed) {
        target.immortalHeartUsed = true;
        target.hp = 1;
        cleanseUnit(target, 99, turn, events);
        target.statuses.push({ id: 'invincible', label: 'Invincible', duration: 1, value: 1, stacks: 1, isBuff: true, isCC: false, isDoT: false });
        events.push({ type: 'status_add', turn, targetUid: target.uid, targetName: target.name, text: `Immortal Heart saves ${target.name}!` });
        return false;
      }
      if (target.has10StarSetId === 'valhalla_warsoul' && !target.valhallaUsed) {
        target.valhallaUsed = true;
        target.hp = 1;
        target.statuses.push({ id: 'invincible', label: 'Invincible', duration: 1, value: 1, stacks: 1, isBuff: true, isCC: false, isDoT: false });
        return false;
      }
      if (target.mythicSyncAuraId === 16 && !target.mythicImmortalUsed) {
        target.mythicImmortalUsed = true;
        target.hp = Math.round(target.maxHp * 0.5);
        cleanseUnit(target, 99, turn, events);
        events.push({ type: 'revive', turn, targetUid: target.uid, targetName: target.name, text: `Immortal Sync Aura revives ${target.name} (50% HP)!` });
        return false;
      }
    }

    handleDeath(attacker, target, turn, events);
    return true;
  };

  const selectTargets = (
    actor: BattleUnit,
    pattern: TargetPattern,
    isSingleTargetAttack: boolean,
  ): BattleUnit[] => {
    const enemies = units.filter((u) => u.side !== actor.side && u.alive);
    const allies = units.filter((u) => u.side === actor.side && u.alive);
    if (pattern === 'self') return [actor];
    if (pattern === 'all_allies') return allies;
    if (enemies.length === 0) return [];

    // Taunt override for single-target
    const taunter = enemies.find((e) => hasStatus(e, 'taunt'));
    const targetable = isSingleTargetAttack
      ? enemies.filter((e) => !hasStatus(e, 'stealth') || actor.heroId === 2 || actor.mythicSyncAuraId === 24)
      : enemies;
    const pool = targetable.length > 0 ? targetable : enemies;

    if (taunter && isSingleTargetAttack && pattern.startsWith('single')) return [taunter];

    const front = pool.filter((e) => e.slotIndex < 3);
    const back = pool.filter((e) => e.slotIndex >= 3);

    switch (pattern) {
      case 'single':
        return [front[0] ?? pool[0]];
      case 'single_lowest_hp':
        return [[...pool].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]];
      case 'single_highest_atk':
        return [[...pool].sort((a, b) => b.stats.atk - a.stats.atk)[0]];
      case 'single_back_lowest_hp':
        return [[...(back.length ? back : pool)].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]];
      case 'single_back_random':
        return [(back.length ? back : pool)[Math.floor(rng() * (back.length || pool.length))]];
      case 'two_random':
        return [...pool].sort(() => rng() - 0.5).slice(0, 2);
      case 'two_back':
        return (back.length ? back : pool).slice(0, 2);
      case 'two_strongest':
        return [...pool].sort((a, b) => b.stats.cp - a.stats.cp).slice(0, 2);
      case 'two_highest_rage':
        return [...pool].sort((a, b) => b.rage - a.rage).slice(0, 2);
      case 'three_lowest_hp':
        return [...pool].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 3);
      case 'three_highest_atk':
        return [...pool].sort((a, b) => b.stats.atk - a.stats.atk).slice(0, 3);
      case 'three_random':
        return [...pool].sort(() => rng() - 0.5).slice(0, 3);
      case 'front_row':
        return front.length > 0 ? front : back;
      case 'back_row':
        return back.length > 0 ? back : front;
      case 'column': {
        const col = actor.slotIndex % 3;
        const inCol = enemies.filter((e) => e.slotIndex % 3 === col);
        return inCol.length > 0 ? inCol : [front[0] ?? pool[0]];
      }
      case 'all_enemies':
        return enemies;
      default:
        return [pool[0]];
    }
  };

  const applyEffectList = (
    actor: BattleUnit,
    targets: BattleUnit[],
    effects: SkillEffect[] | undefined,
    totalDmgDealt: number,
    turn: number,
    events: BattleEvent[],
  ) => {
    if (!effects) return;
    const allies = units.filter((u) => u.side === actor.side && u.alive);
    const enemies = units.filter((u) => u.side !== actor.side && u.alive);

    for (const ef of effects) {
      switch (ef.type) {
        case 'status': {
          if (!ef.statusId) break;
          let recips: BattleUnit[] = [];
          if (ef.target === 'self') recips = [actor];
          else if (ef.target === 'all_allies') recips = allies;
          else if (ef.target === 'front_allies') recips = allies.filter((a) => a.slotIndex < 3);
          else if (ef.target === 'back_allies') recips = allies.filter((a) => a.slotIndex >= 3);
          else if (ef.target === 'carry') recips = [...allies].sort((a, b) => b.stats.atk - a.stats.atk).slice(0, 1);
          else if (ef.target === 'lowest_ally') recips = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 1);
          else if (ef.target === 'all_enemies') recips = enemies;
          else if (ef.target === 'front_enemies') recips = enemies.filter((e) => e.slotIndex < 3);
          else if (ef.target === 'back_enemies') recips = enemies.filter((e) => e.slotIndex >= 3);
          else recips = targets;
          for (const r of recips) {
            applyStatus(actor, r, ef.statusId, ef.duration ?? 2, ef.value ?? 0.15, ef.chance ?? 1, turn, events, ef.uncleansable);
          }
          break;
        }
        case 'heal_self_pct':
          addHeal(actor, actor, actor.maxHp * (ef.value ?? 0.1), turn, events);
          break;
        case 'heal_ally_lowest': {
          const low = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (low) addHeal(actor, low, low.maxHp * (ef.value ?? 0.12), turn, events);
          break;
        }
        case 'heal_team':
          for (const a of allies) addHeal(actor, a, a.maxHp * (ef.value ?? 0.2), turn, events);
          break;
        case 'heal_dmg_pct':
          if (totalDmgDealt > 0) addHeal(actor, actor, totalDmgDealt * (ef.value ?? 0.2), turn, events);
          break;
        case 'shield_self_pct':
          addShield(actor, actor.maxHp * (ef.value ?? 0.15), turn, events);
          break;
        case 'shield_team_pct':
          for (const a of allies) addShield(a, actor.maxHp * (ef.value ?? 0.2), turn, events);
          break;
        case 'shield_front_pct':
          for (const a of allies.filter((x) => x.slotIndex < 3)) addShield(a, actor.maxHp * (ef.value ?? 0.25), turn, events);
          break;
        case 'rage_add_self':
          addRage(actor, ef.value ?? 20, turn, events);
          break;
        case 'rage_add_carry': {
          const c = [...allies].sort((a, b) => b.stats.atk - a.stats.atk)[0];
          if (c) addRage(c, ef.value ?? 25, turn, events);
          break;
        }
        case 'rage_add_allies': {
          const list = ef.target === 'carry'
            ? [...allies].sort((a, b) => b.stats.atk - a.stats.atk).slice(0, ef.count ?? 2)
            : allies;
          for (const a of list) addRage(a, ef.value ?? 25, turn, events);
          break;
        }
        case 'rage_drain': {
          const recips = ef.target === 'back_enemies' ? enemies.filter((e) => e.slotIndex >= 3) : ef.target === 'all_enemies' ? enemies : targets;
          for (const r of recips) {
            const drained = Math.abs(addRage(r, -(ef.value ?? 20), turn, events));
            if (drained > 0 && actor.accessories.includes(71)) addRage(actor, Math.round(drained * 0.5), turn, events);
          }
          break;
        }
        case 'rage_steal':
          for (const r of targets) {
            const drained = Math.abs(addRage(r, -(ef.value ?? 20), turn, events));
            if (drained > 0) addRage(actor, drained, turn, events);
          }
          break;
        case 'dispel_buff':
        case 'steal_buff': {
          const recips = ef.target === 'all_enemies' ? enemies : targets;
          for (const r of recips) {
            const buff = r.statuses.find((s) => s.isBuff && s.id !== 'invincible');
            if (buff) {
              r.statuses = r.statuses.filter((s) => s !== buff);
              if (ef.type === 'steal_buff') actor.statuses.push({ ...buff });
              if (actor.accessories.includes(72)) {
                applyRawDamage(actor, r, r.maxHp * 0.08, turn, events, false, true, 'Shatter Seal');
              }
            }
          }
          break;
        }
        case 'cleanse': {
          const r = ef.target === 'self' ? actor : [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (r) cleanseUnit(r, ef.count ?? 1, turn, events);
          break;
        }
        case 'cleanse_team':
          for (const a of allies) cleanseUnit(a, ef.count ?? 1, turn, events);
          break;
        case 'strip_shield':
          for (const r of targets) r.shield = 0;
          break;
        case 'convert_shield_heal': {
          let total = 0;
          for (const r of targets) {
            total += r.shield;
            r.shield = 0;
          }
          if (total > 0) addHeal(actor, actor, total, turn, events);
          break;
        }
        case 'convert_shield_true':
          for (const r of targets) {
            if (r.shield > 0) {
              const s = r.shield;
              r.shield = 0;
              applyRawDamage(actor, r, s, turn, events, false, true, 'Alchemical Shatter', true);
            }
          }
          break;
        case 'detonate_burn':
          for (const r of targets) {
            const b = r.statuses.find((s) => s.id === 'burn');
            if (b) {
              const pop = Math.round(r.maxHp * b.value * b.stacks * b.duration);
              r.statuses = r.statuses.filter((s) => s.id !== 'burn');
              applyRawDamage(actor, r, pop, turn, events, false, true, 'Pyre Detonation');
            }
          }
          break;
        case 'extend_dots':
          for (const r of enemies) {
            r.statuses.filter((s) => s.isDoT).forEach((s) => {
              s.duration += 1;
            });
          }
          break;
        case 'revive_ally': {
          const dead = units.find((u) => u.side === actor.side && !u.alive);
          if (dead) {
            dead.alive = true;
            dead.hp = Math.round(dead.maxHp * (ef.value ?? 0.45));
            dead.rage = Math.min(dead.rageCap, 50);
            events.push({ type: 'revive', turn, targetUid: dead.uid, targetName: dead.name, text: `${actor.name} revives ${dead.name}!` });
          }
          break;
        }
        case 'invert_buffs':
          for (const r of targets) invertUnitBuffs(r, turn, events);
          break;
        case 'swap_rows':
          for (const e of enemies) e.slotIndex = e.slotIndex < 3 ? e.slotIndex + 3 : e.slotIndex - 3;
          break;
        case 'true_dmg_max_hp':
          for (const r of targets) applyRawDamage(actor, r, r.maxHp * (ef.value ?? 0.05), turn, events, false, true);
          break;
        default:
          break;
      }
    }
  };

  const castFormationSkill = (side: 'ally' | 'enemy', turn: number) => {
    const fId = side === 'ally' ? opts.allyFormationId : opts.enemyFormationId ?? 'ars_goetia';
    const form = getFormation(fId);
    const allies = units.filter((u) => u.side === side && u.alive);
    const enemies = units.filter((u) => u.side !== side && u.alive);
    const power = 1 + ((opts.allyFormationEngraving ?? 1) - 1) * 0.12 + (allies.some((a) => a.mythicSyncAuraId === 31) ? 0.3 : 0);
    const events: BattleEvent[] = [{
      type: 'formation_cast',
      turn,
      actorName: form.name,
      skillName: form.skillName,
      skillType: 'formation',
      text: `${side === 'ally' ? 'SOLOMON RING' : 'ENEMY RING'}: ${form.name} — ${form.skillName}!`,
    }];

    if (fId === 'ars_goetia') {
      const teamAtk = allies.reduce((s, a) => s + a.stats.atk, 0) * 0.18 * power;
      enemies.forEach((e) => applyRawDamage(null, e, teamAtk, turn, events, false, true, form.skillName));
      allies.forEach((a) => applyStatus(null, a, 'armor_pen_up', 2, 0.2, 1, turn, events));
    } else if (fId === 'ars_theurgia') {
      [...allies].sort((a, b) => b.stats.atk - a.stats.atk).slice(0, 3).forEach((a) => addRage(a, Math.round(35 * power), turn, events));
      allies.forEach((a) => applyStatus(null, a, 'spd_up', 2, 0.2, 1, turn, events));
      enemies.filter((e) => e.slotIndex < 3).forEach((e) => addRage(e, -20, turn, events));
    } else if (fId === 'ars_paulina') {
      allies.forEach((a) => {
        addHeal(null, a, a.maxHp * 0.22 * power, turn, events);
        cleanseUnit(a, 2, turn, events);
        addShield(a, a.maxHp * 0.12 * power, turn, events);
      });
    } else if (fId === 'ars_almadel') {
      enemies.slice(0, 3).forEach((e) => {
        applyStatus(null, e, 'def_down', 2, 0.25, 1, turn, events);
        applyStatus(null, e, 'wound', 2, 0.5, 1, turn, events);
        applyStatus(null, e, 'silence', 1, 1, 0.45, turn, events);
      });
    } else if (fId === 'ars_notoria') {
      allies.forEach((a) => {
        applyStatus(null, a, 'crit_up', 2, 0.25, 1, turn, events);
        applyStatus(null, a, 'crit_dmg_up', 2, 0.3, 1, turn, events);
        addRage(a, 25, turn, events);
      });
    }

    if (side === 'ally') allyRingEnergy = 0;
    else enemyRingEnergy = 0;
    pushFrame(turn, `${side}_ring`, 'formation', `${form.name}: ${form.skillName}`, events);
  };

  const executeHeroAction = (
    actor: BattleUnit,
    turn: number,
    forceRage = false,
    rageDmgScale = 1,
    isExtraNormal = false,
  ): boolean => {
    if (!actor.alive) return false;
    const def = getHeroDef(actor.heroId);
    const silenced = hasStatus(actor, 'silence') || hasStatus(actor, 'polymorph');
    const canRage =
      (forceRage || (actor.rage >= 100 && !silenced)) &&
      actor.rageCastsThisTurn < HARD_CAPS.maxRagePerHeroPerTurn;
    const isRage = canRage && !isExtraNormal;
    const skill = isRage ? def.rage : def.normal;

    const events: BattleEvent[] = [];
    let isOverflow = false;
    let overflowBonusPct = 0;
    let rageMult = 1;

    if (isRage) {
      const ov = getRageOverflowBonus(actor.rage, actor.accessories.includes(86));
      rageMult = ov.mult;
      isOverflow = ov.isOverflow;
      overflowBonusPct = ov.bonusPct;
      actor.rageCastsThisTurn += 1;
      if (!forceRage) {
        actor.rage = 0;
        if (actor.mythicSyncAuraId === 26) actor.rage = 35;
        else if (actor.mythicSubIds.includes(26)) actor.rage = 8;
      }
      if (actor.side === 'ally') allyRingEnergy = Math.min(100, allyRingEnergy + 18);
      else enemyRingEnergy = Math.min(100, enemyRingEnergy + 18);
      if (actor.accessories.includes(96)) {
        actor.hp = Math.max(1, Math.round(actor.hp * 0.85));
      }
    } else if (!isExtraNormal) {
      const normalRageGain = 50;
      addRage(actor, normalRageGain, turn, events);
      if (actor.side === 'ally') allyRingEnergy = Math.min(100, allyRingEnergy + 8);
      else enemyRingEnergy = Math.min(100, enemyRingEnergy + 8);
    }

    events.push({
      type: 'action',
      turn,
      actorUid: actor.uid,
      actorName: actor.name,
      heroId: actor.heroId,
      tier: actor.tier,
      element: actor.element,
      skillType: isRage ? 'rage' : 'normal',
      skillName: skill.name,
      isOverflow,
      overflowBonusPct,
      text: `${actor.name} casts [${isRage ? 'RAGE' : 'NORMAL'}] ${skill.name}${isOverflow ? ` (+${Math.round(overflowBonusPct * 100)}% OVERFLOW)` : ''}`,
    });

    // Baal Normal: Random 1 of 3 heads
    if (!isRage && actor.heroId === 1) {
      const roll = Math.floor(rng() * 3);
      if (roll === 0) applyStatus(actor, actor, 'spd_up', 2, 0.15, 1, turn, events);
      else if (roll === 2) addRage(actor, 25, turn, events);
      // Toad poison applied on hit below
    }

    const targets = selectTargets(actor, skill.pattern, skill.pattern.startsWith('single'));
    const hits = skill.hits ?? 1;
    let totalDealt = 0;
    let anyKill = false;
    const isSingleRage = isRage && skill.pattern.startsWith('single');
    const isAoE = targets.length >= 3;

    for (let h = 0; h < hits; h++) {
      for (const target of targets) {
        if (!target.alive) continue;
        if (skill.multiplier <= 0) continue;

        // Dodge check
        const undodgeable =
          actor.heroId === 2 ||
          actor.mythicSyncAuraId === 24 ||
          (actor.accessories.includes(79) && target.slotIndex >= 3);
        const blindMiss = hasStatus(actor, 'blind') ? 0.5 : 0;
        const targetDodge = undodgeable
          ? 0
          : Math.min(
              HARD_CAPS.maxDodgeRate,
              target.stats.dodge + getStatusSum(target, 'dodge_up') + (hasStatus(target, 'stealth') ? 0.5 : 0) - actor.stats.acc,
            );
        if (rng() < Math.max(blindMiss, targetDodge)) {
          events.push({ type: 'dodge', turn, actorUid: actor.uid, targetUid: target.uid, targetName: target.name, text: `${target.name} DODGED!` });
          if (target.heroId === 6) target.valeforDodgeStacks = Math.min(3, target.valeforDodgeStacks + 1);
          if (target.mythicSyncAuraId === 20) addRage(target, 20, turn, events);
          if (target.heroId === 51) {
            const cDmg = calculateDamage({
              atk: effectiveAtk(target, units),
              skillMult: 1.0,
              targetDef: effectiveDef(actor, units),
              targetLevel: actor.level,
              armorPenPct: target.stats.armorPen,
              flatArmorPen: target.stats.flatArmorPen,
              isCrit: false,
              critDmgBonus: 0,
              targetCritDmgRes: 0,
              elemMult: 1,
              rageMult: 1,
              dmgUp: 0,
              targetDmgRed: actor.stats.dmgRed,
              rand: 1,
            });
            applyRawDamage(target, actor, cDmg, turn, events, false, false, 'Shadow Counter');
          }
          continue;
        }

        const elem = getElementalMultiplier(actor.element, target.element);
        let critRate = actor.stats.critRate + getStatusSum(actor, 'crit_up') + actor.swordIntentStacks * 0.04;
        if (actor.heroId === 8 && def.passiveTags.includes('crit_20')) critRate += 0.2;
        if (actor.heroId === 63 && !isRage) critRate += 0.2;
        if (actor.accessories.includes(81) && hasStatus(actor, 'spd_up')) critRate += 0.1;

        const autoCrit =
          (actor.heroId === 62 && h === 1 && target.hp / target.maxHp < 0.5) ||
          (actor.accessories.includes(76) && (hasStatus(target, 'stun') || hasStatus(target, 'paralyze'))) ||
          (actor.has10StarSetId === 'yamata_dance' && actor.swordIntentStacks >= 5);
        const immuneCrit = target.mythicSyncAuraId === 13 && turn <= 2;
        const isCrit = !immuneCrit && (autoCrit || rng() < critRate);

        let armorPen = actor.stats.armorPen + getStatusSum(actor, 'armor_pen_up') + (skill.ignoreDefPct ?? 0);
        if (actor.heroId === 35 && isRage && target.role === 'Tanker') armorPen += 0.5;
        if (actor.accessories.includes(79) && target.slotIndex >= 3) armorPen += 0.25;
        if (actor.has10StarSetId === 'yamata_dance' && actor.swordIntentStacks >= 5) armorPen += 0.5;

        let dmgUp = actor.stats.dmgUp + actor.berserkStacks * 0.1 + actor.ragnarokStacks * 0.12;
        if (actor.lastActionWasRage && !isRage && actor.accessories.includes(84)) dmgUp += 1.0;
        if (isSingleRage && actor.accessories.includes(61)) dmgUp += 0.25;
        if (actor.heroId === 62 && (target.shield > 0 || target.statuses.filter((s) => s.isBuff).length > 2)) dmgUp += 0.25;
        if (actor.heroId === 40 && (target.tier === 'UR' || target.tier === 'SP')) dmgUp += 0.2;
        if (actor.heroId === 33 && target.element === 'Fire') dmgUp += 0.2;
        if (hasStatus(target, 'charm') && units.some((a) => a.side === actor.side && a.alive && a.heroId === 56)) dmgUp += 0.25;
        if ((hasStatus(target, 'charm') || hasStatus(target, 'panic')) && actor.accessories.includes(82)) dmgUp += 0.35;
        if (skill.bonusDmgVsStatus) {
          const cond = skill.bonusDmgVsStatus.status;
          const match =
            cond === 'tanker'
              ? target.role === 'Tanker'
              : cond === 'shielded'
                ? target.shield > 0
                : cond === 'debuffed'
                  ? target.statuses.some((s) => !s.isBuff)
                  : hasStatus(target, cond);
          if (match) dmgUp += skill.bonusDmgVsStatus.pct;
        }
        if (actor.mythicSubIds.includes(3) && target.hp / target.maxHp < 0.4) dmgUp += 0.08;
        if (actor.mythicSubIds.includes(7) && target.statuses.some((s) => !s.isBuff)) dmgUp += 0.1;

        let critDmgBonus = actor.stats.critDmg + getStatusSum(actor, 'crit_dmg_up') + actor.asmodeusCritStacks * 0.05;
        if (isAoE && isRage && actor.accessories.includes(62)) critDmgBonus += 0.2;
        if (actor.heroId === 14 && hasStatus(target, 'bleed')) critDmgBonus += 0.25;

        let targetDmgRed = target.stats.dmgRed + getStatusSum(target, 'dmg_red');
        if (isAoE) targetDmgRed += target.stats.aoeDmgRed + (units.some((a) => a.side === target.side && a.alive && a.heroId === 45 && a.slotIndex < 3) ? 0.2 : 0);
        if (hasStatus(target, 'taunt') && target.accessories.includes(69)) targetDmgRed += 0.2;
        if (target.heroId === 64 && (actor.element === 'Dark' || actor.role === 'Control')) targetDmgRed += 0.25;

        const rand = 0.95 + rng() * 0.1;
        const dmg = calculateDamage({
          atk: effectiveAtk(actor, units),
          skillMult: skill.multiplier * rageDmgScale,
          targetDef: effectiveDef(target, units),
          targetLevel: target.level,
          armorPenPct: armorPen,
          flatArmorPen: actor.stats.flatArmorPen,
          isCrit,
          critDmgBonus,
          targetCritDmgRes: target.stats.critDmgRes + (target.heroId === 20 ? 0.3 : 0),
          elemMult: elem.dmgMult,
          rageMult,
          dmgUp,
          targetDmgRed,
          rand,
          trueDamage: actor.accessories.includes(96) && isRage,
        });

        const killed = applyRawDamage(
          actor,
          target,
          dmg,
          turn,
          events,
          isCrit,
          actor.accessories.includes(96) && isRage,
          skill.name,
          isSingleRage && actor.accessories.includes(61),
          isSingleRage && actor.accessories.includes(93),
        );
        totalDealt += dmg;
        if (killed) anyKill = true;

        // Lifesteal
        const ls = actor.stats.lifesteal + actor.baalATKStacks * 0.12;
        if (ls > 0 && dmg > 0) addHeal(actor, actor, dmg * ls, turn, events);

        // Baal Normal Toad poison
        if (!isRage && actor.heroId === 1 && rng() < 0.4 && target.alive) {
          applyStatus(actor, target, 'poison', 2, 0.06, 0.85, turn, events);
        }

        // Tartarus 4pc Crit missing-HP True Dmg
        if (isCrit && actor.has4PcSetId === 'tartarus_inferno' && target.alive) {
          const td = Math.round((target.maxHp - target.hp) * 0.2);
          if (td > 0) applyRawDamage(actor, target, td, turn, events, false, true, 'Tartarus Ember');
        }
        // Mythic 03 Execute <20% HP
        if (actor.mythicSyncAuraId === 3 && target.alive && target.hp / target.maxHp < 0.2) {
          applyRawDamage(actor, target, target.hp, turn, events, false, true, 'Execute');
        }
        // Olympus 4pc bonus lightning
        if (actor.has4PcSetId === 'olympus_thunder' && target.alive && rng() < 0.4) {
          const z = Math.round(actor.stats.atk * 0.45);
          applyRawDamage(actor, target, z, turn, events, false, false, 'Olympus Bolt');
        }
      }
    }

    // Skill side effects
    applyEffectList(actor, targets, skill.effects, totalDealt, turn, events);

    // Asmodeus SP Rage 50% gamble for +15% max HP True Dmg & +50 Rage refund
    if (isRage && actor.heroId === 32 && rng() < 0.5) {
      events.push({ type: 'status_add', turn, actorUid: actor.uid, text: `Asmodeus WINS THE GAMBLE! (+15% max HP True Dmg & +50 Rage)` });
      for (const e of units.filter((u) => u.side !== actor.side && u.alive)) {
        applyRawDamage(actor, e, e.maxHp * 0.15, turn, events, false, true, 'Gambler of Ruin');
      }
      addRage(actor, 50, turn, events);
    }

    // Yamata Dance stack
    if (actor.has4PcSetId === 'yamata_dance') {
      actor.swordIntentStacks = Math.min(5, actor.swordIntentStacks + 1);
    }
    // #85 Broken Hourglass
    if (isRage && targets.length >= 4 && actor.accessories.includes(85)) {
      addRage(actor, 35, turn, events);
      targets.forEach((t) => applyStatus(actor, t, 'spd_down', 2, 0.1, 1, turn, events));
    }
    // #75 Butcher Crown
    if (isRage && anyKill && actor.accessories.includes(75)) {
      actor.acc75Stacks = Math.min(3, actor.acc75Stacks + 1);
    }
    // Eden 10★ Aura cleanse on Rage
    if (isRage && actor.has10StarSetId === 'eden_radiance') {
      units.filter((u) => u.side === actor.side && u.alive).forEach((a) => cleanseUnit(a, 1, turn, events));
    }
    // Mythic 28 Blessing Aura
    if (isRage && actor.mythicSyncAuraId === 28) {
      units.filter((u) => u.side === actor.side && u.alive).forEach((a) => {
        addHeal(actor, a, a.maxHp * 0.15, turn, events);
        cleanseUnit(a, 1, turn, events);
      });
    }

    actor.lastActionWasRage = isRage;
    pushFrame(turn, actor.uid, isRage ? 'rage' : 'normal', skill.name, events);

    // #88 Twin-Shadow Gauntlet double-cast Normal
    if (!isRage && !isExtraNormal && actor.alive && actor.accessories.includes(88) && rng() < 0.35) {
      executeHeroAction(actor, turn, false, 0.85, true);
    }
    // Andras UR: extra Rage at 70% dmg on Rage kill (max 2 Rage/turn cap)
    if (isRage && anyKill && actor.heroId === 63 && !actor.extraRageKillUsedThisTurn && actor.alive) {
      actor.extraRageKillUsedThisTurn = true;
      executeHeroAction(actor, turn, true, 0.7, false);
    }
    // Mythic 08 Twin-Strike follow-up
    if (isRage && actor.mythicSyncAuraId === 8 && actor.alive && rng() < 1) {
      const fTarget = units.find((u) => u.side !== actor.side && u.alive);
      if (fTarget) {
        const fev: BattleEvent[] = [];
        applyRawDamage(actor, fTarget, actor.stats.atk * 0.6, turn, fev, false, false, 'Twin-Strike');
        pushFrame(turn, actor.uid, 'normal', 'Twin-Strike Follow-up', fev);
      }
    }

    return true;
  };

  // ==================== BATTLE START PASSIVES ====================
  const startEvents: BattleEvent[] = [];
  for (const u of units) {
    if (u.has4PcSetId === 'golden_duat') addShield(u, u.maxHp * 0.25, 1, startEvents);
    if (u.accessories.includes(35)) addShield(u, u.maxHp * 0.08, 1, startEvents);
    if (u.mythicSubIds.includes(11)) addShield(u, u.maxHp * 0.05, 1, startEvents);
    if (u.heroId === 36) {
      // Stolas Gem Shield same row
      const sameRow = units.filter((a) => a.side === u.side && (a.slotIndex < 3) === (u.slotIndex < 3));
      sameRow.forEach((a) => applyStatus(u, a, 'gem_shield', 3, 1, 1, 1, startEvents));
    }
    if (u.heroId === 13) {
      units.filter((e) => e.side !== u.side && e.slotIndex < 3).forEach((e) => addRage(e, -20, 1, startEvents));
    }
    if (u.heroId === 38) {
      units.filter((a) => a.side === u.side && a.slotIndex >= 3).forEach((a) => addShield(a, a.maxHp * 0.1, 1, startEvents));
    }
    if (u.heroId === 67) {
      units.filter((a) => a.side === u.side).forEach((a) => applyStatus(u, a, 'spd_up', 2, 0.1, 1, 1, startEvents));
    }
    if (u.heroId === 21) {
      const carry = [...units.filter((a) => a.side === u.side)].sort((a, b) => b.stats.atk - a.stats.atk)[0];
      if (carry) applyStatus(u, carry, 'atk_up', 3, 0.15, 1, 1, startEvents);
    }
    if (u.heroId === 3) {
      units.filter((a) => a.side === u.side).forEach((a) => applyStatus(u, a, 'eff_res_up', 2, 0.15, 1, 1, startEvents));
    }
    if (u.heroId === 11) {
      units.filter((a) => a.side === u.side).forEach((a) => applyStatus(u, a, 'eff_res_up', 2, 0.15, 1, 1, startEvents));
    }
  }
  if (startEvents.length > 0) {
    pushFrame(0, 'system', 'normal', 'Battle Start', startEvents);
  }

  // ==================== TURN LOOP (MAX 15 TURNS) ====================
  let winner: BattleResult['winner'] = 'draw';
  let turnsPlayed = 0;

  for (let turn = 1; turn <= maxTurns; turn++) {
    turnsPlayed = turn;
    for (const u of units) {
      u.rageCastsThisTurn = 0;
      u.hitRageThisTurn = 0;
      u.extraRageKillUsedThisTurn = false;
      if (u.edenBlockCd > 0) u.edenBlockCd -= 1;
      if (u.diceOfFateCd > 0) u.diceOfFateCd -= 1;
      if (u.has10StarSetId === 'ragnarok_apocalypse' && turn >= 3) {
        u.ragnarokStacks = Math.min(5, u.ragnarokStacks + 1);
      }
      if (u.mythicSyncAuraId === 1) {
        u.berserkStacks = Math.min(5, u.berserkStacks + 1);
      }
    }

    // Phenex Rebirth triggers at start of next turn!
    for (const u of units) {
      if (u.phenexPendingRevive && !u.alive) {
        u.phenexPendingRevive = false;
        u.alive = true;
        u.hp = Math.round(u.maxHp * 0.7);
        u.statuses = [];
        const revEvents: BattleEvent[] = [{
          type: 'revive',
          turn,
          targetUid: u.uid,
          targetName: u.name,
          heroId: u.heroId,
          tier: u.tier,
          text: `PHOENIX REBIRTH! ${u.name} rises at 70% HP & auto-casts Nirvana Conflagration!`,
        }];
        pushFrame(turn, u.uid, 'revive_auto', 'Nirvana Rebirth', revEvents);
        executeHeroAction(u, turn, true, 1.0, false);
      }
    }

    // Sort turn queue by effective SPD descending
    const order = [...units]
      .filter((u) => u.alive)
      .sort((a, b) => effectiveSpd(b, turn) - effectiveSpd(a, turn) || b.heroId - a.heroId);

    for (const actor of order) {
      if (!actor.alive) continue;
      if (units.filter((u) => u.side === 'ally' && (u.alive || u.phenexPendingRevive)).length === 0) {
        winner = 'enemy';
        break;
      }
      if (units.filter((u) => u.side === 'enemy' && (u.alive || u.phenexPendingRevive)).length === 0) {
        winner = 'ally';
        break;
      }

      // Check Ring triggers
      if (allyRingEnergy >= 100) castFormationSkill('ally', turn);
      if (enemyRingEnergy >= 100) castFormationSkill('enemy', turn);

      // Start-of-turn passives & DoTs
      const dotEvents: BattleEvent[] = [];
      if (actor.heroId === 8) cleanseUnit(actor, 1, turn, dotEvents);
      if (actor.heroId === 10) {
        const low = [...units.filter((a) => a.side === actor.side && a.alive)].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (low) addHeal(actor, low, low.maxHp * 0.08, turn, dotEvents);
      }
      if (actor.heroId === 71) {
        const highE = [...units.filter((e) => e.side !== actor.side && e.alive)].sort((a, b) => b.rage - a.rage)[0];
        const lowA = [...units.filter((a) => a.side === actor.side && a.alive)].sort((a, b) => a.rage - b.rage)[0];
        if (highE && lowA) {
          const moved = Math.abs(addRage(highE, -25, turn, dotEvents));
          if (moved > 0) addRage(lowA, moved, turn, dotEvents);
        }
      }
      if (actor.mythicSyncAuraId === 12) addHeal(actor, actor, actor.maxHp * 0.12, turn, dotEvents);

      // Process DoT & HoT ticks
      for (const s of [...actor.statuses]) {
        if (s.isDoT && actor.alive) {
          const dotAmt = Math.max(1, Math.round(actor.maxHp * s.value * s.stacks));
          applyRawDamage(null, actor, dotAmt, turn, dotEvents, false, true, s.label);
          if (s.id === 'burn') {
            units.filter((e) => e.side !== actor.side && e.alive && e.heroId === 32).forEach((as) => {
              as.asmodeusCritStacks += 1;
            });
          }
        } else if (s.id === 'hot' && actor.alive) {
          addHeal(actor, actor, actor.maxHp * s.value, turn, dotEvents);
        }
      }

      if (dotEvents.length > 0) {
        pushFrame(turn, actor.uid, 'normal', 'Status Tick', dotEvents);
      }
      if (!actor.alive) continue;

      // Hard CC skip check
      const stunned = hasStatus(actor, 'stun') || hasStatus(actor, 'freeze');
      if (!stunned) {
        executeHeroAction(actor, turn);
      } else {
        pushFrame(turn, actor.uid, 'normal', 'Stunned', [
          { type: 'action', turn, actorUid: actor.uid, actorName: actor.name, text: `${actor.name} is STUNNED and skips turn!` },
        ]);
      }

      // Tick down status durations
      actor.statuses = actor.statuses
        .map((s) => ({ ...s, duration: s.duration - 1 }))
        .filter((s) => s.duration > 0);
    }

    const aliveAllies = units.filter((u) => u.side === 'ally' && (u.alive || u.phenexPendingRevive)).length;
    const aliveEnemies = units.filter((u) => u.side === 'enemy' && (u.alive || u.phenexPendingRevive)).length;
    if (aliveEnemies === 0) {
      winner = 'ally';
      break;
    }
    if (aliveAllies === 0) {
      winner = 'enemy';
      break;
    }
  }

  if (winner === 'draw') {
    const allyHp = units.filter((u) => u.side === 'ally').reduce((s, u) => s + u.hp, 0);
    const enemyHp = units.filter((u) => u.side === 'enemy').reduce((s, u) => s + u.hp, 0);
    winner = allyHp >= enemyHp ? 'ally' : 'enemy';
  }

  log.push({
    type: 'battle_end',
    turn: turnsPlayed,
    text: winner === 'ally' ? `VICTORY in ${turnsPlayed} turns!` : `DEFEAT after ${turnsPlayed} turns.`,
  });

  return {
    winner,
    turns: turnsPlayed,
    frames,
    log,
    finalAllies: units.filter((u) => u.side === 'ally'),
    finalEnemies: units.filter((u) => u.side === 'enemy'),
    totalAllyDamage,
    totalEnemyDamage,
  };
}
