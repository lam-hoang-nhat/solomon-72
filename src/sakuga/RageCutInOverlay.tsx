import React, { useEffect, useState } from 'react';
import { getHeroDef } from '../data/heroes';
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
  onComplete: () => void;
}

/**
 * 4-Phase Rage Skill Animation Pipeline (GDD §1.2) driven strictly by real-time seconds:
 * 1. Cut-in     (0.0s – 0.5s): Dim 70%, spin Sigil, slanted ink close-up, Clean Sakuga Mode
 * 2. Wind-up    (0.5s – 1.2s): Zoom / demonic form lunge
 * 3. Impact     (1.2s – 1.5s): Full-screen binary B&W Threshold Shader + 1 accent color + shake
 * 4. Resolution (1.5s – 2.2s): Color burst release
 */
export const RageCutInOverlay: React.FC<Props> = ({
  cutIn,
  eyeCareMode,
  speedMult,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'cutin' | 'windup' | 'impact' | 'resolve'>('cutin');

  useEffect(() => {
    if (!cutIn) return;
    const isSp = cutIn.tier === 'SP';
    const isUr = cutIn.tier === 'UR';
    const totalMs = (isSp ? 1650 : isUr ? 1350 : 950) / Math.max(1, speedMult * 0.85);
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = (now - start) / totalMs;
      if (t < 0.25) setPhase('cutin');
      else if (t < 0.55) setPhase('windup');
      else if (t < 0.78) setPhase('impact');
      else if (t < 1.0) setPhase('resolve');
      else {
        onComplete();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [cutIn, speedMult, onComplete]);

  if (!cutIn) return null;

  const hero = getHeroDef(cutIn.heroId);
  const isImpact = phase === 'impact';
  const accent = cutIn.isOverflow ? '#00E5FF' : hero.tier === 'SP' ? '#FFD000' : '#E62020';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center pointer-events-none overflow-hidden ${
        isImpact && !eyeCareMode ? 'sakuga-shake' : ''
      }`}
      style={{
        backgroundColor: isImpact
          ? eyeCareMode
            ? 'rgba(20,20,24,0.82)'
            : '#0E0E11'
          : 'rgba(14,14,17,0.76)',
        transition: 'background-color 80ms linear',
      }}
    >
      {/* Impact Frame Binary B&W Speedlines */}
      {isImpact && (
        <div
          className="absolute inset-0"
          style={{
            background: eyeCareMode
              ? `radial-gradient(circle, ${accent}33 10%, transparent 65%)`
              : `repeating-conic-gradient(from 0deg, #F2EFE9 0deg 6deg, #0E0E11 6deg 14deg)`,
            opacity: eyeCareMode ? 0.65 : 0.92,
          }}
        />
      )}

      {/* SP Domain BG Stamp */}
      {hero.tier === 'SP' && hero.domainName && !isImpact && (
        <div
          className="absolute top-6 left-1/2 -translate-x-1/2 px-5 py-1 border-2 font-display text-sm tracking-widest uppercase"
          style={{
            background: '#0E0E11',
            color: '#FFD000',
            borderColor: '#FFD000',
          }}
        >
          DOMAIN: {hero.domainName}
        </div>
      )}

      {/* Slanted Ink Cut-in Band */}
      <div
        className="relative w-full max-w-5xl h-64 flex items-center justify-between px-10 overflow-hidden"
        style={{
          transform: `skewY(-4deg) scale(${phase === 'windup' ? 1.07 : isImpact ? 1.13 : 1})`,
          transition: 'transform 140ms ease-out',
          background: isImpact
            ? eyeCareMode
              ? '#1e1d24'
              : '#F2EFE9'
            : `linear-gradient(105deg, #0E0E11 0%, ${hero.accentColor} 58%, #0E0E11 100%)`,
          borderTop: `6px solid ${accent}`,
          borderBottom: `6px solid ${accent}`,
          boxShadow: `0 0 0 4px #0E0E11`,
        }}
      >
        {/* Spinning Sigil behind portrait */}
        <div className="absolute -left-8 opacity-40">
          <GoetiaSigil heroId={hero.id} size={280} color={isImpact ? '#0E0E11' : accent} spin />
        </div>

        {/* Hero Ink Portrait */}
        <div
          className={`relative z-10 flex items-center justify-center ${
            isImpact ? (eyeCareMode ? 'impact-frame-eyecare' : 'impact-frame-bw') : ''
          }`}
          style={{
            transform: `skewY(4deg) translateX(${phase === 'windup' ? 18 : 0}px)`,
            transition: 'transform 180ms ease-out',
          }}
        >
          <HeroInkPortrait
            heroId={hero.id}
            size={230}
            trueForm={Boolean(cutIn.trueForm || phase === 'windup' || isImpact)}
            outlineScale={1.25}
            showSigil={false}
          />
        </div>

        {/* Skill Typography */}
        <div
          className="relative z-10 flex flex-col items-end text-right"
          style={{ transform: 'skewY(4deg)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span
              className="px-2.5 py-0.5 text-xs font-mono-tech font-bold border-2 border-black"
              style={{ background: accent, color: '#0E0E11' }}
            >
              {hero.tier} · #{hero.id}
            </span>
            {cutIn.isOverflow && (
              <span className="px-2.5 py-0.5 text-xs font-mono-tech font-bold bg-[#00E5FF] text-black border-2 border-black">
                OVERFLOW +{Math.round((cutIn.overflowBonusPct ?? 0) * 100)}%
              </span>
            )}
          </div>
          <div
            className="font-display text-4xl md:text-5xl font-black tracking-wide uppercase"
            style={{
              color: isImpact && !eyeCareMode ? '#0E0E11' : '#F2EFE9',
              textShadow: isImpact && !eyeCareMode ? `4px 4px 0 ${accent}` : '4px 4px 0 #0E0E11',
            }}
          >
            {hero.name}
          </div>
          <div
            className="mt-1 text-xl md:text-2xl font-bold italic uppercase tracking-wider px-3 py-1"
            style={{
              background: isImpact && !eyeCareMode ? accent : '#0E0E11',
              color: isImpact && !eyeCareMode ? '#0E0E11' : accent,
              border: '2px solid #0E0E11',
            }}
          >
            「{cutIn.skillName}」
          </div>
        </div>
      </div>

      {/* Impact accent slash bar */}
      {isImpact && !eyeCareMode && (
        <div
          className="absolute inset-x-0 h-4 rotate-[-12deg]"
          style={{ background: accent, boxShadow: '0 0 24px rgba(0,0,0,0.8)' }}
        />
      )}
    </div>
  );
};
