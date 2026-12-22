import React, { useId, useMemo, useState } from 'react';
import { TIER_MULTIPLIERS } from '../data/constants';
import { getHeroDef } from '../data/heroes';
import { getHeroVisual } from '../data/heroVisualCatalog';
import {
  RigBackAccessory,
  RigFrontArmChain,
  RigHeadArt,
  RigTorsoArt,
  RigTrueFormPhantom,
} from './heroRigParts';

function polygonPoints(cx: number, cy: number, r: number, sides: number, rotOffset = -Math.PI / 2): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotOffset + (i * Math.PI * 2) / sides;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

function starPoints(cx: number, cy: number, r: number, points: number, step = 2): string {
  const pts: string[] = [];
  let idx = 0;
  for (let i = 0; i < points; i++) {
    const a = -Math.PI / 2 + (idx * Math.PI * 2) / points;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    idx = (idx + step) % points;
  }
  return pts.join(' ');
}

interface SigilProps {
  heroId: number;
  size?: number;
  color?: string;
  spin?: boolean;
  className?: string;
}

/** Unique geometric Goetia Sigil generated deterministically for each of the 72 demons */
export const GoetiaSigil: React.FC<SigilProps> = React.memo(function GoetiaSigil({
  heroId,
  size = 64,
  color,
  spin = false,
  className = '',
}) {
  const hero = getHeroDef(heroId);
  const stroke = color ?? hero.accentColor;

  const glyphs = useMemo(() => {
    const sides = hero.sigilSides;
    const rings = hero.sigilRings;
    const seed = hero.id * 137;
    const innerRot = ((seed % 360) * Math.PI) / 180;
    const rays: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let i = 0; i < sides; i++) {
      const a = innerRot + (i * Math.PI * 2) / sides;
      rays.push({
        x1: 50 + Math.cos(a) * 14,
        y1: 50 + Math.sin(a) * 14,
        x2: 50 + Math.cos(a) * (34 + (i % 2) * 8),
        y2: 50 + Math.sin(a) * (34 + (i % 2) * 8),
      });
    }
    return { sides, rings, innerRot, rays };
  }, [hero.id, hero.sigilSides, hero.sigilRings]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`${spin ? 'sakuga-spin' : ''} ${className}`}
      fill="none"
      aria-label={`Sigil of ${hero.name}`}
    >
      <circle cx="50" cy="50" r="46" stroke={stroke} strokeWidth="2.5" />
      {glyphs.rings >= 2 && (
        <circle cx="50" cy="50" r="39" stroke={stroke} strokeWidth="1.2" strokeDasharray="5 3" />
      )}
      {glyphs.rings >= 3 && (
        <circle cx="50" cy="50" r="31" stroke={stroke} strokeWidth="1.6" />
      )}
      <polygon
        points={polygonPoints(50, 50, 38, glyphs.sides)}
        stroke={stroke}
        strokeWidth="2"
      />
      <polygon
        points={starPoints(50, 50, 34, glyphs.sides, glyphs.sides >= 5 ? 2 : 1)}
        stroke={stroke}
        strokeWidth="1.8"
      />
      {glyphs.rays.map((ray, i) => (
        <g key={i}>
          <line x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} stroke={stroke} strokeWidth="1.6" />
          <circle cx={ray.x2} cy={ray.y2} r="2.2" fill={stroke} />
        </g>
      ))}
      <circle cx="50" cy="50" r="11" stroke={stroke} strokeWidth="2" />
      <circle cx="50" cy="50" r="4" fill={stroke} />
      <text
        x="50"
        y="93"
        textAnchor="middle"
        fontSize="8"
        fontFamily="Space Mono, monospace"
        fontWeight="700"
        fill={stroke}
      >
        #{hero.id}
      </text>
    </svg>
  );
});

export interface HeroArtProps {
  heroId: number;
  size?: number;
  trueForm?: boolean;
  flipped?: boolean;
  outlineScale?: number;
  showSigil?: boolean;
  className?: string;
}

