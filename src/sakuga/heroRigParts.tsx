import React from 'react';
import type { HeroVisual, WeaponKind } from '../data/heroVisualCatalog';

const INK = '#0E0E11';
const BONE = '#FAF3E3';
const STEEL = '#9693A5';
const STEEL_DARK = '#524F61';
const GOLD = '#FFD000';

interface PartProps {
  v: HeroVisual;
  hatchId: string;
  trueForm?: boolean;
}

/** 9 distinct inertial back accessories attached to `backAccessory` bone */
export const RigBackAccessory: React.FC<PartProps> = ({ v, hatchId, trueForm }) => {
  const main = trueForm ? v.secondary : v.accent;
  const sub = trueForm ? v.accent : v.secondary;

  switch (v.backAccessory) {
    case 'spider_legs':
      // Baal's 6 articulated iron arachnid limbs fanning from spine
      return (
        <g stroke={INK} strokeLinejoin="round">
          {[-1, 0, 1].map((row) => (
            <g key={row} transform={`translate(0, ${row * 9}) rotate(${row * 16})`}>
              <path
                d="M0,0 L-34,-26 L-64,-6 L-78,34 L-68,6 L-36,-16 Z"
                fill={INK}
                stroke={main}
                strokeWidth="1.6"
              />
              <circle cx="-34" cy="-21" r="3.2" fill={sub} />
              <path
                d="M2,-4 L-20,-38 L-48,-32 L-62,-4 L-44,-24 L-18,-28 Z"
                fill={v.armorDark}
              />
            </g>
          ))}
        </g>
      );

    case 'demon_wings':
      return (
        <g stroke={INK} strokeLinejoin="round">
          <path
            d="M0,4 Q-26,-38 -74,-46 L-58,-18 Q-80,-12 -86,14 L-52,6 Q-62,26 -48,42 L-22,20 Z"
            fill={v.armorDark}
          />
          <path
            d="M-6,2 Q-30,-28 -64,-36 L-50,-14 Q-68,-8 -72,10 L-44,4 Z"
            fill={main}
          />
          <path d="M-12,6 L-58,-28 M-14,10 L-62,6 M-14,14 L-42,32" stroke={INK} strokeWidth="2" />
          <path d="M-24,-12 L-56,-28 L-46,-6 Z" fill={`url(#${hatchId})`} stroke="none" />
        </g>
      );

    case 'seraph_wings':
      return (
        <g stroke={INK} strokeLinejoin="round">
          <path
            d="M2,0 Q-34,-44 -82,-38 Q-68,-18 -46,-14 Q-78,-10 -86,8 Q-60,12 -40,8 Q-68,22 -64,38 Q-34,30 -10,14 Z"
            fill={BONE}
          />
          <path
            d="M-4,-2 Q-32,-32 -68,-30 Q-52,-16 -30,-12 Q-60,-6 -66,6 Q-40,6 -16,4 Z"
            fill={main}
          />
          <circle cx="-46" cy="-22" r="4" fill={sub} />
        </g>
      );

    case 'phoenix_wings':
      return (
        <g stroke={INK} strokeLinejoin="round">
          <path
            d="M2,2 Q-28,-48 -84,-52 Q-64,-24 -48,-18 Q-86,-16 -92,10 Q-58,8 -42,6 Q-74,26 -58,48 Q-28,32 -6,16 Z"
            fill={main}
          />
          <path
            d="M-6,0 Q-30,-34 -68,-38 Q-50,-16 -34,-12 Q-66,-6 -70,8 Q-40,6 -14,8 Z"
            fill={GOLD}
          />
          <path d="M-20,-6 L-62,-32 L-46,-8 Z" fill={`url(#${hatchId})`} stroke="none" />
        </g>
      );

    case 'buer_wheel':
      // Iconic 5-spoked Goetia wheel / Belial burning chariot halo
      return (
        <g transform="translate(-14, 4)" stroke={INK} strokeLinejoin="round">
          <circle cx="0" cy="0" r="42" fill="none" stroke={main} strokeWidth="6" />
          <circle cx="0" cy="0" r="42" fill="none" stroke={INK} strokeWidth="2.2" />
          <circle cx="0" cy="0" r="32" fill="none" stroke={sub} strokeWidth="2" strokeDasharray="7 4" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path d="M-3,0 L-5,-42 L0,-52 L5,-42 L3,0 Z" fill={v.armorDark} />
              <circle cx="0" cy="-42" r="3.5" fill={GOLD} />
            </g>
          ))}
        </g>
      );

    case 'hydra_heads':
      return (
        <g stroke={INK} strokeLinejoin="round">
          {[-22, 8].map((ang, idx) => (
            <g key={idx} transform={`rotate(${ang})`}>
              <path d="M0,12 Q-38,-6 -52,-38 L-40,-44 Q-22,-14 6,4 Z" fill={v.armorDark} />
              <path d="M-54,-36 L-72,-42 L-58,-26 L-42,-28 Z" fill={main} />
              <circle cx="-54" cy="-35" r="2.5" fill={GOLD} stroke="none" />
            </g>
          ))}
        </g>
      );

    case 'serpent_tail':
      return (
        <g stroke={INK} strokeLinejoin="round">
          <path
            d="M4,26 C-34,44 -68,18 -56,-8 C-46,-28 -76,-36 -84,-16 C-72,-44 -36,-36 -44,-8 C-52,14 -24,30 6,16 Z"
            fill={main}
          />
          <path d="M-80,-18 L-92,-24 L-84,-10 Z" fill={sub} />
        </g>
      );

    case 'banner_cape':
      return (
        <g stroke={INK} strokeLinejoin="round">
          <path
            d="M4,-4 Q-28,6 -56,52 L-36,48 L-46,72 L-18,58 L-10,74 L6,36 Z"
            fill={main}
          />
          <path d="M0,4 L-42,50 L-22,52 L2,22 Z" fill={`url(#${hatchId})`} stroke="none" />
          <path d="M-34,44 L-16,52" stroke={sub} strokeWidth="3" />
        </g>
      );

    case 'tattered_cloak':
    default:
      return (
        <g stroke={INK} strokeLinejoin="round">
          <path
            d="M6,-4 Q-32,2 -64,42 L-44,42 L-58,66 L-30,56 L-34,74 L-8,56 L4,68 L10,30 Z"
            fill={v.armorDark}
          />
          <path
            d="M4,-2 Q-24,6 -48,38 L-28,40 L-36,58 L-12,46 L4,26 Z"
            fill={main}
          />
          <path d="M-6,8 L-42,40 L-18,46 Z" fill={`url(#${hatchId})`} stroke="none" />
        </g>
      );
  }
};

