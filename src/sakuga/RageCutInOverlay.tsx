import React, { useEffect } from 'react';
import { getHeroDef } from '../data/heroes';
import { TIER_VI } from '../data/i18nVi';
import { GoetiaSigil, HeroInkPortrait } from './HeroArt';
import type { TierType } from '../types/game';

export interface ActiveRageCutIn {
  id: number;
  heroId: number;
  skillName: string;
  tier: TierType;
  isOverflow?: boolean;
  overflowBonusPct?: number;
  trueForm?: boolean;
}

interface Props {
  cutIn: ActiveRageCutIn | null;
  eyeCareMode: boolean;
  speedMult: number;
  /** Default 350ms (`0.35s` Sakuga Phase 1 Cut-in Portrait) before handing off to on-field Wind-up -> Impact -> Resolution */
  durationMs?: number;
  onComplete: () => void;
}

/**
 * Phase 1 (`0.35s`) of the 4-Phase Sakuga Rage Pipeline:
 * Dims screen 70%, spins Goetia Sigil, flashes high-detail Portrait Art (`./assets/heroes/{id}.png`)
 * across a slanted Sakuga Cut-in band, then hands off directly to the on-field 2D Skeletal `BattleRigModel`!
 */
export const RageCutInOverlay: React.FC<Props> = ({
  cutIn,
  eyeCareMode,
  speedMult,
  durationMs = 380,
  onComplete,
}) => {
  useEffect(() => {
    if (!cutIn) return;
    const ms = Math.max(180, Math.round(durationMs / Math.max(0.5, speedMult)));
    const timer = window.setTimeout(() => {
      onComplete();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [cutIn, durationMs, speedMult, onComplete]);

  if (!cutIn) return null;

  const hero = getHeroDef(cutIn.heroId);
  const accent = cutIn.isOverflow ? '#00E5FF' : hero.tier === 'SP' ? '#FFD000' : '#E62020';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none overflow-hidden"
      style={{
        backgroundColor: eyeCareMode ? 'rgba(18,18,24,0.72)' : 'rgba(14,14,17,0.76)',
      }}
    >
      {/* SP Domain BG Stamp */}
      {hero.tier === 'SP' && hero.domainName && (
        <div
          className="absolute top-6 left-1/2 -translate-x-1/2 px-5 py-1 border-2 font-display text-sm tracking-widest uppercase"
          style={{
            background: '#0E0E11',
            color: '#FFD000',
            borderColor: '#FFD000',
          }}
        >
          LÃNH ĐỊA: {hero.domainName}
        </div>
      )}

      {/* Slanted Sakuga Ink Cut-in Band */}
      <div
        className="relative w-full max-w-5xl h-64 flex items-center justify-between px-10 overflow-hidden"
        style={{
          transform: 'skewY(-4deg)',
          background: `linear-gradient(105deg, #0E0E11 0%, ${hero.accentColor} 56%, #0E0E11 100%)`,
          borderTop: `6px solid ${accent}`,
          borderBottom: `6px solid ${accent}`,
          boxShadow: '0 0 0 4px #0E0E11',
        }}
      >
        <div className="absolute -left-8 opacity-45">
          <GoetiaSigil heroId={hero.id} size={270} color={accent} spin />
        </div>

        <div
          className="relative z-10 flex items-center justify-center"
          style={{ transform: 'skewY(4deg)' }}
        >
          <HeroInkPortrait
            heroId={hero.id}
            size={224}
            trueForm={Boolean(cutIn.trueForm)}
            outlineScale={1.25}
            showSigil={false}
          />
        </div>

        <div
          className="relative z-10 flex flex-col items-end text-right"
          style={{ transform: 'skewY(4deg)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span
              className="px-2.5 py-0.5 text-xs font-mono-tech font-bold border-2 border-black"
              style={{ background: accent, color: '#0E0E11' }}
            >
              {hero.tier} ({TIER_VI[hero.tier]}) · #{hero.id}
            </span>
            {cutIn.isOverflow && (
              <span
                className="px-2.5 py-0.5 text-xs font-mono-tech font-bold border-2 border-black"
                style={{ background: '#00E5FF', color: '#0E0E11' }}
              >
                TRÀN NỘ +{Math.round((cutIn.overflowBonusPct ?? 0) * 100)}%
              </span>
            )}
          </div>
          <div
            className="font-display text-4xl font-black tracking-wide uppercase"
            style={{
              color: '#F2EFE9',
              textShadow: '4px 4px 0 #0E0E11',
            }}
          >
            {hero.name}
          </div>
          <div
            className="mt-1 text-xl font-bold italic uppercase tracking-wider px-3 py-1"
            style={{
              background: '#0E0E11',
              color: accent,
              border: `2px solid ${accent}`,
            }}
          >
            「{cutIn.skillName}」
          </div>
        </div>
      </div>
    </div>
  );
};
