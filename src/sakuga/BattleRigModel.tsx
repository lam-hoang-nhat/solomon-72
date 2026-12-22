import React, { memo, useEffect, useId, useRef } from 'react';
import { getHeroVisual } from '../data/heroVisualCatalog';
import {
  ACTION_DURATIONS_SEC,
  BONE_TREE,
  IDENTITY_BONE_POSE,
  computeGroundShadowMetrics,
  evaluateBoneAnimation,
  getWeaponTipWorldOffset,
  lerpBonePose,
  type BoneId,
  type BoneNodeDef,
  type BonePose,
  type RigAction,
} from './boneRig';
import {
  RigBackAccessory,
  RigBackArmChain,
  RigFrontArmChain,
  RigHeadArt,
  RigLegChain,
  RigMountSystem,
  RigPelvisArt,
  RigTorsoArt,
  RigTrueFormPhantom,
} from './heroRigParts';

export {
  ACTION_DURATIONS_SEC,
  BONE_TREE,
  IDENTITY_BONE_POSE,
  computeGroundShadowMetrics,
  evaluateBoneAnimation,
  getWeaponTipWorldOffset,
  lerpBonePose,
  type BoneId,
  type BoneNodeDef,
  type BonePose,
  type RigAction,
};

export interface BattleRigModelProps {
  heroId: number;
  action?: RigAction;
  /** Increment to force-restart a non-looping action clip */
  actionKey?: number;
  trueForm?: boolean;
  /**Enemy side automatically flips horizontally (`scaleX(-1)`) to face left */
  enemy?: boolean;
  /** Visual height in CSS pixels (standing frameless on the 2.5D ground) */
  size?: number;
  outlineScale?: number;
  speed?: number;
  paused?: boolean;
  stealth?: boolean;
  /** Loop non-idle action continuously (handy for Studio Run preview) */
  loopAction?: boolean;
  /** Render dynamic soft ellipse shadow & thin elemental ground ring beneath feet */
  showGroundAura?: boolean;
  eyeCareMode?: boolean;
  liteMode?: boolean;
  className?: string;
  onActionComplete?: () => void;
  /** Callback fired once at exact weapon release keyframe of `attack_ranged` */
  onProjectileRelease?: (tipOffset: { x: number; y: number }) => void;
}

/**
 * 2D Skeletal Battle Model (`BattleRigModel`) — Sunny Pirate Semi-Chibi (3.5–4 Heads) Style.
 *
 * - Frameless & transparent: stands directly on `(0, 0)` ground plane with zero card borders.
 * - True hierarchical SVG `<g>` bone rig (`root -> pelvis -> legs / backAccessory / torso -> arms / head` + `mountRig`).
 * - Smooth 60–144 FPS `requestAnimationFrame` keyframe & pose-blending loop updating SVG bone transforms
 *   directly via DOM refs (zero React re-renders per animation frame).
 */
