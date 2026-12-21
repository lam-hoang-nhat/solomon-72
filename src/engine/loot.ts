import { ACCESSORIES } from '../data/accessories';
import { HARD_CAPS } from '../data/constants';
import { EQUIPMENT_SETS, MYTHIC_SUB_EFFECTS } from '../data/equipment';
import type {
  AccessoryQuality,
  EquipmentInstance,
  EquipQuality,
  EquipSlot,
  GiftBoxReward,
} from '../types/game';

let uidSeq = 1;
export function makeEquipUid(): string {
  uidSeq += 1;
  return `eq_${Date.now().toString(36)}_${uidSeq}_${Math.floor(Math.random() * 9999)}`;
}

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'helm', 'boots'];

export function rollEquipment(
  quality: EquipQuality,
  rng: () => number = Math.random,
  fixedSetId?: string,
  fixedSlot?: EquipSlot,
  star = 0,
): EquipmentInstance {
  const set = fixedSetId ?? EQUIPMENT_SETS[Math.floor(rng() * EQUIPMENT_SETS.length)].id;
  const slot = fixedSlot ?? SLOTS[Math.floor(rng() * SLOTS.length)];
  const mythicSubId =
    quality === 7 ? MYTHIC_SUB_EFFECTS[Math.floor(rng() * MYTHIC_SUB_EFFECTS.length)].id : undefined;
  return {
    uid: makeEquipUid(),
    setId: set,
    slot,
    quality,
    star,
    mythicSubId,
    substatBonusPct: Number((0.02 + quality * 0.02 + rng() * 0.04).toFixed(3)),
  };
}

export function rollAccessoryByQuality(
  quality: AccessoryQuality,
  rng: () => number = Math.random,
): number {
  const pool = ACCESSORIES.filter((a) => a.quality === quality);
  return pool[Math.floor(rng() * pool.length)].id;
}

/**
 * Normal gameplay loot drop enforcing the GDD Hard Drop Cap:
 * NEVER drops Equipment > Q4 (Earth) or Accessory > Q2 (Elite).
 */
export function rollCappedGameplayDrop(
  maxEqQuality: EquipQuality,
  maxAccQuality: AccessoryQuality,
  rng: () => number = Math.random,
): { equipment?: EquipmentInstance; accessoryId?: number } {
  const safeEqQ = Math.min(HARD_CAPS.maxDropEquipQuality, Math.max(1, maxEqQuality)) as EquipQuality;
  const safeAccQ = Math.min(HARD_CAPS.maxDropAccQuality, Math.max(1, maxAccQuality)) as AccessoryQuality;

  const out: { equipment?: EquipmentInstance; accessoryId?: number } = {};
  if (rng() < 0.72) {
    const q = (1 + Math.floor(rng() * safeEqQ)) as EquipQuality;
    out.equipment = rollEquipment(q, rng);
  }
  if (rng() < 0.45) {
    const aq = (1 + Math.floor(rng() * safeAccQ)) as AccessoryQuality;
    out.accessoryId = rollAccessoryByQuality(aq, rng);
  }
  return out;
}

/**
 * Event Gift Box Opening Ritual (GDD §7.2) with exact rates & pity counters.
 */