/** Colossal 10★ True Form / Rage Phantom towering behind the character */
export const RigTrueFormPhantom: React.FC<{ v: HeroVisual }> = ({ v }) => {
  if (v.id === 1) {
    // Baal's iconic Ars Goetia Triad: Sovereign King + Phantom Cat + Abyssal Toad
    return (
      <g transform="translate(-8, -108)" opacity="0.88" stroke={v.accent} strokeWidth="2.2" fill={INK}>
        <path d="M-64,68 L-48,-8 L0,-36 L48,-8 L64,68 L28,36 L0,52 L-28,36 Z" opacity="0.72" />
        {/* King Center */}
        <path d="M-20,-18 L-26,-48 L-10,-34 L0,-56 L10,-34 L26,-48 L20,-18 Z" fill={GOLD} stroke={INK} />
        <circle cx="-7" cy="-10" r="3.5" fill={GOLD} stroke="none" />
        <circle cx="9" cy="-10" r="3.5" fill={GOLD} stroke="none" />
        {/* Cat Left */}
        <g transform="translate(-44, 2) rotate(-14)">
          <path d="M-16,8 L-20,-22 L-6,-10 L8,-10 L18,-22 L16,8 L0,18 Z" />
          <polygon points="-10,-2 -2,2 -8,5" fill="#00E5FF" stroke="none" />
          <polygon points="10,-2 2,2 8,5" fill="#00E5FF" stroke="none" />
        </g>
        {/* Toad Right */}
        <g transform="translate(44, 4) rotate(14)">
          <ellipse cx="0" cy="4" rx="20" ry="13" />
          <circle cx="-9" cy="-6" r="4.5" fill="#16A34A" />
          <circle cx="9" cy="-6" r="4.5" fill="#16A34A" />
        </g>
      </g>
    );
  }

  return (
    <g transform="translate(-10, -112)" opacity="0.82" stroke={v.accent} strokeWidth="2.2" fill={INK}>
      <path d="M-68,54 Q-54,-22 -8,-38 L0,-58 L12,-38 Q56,-22 68,54 L30,26 L0,44 L-30,26 Z" opacity="0.72" />
      <path d="M-26,-22 Q-42,-54 -18,-62 L-6,-36 L6,-58 L18,-36 L34,-58 Q42,-30 24,-18 Z" fill={v.secondary} stroke={INK} />
      <polygon points="-14,-12 -2,-6 -10,-3" fill={v.eyeColor} stroke="none" />
      <polygon points="16,-12 4,-6 12,-3" fill={v.eyeColor} stroke="none" />
    </g>
  );
};

/** Leg segments (`thigh`, `shin`, `foot`) with depth-cued front/back cel shading */
export const RigLegChain: React.FC<{
  v: HeroVisual;
  hatchId: string;
  isBack: boolean;
  thighRef?: React.Ref<SVGGElement>;
  shinRef?: React.Ref<SVGGElement>;
  footRef?: React.Ref<SVGGElement>;
  thighRot: number;
  shinRot: number;
  footRot: number;
  pivotX: number;
  pivotY: number;
}> = ({ v, hatchId, isBack, thighRef, shinRef, footRef, thighRot, shinRot, footRot, pivotX, pivotY }) => {
  const armored = v.armorStyle === 'plate_sovereign' || v.armorStyle === 'colossus_mail' || v.armorStyle === 'seraph_cuirass';
  const upperFill = isBack ? INK : v.armorDark;
  const shinFill = isBack ? STEEL_DARK : armored ? STEEL : v.armorDark;
  const trim = isBack ? v.armorDark : v.secondary;

  return (
    <g
      ref={thighRef}
      data-bone={isBack ? 'thighBack' : 'thighFront'}
      transform={`translate(${pivotX}, ${pivotY}) rotate(${thighRot})`}
    >
      {/* Thigh segment (0,0 -> 0,31) */}
      <path
        d="M-7,-2 L8,-2 L6,30 L-5,30 Z"
        fill={upperFill}
        stroke={INK}
      />
      {!isBack && <path d="M-6,2 L2,2 L1,28 L-5,28 Z" fill={`url(#${hatchId})`} stroke="none" />}
      {armored && <path d="M2,4 L7,6 L6,24 L2,22 Z" fill={trim} stroke={INK} strokeWidth="1.4" />}

      {/* Knee & Shin segment (pivot at knee 0,31 -> ankle 0,29) */}
      <g
        ref={shinRef}
        data-bone={isBack ? 'shinBack' : 'shinFront'}
        transform={`translate(0, 31) rotate(${shinRot})`}
      >
        {/* Knee guard */}
        <path d="M-5,-5 L7,-6 L9,3 L4,8 L-5,4 Z" fill={isBack ? STEEL_DARK : BONE} stroke={INK} />
        {/* Shin greave */}
        <path d="M-5,2 L6,2 L5,29 L-4,29 Z" fill={shinFill} stroke={INK} />
        {!isBack && <path d="M1,4 L5,4 L4,27 L1,27 Z" fill={v.accent} stroke="none" opacity="0.85" />}

        {/* Foot / Sabaton segment (pivot at ankle 0,29 -> ground sole) */}
        <g
          ref={footRef}
          data-bone={isBack ? 'footBack' : 'footFront'}
          transform={`translate(0, 29) rotate(${footRot})`}
        >
          <path
            d="M-6,-2 L6,-2 L16,5 L14,9 L-7,9 Z"
            fill={isBack ? INK : armored ? STEEL_DARK : INK}
            stroke={INK}
          />
          {!isBack && <path d="M4,1 L14,5 L12,8 L3,8 Z" fill={trim} stroke={INK} strokeWidth="1.3" />}
        </g>
      </g>
    </g>
  );
};

