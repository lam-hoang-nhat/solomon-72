/**
 * 2D Hierarchical Bone Rigging & Keyframe Pose Interpolation Engine
 * Sunny Pirate-style Semi-Chibi (3.5–4 heads) Skeletal System running smoothly at 60–144 FPS.
 *
 * SVG Coordinate Convention (character faces RIGHT = +X, ground = Y:0, sky = -Y):
 * - Limb bones (`thigh`, `shin`, `upperArm`, `forearm`) extend locally along `(0, +length)` (downward).
 *   Under SVG `rotate(deg)`: `worldDelta = (-L * sin(deg), +L * cos(deg))`
 *   => negative `deg` swings a limb FORWARD (+X) & UP (-Y); positive `deg` swings it BACKWARD (-X).
 *   => human knees always bend with `shinRot >= 0`; human elbows always bend with `forearmRot <= 0`.
 * - Primary weapon (`handWeapon`) extends locally along `(0, -length)` from the wrist.
 *   Under total cumulative angle `Θ`: `weaponTipDelta = (+W * sin(Θ), -W * cos(Θ))`.
 */

export type BoneId =
  | 'root'
  | 'pelvis'
  | 'backAccessory'
  | 'thighBack'
  | 'shinBack'
  | 'footBack'
  | 'thighFront'
  | 'shinFront'
  | 'footFront'
  | 'torso'
  | 'upperArmBack'
  | 'forearmBack'
  | 'head'
  | 'hairBack'
  | 'upperArmFront'
  | 'forearmFront'
  | 'handWeapon'
  | 'mountRig'
  | 'mountHead'
  | 'mountLegFront'
  | 'mountLegBack'
  | 'mountWing'
  | 'mountTail';

export interface BoneNodeDef {
  id: BoneId;
  parent: BoneId | null;
  /** Local joint pivot coordinates relative to parent bone origin */
  pivotX: number;
  pivotY: number;
  /** Anatomical bone length in rig space (standing height = 163u, head = 44u -> 3.70 heads) */
  length: number;
  children: readonly BoneId[];
}

export const BONE_TREE: Record<BoneId, BoneNodeDef> = {
  root: {
    id: 'root',
    parent: null,
    pivotX: 0,
    pivotY: 0,
    length: 0,
    children: ['mountRig', 'pelvis'],
  },
  mountRig: {
    id: 'mountRig',
    parent: 'root',
    pivotX: 0,
    pivotY: -42,
    length: 68,
    children: ['mountLegBack', 'mountTail', 'mountWing', 'mountHead', 'mountLegFront'],
  },
  mountHead: {
    id: 'mountHead',
    parent: 'mountRig',
    pivotX: 34,
    pivotY: -16,
    length: 34,
    children: [],
  },
  mountLegFront: {
    id: 'mountLegFront',
    parent: 'mountRig',
    pivotX: 24,
    pivotY: 14,
    length: 28,
    children: [],
  },
  mountLegBack: {
    id: 'mountLegBack',
    parent: 'mountRig',
    pivotX: -24,
    pivotY: 14,
    length: 28,
    children: [],
  },
  mountWing: {
    id: 'mountWing',
    parent: 'mountRig',
    pivotX: -6,
    pivotY: -18,
    length: 56,
    children: [],
  },
  mountTail: {
    id: 'mountTail',
    parent: 'mountRig',
    pivotX: -38,
    pivotY: -2,
    length: 36,
    children: [],
  },
  pelvis: {
    id: 'pelvis',
    parent: 'root',
    pivotX: 0,
    pivotY: -68,
    length: 14,
    children: ['backAccessory', 'thighBack', 'thighFront', 'torso'],
  },
  backAccessory: {
    id: 'backAccessory',
    parent: 'pelvis',
    pivotX: -11,
    pivotY: -38,
    length: 72,
    children: [],
  },
  thighBack: {
    id: 'thighBack',
    parent: 'pelvis',
    pivotX: -7,
    pivotY: 2,
    length: 31,
    children: ['shinBack'],
  },
  shinBack: {
    id: 'shinBack',
    parent: 'thighBack',
    pivotX: 0,
    pivotY: 31,
    length: 29,
    children: ['footBack'],
  },
  footBack: {
    id: 'footBack',
    parent: 'shinBack',
    pivotX: 0,
    pivotY: 29,
    length: 13,
    children: [],
  },
  thighFront: {
    id: 'thighFront',
    parent: 'pelvis',
    pivotX: 7,
    pivotY: 3,
    length: 31,
    children: ['shinFront'],
  },
  shinFront: {
    id: 'shinFront',
    parent: 'thighFront',
    pivotX: 0,
    pivotY: 31,
    length: 29,
    children: ['footFront'],
  },
  footFront: {
    id: 'footFront',
    parent: 'shinFront',
    pivotX: 0,
    pivotY: 29,
    length: 13,
    children: [],
  },
  torso: {
    id: 'torso',
    parent: 'pelvis',
    pivotX: 0,
    pivotY: -4,
    length: 47,
    children: ['upperArmBack', 'head', 'upperArmFront'],
  },
  upperArmBack: {
    id: 'upperArmBack',
    parent: 'torso',
    pivotX: -12,
    pivotY: -37,
    length: 21,
    children: ['forearmBack'],
  },
  forearmBack: {
    id: 'forearmBack',
    parent: 'upperArmBack',
    pivotX: 0,
    pivotY: 21,
    length: 20,
    children: [],
  },
  head: {
    id: 'head',
    parent: 'torso',
    pivotX: 2,
    pivotY: -47,
    length: 44, // Semi-chibi 3.70-head proportion ((68 + 4 + 47 + 44) / 44 = 3.7045 heads!)
    children: ['hairBack'],
  },
  hairBack: {
    id: 'hairBack',
    parent: 'head',
    pivotX: -14,
    pivotY: -18,
    length: 36,
    children: [],
  },
  upperArmFront: {
    id: 'upperArmFront',
    parent: 'torso',
    pivotX: 11,
    pivotY: -36,
    length: 22,
    children: ['forearmFront'],
  },
  forearmFront: {
    id: 'forearmFront',
    parent: 'upperArmFront',
    pivotX: 0,
    pivotY: 22,
    length: 20,
    children: ['handWeapon'],
  },
  handWeapon: {
    id: 'handWeapon',
    parent: 'forearmFront',
    pivotX: 0,
    pivotY: 20,
    length: 98,
    children: [],
  },
};