export function getHeroPortraitSrc(heroId: number, trueForm = false): string {
  return `./assets/heroes/${heroId}${trueForm ? '_true' : ''}.png`;
}

/**
 * Detailed Sakuga Bust Portrait drawn from `heroVisualCatalog` whenever a PNG file
 * is not present yet (replaces the legacy primitive circle/triangle placeholder).
 */
export const SakugaBustFallback: React.FC<{
  heroId: number;
  size: number;
  trueForm: boolean;
  outlineScale: number;
}> = React.memo(function SakugaBustFallback({ heroId, size, trueForm, outlineScale }) {
  const v = getHeroVisual(heroId);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const hatchId = `bust_hatch_${heroId}_${uid}`;
  const strokeW = Number((2.3 * outlineScale).toFixed(2));

  return (
    <svg
      width={size}
      height={size}
      viewBox="-76 -142 152 146"
      style={{ position: 'relative', zIndex: 1, display: 'block', overflow: 'hidden' }}
      aria-label={`${v.name} Sakuga Bust`}
    >
      <defs>
        <pattern id={hatchId} width="6" height="6" patternTransform="rotate(42)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#0E0E11" strokeWidth="1.35" opacity="0.48" />
        </pattern>
      </defs>

      <g strokeWidth={strokeW}>
        {trueForm && (
          <g transform="translate(4, 18) scale(0.85)">
            <RigTrueFormPhantom v={v} />
          </g>
        )}
        <g transform="translate(-10, -46) rotate(6)">
          <RigBackAccessory v={v} hatchId={hatchId} trueForm={trueForm} />
        </g>
        <g transform="translate(-2, -10) scale(1.18)">
          <RigTorsoArt v={v} hatchId={hatchId} trueForm={trueForm} />
          <g transform="translate(2, -46) rotate(-3)">
            <RigHeadArt v={v} hatchId={hatchId} trueForm={trueForm} hairRot={8} />
          </g>
          <RigFrontArmChain
            v={v}
            hatchId={hatchId}
            upperRot={-28}
            forearmRot={-42}
            weaponRot={76}
            pivotX={12}
            pivotY={-35}
          />
        </g>
      </g>
    </svg>
  );
});

/**
 * Portrait Art System (`./assets/heroes/{id}.png` / `{id}_true.png` + Sakuga Bust Fallback).
 * Used for Grimoire cards, Avatar frames, Portrait Preview tab, and Rage Cut-in close-ups.
 */
export const HeroInkPortrait: React.FC<HeroArtProps> = React.memo(function HeroInkPortrait({
  heroId,
  size = 120,
  trueForm = false,
  flipped = false,
  outlineScale = 1,
  showSigil = true,
  className = '',
}) {
  const hero = getHeroDef(heroId);
  const src = getHeroPortraitSrc(hero.id, trueForm);
  const [failedSrc, setFailedSrc] = useState<string>('');
  const canUseImg = typeof Image !== 'undefined' && failedSrc !== src;
  const tier = TIER_MULTIPLIERS[hero.tier];

  return (
    <span
      className={`hero-portrait-art ${className}`}
      role="img"
      aria-label={`${hero.name} Portrait`}
      data-portrait-hero={hero.id}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        flexShrink: 0,
        transform: flipped ? 'scaleX(-1)' : undefined,
      }}
    >
      {showSigil && (
        <span
          style={{
            position: 'absolute',
            inset: '4%',
            opacity: trueForm ? 0.55 : 0.34,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <GoetiaSigil heroId={hero.id} size={Math.round(size * 0.9)} color={tier.color} spin={size >= 90} />
        </span>
      )}

      {canUseImg ? (
        <img
          key={src}
          src={src}
          alt={hero.name}
          draggable={false}
          loading={size <= 54 ? 'lazy' : 'eager'}
          onError={() => setFailedSrc(src)}
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      ) : (
        <SakugaBustFallback
          heroId={hero.id}
          size={size}
          trueForm={trueForm}
          outlineScale={outlineScale}
        />
      )}
    </span>
  );
});