export function openGiftBoxes(
  tier: 'q1' | 'q2' | 'q3' | 'q4',
  count: number,
  currentPityQ3: number,
  currentPityQ4: number,
  rng: () => number = Math.random,
): {
  rewards: GiftBoxReward[];
  newPityQ3: number;
  newPityQ4: number;
} {
  const rewards: GiftBoxReward[] = [];
  let pityQ3 = currentPityQ3;
  let pityQ4 = currentPityQ4;

  for (let i = 0; i < count; i++) {
    const r = rng() * 100;

    if (tier === 'q1') {
      // Eq Q4 15%, Acc Q2 10%, Eq Q5 1.5%, Resources 73.5%
      if (r < 1.5) {
        const eq = rollEquipment(5, rng);
        rewards.push({ kind: 'equipment', label: `Q5 Heaven ${eq.slot}`, quality: 5, isVip: true, equipment: eq });
      } else if (r < 16.5) {
        const eq = rollEquipment(4, rng);
        rewards.push({ kind: 'equipment', label: `Q4 Earth ${eq.slot}`, quality: 4, isVip: false, equipment: eq });
      } else if (r < 26.5) {
        const accId = rollAccessoryByQuality(2, rng);
        rewards.push({ kind: 'accessory', label: `Q2 Elite Accessory`, quality: 2, isVip: false, accessoryId: accId });
      } else {
        rewards.push({
          kind: 'resource',
          label: 'Upgrade Pack',
          quality: 1,
          isVip: false,
          resources: { gold: 18000, exp: 6000, starStones: 8, refineStones: 6, bloodSeals: 80 },
        });
      }
    } else if (tier === 'q2') {
      // Eq Q5 6%, Acc Q3 1.8%, Eq Q6 0.8%, Resources 91.4%
      if (r < 0.8) {
        const eq = rollEquipment(6, rng);
        rewards.push({ kind: 'equipment', label: `Q6 Saint ${eq.slot}`, quality: 6, isVip: true, equipment: eq });
      } else if (r < 2.6) {
        const accId = rollAccessoryByQuality(3, rng);
        rewards.push({ kind: 'accessory', label: `Q3 Epic Accessory`, quality: 3, isVip: true, accessoryId: accId });
      } else if (r < 8.6) {
        const eq = rollEquipment(5, rng);
        rewards.push({ kind: 'equipment', label: `Q5 Heaven ${eq.slot}`, quality: 5, isVip: true, equipment: eq });
      } else {
        rewards.push({
          kind: 'resource',
          label: 'Silver Seal Pack',
          quality: 2,
          isVip: false,
          resources: { gold: 32000, exp: 11000, starStones: 14, refineStones: 10, bloodSeals: 140, grimoireShards: 12 },
        });
      }
    } else if (tier === 'q3') {
      pityQ3 += 1;
      // Pity at 200: random Mythic Q7 or Legendary Q4
      if (pityQ3 >= 200) {
        pityQ3 = 0;
        if (rng() < 0.55) {
          const eq = rollEquipment(7, rng);
          rewards.push({ kind: 'equipment', label: `PITY MYTHIC Q7 ${eq.slot}`, quality: 7, isVip: true, isPity: true, equipment: eq });
        } else {
          const accId = rollAccessoryByQuality(4, rng);
          rewards.push({ kind: 'accessory', label: `PITY LEGENDARY Q4`, quality: 4, isVip: true, isPity: true, accessoryId: accId });
        }
        continue;
      }
      // Eq Q7 0.35%, Acc Q4 0.25%, Eq Q6 3.5%, Acc Q3 2.5%, Resources 93.4%
      if (r < 0.35) {
        pityQ3 = 0;
        const eq = rollEquipment(7, rng);
        rewards.push({ kind: 'equipment', label: `Q7 MYTHIC ${eq.slot}`, quality: 7, isVip: true, equipment: eq });
      } else if (r < 0.6) {
        pityQ3 = 0;
        const accId = rollAccessoryByQuality(4, rng);
        rewards.push({ kind: 'accessory', label: `Q4 LEGENDARY`, quality: 4, isVip: true, accessoryId: accId });
      } else if (r < 4.1) {
        const eq = rollEquipment(6, rng);
        rewards.push({ kind: 'equipment', label: `Q6 Saint ${eq.slot}`, quality: 6, isVip: true, equipment: eq });
      } else if (r < 6.6) {
        const accId = rollAccessoryByQuality(3, rng);
        rewards.push({ kind: 'accessory', label: `Q3 Epic Accessory`, quality: 3, isVip: true, accessoryId: accId });
      } else {
        rewards.push({
          kind: 'resource',
          label: 'Demon King Vault',
          quality: 3,
          isVip: false,
          resources: { gold: 55000, exp: 20000, starStones: 24, refineStones: 18, bloodSeals: 240, ancientSouls: 25, engravingStones: 6 },
        });
      }
    } else {
      // Q4 Solomon Obsidian: Pity 80
      pityQ4 += 1;
      if (pityQ4 >= 80) {
        pityQ4 = 0;
        if (rng() < 0.55) {
          const eq = rollEquipment(7, rng);
          rewards.push({ kind: 'equipment', label: `PITY MYTHIC Q7 ${eq.slot}`, quality: 7, isVip: true, isPity: true, equipment: eq });
        } else {
          const accId = rollAccessoryByQuality(4, rng);
          rewards.push({ kind: 'accessory', label: `PITY LEGENDARY Q4`, quality: 4, isVip: true, isPity: true, accessoryId: accId });
        }
        continue;
      }
      // Eq Q7 1.2%, Acc Q4 0.8%, Eq Q6 12%, Acc Q3 8%, 10★ Resources 78%
      if (r < 1.2) {
        pityQ4 = 0;
        const eq = rollEquipment(7, rng);
        rewards.push({ kind: 'equipment', label: `Q7 MYTHIC ${eq.slot}`, quality: 7, isVip: true, equipment: eq });
      } else if (r < 2.0) {
        pityQ4 = 0;
        const accId = rollAccessoryByQuality(4, rng);
        rewards.push({ kind: 'accessory', label: `Q4 LEGENDARY`, quality: 4, isVip: true, accessoryId: accId });
      } else if (r < 14.0) {
        const eq = rollEquipment(6, rng);
        rewards.push({ kind: 'equipment', label: `Q6 Saint ${eq.slot}`, quality: 6, isVip: true, equipment: eq });
      } else if (r < 22.0) {
        const accId = rollAccessoryByQuality(3, rng);
        rewards.push({ kind: 'accessory', label: `Q3 Epic Accessory`, quality: 3, isVip: true, accessoryId: accId });
      } else {
        rewards.push({
          kind: 'resource',
          label: '10★ Breakthrough Pack',
          quality: 4,
          isVip: false,
          resources: { gold: 95000, exp: 38000, starStones: 45, refineStones: 35, bloodSeals: 400, ancientSouls: 60, grimoireShards: 35, engravingStones: 14 },
        });
      }
    }
  }

  return { rewards, newPityQ3: pityQ3, newPityQ4: pityQ4 };
}