/** Pelvis / War-belt / Robe Tassets */
export const RigPelvisArt: React.FC<PartProps> = ({ v, hatchId }) => {
  const isRobe = v.armorStyle === 'arcane_robe';
  return (
    <g stroke={INK} strokeLinejoin="round">
      <path d="M-13,-6 L14,-6 L12,9 L-11,9 Z" fill={v.armorDark} />
      {/* Front sash / robe tabard */}
      <path
        d={isRobe ? 'M-7,2 L10,2 L14,34 L0,40 L-9,30 Z' : 'M-4,2 L9,2 L11,22 L2,27 L-5,20 Z'}
        fill={v.accent}
      />
      <path d="M-4,4 L3,4 L2,22 L-4,18 Z" fill={`url(#${hatchId})`} stroke="none" />
      {/* Belt buckle */}
      <polygon points="3,-6 10,-1 3,4 -4,-1" fill={v.secondary} strokeWidth="1.8" />
    </g>
  );
};

/** Torso Cuirass / Coat / Robe (pivot at waist 0,0 -> neck 2,-43) */
export const RigTorsoArt: React.FC<PartProps> = ({ v, hatchId }) => {
  const sw = v.shoulderScale;
  return (
    <g transform={`scale(${sw}, 1)`} stroke={INK} strokeLinejoin="round">
      {/* Main V-taper chest */}
      <path
        d="M-12,2 L-19,-36 L-6,-44 L11,-44 L20,-34 L13,2 Z"
        fill={v.armorDark}
      />
      {/* Accent chest plate / lapel */}
      {v.armorStyle === 'plate_sovereign' || v.armorStyle === 'colossus_mail' ? (
        <>
          <path d="M-14,-34 L16,-34 L12,-8 L2,-2 L-9,-8 Z" fill={STEEL} />
          <path d="M-4,-34 L9,-34 L6,-10 L1,-5 L-4,-10 Z" fill={v.accent} />
          <path d="M-14,-34 L-4,-34 L-6,-8 L-11,-12 Z" fill={`url(#${hatchId})`} stroke="none" />
        </>
      ) : v.armorStyle === 'seraph_cuirass' ? (
        <>
          <path d="M-13,-35 L16,-35 L12,-6 L2,0 L-10,-6 Z" fill={BONE} />
          <path d="M-2,-34 L10,-34 L6,-6 L1,-2 Z" fill={v.accent} />
          <circle cx="4" cy="-22" r="4" fill={v.secondary} />
        </>
      ) : v.armorStyle === 'beast_harness' ? (
        <>
          <path d="M-14,-34 L16,-34 L12,-6 L-10,-6 Z" fill={v.skinTone} />
          <path d="M-16,-36 L14,-8 L8,-3 L-18,-28 Z" fill={v.accent} />
          <path d="M15,-35 L-11,-6 L-15,-11 L10,-38 Z" fill={v.armorDark} />
        </>
      ) : (
        <>
          <path d="M-15,-36 L17,-35 L13,0 L-11,0 Z" fill={v.armorDark} />
          <path d="M-5,-40 L12,-38 L9,0 L-2,0 Z" fill={v.accent} />
          <path d="M-14,-34 L-3,-34 L-5,-2 L-11,-2 Z" fill={`url(#${hatchId})`} stroke="none" />
        </>
      )}
      {/* High Sakuga demon collar / scarf */}
      <path d="M-14,-38 L0,-48 L16,-38 L11,-30 L1,-34 L-10,-30 Z" fill={v.secondary} />
    </g>
  );
};

/** Rear Arm (`upperArmBack` -> `forearmBack`) + Secondary Offhand Prop */
export const RigBackArmChain: React.FC<{
  v: HeroVisual;
  upperRef?: React.Ref<SVGGElement>;
  forearmRef?: React.Ref<SVGGElement>;
  upperRot: number;
  forearmRot: number;
  pivotX: number;
  pivotY: number;
}> = ({ v, upperRef, forearmRef, upperRot, forearmRot, pivotX, pivotY }) => {
  return (
    <g
      ref={upperRef}
      data-bone="upperArmBack"
      transform={`translate(${pivotX}, ${pivotY}) rotate(${upperRot})`}
      stroke={INK}
      strokeLinejoin="round"
    >
      {/* Upper rear arm */}
      <path d="M-5,-2 L5,-2 L4,21 L-4,21 Z" fill={INK} />
      <g
        ref={forearmRef}
        data-bone="forearmBack"
        transform={`translate(0, 21) rotate(${forearmRot})`}
      >
        <path d="M-4,-1 L5,-1 L5,19 L-3,19 Z" fill={STEEL_DARK} />
        <circle cx="1" cy="20" r="4.5" fill={v.skinTone} />

        {/* Offhand Prop at wrist (0, 20) */}
        <g transform="translate(2, 20)">
          {v.weapon === 'bow' || v.offhand === 'bow_limb' ? (
            // Giant curved Warbow held forward by lead offhand!
            <g transform="rotate(82)">
              <path
                d="M-46,-8 Q0,-34 46,-8 Q22,-18 0,-18 Q-22,-18 -46,-8 Z"
                fill={v.secondary}
              />
              <line x1="-44" y1="-8" x2="44" y2="-8" stroke={BONE} strokeWidth="1.6" />
            </g>
          ) : v.offhand === 'buckler' ? (
            <g transform="translate(6, -4)">
              <path d="M-12,-18 L4,-22 L16,-12 L12,14 L-2,22 L-14,10 Z" fill={STEEL} />
              <path d="M-6,-12 L4,-15 L10,-8 L7,9 L-1,14 L-8,6 Z" fill={v.accent} />
            </g>
          ) : v.offhand === 'grimoire' ? (
            <g transform="translate(10, -6) rotate(-18)">
              <path d="M-16,-10 L0,-4 L16,-12 L16,8 L0,14 L-16,8 Z" fill={v.accent} />
              <path d="M-13,-12 L0,-6 L13,-14 L13,4 L0,10 L-13,4 Z" fill={BONE} />
              <line x1="0" y1="-6" x2="0" y2="10" stroke={INK} strokeWidth="2" />
            </g>
          ) : v.offhand === 'orb' ? (
            <g transform="translate(8, -6)">
              <circle cx="0" cy="0" r="9" fill={v.accent} />
              <circle cx="-2" cy="-3" r="3.5" fill="#FFFFFF" stroke="none" />
            </g>
          ) : v.offhand === 'censer_chain' ? (
            <g>
              <line x1="0" y1="0" x2="4" y2="18" stroke={INK} strokeWidth="2.2" strokeDasharray="3 2" />
              <polygon points="4,16 11,24 4,32 -3,24" fill={v.secondary} />
            </g>
          ) : v.offhand === 'seal_talisman' ? (
            <g transform="translate(7, -4) rotate(14)">
              <rect x="-5" y="-12" width="10" height="22" fill={BONE} />
              <line x1="0" y1="-8" x2="0" y2="6" stroke={v.accent} strokeWidth="2.2" />
            </g>
          ) : (
            // Demon Claw Gauntlet
            <path d="M0,0 L10,4 L6,12 L2,7 L-2,13 L-5,5 Z" fill={v.accent} />
          )}
        </g>
      </g>
    </g>
  );
};