export type RigAction =
  | 'idle'
  | 'run_approach'
  | 'normal_attack'
  | 'attack_melee'
  | 'attack_ranged'
  | 'rage_ultimate'
  | 'rage_skill'
  | 'hit'
  | 'crit_hit'
  | 'dodge'
  | 'stealth'
  | 'ko'
  | 'revive';

export interface BonePose {
  rootX: number;
  liftY: number;
  pelvisX: number;
  pelvisY: number;
  torsoScaleY: number;
  pelvisRot: number;
  backAccessoryRot: number;
  thighBackRot: number;
  shinBackRot: number;
  footBackRot: number;
  thighFrontRot: number;
  shinFrontRot: number;
  footFrontRot: number;
  torsoRot: number;
  upperArmBackRot: number;
  forearmBackRot: number;
  headRot: number;
  hairBackRot: number;
  upperArmFrontRot: number;
  forearmFrontRot: number;
  handWeaponRot: number;
  mountBodyY: number;
  mountBodyRot: number;
  mountHeadRot: number;
  mountLegFrontRot: number;
  mountLegBackRot: number;
  mountWingRot: number;
  mountTailRot: number;
  slashProgress: number;
  castGlow: number;
  trueFormAura: number;
  afterimageOpacity: number;
  koDissolve: number;
  hitFlash: number;
  stealthMist: number;
  revivePillar: number;
  speedlinesOpacity: number;
}

export const IDENTITY_BONE_POSE: BonePose = {
  rootX: 0,
  liftY: 0,
  pelvisX: 0,
  pelvisY: 0,
  torsoScaleY: 1,
  pelvisRot: 0,
  backAccessoryRot: 4,
  thighBackRot: 11,
  shinBackRot: 14,
  footBackRot: -8,
  thighFrontRot: -12,
  shinFrontRot: 16,
  footFrontRot: -4,
  torsoRot: 3,
  upperArmBackRot: -26,
  forearmBackRot: -32,
  headRot: -2,
  hairBackRot: 5,
  upperArmFrontRot: -22,
  forearmFrontRot: -36,
  handWeaponRot: 82,
  mountBodyY: 0,
  mountBodyRot: 0,
  mountHeadRot: 0,
  mountLegFrontRot: -6,
  mountLegBackRot: 8,
  mountWingRot: 0,
  mountTailRot: 0,
  slashProgress: 0,
  castGlow: 0,
  trueFormAura: 0,
  afterimageOpacity: 0,
  koDissolve: 0,
  hitFlash: 0,
  stealthMist: 0,
  revivePillar: 0,
  speedlinesOpacity: 0,
};

