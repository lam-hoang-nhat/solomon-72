import type { EquipmentSetDef, EquipSlot, MythicSubEffectDef } from '../types/game';

export const EQUIP_BASE_STATS: Record<
  EquipSlot,
  { hp: number; atk: number; def: number; spd: number; effectRes: number; label: string }
> = {
  weapon: { hp: 0, atk: 120, def: 0, spd: 0, effectRes: 0, label: 'Weapon' },
  armor: { hp: 1100, atk: 0, def: 0, spd: 0, effectRes: 0, label: 'Armor' },
  helm: { hp: 0, atk: 0, def: 85, spd: 0, effectRes: 0.06, label: 'Crown / Helm' },
  boots: { hp: 0, atk: 0, def: 0, spd: 8, effectRes: 0, label: 'Boots' },
};

export const EQUIPMENT_SETS: EquipmentSetDef[] = [
  {
    id: 'olympus_thunder',
    name: 'Olympus Thunder',
    mythology: 'Greek',
    color: '#00B8D4',
    pc2Desc: '+15% SPD',
    pc4Desc: '25–55% chance bonus Lightning (30–65% ATK)',
    aura10Desc: 'Turn start zap 2 enemies (-15% SPD, -10 Rage)',
    pc2Stat: { spd: 0.15 },
  },
  {
    id: 'valhalla_warsoul',
    name: 'Valhalla War-Soul',
    mythology: 'Norse',
    color: '#DC2626',
    pc2Desc: '+18% ATK',
    pc4Desc: 'Lower HP = up to +20–50% ATK & Lifesteal',
    aura10Desc: 'Survive 1st lethal hit at 1 HP, immune rest of turn + counter',
    pc2Stat: { atk: 0.18 },
  },
  {
    id: 'golden_duat',
    name: 'Golden Duat',
    mythology: 'Egyptian',
    color: '#CA8A04',
    pc2Desc: '+20% HP',
    pc4Desc: 'Start Shield 15–35% HP (+30% EffRes while shielded)',
    aura10Desc: 'Every 2 turns regenerate 50% Shield & cleanse 1 debuff',
    pc2Stat: { hp: 0.2 },
  },
  {
    id: 'tartarus_inferno',
    name: 'Tartarus Inferno',
    mythology: 'Underworld',
    color: '#EA580C',
    pc2Desc: '+18% Crit Rate',
    pc4Desc: 'Crits deal 15–40% missing-HP True Dmg',
    aura10Desc: 'Rage Skill inflicts uncleansable Burn (8% max HP/t, 2t) to front row',
    pc2Stat: { critRate: 0.18 },
  },
  {
    id: 'yamata_dance',
    name: 'Yamata Dance',
    mythology: 'Japanese',
    color: '#9333EA',
    pc2Desc: '+20% Dodge',
    pc4Desc: 'Dodge/Normal stacks Sword Intent (+5% ATK, +4% Crit, max 5)',
    aura10Desc: 'At 5 stacks, next hit auto-crits & ignores 50% DEF',
    pc2Stat: { dodge: 0.2 },
  },
  {
    id: 'abyssal_atlantis',
    name: 'Abyssal Atlantis',
    mythology: 'Oceanic',
    color: '#0284C7',
    pc2Desc: '+20% Healing',
    pc4Desc: 'Heal/Shield grants ally +10–25% DEF (2t)',
    aura10Desc: 'Turn start heal team 6% HP; overheal converts to Shield (1t)',
    pc2Stat: { healingBoost: 0.2 },
  },
  {
    id: 'eden_radiance',
    name: 'Eden Radiance',
    mythology: 'Celestial',
    color: '#EAB308',
    pc2Desc: '+20% EffRes',
    pc4Desc: 'Block 1st CC every 3–2 turns & gain +25 Rage',
    aura10Desc: 'Rage Skill cleanses 1 debuff on all allies',
    pc2Stat: { effectRes: 0.2 },
  },
  {
    id: 'shennong_provinces',
    name: 'Nine-Provinces Shennong',
    mythology: 'Eastern',
    color: '#16A34A',
    pc2Desc: '+18% DEF',
    pc4Desc: 'Reflect 12–30% dmg & 30% chance -15% ATK',
    aura10Desc: '-25% AoE dmg taken & absorb 15% dmg for lowest-HP ally',
    pc2Stat: { def: 0.18 },
  },
  {
    id: 'chaos_babel',
    name: 'Chaos of Babel',
    mythology: 'Mesopotamian',
    color: '#6D28D9',
    pc2Desc: '+25% Effect Hit',
    pc4Desc: '+10–25% CC/Debuff hit; CC targets take +15% dmg',
    aura10Desc: 'Inflicting CC drains 20 Rage & blocks buffs (1t)',
    pc2Stat: { effectHit: 0.25 },
  },
  {
    id: 'ragnarok_apocalypse',
    name: 'Ragnarök Apocalypse',
    mythology: 'Norse End',
    color: '#18181B',
    pc2Desc: '+25% Crit Dmg',
    pc4Desc: 'Kill restores 30–60 Rage & +15% next hit dmg',
    aura10Desc: 'From Turn 3+, gain +12% permanent dmg/turn (max 5)',
    pc2Stat: { critDmg: 0.25 },
  },
];

