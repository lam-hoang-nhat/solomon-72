import type { CampaignStageDef } from '../types/game';

export const CAMPAIGN_STAGES: CampaignStageDef[] = [
  {
    stage: 1, islandName: 'I. Parchment Shoals', subtitle: 'Awaken the First Seal', recommendedCp: 4500,
    enemies: [{ heroId: 4, level: 8, star: 0, slot: 0 }, { heroId: 17, level: 8, star: 0, slot: 1 }, { heroId: 58, level: 8, star: 0, slot: 3 }],
    rewards: { gold: 12000, exp: 4000, bloodSeals: 120, starStones: 8, refineStones: 6, eqQualityMax: 1, accQualityMax: 1 },
    firstClearBoxes: { q1: 3 },
  },
  {
    stage: 2, islandName: 'II. Gale Bastion', subtitle: 'Echoes of Instant Wind', recommendedCp: 8500,
    enemies: [{ heroId: 60, level: 14, star: 1, slot: 0 }, { heroId: 48, level: 14, star: 1, slot: 1 }, { heroId: 18, level: 14, star: 1, slot: 3 }, { heroId: 70, level: 14, star: 1, slot: 5 }],
    rewards: { gold: 18000, exp: 6000, bloodSeals: 160, starStones: 12, refineStones: 8, eqQualityMax: 2, accQualityMax: 1 },
    firstClearBoxes: { q1: 4 },
  },
  {
    stage: 3, islandName: 'III. Brass Caldera', subtitle: 'Embers of the 52nd Seal', recommendedCp: 13500,
    enemies: [{ heroId: 66, level: 20, star: 1, slot: 0 }, { heroId: 50, level: 20, star: 1, slot: 1 }, { heroId: 52, level: 20, star: 2, slot: 2 }, { heroId: 47, level: 20, star: 1, slot: 3 }, { heroId: 23, level: 20, star: 1, slot: 4 }],
    rewards: { gold: 25000, exp: 8500, bloodSeals: 200, starStones: 16, refineStones: 12, eqQualityMax: 2, accQualityMax: 1 },
    firstClearBoxes: { q1: 4, q2: 1 },
  },
  {
    stage: 4, islandName: 'IV. Sunken Scriptorium', subtitle: 'Miasma of the Sea', recommendedCp: 19500,
    enemies: [{ heroId: 30, level: 26, star: 2, slot: 0 }, { heroId: 41, level: 26, star: 2, slot: 1 }, { heroId: 49, level: 26, star: 2, slot: 3 }, { heroId: 42, level: 26, star: 2, slot: 4 }, { heroId: 57, level: 26, star: 2, slot: 5 }],
    rewards: { gold: 34000, exp: 12000, bloodSeals: 240, starStones: 22, refineStones: 16, eqQualityMax: 3, accQualityMax: 1 },
    firstClearBoxes: { q2: 2 },
  },
  {
    stage: 5, islandName: 'V. Screaming Spire', subtitle: 'Tempest of Furfur', recommendedCp: 27000,
    enemies: [{ heroId: 43, level: 32, star: 2, slot: 0 }, { heroId: 15, level: 32, star: 3, slot: 1 }, { heroId: 60, level: 32, star: 2, slot: 2 }, { heroId: 34, level: 32, star: 3, slot: 3 }, { heroId: 38, level: 32, star: 2, slot: 4 }, { heroId: 65, level: 32, star: 2, slot: 5 }],
    rewards: { gold: 45000, exp: 16000, bloodSeals: 300, starStones: 28, refineStones: 20, eqQualityMax: 3, accQualityMax: 1 },
    firstClearBoxes: { q2: 3, q3: 1 },
  },
  {
    stage: 6, islandName: 'VI. Obsidian Gallery', subtitle: 'Larceny in Ink', recommendedCp: 36000,
    enemies: [{ heroId: 66, level: 38, star: 3, slot: 0 }, { heroId: 25, level: 38, star: 3, slot: 1 }, { heroId: 28, level: 38, star: 3, slot: 2 }, { heroId: 6, level: 38, star: 3, slot: 3 }, { heroId: 54, level: 38, star: 3, slot: 4 }, { heroId: 24, level: 38, star: 3, slot: 5 }],
    rewards: { gold: 60000, exp: 21000, bloodSeals: 350, starStones: 35, refineStones: 26, eqQualityMax: 3, accQualityMax: 1 },
    firstClearBoxes: { q2: 3, q3: 1 },
  },
  {
    stage: 7, islandName: 'VII. Solar Ash Caldera', subtitle: 'Rebirth of Phenex', recommendedCp: 48000,
    enemies: [{ heroId: 55, level: 44, star: 4, slot: 0 }, { heroId: 7, level: 44, star: 4, slot: 1 }, { heroId: 64, level: 44, star: 4, slot: 2 }, { heroId: 37, level: 45, star: 4, slot: 3 }, { heroId: 12, level: 44, star: 3, slot: 4 }, { heroId: 21, level: 44, star: 3, slot: 5 }],
    rewards: { gold: 80000, exp: 28000, bloodSeals: 420, ancientSouls: 45, starStones: 42, refineStones: 32, eqQualityMax: 3, accQualityMax: 1 },
    firstClearBoxes: { q3: 2 },
  },
  {
    stage: 8, islandName: 'VIII. Citadel of Veracity', subtitle: 'Judgment of the Overlords', recommendedCp: 62000,
    enemies: [{ heroId: 45, level: 50, star: 4, slot: 0 }, { heroId: 20, level: 50, star: 4, slot: 1 }, { heroId: 72, level: 50, star: 4, slot: 2 }, { heroId: 3, level: 50, star: 4, slot: 3 }, { heroId: 56, level: 50, star: 4, slot: 4 }, { heroId: 10, level: 50, star: 4, slot: 5 }],
    rewards: { gold: 100000, exp: 35000, bloodSeals: 480, ancientSouls: 55, starStones: 50, refineStones: 40, eqQualityMax: 3, accQualityMax: 1 },
    firstClearBoxes: { q3: 2, q4: 1 },
  },
  {
    stage: 9, islandName: 'IX. Dunes of Trumpets', subtitle: 'Procession of the Mythics', recommendedCp: 82000,
    enemies: [{ heroId: 68, level: 56, star: 5, slot: 0 }, { heroId: 35, level: 56, star: 5, slot: 1 }, { heroId: 51, level: 56, star: 5, slot: 2 }, { heroId: 9, level: 57, star: 5, slot: 3 }, { heroId: 36, level: 56, star: 5, slot: 4 }, { heroId: 63, level: 56, star: 5, slot: 5 }],
    rewards: { gold: 130000, exp: 45000, bloodSeals: 520, ancientSouls: 65, starStones: 60, refineStones: 50, eqQualityMax: 3, accQualityMax: 1 },
    firstClearBoxes: { q3: 3, q4: 1 },
  },
  {
    stage: 10, islandName: 'X. Throne of Baal', subtitle: 'The First King Awaits', recommendedCp: 110000,
    enemies: [{ heroId: 68, level: 65, star: 6, slot: 0 }, { heroId: 1, level: 66, star: 6, slot: 1 }, { heroId: 29, level: 65, star: 5, slot: 2 }, { heroId: 32, level: 65, star: 5, slot: 3 }, { heroId: 8, level: 65, star: 5, slot: 4 }, { heroId: 62, level: 65, star: 5, slot: 5 }],
    rewards: { gold: 200000, exp: 70000, bloodSeals: 600, ancientSouls: 100, starStones: 80, refineStones: 65, eqQualityMax: 3, accQualityMax: 1 },
    firstClearBoxes: { q3: 4, q4: 2 },
  },
];

export const ROTATING_EXCHANGE_BANNERS: Array<{ dayLabel: string; heroIds: number[] }> = [
  { dayLabel: 'Day 1 — Wrath of Fire', heroIds: [32, 37, 64, 50] },
  { dayLabel: 'Day 2 — Sovereign Shadows', heroIds: [1, 63, 25, 40] },
  { dayLabel: 'Day 3 — Astral Order', heroIds: [9, 3, 21, 70] },
  { dayLabel: 'Day 4 — Screaming Tempest', heroIds: [8, 34, 14, 65] },
  { dayLabel: 'Day 5 — Sunken Abyss', heroIds: [29, 56, 30, 57] },
  { dayLabel: 'Day 6 — Unyielding Citadel', heroIds: [68, 45, 39, 60] },
  { dayLabel: 'Day 7 — Solomon’s Synthesis', heroIds: [36, 62, 71, 67] },
];
