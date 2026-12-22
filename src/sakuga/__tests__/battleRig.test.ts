import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getSlotAnchor25D } from '../../components/BattleArenaView';
import { getHeroVisual, heroVisualCatalog } from '../../data/heroVisualCatalog';
import {
  ACTION_DURATIONS_SEC,
  BONE_TREE,
  BattleRigModel,
  IDENTITY_BONE_POSE,
  computeGroundShadowMetrics,
  evaluateBoneAnimation,
  getWeaponTipWorldOffset,
  lerpBonePose,
  type BoneId,
} from '../BattleRigModel';
import { SakugaBustFallback, getHeroPortraitSrc } from '../HeroArt';
import { SakugaUltimateVfx } from '../SakugaUltimateVfx';

describe('2D Skeletal Battle Rig, Sakuga Bust Fallback & 4-Phase Ultimate System', () => {
  it('separates Portrait Art paths & detailed SakugaBustFallback from frameless BattleRigModel', () => {
    expect(getHeroPortraitSrc(1, false)).toBe('./assets/heroes/1.png');
    expect(getHeroPortraitSrc(1, true)).toBe('./assets/heroes/1_true.png');
    expect(getHeroPortraitSrc(72, false)).toBe('./assets/heroes/72.png');

    const bustHtml = renderToStaticMarkup(
      React.createElement(SakugaBustFallback, { heroId: 36, size: 120, trueForm: true, outlineScale: 1 }),
    );
    expect(bustHtml).toContain('Stolas Sakuga Bust');
    expect(bustHtml).toContain('data-bone="upperArmFront"');

    const rigHtml = renderToStaticMarkup(React.createElement(BattleRigModel, { heroId: 1, enemy: true }));
    expect(rigHtml).toContain('battle-rig-model');
    expect(rigHtml).toContain('data-rig-enemy="true"');
    expect(rigHtml).toContain('scaleX(-1)');
    expect(rigHtml).not.toContain('unit-card');
  });

  it('enforces Sunny Pirate 2.5D perspective layout & 8-12% per-row Y depth scaling', () => {
    const topAlly = getSlotAnchor25D('ally', 0);
    const midAlly = getSlotAnchor25D('ally', 1);
    const botAlly = getSlotAnchor25D('ally', 2);
    const backAlly = getSlotAnchor25D('ally', 3);

    const topEnemy = getSlotAnchor25D('enemy', 0);
    const backEnemy = getSlotAnchor25D('enemy', 3);

    expect(backAlly.xPct).toBeLessThan(topAlly.xPct);
    expect(topAlly.xPct).toBeLessThan(50);
    expect(topEnemy.xPct).toBeGreaterThan(50);
    expect(backEnemy.xPct).toBeGreaterThan(topEnemy.xPct);

    expect(topAlly.yPct).toBeLessThan(midAlly.yPct);
    expect(midAlly.yPct).toBeLessThan(botAlly.yPct);

    const ratioMidTop = midAlly.depthScale / topAlly.depthScale;
    const ratioBotMid = botAlly.depthScale / midAlly.depthScale;
    expect(ratioMidTop).toBeGreaterThanOrEqual(1.08);
    expect(ratioMidTop).toBeLessThanOrEqual(1.12);
    expect(ratioBotMid).toBeGreaterThanOrEqual(1.08);
    expect(ratioBotMid).toBeLessThanOrEqual(1.12);
  });

  it('shrinks and fades ground shadow dynamically when jumping or flying', () => {
    const grounded = computeGroundShadowMetrics(0, 0);
    const jumping = computeGroundShadowMetrics(46, 0);
    const koDissolved = computeGroundShadowMetrics(0, 1);

    expect(jumping.scaleX).toBeLessThan(grounded.scaleX);
    expect(jumping.opacity).toBeLessThan(grounded.opacity);
    expect(koDissolved.opacity).toBeLessThan(grounded.opacity);
  });

  it('defines a valid hierarchical BoneTree at Semi-Chibi 3.5-4 head proportions', () => {
    const boneIds = Object.keys(BONE_TREE) as BoneId[];
    for (const id of boneIds) {
      let cur: BoneId | null = id;
      let guard = 0;
      while (cur !== null && guard < 16) {
        if (cur === 'root') break;
        cur = BONE_TREE[cur].parent;
        guard++;
      }
      expect(cur).toBe('root');
    }

    const totalStandingHeight =
      Math.abs(BONE_TREE.pelvis.pivotY) +
      Math.abs(BONE_TREE.torso.pivotY) +
      Math.abs(BONE_TREE.head.pivotY) +
      BONE_TREE.head.length;
    const headRatio = totalStandingHeight / BONE_TREE.head.length;
    expect(headRatio).toBeGreaterThanOrEqual(3.5);
    expect(headRatio).toBeLessThanOrEqual(4.0);
  });

  it('evaluates full keyframe poses for idle, run_approach, normal_attack, rage_ultimate, hit, dodge, stealth, ko, and revive', () => {
    const idleA = evaluateBoneAnimation('idle', 0.0, { heroId: 1 });
    const idleB = evaluateBoneAnimation('idle', 0.65, { heroId: 1 });
    expect(idleA.torsoRot).not.toBeCloseTo(idleB.torsoRot, 2);

    const runStride1 = evaluateBoneAnimation('run_approach', 0.09);
    const runStride2 = evaluateBoneAnimation('run_approach', 0.09 + Math.PI / 16.5);
    expect(runStride1.torsoRot).toBeGreaterThanOrEqual(15.5);
    expect(runStride1.speedlinesOpacity).toBeGreaterThan(0.8);
    expect(Math.sign(runStride1.thighFrontRot + 6)).toBe(-Math.sign(runStride2.thighFrontRot + 6));

    const meleeDur = ACTION_DURATIONS_SEC.normal_attack;
    const anticipation = evaluateBoneAnimation('normal_attack', meleeDur * 0.28, { isMelee: true });
    const strike = evaluateBoneAnimation('normal_attack', meleeDur * 0.48, { isMelee: true });
    const tipAnticipation = getWeaponTipWorldOffset(anticipation);
    const tipStrike = getWeaponTipWorldOffset(strike);
    expect(tipStrike.x).toBeGreaterThan(tipAnticipation.x + 80);
    expect(tipStrike.y).toBeGreaterThan(tipAnticipation.y + 60);

    const bowDraw = evaluateBoneAnimation('normal_attack', meleeDur * 0.4, { isMelee: false, isBow: true });
    expect(bowDraw.upperArmBackRot).toBeLessThan(-70);
    expect(bowDraw.castGlow).toBeGreaterThan(0.8);

    const rageApex = evaluateBoneAnimation('rage_ultimate', ACTION_DURATIONS_SEC.rage_ultimate * 0.44);
    expect(rageApex.liftY).toBeGreaterThan(38);
    expect(rageApex.trueFormAura).toBeGreaterThan(0.9);

    const stealthPose = evaluateBoneAnimation('stealth', 0.3);
    expect(stealthPose.stealthMist).toBeGreaterThan(0.7);

    const revivePeak = evaluateBoneAnimation('revive', ACTION_DURATIONS_SEC.revive * 0.48);
    expect(revivePeak.revivePillar).toBeGreaterThan(0.9);
    expect(revivePeak.liftY).toBeGreaterThan(15);

    const koEnd = evaluateBoneAnimation('ko', ACTION_DURATIONS_SEC.ko);
    expect(koEnd.koDissolve).toBeCloseTo(1.0, 2);

    const mid = lerpBonePose(IDENTITY_BONE_POSE, strike, 0.5);
    expect(mid.torsoRot).toBeCloseTo((IDENTITY_BONE_POSE.torsoRot + strike.torsoRot) / 2, 3);
  });

  it('covers all 72 Goetia demons with unique visual blueprints and renders Ultimate VFX phases', () => {
    expect(heroVisualCatalog).toHaveLength(72);
    expect(getHeroVisual(9).mount).toBe('camel');
    expect(getHeroVisual(62).mount).toBe('twin');
    expect(getHeroVisual(29).mount).toBe('dragon');
    expect(getHeroVisual(2).mount).toBe('crocodile');
    expect(getHeroVisual(20).mount).toBe('bear');
    expect(getHeroVisual(51).mount).toBe('bear');

    const signatures = new Set<string>();
    for (let id = 1; id <= 72; id++) {
      const v = getHeroVisual(id);
      signatures.add(
        [
          v.build,
          v.mask,
          v.headgear,
          v.hairStyle,
          v.armorStyle,
          v.weapon,
          v.weaponVariant,
          v.offhand,
          v.backAccessory,
          v.mount,
          v.accent,
          v.secondary,
        ].join('|'),
      );
      const markup = renderToStaticMarkup(React.createElement(BattleRigModel, { heroId: id }));
      expect(markup).toContain(`data-rig-hero="${id}"`);
    }
    expect(signatures.size).toBe(72);

    // Verify bespoke & Element×Role Ultimate VFX render cleanly
    for (const testId of [1, 37, 34, 70, 9, 45]) {
      const impactHtml = renderToStaticMarkup(
        React.createElement(SakugaUltimateVfx, { heroId: testId, phase: 'impact' }),
      );
      const resolveHtml = renderToStaticMarkup(
        React.createElement(SakugaUltimateVfx, { heroId: testId, phase: 'resolve' }),
      );
      expect(impactHtml).toContain('<svg');
      expect(resolveHtml).toContain('ultimate-resolve-anim');
    }
  });
});