export const MYTHIC_SUB_EFFECTS: MythicSubEffectDef[] = [
  // Offense 01–08
  { id: 1, code: '01', name: 'Berserk', category: 'Offense', singleDesc: '+6% dmg', auraDesc: '+10% dmg/t, max 50%', statBonus: { dmgUp: 0.06 } },
  { id: 2, code: '02', name: 'Sunder', category: 'Offense', singleDesc: '+6% Pen', auraDesc: '35% Pen, 2x Shield break', statBonus: { armorPen: 0.06 } },
  { id: 3, code: '03', name: 'Execute', category: 'Offense', singleDesc: '+8% dmg <40% HP', auraDesc: 'Execute <20% HP', statBonus: { dmgUp: 0.03 } },
  { id: 4, code: '04', name: 'Tyrant', category: 'Offense', singleDesc: '+8% CritDmg', auraDesc: 'Crit splashes 20% to 2 enemies', statBonus: { critDmg: 0.08 } },
  { id: 5, code: '05', name: 'Bloodfeast', category: 'Offense', singleDesc: '+5% Lifesteal', auraDesc: 'Overheal -> Shield', statBonus: { lifesteal: 0.05 } },
  { id: 6, code: '06', name: 'Smite', category: 'Offense', singleDesc: '15% +20% True Dmg on Normal', auraDesc: '10% max HP True Dmg bolt/action' },
  { id: 7, code: '07', name: 'Hellfire', category: 'Offense', singleDesc: '+10% vs Debuffed', auraDesc: 'Auto-Burn front row/t' },
  { id: 8, code: '08', name: 'Twin-Strike', category: 'Offense', singleDesc: '8% extra 30% hit', auraDesc: 'Rage Skill triggers 35% follow-up' },
  // Defense 09–16
  { id: 9, code: '09', name: 'Unyielding', category: 'Defense', singleDesc: '+6% DmgRed', auraDesc: 'Single hit capped at 35% max HP', statBonus: { dmgRed: 0.06 } },
  { id: 10, code: '10', name: 'Thorns', category: 'Defense', singleDesc: '+6% Reflect', auraDesc: '30% True Dmg Reflect', statBonus: { reflect: 0.06 } },
  { id: 11, code: '11', name: 'Aegis', category: 'Defense', singleDesc: '5% start Shield', auraDesc: '15% Shield/t, break stuns attacker' },
  { id: 12, code: '12', name: 'Regen', category: 'Defense', singleDesc: '3% HP/t', auraDesc: '12% HP/t + cleanse 1 DoT' },
  { id: 13, code: '13', name: 'Crit-Guard', category: 'Defense', singleDesc: '+10% CritRes', auraDesc: 'Immune to Crits for 2t', statBonus: { critDmgRes: 0.1 } },
  { id: 14, code: '14', name: 'Bulwark', category: 'Defense', singleDesc: '+5% AoE Red', auraDesc: 'Same-row -25% AoE dmg', statBonus: { aoeDmgRed: 0.05 } },
  { id: 15, code: '15', name: 'Absorb', category: 'Defense', singleDesc: '15% -10% attacker ATK', auraDesc: 'Convert 15% dmg taken to next ATK' },
  { id: 16, code: '16', name: 'Immortal', category: 'Defense', singleDesc: '<30% HP +12% DEF', auraDesc: 'Revive once at 50% HP + cleanse' },
  // Speed & Control 17–24
  { id: 17, code: '17', name: 'Swift', category: 'Speed & Control', singleDesc: '+6 SPD', auraDesc: '+35 SPD, immune to Slow', statBonus: { spd: 6 } },
  { id: 18, code: '18', name: 'Oppress', category: 'Speed & Control', singleDesc: '+6% EffHit', auraDesc: 'Enemies -20% EffRes', statBonus: { effectHit: 0.06 } },
  { id: 19, code: '19', name: 'Steadfast', category: 'Speed & Control', singleDesc: '+6% EffRes', auraDesc: 'Immune Stun/Silence/Charm 2t', statBonus: { effectRes: 0.06 } },
  { id: 20, code: '20', name: 'Mirage', category: 'Speed & Control', singleDesc: '+5% Dodge', auraDesc: '+25% Dodge, dodge grants +20 Rage & +10% ATK', statBonus: { dodge: 0.05 } },
  { id: 21, code: '21', name: 'Frost', category: 'Speed & Control', singleDesc: '10% -10% SPD', auraDesc: '40% Freeze attackers 1t' },
  { id: 22, code: '22', name: 'Plague', category: 'Speed & Control', singleDesc: '+10% DoT dmg', auraDesc: 'All enemy DoTs +1t duration' },
  { id: 23, code: '23', name: 'Soul-Lock', category: 'Speed & Control', singleDesc: '15% -15% enemy heal', auraDesc: 'Enemies -35% Healing' },
  { id: 24, code: '24', name: 'True-Sight', category: 'Speed & Control', singleDesc: '+6% Acc', auraDesc: 'Undodgeable, +25% vs Stealth', statBonus: { acc: 0.06 } },
  // Rage & Support 25–32
  { id: 25, code: '25', name: 'Fury', category: 'Rage & Support', singleDesc: '+10 start Rage', auraDesc: 'Start with +100 Rage', statBonus: { startRage: 10 } },
  { id: 26, code: '26', name: 'Cycle', category: 'Rage & Support', singleDesc: 'Keep 8 Rage after cast', auraDesc: 'Refund 35 Rage after cast' },
  { id: 27, code: '27', name: 'Drain', category: 'Rage & Support', singleDesc: '20% -10 Rage on Normal', auraDesc: 'All skills -20 Rage & block hit-Rage' },
  { id: 28, code: '28', name: 'Blessing', category: 'Rage & Support', singleDesc: '+6% Healing', auraDesc: 'Rage Skill heals team 15% + cleanse 1', statBonus: { healingBoost: 0.06 } },
  { id: 29, code: '29', name: 'Resonance', category: 'Rage & Support', singleDesc: '+5% row ATK', auraDesc: 'Team +15% ATK & DEF' },
  { id: 30, code: '30', name: 'Purify', category: 'Rage & Support', singleDesc: '15% self-cleanse/t', auraDesc: 'Full self-cleanse/t, +15 Rage per debuff' },
  { id: 31, code: '31', name: 'Formation', category: 'Rage & Support', singleDesc: '+5% Ring charge', auraDesc: '-1t Ring cycle, +30% Ring power' },
  { id: 32, code: '32', name: 'Chaos', category: 'Rage & Support', singleDesc: 'Random +8% buff/t', auraDesc: 'Steal strongest enemy buff/t' },
];

export function getEquipmentSet(setId: string): EquipmentSetDef {
  return EQUIPMENT_SETS.find((s) => s.id === setId) ?? EQUIPMENT_SETS[0];
}

export function getMythicSub(id?: number): MythicSubEffectDef | undefined {
  if (!id) return undefined;
  return MYTHIC_SUB_EFFECTS.find((m) => m.id === id);
}
