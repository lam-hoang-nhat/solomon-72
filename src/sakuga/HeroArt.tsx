import React, { useMemo } from 'react';
import { getHeroDef } from '../data/heroes';
import { ELEMENT_COLORS, TIER_MULTIPLIERS } from '../data/constants';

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
export const GoetiaSigil: React.FC<SigilProps> = ({
  heroId,
  size = 64,
  color,
  spin = false,
  className = '',
}) => {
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
};

interface HeroArtProps {
  heroId: number;
  size?: number;
  trueForm?: boolean;
  flipped?: boolean;
  outlineScale?: number;
  showSigil?: boolean;
  className?: string;
}

/**
 * Modern 2D Sakuga Ink & Cel-Shading procedural character renderer.
 * Draws high-contrast pitch-black ink outlines, hatching shadows, flat cel accents,
 * and demonic True Form metamorphosis when Awakening T3 (10★) is active.
 */
export const HeroInkPortrait: React.FC<HeroArtProps> = ({
  heroId,
  size = 120,
  trueForm = false,
  flipped = false,
  outlineScale = 1,
  showSigil = true,
  className = '',
}) => {
  const hero = getHeroDef(heroId);
  const elem = ELEMENT_COLORS[hero.element];
  const tier = TIER_MULTIPLIERS[hero.tier];
  const strokeW = Number((2.6 * outlineScale).toFixed(2));
  const thinW = Number((1.4 * outlineScale).toFixed(2));
  const hatchId = `hatch_${hero.id}_${trueForm ? 't' : 'b'}`;
  const isSp = hero.tier === 'SP';
  const isUr = hero.tier === 'UR';

  const eyeColor = trueForm ? '#E62020' : isSp ? '#FFD000' : isUr ? '#00E5FF' : elem.main;
  const bodyFill = trueForm ? '#0E0E11' : '#1E1D24';
  const mantleFill = hero.accentColor;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      style={{ transform: flipped ? 'scaleX(-1)' : undefined, overflow: 'visible' }}
      aria-label={hero.name}
    >
      <defs>
        <pattern id={hatchId} width="6" height="6" patternTransform="rotate(42)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#0E0E11" strokeWidth="1.4" opacity="0.45" />
        </pattern>
      </defs>

      {/* Background rotating Goetia Sigil */}
      {showSigil && (
        <g opacity={trueForm ? 0.55 : isSp ? 0.42 : 0.25} transform="translate(10, 6)">
          <circle cx="50" cy="50" r="45" fill="none" stroke={hero.accentColor} strokeWidth={trueForm ? 2.6 : 1.5} strokeDasharray="6 4" />
          <polygon
            points={polygonPoints(50, 50, 40, hero.sigilSides)}
            fill="none"
            stroke={hero.secondaryColor}
            strokeWidth={thinW}
          />
        </g>
      )}

      {/* True Form Demonic Aura Flames */}
      {trueForm && (
        <path
          d="M18,95 Q8,55 32,26 Q24,48 38,34 Q55,2 68,30 Q84,12 88,42 Q112,48 100,98 Z"
          fill={hero.accentColor}
          opacity="0.3"
          stroke="#0E0E11"
          strokeWidth={strokeW}
        />
      )}

      {/* Silhouette Back Wings / Cape / Serpents */}
      {(hero.silhouetteStyle === 'winged' || hero.silhouetteStyle === 'avian' || trueForm) && (
        <g>
          <path
            d="M54,54 L8,24 L20,52 L10,64 L36,70 L54,68 Z"
            fill={mantleFill}
            stroke="#0E0E11"
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          <path
            d="M66,54 L112,24 L100,52 L110,64 L84,70 L66,68 Z"
            fill={mantleFill}
            stroke="#0E0E11"
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          <path
            d="M54,54 L12,30 L28,60 Z"
            fill={`url(#${hatchId})`}
          />
        </g>
      )}

      {hero.silhouetteStyle === 'serpent' && (
        <path
          d="M22,102 C6,72 34,58 24,34 C16,18 42,10 56,28"
          fill="none"
          stroke={mantleFill}
          strokeWidth="9"
          strokeLinecap="round"
        />
      )}

      {hero.silhouetteStyle === 'spider' && (
        <g stroke="#0E0E11" strokeWidth={strokeW} fill="none" strokeLinecap="round">
          <path d="M40,68 L12,48 L6,72" />
          <path d="M42,76 L14,76 L8,98" />
          <path d="M80,68 L108,48 L114,72" />
          <path d="M78,76 L106,76 L112,98" />
        </g>
      )}

      {/* Cloak / Torso */}
      <path
        d={
          hero.silhouetteStyle === 'colossus' || hero.silhouetteStyle === 'armored'
            ? 'M26,112 L32,62 L46,48 L74,48 L88,62 L94,112 Z'
            : 'M30,112 L42,58 L50,48 L70,48 L78,58 L90,112 Z'
        }
        fill={bodyFill}
        stroke="#0E0E11"
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />
      {/* Cel-shading accent sash */}
      <path
        d="M46,50 L74,50 L82,110 L58,110 Z"
        fill={mantleFill}
        stroke="#0E0E11"
        strokeWidth={thinW}
        opacity="0.92"
      />
      <path
        d="M32,62 L58,52 L54,110 L30,110 Z"
        fill={`url(#${hatchId})`}
      />

      {/* Shoulder Pauldrons */}
      <path
        d="M34,54 L20,46 L28,68 L44,62 Z"
        fill={hero.secondaryColor}
        stroke="#0E0E11"
        strokeWidth={strokeW}
      />
      <path
        d="M86,54 L100,46 L92,68 L76,62 Z"
        fill={hero.secondaryColor}
        stroke="#0E0E11"
        strokeWidth={strokeW}
      />

      {/* Head / Mask */}
      <path
        d="M45,30 Q60,18 75,30 L73,50 L60,57 L47,50 Z"
        fill={trueForm ? '#0E0E11' : '#F2EFE9'}
        stroke="#0E0E11"
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />
      {/* Jaw Shadow Hatch */}
      <path d="M47,42 L73,42 L71,50 L60,57 L49,50 Z" fill="#0E0E11" opacity="0.22" />

      {/* Horns / Crown */}
      {(hero.silhouetteStyle === 'crowned' || isSp) && (
        <path
          d="M42,30 L38,10 L50,23 L60,4 L70,23 L82,10 L78,30 Z"
          fill="#FFD000"
          stroke="#0E0E11"
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
      )}
      {(hero.silhouetteStyle === 'horned' || hero.silhouetteStyle === 'beast' || trueForm) && (
        <g fill="#0E0E11" stroke={hero.accentColor} strokeWidth={thinW}>
          <path d="M46,28 Q30,18 26,4 Q38,12 50,24 Z" />
          <path d="M74,28 Q90,18 94,4 Q82,12 70,24 Z" />
        </g>
      )}

      {/* Sakuga Glowing Eyes */}
      <g>
        <path d="M49,38 L57,41 L51,43 Z" fill={eyeColor} stroke="#0E0E11" strokeWidth="1" />
        <path d="M71,38 L63,41 L69,43 Z" fill={eyeColor} stroke="#0E0E11" strokeWidth="1" />
        {/* Sharp eye flare */}
        {(isSp || isUr || trueForm) && (
          <line x1="65" y1="40" x2="92" y2="33" stroke={eyeColor} strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
        )}
      </g>

      {/* Tier Seal Emblem on chest */}
      <circle cx="60" cy="76" r="8" fill={tier.color} stroke="#0E0E11" strokeWidth={strokeW} />
      <circle cx="60" cy="76" r="3" fill="#F2EFE9" />

      {/* Ink weapon silhouette */}
      <path
        d={
          hero.role === 'Tanker'
            ? 'M14,56 L36,56 L38,88 L25,102 L12,88 Z'
            : hero.role === 'DPS' || hero.role === 'Bruiser'
              ? 'M88,108 L108,16 L112,24 L94,108 Z'
              : 'M96,110 L96,22'
        }
        fill={hero.role === 'Support' || hero.role === 'Control' ? 'none' : '#F2EFE9'}
        stroke="#0E0E11"
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />
      {(hero.role === 'Support' || hero.role === 'Control') && (
        <circle cx="96" cy="22" r="7" fill={elem.main} stroke="#0E0E11" strokeWidth={strokeW} />
      )}
    </svg>
  );
};
