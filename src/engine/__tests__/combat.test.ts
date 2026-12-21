import { describe, expect, it } from 'vitest';
import { ACCESSORIES } from '../../data/accessories';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { HARD_CAPS } from '../../data/constants';
import { EQUIPMENT_SETS, MYTHIC_SUB_EFFECTS } from '../../data/equipment';
import { FORMATIONS } from '../../data/formations';
import { ALL_HEROES, getHeroDef } from '../../data/heroes';
import {
  calculateDamage,
  calculateStatusHitRate,
  getElementalMultiplier,
  getRageOverflowBonus,
  simulateBattle,
} from '../combat';
import { openGiftBoxes, rollCappedGameplayDrop } from '../loot';
import { calculateCP, computeHeroStats, equipStarMultiplier, levelGrowthFactor } from '../stats';

describe('GDD Data Integrity', () => {
  it('contains exactly 72 Demons of Solomon with exact tier breakdown', () => {
    expect(ALL_HEROES).toHaveLength(72);
    expect(ALL_HEROES.filter((h) => h.tier === 'SP')).toHaveLength(8);
    expect(ALL_HEROES.filter((h) => h.tier === 'UR')).toHaveLength(16);
    expect(ALL_HEROES.filter((h) => h.tier === 'SSS+')).toHaveLength(24);
    expect(ALL_HEROES.filter((h) => h.tier === 'SSS')).toHaveLength(24);
    const ids = new Set(ALL_HEROES.map((h) => h.id));
    expect(ids.size).toBe(72);
  });

  it('contains 10 equipment sets, 32 mythic sub-effects, 96 accessories, 5 formations, 10 stages', () => {
    expect(EQUIPMENT_SETS).toHaveLength(10);
    expect(MYTHIC_SUB_EFFECTS).toHaveLength(32);
    expect(ACCESSORIES).toHaveLength(96);
    expect(ACCESSORIES.filter((a) => a.quality === 1)).toHaveLength(32);
    expect(ACCESSORIES.filter((a) => a.quality === 2)).toHaveLength(28);
    expect(ACCESSORIES.filter((a) => a.quality === 3)).toHaveLength(24);
    expect(ACCESSORIES.filter((a) => a.quality === 4)).toHaveLength(12);
    expect(FORMATIONS).toHaveLength(5);
    expect(CAMPAIGN_STAGES).toHaveLength(10);
  });
});

describe('Combat Math Formulas & Hard Caps', () => {
  it('follows the 4-cycle and Light<->Dark elemental counter rules', () => {
    expect(getElementalMultiplier('Fire', 'Wind').dmgMult).toBe(1.2);
    expect(getElementalMultiplier('Wind', 'Lightning').dmgMult).toBe(1.2);
    expect(getElementalMultiplier('Lightning', 'Water').dmgMult).toBe(1.2);
    expect(getElementalMultiplier('Water', 'Fire').dmgMult).toBe(1.2);
    expect(getElementalMultiplier('Wind', 'Fire').dmgMult).toBe(0.85);
    expect(getElementalMultiplier('Light', 'Dark').dmgMult).toBe(1.2);
    expect(getElementalMultiplier('Dark', 'Light').dmgMult).toBe(1.2);
    expect(getElementalMultiplier('Light', 'Fire').dmgMult).toBe(1.0);
  });

  it('computes Rage Overflow bonuses accurately (200 cap & 250 with #86)', () => {
    expect(getRageOverflowBonus(100).bonusPct).toBe(0);
    expect(getRageOverflowBonus(150).bonusPct).toBe(0.2);
    expect(getRageOverflowBonus(200).bonusPct).toBe(0.4);
    expect(getRageOverflowBonus(250, false).bonusPct).toBe(0.4); // capped at 200
    expect(getRageOverflowBonus(250, true).bonusPct).toBe(0.9); // 6 steps * 15%
  });

  it('computes True Damage bypassing DEF mitigation', () => {
    const base = {
      atk: 1000,
      skillMult: 1.5,
      targetDef: 600,
      targetLevel: 20,
      armorPenPct: 0,
      flatArmorPen: 0,
      isCrit: false,
      critDmgBonus: 0,
      targetCritDmgRes: 0,
      elemMult: 1,
      rageMult: 1,
      dmgUp: 0,
      targetDmgRed: 0,
      rand: 1,
    };
    const std = calculateDamage({ ...base, trueDamage: false });
    const tru = calculateDamage({ ...base, trueDamage: true });
    expect(tru).toBe(1500);
    expect(std).toBeLessThan(tru);
  });

  it('clamps Status Hit Rate to [10%, 95%] and enforces DmgRed/Dodge hard caps', () => {
    expect(calculateStatusHitRate(0.01, 0, 5)).toBe(0.1);
    expect(calculateStatusHitRate(0.9, 2, 0)).toBe(0.95);
    const baal = getHeroDef(1);
    const { stats } = computeHeroStats(baal, 1, 0, 0, [], [5, 11, 24]);
    expect(stats.dmgRed).toBeLessThanOrEqual(HARD_CAPS.maxDamageReduction);
    expect(stats.dodge).toBeLessThanOrEqual(HARD_CAPS.maxDodgeRate);
  });

  it('computes level growth, star milestones, and CP formula correctly', () => {
    expect(levelGrowthFactor(1)).toBe(1);
    expect(equipStarMultiplier(0)).toBe(1);
    expect(equipStarMultiplier(5)).toBeCloseTo(1.55); // 1 + 0.4 + 0.15
    expect(equipStarMultiplier(10)).toBeCloseTo(2.15); // 1 + 0.8 + 0.35
    expect(calculateCP(1000, 200, 100, 100, 0)).toBe(200 + 500 + 180 + 1500);
  });
});