/** Semi-Chibi 3.5–4 Head Sculpt (15 Masks × 10 Crowns/Horns × 6 Hairstyles) */
export const RigHeadArt: React.FC<{
  v: HeroVisual;
  hatchId: string;
  trueForm?: boolean;
  hairRef?: React.Ref<SVGGElement>;
  hairRot: number;
}> = ({ v, hatchId, trueForm, hairRef, hairRot }) => {
  const isBird = v.mask === 'owl' || v.mask === 'phoenix' || v.mask === 'raven';
  const isBeast =
    v.mask === 'lion' ||
    v.mask === 'wolf' ||
    v.mask === 'leopard' ||
    v.mask === 'bull' ||
    v.mask === 'stag' ||
    v.mask === 'horse' ||
    v.mask === 'serpent';
  const isHelm = v.mask === 'helm' || v.mask === 'star';

  const faceFill =
    v.mask === 'lion'
      ? '#D99B43'
      : v.mask === 'wolf'
        ? '#8D8B9A'
        : v.mask === 'leopard'
          ? '#E6B455'
          : v.mask === 'stag' || v.mask === 'bull'
            ? BONE
            : v.mask === 'raven'
              ? '#2B2836'
              : v.mask === 'owl'
                ? '#EDE6D8'
                : v.mask === 'phoenix'
                  ? '#FFF0D4'
                  : v.mask === 'serpent'
                    ? '#9CC4B2'
                    : v.mask === 'fiend' || trueForm
                      ? '#D8CBE8'
                      : isHelm
                        ? STEEL
                        : v.skinTone;

  return (
    <g transform={`scale(${v.headScale})`} stroke={INK} strokeLinejoin="round">
      {/* Flowing Back Hair / Mane on independent `hairBack` sub-bone */}
      <g ref={hairRef} data-bone="hairBack" transform={`translate(-14, -18) rotate(${hairRot})`}>
        {v.hairStyle === 'lion_mane' ? (
          <path
            d="M6,-18 Q-28,-22 -34,2 L-22,4 Q-36,18 -24,36 L-10,24 L-8,40 L10,22 Z"
            fill={v.accent}
          />
        ) : v.hairStyle === 'flame_plume' ? (
          <path
            d="M4,-16 Q-26,-34 -42,-10 L-24,-6 Q-44,6 -36,28 L-16,14 L-18,32 L6,16 Z"
            fill={v.accent}
          />
        ) : v.hairStyle === 'royal_long' ? (
          <path
            d="M4,-12 C-22,-10 -38,14 -44,44 L-26,38 L-30,52 L-8,36 L8,16 Z"
            fill={INK}
          />
        ) : v.hairStyle === 'twin_braids' ? (
          <path
            d="M2,-10 Q-24,4 -34,38 L-24,42 Q-14,14 4,2 Z M0,-4 Q-16,14 -20,46 L-10,46 Q-6,18 6,6 Z"
            fill={INK}
          />
        ) : (
          <path
            d="M6,-16 L-28,-22 L-18,-6 L-36,8 L-18,12 L-26,28 L4,16 Z"
            fill={INK}
          />
        )}
      </g>

      {/* Neck */}
      <path d="M-5,-6 L7,-6 L6,4 L-5,4 Z" fill={v.skinTone} />

      {/* Base Cranium & 3/4 Jawline facing Right (+X) */}
      <path
        d="M-20,-24 Q-22,-45 2,-45 Q23,-45 25,-23 L24,-7 L15,3 L-4,3 L-18,-7 Z"
        fill={faceFill}
      />
      {/* Sakuga cheek/temple shadow */}
      <path d="M-20,-24 L-4,-20 L-7,2 L-18,-7 Z" fill={`url(#${hatchId})`} stroke="none" />

      {/* Mask-Specific Snout / Beak / Visor */}
      {isBird ? (
        <path d="M12,-14 L33,-8 L16,0 Z" fill={GOLD} />
      ) : isBeast ? (
        <g>
          <path d="M10,-15 L31,-9 L27,3 L9,2 Z" fill={faceFill} />
          <path d="M25,-9 L31,-9 L29,-4 Z" fill={INK} />
          <path d="M13,-2 L27,-2 L23,3 L16,-2 Z" fill={BONE} strokeWidth="1.4" />
        </g>
      ) : v.mask === 'helm' ? (
        <g>
          <path d="M-6,-22 L26,-20 L24,4 L4,4 Z" fill={STEEL_DARK} />
          <path d="M6,-15 L24,-13 L22,-9 L6,-10 Z" fill={v.eyeColor} stroke="none" />
          <line x1="12" y1="-5" x2="12" y2="2" stroke={INK} strokeWidth="2" />
          <line x1="18" y1="-5" x2="18" y2="2" stroke={INK} strokeWidth="2" />
        </g>
      ) : v.mask === 'star' ? (
        <polygon
          points="8,-34 13,-21 26,-21 15,-13 19,0 8,-8 -3,0 1,-13 -10,-21 3,-21"
          fill={v.secondary}
        />
      ) : (
        // Expressive Sakuga Nose & Determined Smirk / Fang
        <>
          <path d="M19,-16 L25,-10 L19,-9" fill="none" strokeWidth="1.9" />
          <path d="M10,-3 L20,-4" fill="none" strokeWidth="2" />
          {(v.mask === 'fiend' || trueForm) && <polygon points="16,-3 18,2 20,-4" fill={BONE} strokeWidth="1.1" />}
        </>
      )}

      {/* Fierce Sakuga Eyes (unless closed visor) */}
      {v.mask !== 'helm' && v.mask !== 'star' && (
        <g>
          {/* Lead eye (right) */}
          <path d="M4,-21 L21,-24 L19,-15 L6,-15 Z" fill={INK} stroke="none" />
          <path d="M7,-20 L19,-22 L18,-16 L8,-16 Z" fill="#FFFFFF" stroke="none" />
          <circle cx="15" cy="-18.5" r="3" fill={v.eyeColor} stroke="none" />
          <circle cx="15.8" cy="-18.8" r="1.2" fill={INK} stroke="none" />
          {/* Brow */}
          <path d="M2,-24 L22,-28" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Owl / King / Three-eyed third mark */}
          {(v.mask === 'king' || v.mask === 'fiend' || trueForm) && (
            <polygon points="12,-34 15,-29 12,-25 9,-29" fill={v.eyeColor} stroke={INK} strokeWidth="1.2" />
          )}
        </g>
      )}

      {/* Forehead Bangs / Side Hair */}
      <path
        d="M-21,-26 Q-18,-47 5,-46 Q24,-46 27,-28 L18,-32 L12,-24 L4,-33 L-5,-22 L-12,-32 Z"
        fill={v.hairStyle === 'flame_plume' ? v.accent : INK}
      />

      {/* 10 Distinct Headgears (Crowns, Antlers, Horns, Halos, Hoods) */}
      {v.headgear === 'grand_crown' && (
        <g transform="translate(2, -42)">
          <path
            d="M-18,4 L-23,-15 L-10,-6 L0,-22 L10,-6 L22,-16 L18,4 Z"
            fill={GOLD}
          />
          <circle cx="0" cy="-7" r="3" fill={v.accent} />
        </g>
      )}
      {v.headgear === 'curved_horns' && (
        <g transform="translate(0, -38)">
          <path d="M-10,2 Q-32,-12 -24,-30 Q-16,-16 -2,-4 Z" fill={BONE} />
          <path d="M10,0 Q28,-16 24,-32 Q14,-16 2,-4 Z" fill={BONE} />
        </g>
      )}
      {v.headgear === 'stag_antlers' && (
        <g transform="translate(0, -40)">
          <path
            d="M-6,2 L-22,-18 L-32,-22 L-22,-24 L-26,-36 L-14,-22 L-10,-32 L-8,-16 L-2,0 Z"
            fill={BONE}
          />
          <path
            d="M8,2 L20,-18 L30,-22 L20,-24 L24,-36 L14,-22 L10,-32 L8,-14 L4,0 Z"
            fill={BONE}
          />
        </g>
      )}
      {v.headgear === 'ram_horns' && (
        <path
          d="M-6,-34 C-28,-42 -32,-12 -14,-10 C-22,-16 -20,-30 -6,-26 Z"
          fill={BONE}
        />
      )}
      {v.headgear === 'halo_crest' && (
        <g transform="translate(0, -52)">
          <ellipse cx="0" cy="0" rx="22" ry="6" fill="none" stroke={GOLD} strokeWidth="3.2" />
          <polygon points="0,-10 3,-3 0,4 -3,-3" fill={v.accent} />
        </g>
      )}
      {v.headgear === 'feathered_cowl' && (
        <g transform="translate(-4, -40)">
          <path d="M-14,6 L18,2 L26,8 L-16,12 Z" fill={v.accent} />
          <path d="M-6,2 Q-18,-20 -34,-26 Q-14,-8 -12,4 Z" fill={GOLD} />
          <path d="M2,2 Q-8,-16 -22,-22 Q-4,-6 -2,4 Z" fill={BONE} />
        </g>
      )}
      {v.headgear === 'knight_crest' && (
        <path
          d="M-6,-42 Q-2,-62 18,-56 Q6,-44 12,-38 L-8,-38 Z"
          fill={v.accent}
        />
      )}
      {v.headgear === 'viper_hood' && (
        <path
          d="M-22,-12 C-34,-34 -18,-52 4,-50 C24,-48 28,-32 22,-22 L14,-36 L-8,-36 L-14,-12 Z"
          fill={v.accent}
        />
      )}
      {v.headgear === 'flame_diadem' && (
        <path
          d="M-16,-38 L-12,-54 L-4,-44 L4,-60 L11,-44 L20,-54 L16,-36 Z"
          fill={v.accent}
        />
      )}
      {v.headgear === 'tri_horns' && (
        <g transform="translate(2, -40)">
          <path d="M-14,2 L-24,-22 L-8,-4 Z" fill={BONE} />
          <path d="M0,0 L2,-28 L8,-2 Z" fill={GOLD} />
          <path d="M12,2 L24,-20 L16,4 Z" fill={BONE} />
        </g>
      )}
    </g>
  );
};