export const ACTION_DURATIONS_SEC: Record<RigAction, number> = {
  idle: Infinity,
  run_approach: 0.42,
  normal_attack: 0.7,
  attack_melee: 0.68,
  attack_ranged: 0.72,
  rage_ultimate: 1.15,
  rage_skill: 1.15,
  hit: 0.46,
  crit_hit: 0.56,
  dodge: 0.48,
  stealth: Infinity,
  ko: 0.92,
  revive: 0.86,
};

const POSE_KEYS = Object.keys(IDENTITY_BONE_POSE) as Array<keyof BonePose>;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeInOutQuad(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function lerpBonePose(a: BonePose, b: BonePose, t: number): BonePose {
  const alpha = clamp(t, 0, 1);
  const out = {} as BonePose;
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const k = POSE_KEYS[i];
    out[k] = a[k] + (b[k] - a[k]) * alpha;
  }
  return out;
}

interface KeyframeStop {
  t: number;
  pose: Partial<BonePose>;
  ease?: 'linear' | 'smooth' | 'out' | 'snap';
}

function sampleKeyframes(stops: readonly KeyframeStop[], progress: number, base: BonePose = IDENTITY_BONE_POSE): BonePose {
  const p = clamp(progress, 0, 1);
  let prevFull: BonePose = { ...base, ...stops[0].pose };
  if (p <= stops[0].t) return prevFull;

  for (let i = 1; i < stops.length; i++) {
    const curStop = stops[i];
    const nextFull: BonePose = { ...prevFull, ...curStop.pose };
    if (p <= curStop.t) {
      const span = Math.max(0.0001, curStop.t - stops[i - 1].t);
      const raw = (p - stops[i - 1].t) / span;
      const eased =
        curStop.ease === 'snap'
          ? easeOutBack(raw)
          : curStop.ease === 'out'
            ? easeOutCubic(raw)
            : curStop.ease === 'linear'
              ? raw
              : easeInOutQuad(raw);
      return lerpBonePose(prevFull, nextFull, eased);
    }
    prevFull = nextFull;
  }
  return prevFull;
}

export interface EvaluateAnimOptions {
  isMelee?: boolean;
  isBow?: boolean;
  hasMount?: boolean;
  isFlying?: boolean;
  heroId?: number;
  loop?: boolean;
}

const MELEE_SLASH_TRACK: readonly KeyframeStop[] = [
  { t: 0.0, pose: {} },
  // Anticipation: twist hip back, raise shoulder high overhead (-148°), bend elbow (-46°), cock blade back behind head!
  {
    t: 0.28,
    ease: 'out',
    pose: {
      rootX: -10,
      liftY: 5,
      pelvisY: 4,
      pelvisRot: -11,
      torsoRot: -18,
      headRot: 10,
      hairBackRot: 18,
      backAccessoryRot: 16,
      thighFrontRot: -26,
      shinFrontRot: 36,
      footFrontRot: -10,
      thighBackRot: 22,
      shinBackRot: 18,
      upperArmBackRot: 28,
      forearmBackRot: -42,
      upperArmFrontRot: -148,
      forearmFrontRot: -46,
      handWeaponRot: 142,
      mountHeadRot: -14,
      mountBodyRot: -5,
      mountLegFrontRot: -28,
      slashProgress: 0,
      castGlow: 0.35,
    },
  },
  // Cleave Strike: violent hip twist forward (+14°), torso lunge (+25°), arm drives forward (-78°), wrist extends (+166°)!
  {
    t: 0.46,
    ease: 'snap',
    pose: {
      rootX: 24,
      liftY: 2,
      pelvisY: 6,
      pelvisRot: 14,
      torsoRot: 25,
      headRot: -12,
      hairBackRot: 32,
      backAccessoryRot: 34,
      thighFrontRot: -38,
      shinFrontRot: 48,
      footFrontRot: -12,
      thighBackRot: 36,
      shinBackRot: 10,
      footBackRot: 18,
      upperArmBackRot: 44,
      forearmBackRot: -24,
      upperArmFrontRot: -78,
      forearmFrontRot: -10,
      handWeaponRot: 166,
      mountHeadRot: 18,
      mountBodyRot: 6,
      mountLegFrontRot: 24,
      slashProgress: 0.48,
      castGlow: 0.9,
    },
  },
  // Follow-through hold
  {
    t: 0.64,
    ease: 'out',
    pose: {
      rootX: 20,
      liftY: 0,
      pelvisY: 5,
      pelvisRot: 11,
      torsoRot: 21,
      headRot: -9,
      hairBackRot: 24,
      backAccessoryRot: 26,
      thighFrontRot: -32,
      shinFrontRot: 42,
      thighBackRot: 30,
      shinBackRot: 12,
      upperArmFrontRot: -64,
      forearmFrontRot: -8,
      handWeaponRot: 172,
      slashProgress: 0.98,
      castGlow: 0.3,
    },
  },
  {
    t: 1.0,
    ease: 'smooth',
    pose: { ...IDENTITY_BONE_POSE, slashProgress: 0, castGlow: 0 },
  },
];

