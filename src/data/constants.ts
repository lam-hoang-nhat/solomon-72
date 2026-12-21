import type {
  AccessoryQuality,
  AccessoryQualityName,
  ElementType,
  EquipQuality,
  EquipQualityName,
  RoleType,
  TierType,
} from '../types/game';

export const BASE_LEVEL1_BUDGET = {
  hp: 2000,
  atk: 200,
  def: 120,
} as const;

export const ROLE_WEIGHTS: Record<
  RoleType,
  { hp: number; atk: number; def: number; spdRange: [number, number] }
> = {
  Tanker: { hp: 1.35, atk: 0.75, def: 1.3, spdRange: [95, 102] },
  DPS: { hp: 0.85, atk: 1.35, def: 0.8, spdRange: [105, 115] },
  Control: { hp: 0.95, atk: 0.95, def: 0.95, spdRange: [112, 122] },
  Support: { hp: 1.1, atk: 0.85, def: 1.05, spdRange: [108, 118] },
  Bruiser: { hp: 1.15, atk: 1.1, def: 1.0, spdRange: [100, 108] },
};

export const TIER_MULTIPLIERS: Record<
  TierType,
  { mult: number; spdBonus: number; color: string; bg: string; label: string }
> = {
  SSS: { mult: 1.0, spdBonus: 0, color: '#2F6FB8', bg: '#E3EEF9', label: 'DEMON' },
  'SSS+': { mult: 1.15, spdBonus: 3, color: '#9D34C9', bg: '#F2E5F8', label: 'ARCHDEMON' },
  UR: { mult: 1.32, spdBonus: 6, color: '#E62020', bg: '#FCE6E6', label: 'OVERLORD' },
  SP: { mult: 1.5, spdBonus: 10, color: '#C99600', bg: '#FFF7D6', label: 'MYTHIC' },
};

export const ELEMENT_COLORS: Record<ElementType, { main: string; soft: string; symbol: string }> = {
  Fire: { main: '#E62020', soft: '#FFE0E0', symbol: '炎' },
  Wind: { main: '#16A34A', soft: '#DCFCE7', symbol: '風' },
  Lightning: { main: '#CA8A04', soft: '#FEF9C3', symbol: '雷' },
  Water: { main: '#0284C7', soft: '#E0F2FE', symbol: '水' },
  Light: { main: '#FFD000', soft: '#FFFBE0', symbol: '光' },
  Dark: { main: '#581C87', soft: '#F3E8FF', symbol: '闇' },
};

export const ELEMENT_COUNTERS: Partial<Record<ElementType, ElementType>> = {
  Fire: 'Wind',
  Wind: 'Lightning',
  Lightning: 'Water',
  Water: 'Fire',
};

export const EQUIP_QUALITIES: Record<
  EquipQuality,
  { name: EquipQualityName; mult: number; passivePct: number; color: string; bg: string }
> = {
  1: { name: 'Mortal', mult: 1.0, passivePct: 0, color: '#475569', bg: '#F1F5F9' },
  2: { name: 'Spirit', mult: 1.3, passivePct: 0, color: '#15803D', bg: '#DCFCE7' },
  3: { name: 'Treasure', mult: 1.7, passivePct: 0.4, color: '#0369A1', bg: '#E0F2FE' },
  4: { name: 'Earth', mult: 2.2, passivePct: 0.6, color: '#7E22CE', bg: '#F3E8FF' },
  5: { name: 'Heaven', mult: 2.9, passivePct: 0.8, color: '#C2410C', bg: '#FFEDD5' },
  6: { name: 'Saint', mult: 3.8, passivePct: 1.0, color: '#DC2626', bg: '#FEE2E2' },
  7: { name: 'Mythic', mult: 5.0, passivePct: 1.25, color: '#B48300', bg: '#16161B' },
};

export const ACCESSORY_QUALITIES: Record<
  AccessoryQuality,
  { name: AccessoryQualityName; color: string; bg: string }
> = {
  1: { name: 'Common', color: '#0369A1', bg: '#E0F2FE' },
  2: { name: 'Elite', color: '#7E22CE', bg: '#F3E8FF' },
  3: { name: 'Epic', color: '#EA580C', bg: '#FFEDD5' },
  4: { name: 'Legendary', color: '#DC2626', bg: '#FEE2E2' },
};

