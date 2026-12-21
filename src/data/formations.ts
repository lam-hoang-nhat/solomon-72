import type { FormationDef, FormationId } from '../types/game';

export const FORMATIONS: FormationDef[] = [
  {
    id: 'ars_goetia',
    name: 'Ars Goetia',
    subtitle: 'Brass Vessel of Wrath',
    color: '#E62020',
    skillName: 'Seal of 72 Blades',
    skillDesc: '18% team ATK True Dmg AoE + team +20% ArmorPen (2t)',
  },
  {
    id: 'ars_theurgia',
    name: 'Ars Theurgia',
    subtitle: 'Compass of the Four Winds',
    color: '#00E5FF',
    skillName: 'Aether Acceleration',
    skillDesc: '+35 Rage to 3 carries, +20% team SPD (2t), -20 enemy front Rage',
  },
  {
    id: 'ars_paulina',
    name: 'Ars Paulina',
    subtitle: 'Sanctum of Planetary Hours',
    color: '#16A34A',
    skillName: 'Celestial Restoration',
    skillDesc: 'Team 22% HP heal, cleanse 2 debuffs, 12% max HP Shield',
  },
  {
    id: 'ars_almadel',
    name: 'Ars Almadel',
    subtitle: 'Waxen Altar of Judgment',
    color: '#9333EA',
    skillName: 'Altar of Ruin',
    skillDesc: '3 enemies -25% DEF (2t), -50% Heal (2t), 45% Silence (1t)',
  },
  {
    id: 'ars_notoria',
    name: 'Ars Notoria',
    subtitle: 'Golden Codex of Gnosis',
    color: '#FFD000',
    skillName: 'Illumination of Solomon',
    skillDesc: 'Team +25% Crit Rate, +30% Crit Dmg (2t), re-trigger battle-start surge (+25 Rage)',
  },
];

export function getFormation(id: FormationId): FormationDef {
  return FORMATIONS.find((f) => f.id === id) ?? FORMATIONS[0];
}