const RANGED_BOW_TRACK: readonly KeyframeStop[] = [
  { t: 0.0, pose: {} },
  // Left arm (`armBack`) holds Greatbow straight forward (-84°); right arm pulls bowstring deep back (+42° shoulder, -132° elbow)!
  {
    t: 0.4,
    ease: 'out',
    pose: {
      rootX: -6,
      pelvisY: 3,
      pelvisRot: -6,
      torsoRot: -5,
      headRot: 5,
      hairBackRot: 14,
      backAccessoryRot: 14,
      thighFrontRot: -20,
      shinFrontRot: 26,
      thighBackRot: 22,
      shinBackRot: 18,
      upperArmBackRot: -84,
      forearmBackRot: -6,
      upperArmFrontRot: 42,
      forearmFrontRot: -132,
      handWeaponRot: 95,
      castGlow: 0.95,
    },
  },
  // Bowstring release snap!
  {
    t: 0.56,
    ease: 'snap',
    pose: {
      rootX: -10,
      pelvisY: 2,
      pelvisRot: -4,
      torsoRot: -3,
      headRot: 3,
      hairBackRot: 22,
      backAccessoryRot: 24,
      upperArmBackRot: -86,
      forearmBackRot: -4,
      upperArmFrontRot: 58,
      forearmFrontRot: -112,
      handWeaponRot: 82,
      slashProgress: 0.6,
      castGlow: 1.0,
    },
  },
  {
    t: 1.0,
    ease: 'smooth',
    pose: { ...IDENTITY_BONE_POSE, slashProgress: 0, castGlow: 0 },
  },
];

const RANGED_MAGIC_TRACK: readonly KeyframeStop[] = [
  { t: 0.0, pose: {} },
  // Left hand raises Grimoire/Mirror/Orb forward (-72°); right hand lifts Staff/Fire-Brush high overhead (-142°)!
  {
    t: 0.36,
    ease: 'out',
    pose: {
      rootX: -5,
      liftY: 8,
      pelvisY: 2,
      pelvisRot: -6,
      torsoRot: -12,
      headRot: 8,
      hairBackRot: 18,
      backAccessoryRot: 20,
      thighFrontRot: -18,
      shinFrontRot: 28,
      thighBackRot: 16,
      shinBackRot: 22,
      upperArmBackRot: -72,
      forearmBackRot: -28,
      upperArmFrontRot: -142,
      forearmFrontRot: -34,
      handWeaponRot: 132,
      mountHeadRot: -12,
      castGlow: 0.92,
    },
  },
  // Whip Staff / Brush / Golden Horn forward (-82°) to fire projectile from tip!
  {
    t: 0.55,
    ease: 'snap',
    pose: {
      rootX: 12,
      liftY: 12,
      pelvisY: 1,
      pelvisRot: 9,
      torsoRot: 16,
      headRot: -8,
      hairBackRot: 28,
      backAccessoryRot: 30,
      upperArmBackRot: -58,
      forearmBackRot: -22,
      upperArmFrontRot: -82,
      forearmFrontRot: -10,
      handWeaponRot: 156,
      mountHeadRot: 16,
      slashProgress: 0.72,
      castGlow: 1.0,
    },
  },
  {
    t: 1.0,
    ease: 'smooth',
    pose: { ...IDENTITY_BONE_POSE, slashProgress: 0, castGlow: 0 },
  },
];

