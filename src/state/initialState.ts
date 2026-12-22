import type { GameSaveState } from '../types/game';
import { rollEquipment } from '../engine/loot';

export const SAVE_STORAGE_KEY = 'solomon72_save_v1';

export function createInitialSaveState(): GameSaveState {
  const starterEq = [
    rollEquipment(4, () => 0.12, 'tartarus_inferno', 'weapon', 3),
    rollEquipment(4, () => 0.31, 'tartarus_inferno', 'armor', 2),
    rollEquipment(3, () => 0.52, 'olympus_thunder', 'boots', 2),
    rollEquipment(4, () => 0.22, 'golden_duat', 'armor', 3),
    rollEquipment(3, () => 0.72, 'golden_duat', 'helm', 2),
    rollEquipment(5, () => 0.44, 'valhalla_warsoul', 'weapon', 5),
    rollEquipment(7, () => 0.05, 'ragnarok_apocalypse', 'weapon', 5),
  ];

  // Give player an exciting starter roster featuring all 4 vertical slice heroes + 2 supports!
  return {
    currencies: {
      gold: 250000,
      exp: 90000,
      bloodSeals: 4500,
      ancientSouls: 600,
      starStones: 160,
      refineStones: 120,
      grimoireShards: 85,
      engravingStones: 20,
    },
    ownedHeroes: {
      1: {
        heroId: 1, // Baal SP (vertical slice)
        level: 20,
        star: 5,
        shards: 60,
        awakening: 1,
        equipment: { weapon: starterEq[6].uid },
        accessories: [86, 35],
      },
      37: {
        heroId: 37, // Phenex UR (vertical slice)
        level: 18,
        star: 3,
        shards: 50,
        awakening: 0,
        equipment: { weapon: starterEq[0].uid, armor: starterEq[1].uid },
        accessories: [37, 1],
      },
      34: {
        heroId: 34, // Furfur SSS+ (vertical slice)
        level: 18,
        star: 2,
        shards: 40,
        awakening: 0,
        equipment: { boots: starterEq[2].uid },
        accessories: [46],
      },
      70: {
        heroId: 70, // Seere SSS (vertical slice)
        level: 16,
        star: 2,
        shards: 50,
        awakening: 0,
        equipment: { weapon: starterEq[5].uid },
        accessories: [60],
      },
      45: {
        heroId: 45, // Vine UR Tanker
        level: 16,
        star: 2,
        shards: 30,
        awakening: 0,
        equipment: { armor: starterEq[3].uid, helm: starterEq[4].uid },
        accessories: [39],
      },
      10: {
        heroId: 10, // Buer UR Support
        level: 16,
        star: 2,
        shards: 30,
        awakening: 0,
        equipment: {},
        accessories: [33],
      },
      32: {
        heroId: 32, // Asmodeus SP
        level: 1,
        star: 0,
        shards: 45,
        awakening: 0,
        equipment: {},
        accessories: [],
      },
    },
    equipmentInventory: starterEq,
    accessoryInventory: {
      1: 2,
      2: 2,
      9: 2,
      33: 1,
      35: 2,
      37: 1,
      39: 1,
      46: 1,
      60: 2,
      86: 1,
    },
    teamSlots: [
      { slotIndex: 0, heroId: 45 }, // Front Tank: Vine UR
      { slotIndex: 1, heroId: 1 },  // Front Bruiser: Baal SP
      { slotIndex: 2, heroId: 70 }, // Front/Mid Speed: Seere SSS
      { slotIndex: 3, heroId: 37 }, // Back DPS: Phenex UR
      { slotIndex: 4, heroId: 34 }, // Back DPS: Furfur SSS+
      { slotIndex: 5, heroId: 10 }, // Back Support: Buer UR
    ],
    formationId: 'ars_goetia',
    formationLevel: 12,
    formationEngraving: 1,
    campaignCleared: 0,
    towerFloor: 1,
    arenaWins: 0,
    worldBossBestDamage: 0,
    guildBossBestDamage: 0,
    boxes: {
      q1: 12,
      q2: 6,
      q3: 3,
      q4: 2,
    },
    pityQ3: 0,
    pityQ4: 0,
    exchangeBannerDay: 0,
    settings: {
      resolution: 'FHD+',
      targetFps: 60,
      vfxQuality: 'High',
      eyeCareMode: false,
      lineBoil: true,
      showFps: true,
      autoIdleSaver: true,
      soundEnabled: true,
      masterVolume: 0.85,
      bgmVolume: 0.45,
      sfxVolume: 0.8,
    },
  };
}

export function loadSaveState(): GameSaveState {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;
    const def = createInitialSaveState();
    return {
      ...def,
      ...parsed,
      currencies: { ...def.currencies, ...(parsed.currencies ?? {}) },
      boxes: { ...def.boxes, ...(parsed.boxes ?? {}) },
      settings: { ...def.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createInitialSaveState();
  }
}

export function persistSaveState(state: GameSaveState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export interface ExportedSaveEnvelope {
  app: 'solomon-72-lemegeton-chronicles';
  version: 1;
  exportedAt: string;
  data: GameSaveState;
}

export function serializeSaveState(state: GameSaveState): string {
  const envelope: ExportedSaveEnvelope = {
    app: 'solomon-72-lemegeton-chronicles',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(envelope, null, 2);
}

/** Validates and merges an imported save JSON (supports both enveloped & raw GameSaveState). */
export function parseImportedSave(rawJson: string): GameSaveState {
  const parsed: unknown = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }
  const obj = parsed as Record<string, unknown>;
  const payload =
    obj.app === 'solomon-72-lemegeton-chronicles' && obj.data && typeof obj.data === 'object'
      ? (obj.data as Partial<GameSaveState>)
      : (obj as Partial<GameSaveState>);

  if (!payload.currencies || !payload.ownedHeroes || !payload.teamSlots) {
    throw new Error('Missing required save fields (currencies, ownedHeroes, teamSlots).');
  }

  const def = createInitialSaveState();
  return {
    ...def,
    ...payload,
    currencies: { ...def.currencies, ...payload.currencies },
    boxes: { ...def.boxes, ...(payload.boxes ?? {}) },
    settings: { ...def.settings, ...(payload.settings ?? {}) },
    equipmentInventory: Array.isArray(payload.equipmentInventory)
      ? payload.equipmentInventory
      : def.equipmentInventory,
    accessoryInventory:
      payload.accessoryInventory && typeof payload.accessoryInventory === 'object'
        ? payload.accessoryInventory
        : def.accessoryInventory,
    teamSlots: Array.isArray(payload.teamSlots) ? payload.teamSlots : def.teamSlots,
  };
}
