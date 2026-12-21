import type { HeroDefinition } from '../types/game';
import { SP_AND_UR_HEROES } from './heroesSpUr';
import { SSS_PLUS_HEROES } from './heroesSssPlus';
import { SSS_HEROES } from './heroesSss';

export const ALL_HEROES: HeroDefinition[] = [
  ...SP_AND_UR_HEROES,
  ...SSS_PLUS_HEROES,
  ...SSS_HEROES,
].sort((a, b) => a.id - b.id);

export const HERO_MAP: Record<number, HeroDefinition> = Object.fromEntries(
  ALL_HEROES.map((h) => [h.id, h]),
);

export function getHeroDef(heroId: number): HeroDefinition {
  return HERO_MAP[heroId] ?? ALL_HEROES[0];
}

export const VERTICAL_SLICE_IDS = [1, 37, 34, 70] as const;