const RAGE_SKILL_TRACK: readonly KeyframeStop[] = [
  { t: 0.0, pose: {} },
  // Deep crouch coil
  {
    t: 0.16,
    ease: 'out',
    pose: {
      pelvisY: 12,
      pelvisRot: -8,
      torsoRot: 14,
      headRot: -10,
      thighFrontRot: -36,
      shinFrontRot: 56,
      thighBackRot: 26,
      shinBackRot: 44,
      upperArmFrontRot: 24,
      forearmFrontRot: -62,
      handWeaponRot: 70,
      backAccessoryRot: 18,
      castGlow: 0.65,
      trueFormAura: 0.55,
    },
  },
  // High aerial leap + Colossal True Form Phantom behind back! (liftY=46 shrinks ground shadow!)
  {
    t: 0.44,
    ease: 'out',
    pose: {
      rootX: 6,
      liftY: 46,
      pelvisY: -4,
      pelvisRot: -14,
      torsoRot: -20,
      headRot: 12,
      hairBackRot: 32,
      backAccessoryRot: -22,
      thighFrontRot: -44,
      shinFrontRot: 68,
      footFrontRot: 18,
      thighBackRot: 28,
      shinBackRot: 38,
      footBackRot: 24,
      upperArmBackRot: -78,
      forearmBackRot: -28,
      upperArmFrontRot: -156,
      forearmFrontRot: -42,
      handWeaponRot: 138,
      mountWingRot: -34,
      mountHeadRot: -18,
      mountLegFrontRot: -32,
      castGlow: 1.0,
      trueFormAura: 1.0,
    },
  },
  // Descending Ultimate Finisher Cleave / Release!
  {
    t: 0.66,
    ease: 'snap',
    pose: {
      rootX: 28,
      liftY: 14,
      pelvisY: 4,
      pelvisRot: 16,
      torsoRot: 28,
      headRot: -14,
      hairBackRot: 38,
      backAccessoryRot: 38,
      thighFrontRot: -38,
      shinFrontRot: 48,
      thighBackRot: 40,
      shinBackRot: 14,
      upperArmBackRot: 48,
      forearmBackRot: -18,
      upperArmFrontRot: -74,
      forearmFrontRot: -8,
      handWeaponRot: 168,
      mountWingRot: 26,
      mountHeadRot: 22,
      mountLegFrontRot: 28,
      slashProgress: 0.65,
      castGlow: 1.0,
      trueFormAura: 0.92,
    },
  },
  // Heroic impact landing squash
  {
    t: 0.82,
    ease: 'out',
    pose: {
      rootX: 16,
      liftY: 0,
      pelvisY: 9,
      pelvisRot: 8,
      torsoRot: 16,
      thighFrontRot: -34,
      shinFrontRot: 48,
      thighBackRot: 28,
      shinBackRot: 32,
      upperArmFrontRot: -62,
      forearmFrontRot: -10,
      handWeaponRot: 164,
      slashProgress: 1.0,
      castGlow: 0.4,
      trueFormAura: 0.45,
    },
  },
  {
    t: 1.0,
    ease: 'smooth',
    pose: { ...IDENTITY_BONE_POSE, slashProgress: 0, castGlow: 0, trueFormAura: 0 },
  },
];

function makeHitTrack(crit: boolean): readonly KeyframeStop[] {
  const mult = crit ? 1.38 : 1.0;
  return [
    { t: 0.0, pose: {} },
    {
      t: 0.24,
      ease: 'out',
      pose: {
        rootX: -20 * mult,
        liftY: crit ? 8 : 2,
        pelvisY: 5,
        pelvisRot: -14 * mult,
        torsoRot: -24 * mult,
        headRot: -30 * mult,
        hairBackRot: -24,
        backAccessoryRot: -18,
        thighFrontRot: -28,
        shinFrontRot: 22,
        footFrontRot: -18,
        thighBackRot: 26,
        shinBackRot: 34,
        upperArmBackRot: -58,
        forearmBackRot: -22,
        upperArmFrontRot: -56,
        forearmFrontRot: -28,
        handWeaponRot: 54,
        mountHeadRot: -22,
        mountBodyRot: -8,
        hitFlash: 1.0,
      },
    },
    {
      t: 0.58,
      ease: 'smooth',
      pose: {
        rootX: -12 * mult,
        liftY: 0,
        pelvisY: 7,
        pelvisRot: -6,
        torsoRot: -10,
        headRot: -12,
        thighFrontRot: -22,
        shinFrontRot: 30,
        thighBackRot: 20,
        shinBackRot: 26,
        upperArmFrontRot: -30,
        forearmFrontRot: -32,
        hitFlash: 0.25,
      },
    },
    {
      t: 1.0,
      ease: 'smooth',
      pose: { ...IDENTITY_BONE_POSE, hitFlash: 0 },
    },
  ];
}

const HIT_NORMAL_TRACK = makeHitTrack(false);
const HIT_CRIT_TRACK = makeHitTrack(true);