describe('Vertical-Slice Heroes 6v6 Combat Simulation', () => {
  it('simulates #1 Baal SP, #37 Phenex UR, #34 Furfur SSS+, and #70 Seere SSS cleanly', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const result = simulateBattle({
      allies: [
        { uid: 'a1', side: 'ally', slotIndex: 0, heroId: 1, level: 25, star: 5, accessories: [86] },
        { uid: 'a2', side: 'ally', slotIndex: 1, heroId: 37, level: 25, star: 3 },
        { uid: 'a3', side: 'ally', slotIndex: 3, heroId: 34, level: 25, star: 3 },
        { uid: 'a4', side: 'ally', slotIndex: 4, heroId: 70, level: 25, star: 3 },
      ],
      enemies: [
        { uid: 'e1', side: 'enemy', slotIndex: 0, heroId: 60, level: 22, star: 2 },
        { uid: 'e2', side: 'enemy', slotIndex: 1, heroId: 48, level: 22, star: 2 },
        { uid: 'e3', side: 'enemy', slotIndex: 3, heroId: 58, level: 22, star: 2 },
        { uid: 'e4', side: 'enemy', slotIndex: 4, heroId: 4, level: 22, star: 2 },
      ],
      allyFormationId: 'ars_goetia',
      rng,
    });

    expect(result.turns).toBeGreaterThanOrEqual(1);
    expect(result.turns).toBeLessThanOrEqual(HARD_CAPS.maxTurns);
    expect(['ally', 'enemy']).toContain(result.winner);
    expect(result.frames.length).toBeGreaterThan(0);
    expect(result.totalAllyDamage).toBeGreaterThan(0);
  });

  it('triggers Phenex rebirth passive once on lethal death', () => {
    const res = simulateBattle({
      allies: [{ uid: 'ph', side: 'ally', slotIndex: 0, heroId: 37, level: 10, star: 0 }],
      enemies: [{ uid: 'ba', side: 'enemy', slotIndex: 0, heroId: 1, level: 40, star: 5 }],
      allyFormationId: 'ars_paulina',
      rng: () => 0.1,
    });
    const revived = res.log.some((e) => e.type === 'revive' && e.targetName === 'Phenex');
    expect(revived).toBe(true);
  });
});

describe('Economy Hard Caps & Gift Box Pity', () => {
  it('enforces normal drop caps (Eq <= Q4, Acc <= Q2)', () => {
    for (let i = 0; i < 100; i++) {
      const drop = rollCappedGameplayDrop(7, 4);
      if (drop.equipment) expect(drop.equipment.quality).toBeLessThanOrEqual(4);
      if (drop.accessoryId) {
        const acc = ACCESSORIES.find((a) => a.id === drop.accessoryId)!;
        expect(acc.quality).toBeLessThanOrEqual(2);
      }
    }
  });

  it('guarantees Mythic/Legendary on Q4 Box pity at 80', () => {
    const out = openGiftBoxes('q4', 1, 0, 79, () => 0.99);
    expect(out.rewards).toHaveLength(1);
    expect(out.rewards[0].isPity).toBe(true);
    expect(out.rewards[0].isVip).toBe(true);
    expect(out.newPityQ4).toBe(0);
  });
});