export const HARD_CAPS = {
  maxTurns: 15,
  maxRagePerHeroPerTurn: 2,
  maxDamageReduction: 0.75,
  maxDodgeRate: 0.65,
  baseRageCap: 200,
  overflowSealCap: 250,
  minStatusHit: 0.1,
  maxStatusHit: 0.95,
  maxDropEquipQuality: 4 as EquipQuality,
  maxDropAccQuality: 2 as AccessoryQuality,
} as const;

export const STAR_UPGRADE_COSTS: Array<{
  star: number;
  shards: number;
  bloodSeals: number;
  ancientSouls: number;
  milestone: string;
}> = [
  { star: 1, shards: 50, bloodSeals: 300, ancientSouls: 0, milestone: 'Gold Star I (+8% Stats)' },
  { star: 2, shards: 50, bloodSeals: 450, ancientSouls: 0, milestone: 'Unlocks Accessory Slot 2' },
  { star: 3, shards: 80, bloodSeals: 650, ancientSouls: 0, milestone: 'Normal Attack Lv.2' },
  { star: 4, shards: 80, bloodSeals: 900, ancientSouls: 0, milestone: 'Gold Star IV (+Stats)' },
  { star: 5, shards: 100, bloodSeals: 1200, ancientSouls: 0, milestone: 'Rage Lv.2 · Acc Slot 3 · Awakening T1' },
  { star: 6, shards: 100, bloodSeals: 1600, ancientSouls: 150, milestone: 'Red Star I (+Stats)' },
  { star: 7, shards: 100, bloodSeals: 2000, ancientSouls: 250, milestone: 'Passive Lv.2' },
  { star: 8, shards: 120, bloodSeals: 2600, ancientSouls: 400, milestone: 'Awakening T2 (Legion Passive)' },
  { star: 9, shards: 120, bloodSeals: 3200, ancientSouls: 600, milestone: 'Red Star IV (+Stats)' },
  { star: 10, shards: 150, bloodSeals: 4500, ancientSouls: 1000, milestone: 'Awakening T3: TRUE FORM (+20 Max Lv, Domain)' },
];

export const SHARD_EXCHANGE_COSTS: Record<
  TierType,
  { bloodSeals: number; ancientSouls: number; shards: number; daysNote: string }
> = {
  SSS: { bloodSeals: 1500, ancientSouls: 0, shards: 100, daysNote: '~3–4 days F2P' },
  'SSS+': { bloodSeals: 4000, ancientSouls: 0, shards: 100, daysNote: '~8–10 days F2P' },
  UR: { bloodSeals: 12000, ancientSouls: 1500, shards: 100, daysNote: '~25–30 days F2P' },
  SP: { bloodSeals: 30000, ancientSouls: 4500, shards: 100, daysNote: '~2–3 months F2P' },
};

export const GIFT_BOX_TABLES = {
  q1: {
    name: 'Bronze Seal Box',
    qualityLabel: 'Q1 — Blue',
    color: '#0369A1',
    pityLimit: 0,
    rates: 'Eq Q4: 15% · Acc Q2: 10% · Eq Q5: 1.5% · Resources: 73.5%',
  },
  q2: {
    name: 'Cursed Silver Box',
    qualityLabel: 'Q2 — Purple',
    color: '#7E22CE',
    pityLimit: 0,
    rates: 'Eq Q5: 6% · Acc Q3: 1.8% · Eq Q6: 0.8% · Resources: 91.4%',
  },
  q3: {
    name: 'Demon King Gold Box',
    qualityLabel: 'Q3 — Orange',
    color: '#EA580C',
    pityLimit: 200,
    rates: 'Eq Q6: 3.5% · Acc Q3: 2.5% · Eq Q7 Mythic: 0.35% · Acc Q4 Legendary: 0.25% · Resources: 93.4%',
  },
  q4: {
    name: 'Solomon Obsidian Box',
    qualityLabel: 'Q4 — Red/Black',
    color: '#E62020',
    pityLimit: 80,
    rates: 'Eq Q6: 12% · Acc Q3: 8% · Eq Q7 Mythic: 1.2% · Acc Q4 Legendary: 0.8% · 10★ Resources: 78%',
  },
} as const;