const DODGE_TRACK: readonly KeyframeStop[] = [
  { t: 0.0, pose: {} },
  {
    t: 0.32,
    ease: 'out',
    pose: {
      rootX: -38,
      liftY: 9,
      pelvisY: 8,
      pelvisRot: 8,
      torsoRot: 19,
      headRot: -12,
      hairBackRot: -18,
      backAccessoryRot: -20,
      thighFrontRot: -42,
      shinFrontRot: 62,
      footFrontRot: 12,
      thighBackRot: 24,
      shinBackRot: 46,
      upperArmBackRot: 34,
      forearmBackRot: -46,
      upperArmFrontRot: 28,
      forearmFrontRot: -52,
      handWeaponRot: 62,
      afterimageOpacity: 0.78,
    },
  },
  {
    t: 0.68,
    ease: 'smooth',
    pose: {
      rootX: -22,
      liftY: 0,
      pelvisY: 5,
      torsoRot: 11,
      thighFrontRot: -26,
      shinFrontRot: 36,
      afterimageOpacity: 0.32,
    },
  },
  {
    t: 1.0,
    ease: 'smooth',
    pose: { ...IDENTITY_BONE_POSE, afterimageOpacity: 0 },
  },
];

const KO_TRACK: readonly KeyframeStop[] = [
  { t: 0.0, pose: {} },
  {
    t: 0.22,
    ease: 'out',
    pose: {
      rootX: -14,
      pelvisY: 10,
      pelvisRot: -12,
      torsoRot: -20,
      headRot: -26,
      thighFrontRot: -26,
      shinFrontRot: 44,
      thighBackRot: 18,
      shinBackRot: 42,
      upperArmFrontRot: -44,
      hitFlash: 0.85,
      koDissolve: 0.05,
    },
  },
  // Knees buckle completely onto the stone floor, spine & weapon collapse limp!
  {
    t: 0.58,
    ease: 'out',
    pose: {
      rootX: -18,
      liftY: 0,
      pelvisY: 38,
      pelvisRot: 24,
      torsoRot: 58,
      headRot: 34,
      hairBackRot: 28,
      backAccessoryRot: 32,
      thighFrontRot: -56,
      shinFrontRot: 112,
      footFrontRot: 28,
      thighBackRot: -42,
      shinBackRot: 104,
      footBackRot: 32,
      upperArmBackRot: -48,
      forearmBackRot: -12,
      upperArmFrontRot: -62,
      forearmFrontRot: -8,
      handWeaponRot: 108,
      mountBodyY: 18,
      mountHeadRot: 32,
      mountLegFrontRot: -58,
      mountLegBackRot: 58,
      hitFlash: 0,
      koDissolve: 0.35,
    },
  },
  {
    t: 1.0,
    ease: 'smooth',
    pose: {
      rootX: -18,
      liftY: 0,
      pelvisY: 42,
      pelvisRot: 28,
      torsoRot: 64,
      headRot: 38,
      hairBackRot: 32,
      backAccessoryRot: 36,
      thighFrontRot: -58,
      shinFrontRot: 116,
      footFrontRot: 30,
      thighBackRot: -46,
      shinBackRot: 108,
      footBackRot: 34,
      upperArmBackRot: -52,
      forearmBackRot: -8,
      upperArmFrontRot: -66,
      forearmFrontRot: -4,
      handWeaponRot: 114,
      mountBodyY: 22,
      mountHeadRot: 36,
      mountLegFrontRot: -64,
      mountLegBackRot: 64,
      koDissolve: 1.0,
    },
  },
];

const REVIVE_TRACK: readonly KeyframeStop[] = [
  {
    t: 0.0,
    pose: {
      pelvisY: 34,
      torsoRot: 48,
      headRot: 28,
      thighFrontRot: -50,
      shinFrontRot: 102,
      thighBackRot: -38,
      shinBackRot: 94,
      koDissolve: 0.85,
      revivePillar: 0.95,
      castGlow: 0.8,
    },
  },
  // Phoenix Egg & Pillar eruption lifts the resurrected demon into mid-air!
  {
    t: 0.48,
    ease: 'out',
    pose: {
      liftY: 24,
      pelvisY: -4,
      pelvisRot: -10,
      torsoRot: -16,
      headRot: -14,
      hairBackRot: 24,
      backAccessoryRot: -18,
      thighFrontRot: -22,
      shinFrontRot: 38,
      thighBackRot: 18,
      shinBackRot: 32,
      upperArmBackRot: -112,
      forearmBackRot: -18,
      upperArmFrontRot: -118,
      forearmFrontRot: -22,
      handWeaponRot: 98,
      koDissolve: 0,
      revivePillar: 1.0,
      castGlow: 1.0,
    },
  },
  {
    t: 1.0,
    ease: 'smooth',
    pose: { ...IDENTITY_BONE_POSE, revivePillar: 0, castGlow: 0, koDissolve: 0 },
  },
];