/** Oversized Sunny Pirate / Sakuga Signature Weapons attached to `handWeapon` wrist bone */
function renderPrimaryWeapon(kind: WeaponKind, v: HeroVisual, hatchId: string) {
  const blade = v.weaponVariant === 1 ? '#EAE8F5' : BONE;
  switch (kind) {
    case 'sword':
      return (
        <g>
          {/* Pommel & Hilt */}
          <path d="M-3,18 L3,18 L4,-10 L-4,-10 Z" fill={INK} />
          <circle cx="0" cy="21" r="4.5" fill={v.secondary} />
          {/* Crossguard */}
          <path
            d={
              v.weaponVariant === 0
                ? 'M-18,-10 L0,-17 L18,-10 L14,-4 L0,-8 L-14,-4 Z'
                : 'M-22,-14 L0,-8 L22,-14 L16,-4 L-16,-4 Z'
            }
            fill={v.secondary}
          />
          {/* Oversized Broad Blade */}
          <path
            d={
              v.weaponVariant === 2
                ? 'M-6,-14 L-9,-86 L2,-112 L10,-82 L6,-14 Z'
                : 'M-8,-14 L-10,-88 L0,-114 L10,-88 L8,-14 Z'
            }
            fill={blade}
          />
          <path d="M0,-16 L8,-86 L0,-108 Z" fill={`url(#${hatchId})`} stroke="none" />
          <path d="M-2,-22 L0,-92 L2,-22 Z" fill={v.accent} stroke="none" />
        </g>
      );

    case 'spear':
      return (
        <g>
          <path d="M-3,38 L3,38 L3,-72 L-3,-72 Z" fill={v.armorDark} />
          <path d="M-12,-68 L0,-76 L12,-68 L6,-62 L-6,-62 Z" fill={v.secondary} />
          <path d="M-8,-72 L0,-124 L8,-72 L0,-64 Z" fill={blade} />
          <path d="M0,-70 L0,-118 L6,-72 Z" fill={v.accent} stroke="none" />
          {/* Red/Accent tassel */}
          <path d="M-4,-64 Q-20,-54 -16,-38 L-8,-46 Z" fill={v.accent} />
        </g>
      );

    case 'trident':
      return (
        <g>
          <path d="M-3,36 L3,36 L3,-68 L-3,-68 Z" fill={v.armorDark} />
          <path
            d="M-20,-68 L-22,-104 L-13,-82 L-5,-76 L0,-120 L5,-76 L13,-82 L22,-104 L20,-68 L6,-62 L-6,-62 Z"
            fill={v.secondary}
          />
          <circle cx="0" cy="-68" r="4.5" fill={v.accent} />
        </g>
      );

    case 'axe':
      return (
        <g>
          <path d="M-3,36 L3,36 L3,-84 L-3,-84 Z" fill={v.armorDark} />
          <path
            d="M-4,-52 C-34,-44 -42,-88 -12,-100 L-3,-82 L3,-82 C26,-92 28,-58 4,-54 Z"
            fill={blade}
          />
          <path d="M-10,-58 C-28,-56 -32,-82 -12,-92 L-6,-74 Z" fill={v.accent} />
          <polygon points="0,-108 5,-84 -5,-84" fill={v.secondary} />
        </g>
      );

    case 'shield':
      return (
        <g transform="translate(8, -22)">
          <path
            d="M-26,-38 L0,-48 L26,-38 L22,14 L0,38 L-22,14 Z"
            fill={STEEL}
          />
          <path
            d="M-18,-30 L0,-38 L18,-30 L15,10 L0,28 L-15,10 Z"
            fill={v.accent}
          />
          <polygon points="0,-20 9,0 0,18 -9,0" fill={v.secondary} />
        </g>
      );

    case 'bow':
      // Glowing nocked arrow pointing along local (0, -W) so it aligns with weapon forward kinematics!
      return (
        <g>
          <line x1="0" y1="22" x2="0" y2="-56" stroke={v.accent} strokeWidth="3.2" />
          <polygon points="0,-68 -6,-50 0,-54 6,-50" fill={GOLD} />
          <polygon points="0,24 -5,14 0,18 5,14" fill={BONE} />
        </g>
      );

    case 'staff':
      return (
        <g>
          <path d="M-3,40 L3,40 L3,-68 L-3,-68 Z" fill={v.armorDark} />
          <path
            d="M0,-66 C-24,-72 -24,-108 0,-112 C18,-108 18,-88 4,-84 C12,-92 8,-102 0,-102 C-12,-102 -12,-78 0,-74 Z"
            fill={v.secondary}
          />
          <circle cx="0" cy="-92" r="7.5" fill={v.accent} />
        </g>
      );

    case 'brush':
      return (
        <g>
          <path d="M-4,32 L4,32 L5,-56 L-5,-56 Z" fill={INK} />
          <rect x="-6" y="-64" width="12" height="10" fill={GOLD} />
          <path
            d="M-7,-64 Q-16,-88 4,-112 Q2,-92 12,-82 Q16,-68 6,-64 Z"
            fill={v.accent}
          />
          <path d="M-2,-68 Q-6,-84 3,-98 Q4,-82 8,-74 Z" fill={GOLD} stroke="none" />
        </g>
      );

    case 'torch':
      return (
        <g>
          <path d="M-3,26 L3,26 L6,-52 L-6,-52 Z" fill={STEEL_DARK} />
          <path d="M-12,-52 L12,-52 L8,-62 L-8,-62 Z" fill={v.secondary} />
          <path
            d="M-8,-62 Q-22,-84 -4,-108 Q0,-90 8,-114 Q24,-90 12,-62 Z"
            fill={v.accent}
          />
          <path d="M-3,-64 Q-8,-80 2,-94 Q10,-80 5,-64 Z" fill={GOLD} stroke="none" />
        </g>
      );

    case 'horn':
      return (
        <g transform="rotate(24)">
          <path
            d="M-3,14 Q4,-18 -4,-48 L-22,-76 L20,-84 Q8,-54 6,-44 L3,14 Z"
            fill={GOLD}
          />
          <ellipse cx="-1" cy="-80" rx="20" ry="6" fill={v.accent} />
        </g>
      );

    case 'mirror':
      return (
        <g>
          <rect x="-3" y="-28" width="6" height="44" fill={v.secondary} />
          <ellipse cx="0" cy="-64" rx="20" ry="28" fill={v.secondary} />
          <ellipse cx="0" cy="-64" rx="14" ry="21" fill={v.accent} />
          <path d="M-6,-78 L6,-52" stroke="#FFFFFF" strokeWidth="2.5" />
        </g>
      );

    case 'book':
      return (
        <g transform="translate(8, -26) rotate(-14)">
          <path d="M-24,-18 L0,-10 L24,-20 L24,12 L0,20 L-24,12 Z" fill={v.secondary} />
          <path d="M-20,-22 L0,-14 L20,-24 L20,6 L0,14 L-20,6 Z" fill={BONE} />
          <circle cx="0" cy="-4" r="6" fill={v.accent} />
        </g>
      );

    case 'bolt':
    default:
      return (
        <g>
          <path
            d="M-4,28 L4,-24 L-12,-20 L10,-112 L6,-58 L20,-66 L4,-18 L4,28 Z"
            fill={v.accent}
          />
          <path d="M0,-24 L6,-88 L3,-48 L12,-54 Z" fill="#FFFFFF" stroke="none" />
        </g>
      );
  }
}