export const BattleRigModel: React.FC<BattleRigModelProps> = memo(function BattleRigModel({
  heroId,
  action = 'idle',
  actionKey = 0,
  trueForm = false,
  enemy = false,
  size = 132,
  outlineScale = 1,
  speed = 1,
  paused = false,
  stealth = false,
  loopAction = false,
  showGroundAura = true,
  eyeCareMode = false,
  liteMode = false,
  className = '',
  onActionComplete,
  onProjectileRelease,
}) {
  const v = getHeroVisual(heroId);
  const rawUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const hatchId = `rig_hatch_${heroId}_${rawUid}`;
  const isFlying =
    !v.hasMountRig &&
    (v.backAccessory === 'demon_wings' ||
      v.backAccessory === 'seraph_wings' ||
      v.backAccessory === 'phoenix_wings');
  const isBow = v.weapon === 'bow';
  const saddleLift = v.hasMountRig ? -18 : 0;

  // Initial pose for clean SSR / unit-test / first-paint output
  const initialPose = evaluateBoneAnimation(action, 0, {
    isMelee: v.isMelee,
    isBow,
    hasMount: v.hasMountRig,
    isFlying,
    heroId,
    loop: loopAction || action === 'run_approach',
  });
  const initShadow = computeGroundShadowMetrics(initialPose.liftY, initialPose.koDissolve);

  // Direct SVG DOM refs for 60–144 FPS zero-re-render bone updates
  const rootRef = useRef<SVGGElement>(null);
  const shadowRef = useRef<SVGEllipseElement>(null);
  const pelvisRef = useRef<SVGGElement>(null);
  const backAccRef = useRef<SVGGElement>(null);
  const thighBackRef = useRef<SVGGElement>(null);
  const shinBackRef = useRef<SVGGElement>(null);
  const footBackRef = useRef<SVGGElement>(null);
  const thighFrontRef = useRef<SVGGElement>(null);
  const shinFrontRef = useRef<SVGGElement>(null);
  const footFrontRef = useRef<SVGGElement>(null);
  const torsoRef = useRef<SVGGElement>(null);
  const upperArmBackRef = useRef<SVGGElement>(null);
  const forearmBackRef = useRef<SVGGElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const hairBackRef = useRef<SVGGElement>(null);
  const upperArmFrontRef = useRef<SVGGElement>(null);
  const forearmFrontRef = useRef<SVGGElement>(null);
  const weaponRef = useRef<SVGGElement>(null);

  const mountRef = useRef<SVGGElement>(null);
  const mountHeadRef = useRef<SVGGElement>(null);
  const mountLegFrontRef = useRef<SVGGElement>(null);
  const mountLegBackRef = useRef<SVGGElement>(null);
  const mountWingRef = useRef<SVGGElement>(null);
  const mountTailRef = useRef<SVGGElement>(null);

  const slashGroupRef = useRef<SVGGElement>(null);
  const slashPathRef = useRef<SVGPathElement>(null);
  const castOrbRef = useRef<SVGGElement>(null);
  const phantomRef = useRef<SVGGElement>(null);
  const afterimageRef = useRef<SVGGElement>(null);
  const koSmokeRef = useRef<SVGGElement>(null);
  const speedlinesRef = useRef<SVGGElement>(null);
  const stealthMistRef = useRef<SVGGElement>(null);
  const reviveEggRef = useRef<SVGGElement>(null);

  const currentPoseRef = useRef<BonePose>(initialPose);
  const completeCbRef = useRef(onActionComplete);
  const projCbRef = useRef(onProjectileRelease);
  completeCbRef.current = onActionComplete;
  projCbRef.current = onProjectileRelease;

  useEffect(() => {
    if (typeof window === 'undefined' || paused) return;
    if (liteMode && action === 'idle') return;

    const fromPose = { ...currentPoseRef.current };
    const blendDurationSec = 0.11;
    let elapsedSec = 0;
    let lastTime = performance.now();
    let firedComplete = false;
    let firedProjectile = false;
    let rafId = 0;

    const applyPoseToDom = (p: BonePose) => {
      currentPoseRef.current = p;

      if (shadowRef.current) {
        const sm = computeGroundShadowMetrics(p.liftY, p.koDissolve);
        shadowRef.current.setAttribute('transform', `translate(${p.rootX.toFixed(1)}, 4) scale(${sm.scaleX}, ${sm.scaleY})`);
        shadowRef.current.setAttribute('opacity', String(sm.opacity));
      }

      if (rootRef.current) {
        const isCloaked = stealth || p.stealthMist > 0.2;
        const bodyOpacity = isCloaked ? 0.42 : Math.max(0, 1 - p.koDissolve * 0.96);
        rootRef.current.setAttribute(
          'transform',
          `translate(${p.rootX.toFixed(2)}, ${(-p.liftY).toFixed(2)})`,
        );
        rootRef.current.setAttribute('opacity', bodyOpacity.toFixed(3));
        if (!eyeCareMode && p.hitFlash > 0.35) {
          rootRef.current.setAttribute('filter', 'brightness(2.4) contrast(1.5)');
        } else if (p.koDissolve > 0.45) {
          rootRef.current.setAttribute('filter', 'brightness(0.18)');
        } else {
          rootRef.current.removeAttribute('filter');
        }
      }

      const py = BONE_TREE.pelvis.pivotY + saddleLift + p.pelvisY;
      pelvisRef.current?.setAttribute(
        'transform',
        `translate(${(BONE_TREE.pelvis.pivotX + p.pelvisX).toFixed(2)}, ${py.toFixed(2)}) rotate(${p.pelvisRot.toFixed(2)})`,
      );
      backAccRef.current?.setAttribute(
        'transform',
        `translate(${BONE_TREE.backAccessory.pivotX}, ${BONE_TREE.backAccessory.pivotY}) rotate(${p.backAccessoryRot.toFixed(2)})`,
      );

      thighBackRef.current?.setAttribute(
        'transform',
        `translate(${BONE_TREE.thighBack.pivotX}, ${BONE_TREE.thighBack.pivotY}) rotate(${p.thighBackRot.toFixed(2)})`,
      );
      shinBackRef.current?.setAttribute('transform', `translate(0, 31) rotate(${p.shinBackRot.toFixed(2)})`);
      footBackRef.current?.setAttribute('transform', `translate(0, 29) rotate(${p.footBackRot.toFixed(2)})`);

      thighFrontRef.current?.setAttribute(
        'transform',
        `translate(${BONE_TREE.thighFront.pivotX}, ${BONE_TREE.thighFront.pivotY}) rotate(${p.thighFrontRot.toFixed(2)})`,
      );
      shinFrontRef.current?.setAttribute('transform', `translate(0, 31) rotate(${p.shinFrontRot.toFixed(2)})`);
      footFrontRef.current?.setAttribute('transform', `translate(0, 29) rotate(${p.footFrontRot.toFixed(2)})`);

      torsoRef.current?.setAttribute(
        'transform',
        `translate(${BONE_TREE.torso.pivotX}, ${BONE_TREE.torso.pivotY}) rotate(${p.torsoRot.toFixed(2)}) scale(1, ${p.torsoScaleY.toFixed(3)})`,
      );
      upperArmBackRef.current?.setAttribute(
        'transform',
        `translate(${BONE_TREE.upperArmBack.pivotX}, ${BONE_TREE.upperArmBack.pivotY}) rotate(${p.upperArmBackRot.toFixed(2)})`,
      );
      forearmBackRef.current?.setAttribute('transform', `translate(0, 21) rotate(${p.forearmBackRot.toFixed(2)})`);

      headRef.current?.setAttribute(
        'transform',
        `translate(${BONE_TREE.head.pivotX}, ${BONE_TREE.head.pivotY}) rotate(${p.headRot.toFixed(2)})`,
      );
      hairBackRef.current?.setAttribute('transform', `translate(-14, -18) rotate(${p.hairBackRot.toFixed(2)})`);

      upperArmFrontRef.current?.setAttribute(
        'transform',
        `translate(${BONE_TREE.upperArmFront.pivotX}, ${BONE_TREE.upperArmFront.pivotY}) rotate(${p.upperArmFrontRot.toFixed(2)})`,
      );
      forearmFrontRef.current?.setAttribute('transform', `translate(0, 22) rotate(${p.forearmFrontRot.toFixed(2)})`);
      weaponRef.current?.setAttribute('transform', `translate(0, 20) rotate(${p.handWeaponRot.toFixed(2)})`);

      // Mount skeletal rig transforms
      if (mountRef.current) {
        const baseMountY = v.mount === 'bird' ? -124 : v.mount === 'serpent' || v.mount === 'fish' ? -26 : -34;
        const baseMountX = v.mount === 'bird' ? -38 : 0;
        mountRef.current.setAttribute(
          'transform',
          `translate(${baseMountX}, ${(baseMountY + p.mountBodyY).toFixed(2)}) rotate(${p.mountBodyRot.toFixed(2)})`,
        );
      }
      if (mountHeadRef.current) {
        const hx = v.mount === 'bird' ? 10 : v.mount === 'serpent' || v.mount === 'fish' ? 38 : 32;
        const hy = v.mount === 'bird' ? -2 : v.mount === 'serpent' || v.mount === 'fish' ? 2 : v.mount === 'camel' ? -10 : -8;
        mountHeadRef.current.setAttribute('transform', `translate(${hx}, ${hy}) rotate(${p.mountHeadRot.toFixed(2)})`);
      }
      mountLegFrontRef.current?.setAttribute('transform', `translate(24, 10) rotate(${p.mountLegFrontRot.toFixed(2)})`);
      mountLegBackRef.current?.setAttribute('transform', `translate(-24, 10) rotate(${p.mountLegBackRot.toFixed(2)})`);
      mountWingRef.current?.setAttribute(
        'transform',
        v.mount === 'bird'
          ? `rotate(${p.mountWingRot.toFixed(2)})`
          : `translate(-6, -14) rotate(${p.mountWingRot.toFixed(2)})`,
      );
      mountTailRef.current?.setAttribute(
        'transform',
        v.mount === 'serpent' || v.mount === 'fish'
          ? `translate(-34, 8) rotate(${p.mountTailRot.toFixed(2)})`
          : `translate(-38, -2) rotate(${p.mountTailRot.toFixed(2)})`,
      );

      // Curved Sakuga Ink Slash Arc following weapon trajectory
      const isSlashAction =
        v.isMelee || action === 'rage_skill' || action === 'rage_ultimate' || (action === 'normal_attack' && v.isMelee);
      if (slashGroupRef.current && slashPathRef.current) {
        if (p.slashProgress > 0.02 && isSlashAction) {
          const sp = p.slashProgress;
          const op = sp < 0.7 ? 1 : Math.max(0, (1 - sp) / 0.3);
          slashGroupRef.current.setAttribute('opacity', op.toFixed(3));
          slashGroupRef.current.setAttribute(
            'transform',
            `translate(${(p.rootX + 18).toFixed(1)}, ${(-76 - p.liftY).toFixed(1)}) rotate(${(-36 + sp * 62).toFixed(1)}) scale(${(0.78 + sp * 0.36).toFixed(2)})`,
          );
        } else {
          slashGroupRef.current.setAttribute('opacity', '0');
        }
      }

      // Arcane / Bow Muzzle Charge Glow at exact weapon tip
      if (castOrbRef.current) {
        if (p.castGlow > 0.08) {
          const tip = getWeaponTipWorldOffset(p, v.weapon === 'bow' ? 28 : 74);
          castOrbRef.current.setAttribute('opacity', p.castGlow.toFixed(3));
          castOrbRef.current.setAttribute(
            'transform',
            `translate(${tip.x}, ${tip.y}) scale(${(0.55 + p.castGlow * 0.65).toFixed(2)})`,
          );
        } else {
          castOrbRef.current.setAttribute('opacity', '0');
        }
      }

      // Colossal True Form Phantom behind model
      if (phantomRef.current) {
        const showAmt = trueForm ? Math.max(0.75, p.trueFormAura) : p.trueFormAura;
        phantomRef.current.setAttribute('opacity', showAmt.toFixed(3));
      }

      // Dodge / Sprint Afterimage Silhouette
      if (afterimageRef.current) {
        afterimageRef.current.setAttribute('opacity', p.afterimageOpacity.toFixed(3));
      }

      // KO Ink Smoke & Ash Dissolve Plumes
      if (koSmokeRef.current) {
        if (p.koDissolve > 0.12) {
          koSmokeRef.current.setAttribute('opacity', Math.min(1, p.koDissolve * 1.2).toFixed(3));
          koSmokeRef.current.setAttribute(
            'transform',
            `translate(-14, ${(-10 - p.koDissolve * 46).toFixed(1)}) scale(${(0.7 + p.koDissolve * 0.75).toFixed(2)})`,
          );
        } else {
          koSmokeRef.current.setAttribute('opacity', '0');
        }
      }

      // Sprint Wind Speedlines (`run_approach`)
      if (speedlinesRef.current) {
        speedlinesRef.current.setAttribute('opacity', p.speedlinesOpacity.toFixed(3));
      }

      // Semi-transparent Ink Cloak Mist (`stealth`)
      if (stealthMistRef.current) {
        const mistOp = stealth ? 0.85 : p.stealthMist;
        stealthMistRef.current.setAttribute('opacity', mistOp.toFixed(3));
      }

      // Phoenix Egg & Rebirth Fire Pillar (`revive`)
      if (reviveEggRef.current) {
        if (p.revivePillar > 0.04) {
          reviveEggRef.current.setAttribute('opacity', p.revivePillar.toFixed(3));
          reviveEggRef.current.setAttribute(
            'transform',
            `translate(0, 0) scale(${(0.72 + p.revivePillar * 0.36).toFixed(2)}, ${(0.6 + p.revivePillar * 0.52).toFixed(2)})`,
          );
        } else {
          reviveEggRef.current.setAttribute('opacity', '0');
        }
      }
    };

    let hitStopRemaining = 0;
    let triggeredHitStop = false;

    const tick = (now: number) => {
      const rawDt = Math.min(0.08, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      // 70ms Real-Time Sakuga Hit-Stop at exact strike impact!
      if (hitStopRemaining > 0) {
        hitStopRemaining -= rawDt;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = rawDt * Math.max(0.25, speed);
      elapsedSec += dt;

      const isMeleeAttack =
        action === 'attack_melee' || (action === 'normal_attack' && v.isMelee);
      const isRangedAttack =
        action === 'attack_ranged' || (action === 'normal_attack' && !v.isMelee);
      const clipDur = ACTION_DURATIONS_SEC[action];

      if (
        isMeleeAttack &&
        !triggeredHitStop &&
        Number.isFinite(clipDur) &&
        elapsedSec >= clipDur * 0.46
      ) {
        triggeredHitStop = true;
        hitStopRemaining = 0.07; // Strict 70ms Sakuga Hit-stop!
      }

      const shouldLoop =
        loopAction || action === 'idle' || action === 'run_approach' || action === 'stealth';
      const rawPose = evaluateBoneAnimation(action, elapsedSec, {
        isMelee: v.isMelee,
        isBow,
        hasMount: v.hasMountRig,
        isFlying,
        heroId,
        loop: shouldLoop,
      });

      const blended =
        elapsedSec < blendDurationSec
          ? lerpBonePose(fromPose, rawPose, elapsedSec / blendDurationSec)
          : rawPose;

      applyPoseToDom(blended);

      // Trigger ranged projectile release right at weapon whip keyframe (~48% of ranged attack)
      if (
        isRangedAttack &&
        !firedProjectile &&
        Number.isFinite(clipDur) &&
        elapsedSec >= clipDur * 0.48
      ) {
        firedProjectile = true;
        const tip = getWeaponTipWorldOffset(blended, isBow ? 32 : 76);
        projCbRef.current?.(tip);
      }

      if (!shouldLoop && Number.isFinite(clipDur) && elapsedSec >= clipDur) {
        if (!firedComplete) {
          firedComplete = true;
          completeCbRef.current?.();
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [action, actionKey, heroId, speed, paused, stealth, loopAction, trueForm, eyeCareMode, liteMode, v.isMelee, v.hasMountRig, v.mount, v.weapon, isBow, isFlying, saddleLift]);

  const strokeW = Number((2.4 * outlineScale).toFixed(2));
  const widthPx = Math.round(size * 1.06);

  return (
    <div
      className={`battle-rig-model ${className}`}
      data-rig-hero={heroId}
      data-rig-action={action}
      data-rig-enemy={enemy ? 'true' : 'false'}
      style={{
        position: 'relative',
        width: widthPx,
        height: size,
        display: 'inline-block',
        pointerEvents: 'none',
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        transform: enemy ? 'scaleX(-1)' : undefined,
      }}
    >
      <svg
        viewBox="-115 -204 230 226"
        width="100%"
        height="100%"
        style={{ overflow: 'visible', display: 'block' }}
        aria-label={`${v.name} Skeletal Battle Rig`}
      >
        <defs>
          <pattern id={hatchId} width="6" height="6" patternTransform="rotate(42)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#0E0E11" strokeWidth="1.35" opacity="0.48" />
          </pattern>
        </defs>

        {/* 1. Ground Aura Ring & Dynamic Soft Shadow Ellipse (shrinks & fades when jumping/flying!) */}
        {showGroundAura && (
          <g className="rig-ground-plane">
            <ellipse
              cx="0"
              cy="5"
              rx={v.hasMountRig ? 56 : 42}
              ry={v.hasMountRig ? 13 : 10}
              fill="none"
              stroke={v.accent}
              strokeWidth="1.8"
              strokeDasharray="9 5"
              opacity="0.72"
            />
            <ellipse
              cx="0"
              cy="5"
              rx={v.hasMountRig ? 48 : 34}
              ry={v.hasMountRig ? 9.5 : 7}
              fill={v.accent}
              opacity="0.14"
            />
            <ellipse
              ref={shadowRef}
              data-part="groundShadow"
              cx="0"
              cy="0"
              rx={v.hasMountRig ? 48 : 34}
              ry={v.hasMountRig ? 11 : 8.5}
              transform={`translate(0, 4) scale(${initShadow.scaleX}, ${initShadow.scaleY})`}
              fill="#0E0E11"
              opacity={initShadow.opacity}
            />
          </g>
        )}

        {/* 2. Dodge / Sprint Ghost Afterimage Silhouette */}
        <g
          ref={afterimageRef}
          data-part="afterimage"
          opacity={initialPose.afterimageOpacity}
          transform="translate(-4, -2)"
          fill={v.accent}
          stroke="#00E5FF"
          strokeWidth="1.5"
        >
          <path d="M-18,-8 L-8,-68 L-18,-112 L8,-148 L24,-112 L16,-66 L22,-8 L6,-8 L0,-52 L-8,-8 Z" opacity="0.42" />
        </g>

        {/* 3. Hierarchical Skeletal Root (`root` -> `mountRig` + `pelvis`) */}
        <g
          ref={rootRef}
          data-bone="root"
          strokeWidth={strokeW}
          transform={`translate(${initialPose.rootX}, ${-initialPose.liftY})`}
          opacity={stealth ? 0.42 : 1}
        >
          {/* Colossal 10★ True Form / Rage Skill Shadow Phantom */}
          <g ref={phantomRef} opacity={trueForm ? 0.82 : initialPose.trueFormAura}>
            <RigTrueFormPhantom v={v} />
          </g>

          {/* Optional Ridden Mount / Familiar Rig (`mountRig`) */}
          {v.mount !== 'none' && (
            <RigMountSystem
              v={v}
              hatchId={hatchId}
              mountRef={mountRef}
              headRef={mountHeadRef}
              legFrontRef={mountLegFrontRef}
              legBackRef={mountLegBackRef}
              wingRef={mountWingRef}
              tailRef={mountTailRef}
              bodyY={initialPose.mountBodyY}
              bodyRot={initialPose.mountBodyRot}
              headRot={initialPose.mountHeadRot}
              legFrontRot={initialPose.mountLegFrontRot}
              legBackRot={initialPose.mountLegBackRot}
              wingRot={initialPose.mountWingRot}
              tailRot={initialPose.mountTailRot}
            />
          )}

          {/* Pelvis / Hip Hub (`pelvis`) */}
          <g
            ref={pelvisRef}
            data-bone="pelvis"
            transform={`translate(${BONE_TREE.pelvis.pivotX + initialPose.pelvisX}, ${BONE_TREE.pelvis.pivotY + saddleLift + initialPose.pelvisY}) rotate(${initialPose.pelvisRot})`}
          >
            {/* Inertial Back Accessory (`backAccessory`: Cloak / Wings / Spider Legs / Wheel) */}
            <g
              ref={backAccRef}
              data-bone="backAccessory"
              transform={`translate(${BONE_TREE.backAccessory.pivotX}, ${BONE_TREE.backAccessory.pivotY}) rotate(${initialPose.backAccessoryRot})`}
            >
              <RigBackAccessory v={v} hatchId={hatchId} trueForm={trueForm} />
            </g>

            {/* Rear Leg Chain (`thighBack -> shinBack -> footBack`) */}
            <RigLegChain
              v={v}
              hatchId={hatchId}
              isBack={true}
              thighRef={thighBackRef}
              shinRef={shinBackRef}
              footRef={footBackRef}
              thighRot={initialPose.thighBackRot}
              shinRot={initialPose.shinBackRot}
              footRot={initialPose.footBackRot}
              pivotX={BONE_TREE.thighBack.pivotX}
              pivotY={BONE_TREE.thighBack.pivotY}
            />

            {/* Pelvis Belt & Tassets */}
            <RigPelvisArt v={v} hatchId={hatchId} trueForm={trueForm} />

            {/* Front Leg Chain (`thighFront -> shinFront -> footFront`) */}
            <RigLegChain
              v={v}
              hatchId={hatchId}
              isBack={false}
              thighRef={thighFrontRef}
              shinRef={shinFrontRef}
              footRef={footFrontRef}
              thighRot={initialPose.thighFrontRot}
              shinRot={initialPose.shinFrontRot}
              footRot={initialPose.footFrontRot}
              pivotX={BONE_TREE.thighFront.pivotX}
              pivotY={BONE_TREE.thighFront.pivotY}
            />

            {/* Torso (`torso` -> `armBack`, `head`, `armFront`) */}
            <g
              ref={torsoRef}
              data-bone="torso"
              transform={`translate(${BONE_TREE.torso.pivotX}, ${BONE_TREE.torso.pivotY}) rotate(${initialPose.torsoRot}) scale(1, ${initialPose.torsoScaleY})`}
            >
              {/* Rear Arm (`upperArmBack -> forearmBack` holding Shield/Book/Bow/Orb) */}
              <RigBackArmChain
                v={v}
                upperRef={upperArmBackRef}
                forearmRef={forearmBackRef}
                upperRot={initialPose.upperArmBackRot}
                forearmRot={initialPose.forearmBackRot}
                pivotX={BONE_TREE.upperArmBack.pivotX}
                pivotY={BONE_TREE.upperArmBack.pivotY}
              />

              {/* Chest Armor / Arcane Robe */}
              <RigTorsoArt v={v} hatchId={hatchId} trueForm={trueForm} />

              {/* Semi-Chibi 3.5–4 Head (`head` -> `hairBack`) */}
              <g
                ref={headRef}
                data-bone="head"
                transform={`translate(${BONE_TREE.head.pivotX}, ${BONE_TREE.head.pivotY}) rotate(${initialPose.headRot})`}
              >
                <RigHeadArt
                  v={v}
                  hatchId={hatchId}
                  trueForm={trueForm}
                  hairRef={hairBackRef}
                  hairRot={initialPose.hairBackRot}
                />
              </g>

              {/* Lead Weapon Arm (`upperArmFront -> forearmFront -> handWeapon`) */}
              <RigFrontArmChain
                v={v}
                hatchId={hatchId}
                upperRef={upperArmFrontRef}
                forearmRef={forearmFrontRef}
                weaponRef={weaponRef}
                upperRot={initialPose.upperArmFrontRot}
                forearmRot={initialPose.forearmFrontRot}
                weaponRot={initialPose.handWeaponRot}
                pivotX={BONE_TREE.upperArmFront.pivotX}
                pivotY={BONE_TREE.upperArmFront.pivotY}
              />
            </g>
          </g>
        </g>

        {/* 4. Curved Sakuga Ink Slash Arc traced along Weapon Tip Trajectory */}
        <g ref={slashGroupRef} data-part="slashArc" opacity="0" pointerEvents="none">
          <path
            ref={slashPathRef}
            d="M-18,-86 C52,-98 98,-36 74,48 C62,76 26,96 -14,88 C34,76 62,38 56,-14 C50,-56 16,-74 -18,-86 Z"
            fill={v.accent}
            stroke="#0E0E11"
            strokeWidth="2.8"
          />
          <path
            d="M2,-74 C56,-76 82,-24 64,42 C56,12 46,-42 2,-74 Z"
            fill="#FFFFFF"
          />
        </g>

        {/* 5. Ranged / Magic Muzzle Sigil Burst */}
        <g ref={castOrbRef} data-part="castGlow" opacity="0" pointerEvents="none">
          <circle cx="0" cy="0" r="18" fill="none" stroke={v.accent} strokeWidth="2.5" strokeDasharray="5 3" />
          <polygon points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4" fill="#FFFFFF" stroke={v.accent} strokeWidth="1.6" />
        </g>

        {/* 6. KO Black Sakuga Ink Smoke & Ash Dissolve */}
        <g ref={koSmokeRef} data-part="koSmoke" opacity="0" pointerEvents="none">
          <circle cx="-12" cy="0" r="18" fill="#0E0E11" opacity="0.82" />
          <circle cx="14" cy="-12" r="22" fill="#0E0E11" opacity="0.72" />
          <circle cx="0" cy="-28" r="16" fill={v.accent} opacity="0.48" />
          <circle cx="-22" cy="-38" r="3.5" fill="#FFD000" />
          <circle cx="18" cy="-46" r="3" fill={v.accent} />
          <path d="M-24,8 Q-8,-36 8,-52 Q22,-28 28,6 Z" fill="#0E0E11" opacity="0.65" />
        </g>

        {/* 7. Sprint Wind Speedlines (`run_approach`) */}
        <g ref={speedlinesRef} data-part="speedlines" opacity={initialPose.speedlinesOpacity} pointerEvents="none">
          <line x1="-26" y1="-112" x2="-98" y2="-112" stroke="#0E0E11" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="-22" y1="-84" x2="-110" y2="-84" stroke={v.accent} strokeWidth="3.6" strokeLinecap="round" />
          <line x1="-18" y1="-52" x2="-94" y2="-52" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="-14" y1="-22" x2="-82" y2="-22" stroke="#0E0E11" strokeWidth="2.8" strokeLinecap="round" />
        </g>

        {/* 8. Semi-Transparent Ink Cloak Mist (`stealth`) */}
        <g
          ref={stealthMistRef}
          data-part="stealthMist"
          opacity={stealth ? 0.85 : initialPose.stealthMist}
          pointerEvents="none"
        >
          <path
            d="M-44,-4 Q-52,-42 -22,-64 Q-34,-98 0,-122 Q34,-96 24,-62 Q52,-38 42,-4 Z"
            fill="#0E0E11"
            opacity="0.34"
            stroke={v.accent}
            strokeWidth="1.6"
            strokeDasharray="6 4"
          />
        </g>

        {/* 9. Phoenix Egg & Rebirth Fire Pillar (`revive`) */}
        <g ref={reviveEggRef} data-part="revivePillar" opacity={initialPose.revivePillar} pointerEvents="none">
          <path
            d="M-36,6 L-28,-178 L0,-202 L28,-178 L36,6 Z"
            fill="#FF5500"
            opacity="0.48"
          />
          <ellipse
            cx="0"
            cy="-72"
            rx="28"
            ry="42"
            fill="#FFF7C2"
            stroke="#FF4500"
            strokeWidth="4"
            opacity="0.88"
          />
          <path
            d="M-24,4 Q-42,-58 -8,-132 Q12,-84 26,-126 Q42,-54 24,4 Z"
            fill="#FFD000"
            stroke="#0E0E11"
            strokeWidth="2.4"
            opacity="0.76"
          />
        </g>
      </svg>
    </div>
  );
});