/**
 * Pure deterministic evaluator for all 2D Bone Rig animations at any timestamp (60–144 FPS).
 */
export function evaluateBoneAnimation(
  action: RigAction,
  elapsedSec: number,
  opts: EvaluateAnimOptions = {},
): BonePose {
  const phaseSeed = ((opts.heroId ?? 1) % 9) * 0.42;

  if (action === 'idle') {
    const t = elapsedSec + phaseSeed;
    const w = 2.55;
    const breathe = Math.sin(t * w);
    const secondary = Math.sin(t * w - 0.85);
    const flutter = Math.sin(t * w * 1.5 - 1.3) * 6.5 + Math.sin(t * w * 3.0) * 2.2;
    const hoverLift = opts.isFlying ? 12 + Math.sin(t * w) * 5.5 : 0;
    const kneeFlex = opts.hasMount ? 22 + breathe * 3 : 16 + breathe * 6.5;

    return {
      ...IDENTITY_BONE_POSE,
      liftY: Math.max(0, hoverLift),
      pelvisY: opts.hasMount ? breathe * 2.0 : Math.max(-1.5, breathe * 2.8),
      torsoScaleY: 1 + breathe * 0.018,
      pelvisRot: breathe * 1.4,
      torsoRot: 3.5 + secondary * 2.4,
      headRot: -2 + Math.sin(t * w - 0.45) * 2.8,
      hairBackRot: 6 + flutter * 0.75,
      backAccessoryRot: 6 + flutter,
      thighFrontRot: opts.hasMount ? -28 - breathe * 2.5 : -12 - breathe * 4.5,
      shinFrontRot: kneeFlex,
      footFrontRot: opts.hasMount ? 12 : -4 - breathe * 2.0,
      thighBackRot: opts.hasMount ? -14 - breathe * 2.0 : 11 + breathe * 3.5,
      shinBackRot: opts.hasMount ? 28 + breathe * 2.5 : 14 + breathe * 5.5,
      footBackRot: -7 - breathe * 2.0,
      upperArmBackRot: -26 + secondary * 4.8,
      forearmBackRot: -32 + secondary * 3.6,
      upperArmFrontRot: -22 - secondary * 5.2,
      forearmFrontRot: -36 - secondary * 3.8,
      handWeaponRot: 82 + Math.sin(t * w - 1.2) * 4.2,
      mountBodyY: breathe * 2.2,
      mountBodyRot: secondary * 1.6,
      mountHeadRot: Math.sin(t * w * 0.9 - 0.6) * 6.8,
      mountLegFrontRot: -5 + breathe * 3.2,
      mountLegBackRot: 7 - breathe * 3.2,
      mountWingRot: Math.sin(t * w * 1.6 - 0.5) * 14,
      mountTailRot: flutter * 1.15,
    };
  }

  if (action === 'run_approach') {
    const strideFreq = 16.5;
    const s = elapsedSec * strideFreq;
    const sinS = Math.sin(s);
    const cosS = Math.cos(s);
    const sinBack = Math.sin(s + Math.PI);
    const airborne = Math.abs(sinS) * 7.5;

    return {
      ...IDENTITY_BONE_POSE,
      rootX: 4,
      liftY: airborne,
      pelvisY: 3 - airborne * 0.4,
      torsoScaleY: 1.01,
      pelvisRot: 7 + sinS * 4,
      torsoRot: 18 + Math.sin(s * 2) * 2.2, // 18-degree Sunny Pirate dash lean!
      headRot: -11 - Math.sin(s * 2) * 1.8,
      hairBackRot: 28 + Math.sin(s * 2 - 0.6) * 8,
      backAccessoryRot: 32 + Math.sin(s * 2 - 0.8) * 9,
      // Anatomically accurate scissor-legs: forward swing (-deg) bends knee (+60°), rear push (+deg) extends knee (+8°)!
      thighFrontRot: sinS * 46 - 6,
      shinFrontRot: 34 - sinS * 26,
      footFrontRot: cosS * 20 - 4,
      thighBackRot: sinBack * 46 - 6,
      shinBackRot: 34 - sinBack * 26,
      footBackRot: -cosS * 20 - 4,
      // Arms swept back behind torso (+deg) for sprint momentum
      upperArmBackRot: -28 - sinS * 28,
      forearmBackRot: -42,
      upperArmFrontRot: 38 + sinS * 16,
      forearmFrontRot: -36,
      handWeaponRot: 48 + cosS * 6,
      mountBodyY: -airborne * 0.5,
      mountBodyRot: cosS * 6.5,
      mountHeadRot: 10 + sinS * 8,
      mountLegFrontRot: sinS * 40,
      mountLegBackRot: -sinS * 40,
      mountWingRot: -18 + cosS * 22,
      mountTailRot: 24 + sinS * 12,
      afterimageOpacity: 0.26,
      speedlinesOpacity: 0.92,
    };
  }

  if (action === 'stealth') {
    const t = elapsedSec + phaseSeed;
    const wave = Math.sin(t * 3.1);
    return {
      ...IDENTITY_BONE_POSE,
      pelvisY: 6 + wave * 1.8,
      torsoRot: 13 + wave * 2,
      headRot: -8,
      backAccessoryRot: 18 + Math.sin(t * 4.4) * 9,
      thighFrontRot: -24,
      shinFrontRot: 34,
      thighBackRot: 18,
      shinBackRot: 26,
      upperArmFrontRot: 12,
      forearmFrontRot: -48,
      handWeaponRot: 68,
      stealthMist: 0.88,
    };
  }

  const effectiveAction: RigAction =
    action === 'normal_attack'
      ? opts.isMelee !== false
        ? 'attack_melee'
        : 'attack_ranged'
      : action === 'rage_ultimate'
        ? 'rage_skill'
        : action;

  const dur = ACTION_DURATIONS_SEC[effectiveAction];
  const progress = opts.loop ? (elapsedSec % dur) / dur : clamp(elapsedSec / dur, 0, 1);

  switch (effectiveAction) {
    case 'attack_melee':
      return sampleKeyframes(MELEE_SLASH_TRACK, progress);
    case 'attack_ranged':
      return sampleKeyframes(opts.isBow ? RANGED_BOW_TRACK : RANGED_MAGIC_TRACK, progress);
    case 'rage_skill':
      return sampleKeyframes(RAGE_SKILL_TRACK, progress);
    case 'hit':
      return sampleKeyframes(HIT_NORMAL_TRACK, progress);
    case 'crit_hit':
      return sampleKeyframes(HIT_CRIT_TRACK, progress);
    case 'dodge':
      return sampleKeyframes(DODGE_TRACK, progress);
    case 'ko':
      return sampleKeyframes(KO_TRACK, progress);
    case 'revive':
      return sampleKeyframes(REVIVE_TRACK, progress);
    default:
      return IDENTITY_BONE_POSE;
  }
}