/** Lead Arm (`upperArmFront` -> `forearmFront` -> `handWeapon`) with Pauldron */
export const RigFrontArmChain: React.FC<{
  v: HeroVisual;
  hatchId: string;
  upperRef?: React.Ref<SVGGElement>;
  forearmRef?: React.Ref<SVGGElement>;
  weaponRef?: React.Ref<SVGGElement>;
  upperRot: number;
  forearmRot: number;
  weaponRot: number;
  pivotX: number;
  pivotY: number;
}> = ({
  v,
  hatchId,
  upperRef,
  forearmRef,
  weaponRef,
  upperRot,
  forearmRot,
  weaponRot,
  pivotX,
  pivotY,
}) => {
  return (
    <g
      ref={upperRef}
      data-bone="upperArmFront"
      transform={`translate(${pivotX}, ${pivotY}) rotate(${upperRot})`}
      stroke={INK}
      strokeLinejoin="round"
    >
      {/* Upper arm */}
      <path d="M-5,0 L6,0 L5,22 L-4,22 Z" fill={v.armorDark} />
      {/* Layered Sakuga Shoulder Pauldron */}
      <path d="M-11,-6 Q0,-16 14,-4 L11,10 L-9,8 Z" fill={v.accent} />
      <path d="M-9,-4 L4,-10 L2,8 L-8,6 Z" fill={v.secondary} />

      {/* Elbow & Forearm */}
      <g
        ref={forearmRef}
        data-bone="forearmFront"
        transform={`translate(0, 22) rotate(${forearmRot})`}
      >
        <path d="M-5,-2 L6,-2 L6,20 L-4,20 Z" fill={STEEL} />
        <path d="M-4,2 L1,2 L1,18 L-4,18 Z" fill={`url(#${hatchId})`} stroke="none" />

        {/* Wrist & Oversized Signature Weapon */}
        <g
          ref={weaponRef}
          data-bone="handWeapon"
          transform={`translate(0, 20) rotate(${weaponRot})`}
        >
          {renderPrimaryWeapon(v.weapon, v, hatchId)}
          {/* Armored Gauntlet Fist gripping hilt over weapon */}
          <path d="M-6,-5 L6,-5 L7,6 L-5,6 Z" fill={v.skinTone} />
          <path d="M-6,-5 L6,-5 L6,0 L-6,0 Z" fill={v.secondary} />
        </g>
      </g>
    </g>
  );
};