/**
 * Forward-kinematics solver computing the exact world offset (relative to ground origin 0,0)
 * of the primary weapon's tip for any `BonePose`.
 */
export function getWeaponTipWorldOffset(pose: BonePose, weaponLength = 86): { x: number; y: number } {
  const deg2rad = Math.PI / 180;
  let x = pose.rootX + BONE_TREE.pelvis.pivotX + pose.pelvisX;
  let y = -pose.liftY + BONE_TREE.pelvis.pivotY + pose.pelvisY;
  let angle = pose.pelvisRot * deg2rad;

  const step = (dx: number, dy: number, dDeg: number) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    x += dx * cos - dy * sin;
    y += dx * sin + dy * cos;
    angle += dDeg * deg2rad;
  };

  step(BONE_TREE.torso.pivotX, BONE_TREE.torso.pivotY, pose.torsoRot);
  step(BONE_TREE.upperArmFront.pivotX, BONE_TREE.upperArmFront.pivotY, pose.upperArmFrontRot);
  step(BONE_TREE.forearmFront.pivotX, BONE_TREE.forearmFront.pivotY, pose.forearmFrontRot);
  step(BONE_TREE.handWeapon.pivotX, BONE_TREE.handWeapon.pivotY, pose.handWeaponRot);
  // Weapon extends along local (0, -weaponLength) in `handWeapon` space
  step(0, -weaponLength, 0);

  return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
}

export function computeGroundShadowMetrics(liftY: number, koDissolve = 0): {
  scaleX: number;
  scaleY: number;
  opacity: number;
} {
  const h = Math.max(0, liftY);
  const shrink = clamp(1 - h / 105, 0.36, 1.0);
  const fade = clamp(0.46 * (1 - h / 90) * (1 - koDissolve * 0.85), 0.06, 0.5);
  return {
    scaleX: Number(shrink.toFixed(3)),
    scaleY: Number((shrink * 0.88).toFixed(3)),
    opacity: Number(fade.toFixed(3)),
  };
}