/** Multi-Bone Ridden Mount Rig (`mountBody`, `mountHead`, `mountLegFront`, `mountLegBack`, `mountWing`, `mountTail`) */
export const RigMountSystem: React.FC<{
  v: HeroVisual;
  hatchId: string;
  mountRef?: React.Ref<SVGGElement>;
  headRef?: React.Ref<SVGGElement>;
  legFrontRef?: React.Ref<SVGGElement>;
  legBackRef?: React.Ref<SVGGElement>;
  wingRef?: React.Ref<SVGGElement>;
  tailRef?: React.Ref<SVGGElement>;
  bodyY: number;
  bodyRot: number;
  headRot: number;
  legFrontRot: number;
  legBackRot: number;
  wingRot: number;
  tailRot: number;
}> = ({
  v,
  hatchId,
  mountRef,
  headRef,
  legFrontRef,
  legBackRef,
  wingRef,
  tailRef,
  bodyY,
  bodyRot,
  headRot,
  legFrontRot,
  legBackRot,
  wingRot,
  tailRot,
}) => {
  if (v.mount === 'none') return null;

  if (v.mount === 'bird') {
    // Circling / perching hunting hawk or raven familiar
    return (
      <g
        ref={mountRef}
        data-bone="mountRig"
        transform={`translate(-38, -124) translate(0, ${bodyY}) rotate(${bodyRot})`}
        stroke={INK}
        strokeLinejoin="round"
      >
        <g ref={wingRef} data-bone="mountWing" transform={`rotate(${wingRot})`}>
          <path d="M0,0 L-24,-18 L-8,-4 L-22,4 L0,4 Z" fill={INK} />
        </g>
        <path d="M-8,0 Q4,-8 14,0 L8,10 L-12,14 Z" fill={v.armorDark} />
        <g ref={headRef} data-bone="mountHead" transform={`translate(10, -2) rotate(${headRot})`}>
          <circle cx="0" cy="0" r="5" fill={INK} />
          <polygon points="4,-2 12,1 4,3" fill={GOLD} />
          <circle cx="2" cy="-1" r="1.4" fill={v.eyeColor} stroke="none" />
        </g>
      </g>
    );
  }

  // Serpentine / Aquatic Leviathan mounts (Serpent & Fish)
  if (v.mount === 'serpent' || v.mount === 'fish') {
    const bodyCol = v.mount === 'fish' ? '#1E5B7A' : v.armorDark;
    return (
      <g
        ref={mountRef}
        data-bone="mountRig"
        transform={`translate(0, ${-26 + bodyY}) rotate(${bodyRot})`}
        stroke={INK}
        strokeLinejoin="round"
      >
        <g ref={tailRef} data-bone="mountTail" transform={`translate(-34, 8) rotate(${tailRot})`}>
          <path
            d="M0,0 C-28,14 -48,-6 -36,-24 L-52,-32 L-34,-36 C-22,-18 -14,2 4,-6 Z"
            fill={bodyCol}
          />
          {v.mount === 'fish' && <path d="M-38,-26 L-58,-42 L-48,-18 L-60,-10 Z" fill={v.accent} />}
        </g>
        <path
          d="M-38,14 C-18,28 24,28 42,10 C32,-4 -18,-4 -38,14 Z"
          fill={bodyCol}
        />
        <path d="M-28,16 C-8,24 18,24 32,12" fill="none" stroke={v.secondary} strokeWidth="2.5" strokeDasharray="5 3" />
        <g ref={headRef} data-bone="mountHead" transform={`translate(38, 2) rotate(${headRot})`}>
          <path d="M-6,-14 L22,-18 L30,-6 L16,4 L-4,2 Z" fill={bodyCol} />
          <path d="M6,-4 L26,2 L12,8 Z" fill={v.accent} />
          <circle cx="12" cy="-10" r="3" fill={GOLD} stroke="none" />
        </g>
      </g>
    );
  }

  // Quadruped / Dragon / Crocodile / Camel / Bear / Horse / Pegasus / Lion / Bull / Wolf
  const isCamel = v.mount === 'camel';
  const isDragon = v.mount === 'dragon' || v.mount === 'twin' || v.mount === 'hydra';
  const isCroc = v.mount === 'crocodile';
  const isBear = v.mount === 'bear';
  const isWinged = isDragon || v.mount === 'pegasus';

  const coat =
    isCamel
      ? '#D79B58'
      : v.mount === 'pegasus'
        ? '#FAF6EB'
        : isCroc
          ? '#2E5A44'
          : isBear
            ? '#4A373B'
            : v.mount === 'lion'
              ? '#C98A35'
              : isDragon
                ? v.armorDark
                : '#353242';

  const headCount = v.mount === 'hydra' ? 3 : v.mount === 'twin' ? 2 : 1;

  return (
    <g
      ref={mountRef}
      data-bone="mountRig"
      transform={`translate(0, ${-34 + bodyY}) rotate(${bodyRot})`}
      stroke={INK}
      strokeLinejoin="round"
    >
      {/* Mount Hind Leg */}
      <g ref={legBackRef} data-bone="mountLegBack" transform={`translate(-24, 10) rotate(${legBackRot})`}>
        <path
          d={isCroc ? 'M-8,-2 L6,-2 L12,20 L-6,22 Z' : 'M-7,-4 L7,-4 L4,24 L10,26 L-6,26 Z'}
          fill={coat}
        />
        <path d="M-6,-2 L2,-2 L0,22 L-5,22 Z" fill={`url(#${hatchId})`} stroke="none" />
      </g>

      {/* Mount Tail */}
      <g ref={tailRef} data-bone="mountTail" transform={`translate(-38, -2) rotate(${tailRot})`}>
        <path
          d={
            isDragon || isCroc
              ? 'M4,0 Q-26,12 -52,-4 L-38,14 Q-16,18 4,10 Z'
              : 'M2,0 Q-22,-8 -28,20 Q-12,12 2,6 Z'
          }
          fill={isDragon ? v.accent : coat}
        />
      </g>

      {/* Mount Wings (Dragon / Twin / Hydra / Pegasus) */}
      {isWinged && (
        <g ref={wingRef} data-bone="mountWing" transform={`translate(-6, -14) rotate(${wingRot})`}>
          <path
            d="M0,0 Q-24,-42 -68,-44 Q-48,-18 -34,-12 Q-62,-8 -64,10 Q-34,10 -4,6 Z"
            fill={v.mount === 'pegasus' ? BONE : v.accent}
          />
        </g>
      )}

      {/* Mount Torso & Royal Saddlecloth */}
      <path
        d={
          isCamel
            ? 'M-36,6 Q-24,-22 -8,-8 Q8,-24 22,-4 L38,2 L34,18 L-34,18 Z'
            : isCroc
              ? 'M-44,8 L-16,-4 L34,-2 L42,14 L-40,16 Z'
              : isBear
                ? 'M-38,8 Q-26,-18 10,-16 L38,-4 L34,18 L-34,18 Z'
                : 'M-38,6 Q-28,-12 0,-10 L36,-6 L34,16 L-34,16 Z'
        }
        fill={coat}
      />
      {/* Saddle blanket */}
      <path d="M-16,-10 L14,-10 L18,10 L0,16 L-18,10 Z" fill={v.accent} />
      <path d="M-12,-8 L10,-8 L12,6 L0,11 L-12,6 Z" fill={v.secondary} />

      {/* Mount Front Leg */}
      <g ref={legFrontRef} data-bone="mountLegFront" transform={`translate(24, 10) rotate(${legFrontRot})`}>
        <path
          d={isCroc ? 'M-6,-2 L8,-2 L16,20 L-4,22 Z' : 'M-6,-4 L7,-4 L6,24 L14,26 L-5,26 Z'}
          fill={coat}
        />
      </g>

      {/* Mount Articulated Neck & Head(s) */}
      <g
        ref={headRef}
        data-bone="mountHead"
        transform={`translate(32, ${isCamel ? -10 : -8}) rotate(${headRot})`}
      >
        {Array.from({ length: headCount }, (_, idx) => {
          const spread = (idx - (headCount - 1) / 2) * 16;
          return (
            <g key={idx} transform={`rotate(${spread})`}>
              {isCamel ? (
                <>
                  <path d="M-4,12 Q8,-8 6,-28 L18,-32 L32,-24 L28,-14 L16,-14 Q18,8 6,16 Z" fill={coat} />
                  <path d="M8,-26 L28,-20" stroke={v.accent} strokeWidth="2.5" />
                  <circle cx="17" cy="-25" r="2.2" fill={INK} stroke="none" />
                </>
              ) : isCroc ? (
                <>
                  <path d="M-4,-4 L36,-6 L34,4 L0,4 Z" fill={coat} />
                  <path d="M0,4 L32,10 L28,4 Z" fill={BONE} />
                  <circle cx="10" cy="-4" r="2.6" fill={GOLD} />
                </>
              ) : isDragon ? (
                <>
                  <path d="M-6,10 Q10,-10 8,-26 L-4,-36 L12,-30 L28,-22 L22,-12 L10,-14 Q14,4 4,14 Z" fill={coat} />
                  <path d="M10,-16 L26,-10 L14,-8 Z" fill={v.accent} />
                  <circle cx="14" cy="-23" r="2.6" fill={GOLD} stroke="none" />
                </>
              ) : isBear ? (
                <>
                  <circle cx="4" cy="-12" r="5" fill={coat} />
                  <path d="M-4,-12 L18,-14 L28,-4 L22,6 L-2,6 Z" fill={coat} />
                  <path d="M12,-4 L26,-2 L22,5 L12,4 Z" fill={BONE} />
                  <circle cx="12" cy="-8" r="2.4" fill={v.eyeColor} stroke="none" />
                </>
              ) : (
                // Warhorse / Pegasus / Lion / Bull / Wolf
                <>
                  <path d="M-6,10 L6,-22 L14,-30 L16,-22 L28,-10 L22,-2 L10,-6 L4,14 Z" fill={coat} />
                  {v.mount === 'bull' && <path d="M10,-22 Q24,-34 28,-24" fill="none" stroke={BONE} strokeWidth="4" />}
                  <path d="M8,-20 L24,-10" stroke={v.secondary} strokeWidth="2.4" />
                  <circle cx="14" cy="-16" r="2.3" fill={v.eyeColor} stroke="none" />
                </>
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
};
