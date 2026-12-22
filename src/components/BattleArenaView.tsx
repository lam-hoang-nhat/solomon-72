import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Pause, Play, RotateCcw, SkipForward, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import { ELEMENT_COLORS, HARD_CAPS } from '../data/constants';
import { getFormation } from '../data/formations';
import { getHeroVisual, type WeaponKind } from '../data/heroVisualCatalog';
import { sfx } from '../sakuga/audio';
import { BattleRigModel, type RigAction } from '../sakuga/BattleRigModel';
import { GoetiaSigil } from '../sakuga/HeroArt';
import { RageCutInOverlay, type ActiveRageCutIn } from '../sakuga/RageCutInOverlay';
import { useRenderMetrics } from '../sakuga/RenderManager';
import { SakugaUltimateVfx } from '../sakuga/SakugaUltimateVfx';
import type {
  BattleActionFrame,
  BattleResult,
  BattleUnit,
  ElementType,
  FormationId,
  GraphicsSettings,
} from '../types/game';

interface FloatingText {
  id: number;
  unitUid: string;
  text: string;
  color: string;
  isBig?: boolean;
}

interface ActiveProjectile {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  angleDeg: number;
  durationMs: number;
  color: string;
  weapon: WeaponKind;
  element: ElementType;
}

export interface BattleLaunchMeta {
  title: string;
  subtitle: string;
  mode: string;
  rewardSummary?: string;
}

export interface SlotAnchor25D {
  xPct: number;
  yPct: number;
  depthScale: number;
  zIndex: number;
}

/**
 * Computes Sunny Pirate-style 2.5D perspective ground coordinates for 6v6 formations.
 * Lower rows scale up ~10–11% per row (`0.90 -> 1.00 -> 1.10`) for genuine spatial depth.
 */
export function getSlotAnchor25D(side: 'ally' | 'enemy', slotIndex: number): SlotAnchor25D {
  const lane = Math.max(0, Math.min(2, slotIndex % 3));
  const isFront = slotIndex < 3;

  const yByLane = [48, 68, 89] as const;
  const scaleByLane = [0.9, 1.0, 1.1] as const;

  const allyFrontX = [35.5, 33.5, 31.5] as const;
  const allyBackX = [18.5, 15.5, 12.5] as const;
  const enemyFrontX = [64.5, 66.5, 68.5] as const;
  const enemyBackX = [81.5, 84.5, 87.5] as const;

  const xPct =
    side === 'ally'
      ? isFront
        ? allyFrontX[lane]
        : allyBackX[lane]
      : isFront
        ? enemyFrontX[lane]
        : enemyBackX[lane];

  return {
    xPct,
    yPct: yByLane[lane],
    depthScale: scaleByLane[lane],
    zIndex: (lane + 1) * 10 + (isFront ? 3 : 0),
  };
}

type StageBeat =
  | 'idle'
  | 'approach'
  | 'melee_strike'
  | 'return'
  | 'ranged_cast'
  | 'ranged_impact'
  | 'cutin'
  | 'rage_windup'
  | 'rage_impact'
  | 'rage_resolve'
  | 'formation_pulse';

interface Props {
  result: BattleResult | null;
  meta: BattleLaunchMeta | null;
  formationId: FormationId;
  settings: GraphicsSettings;
  onExit: () => void;
  onReplay: () => void;
  onStartDemo: () => void;
}

const ProjectileSvg: React.FC<{ weapon: WeaponKind; color: string }> = ({ weapon, color }) => {
  if (weapon === 'bow' || weapon === 'spear' || weapon === 'trident') {
    return (
      <svg viewBox="0 0 80 30" width="100%" height="100%">
        <line x1="4" y1="15" x2="64" y2="15" stroke="#0E0E11" strokeWidth="5" />
        <line x1="6" y1="15" x2="64" y2="15" stroke={color} strokeWidth="2.8" />
        <polygon points="78,15 56,6 62,15 56,24" fill="#FFD000" stroke="#0E0E11" strokeWidth="2" />
        <polygon points="4,15 16,8 12,15 16,22" fill="#FAF3E3" stroke="#0E0E11" strokeWidth="1.5" />
      </svg>
    );
  }
  if (weapon === 'horn' || weapon === 'mirror' || weapon === 'book') {
    return (
      <svg viewBox="0 0 80 32" width="100%" height="100%">
        <path d="M12,6 Q32,16 12,26" fill="none" stroke={color} strokeWidth="3.5" />
        <path d="M28,4 Q52,16 28,28" fill="none" stroke="#FFD000" strokeWidth="3.5" />
        <polygon points="72,16 50,5 56,16 50,27" fill={color} stroke="#0E0E11" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 32" width="100%" height="100%">
      <path
        d="M6,16 Q28,4 58,10 L76,16 L58,22 Q28,28 6,16 Z"
        fill={color}
        stroke="#0E0E11"
        strokeWidth="2.4"
      />
      <circle cx="56" cy="16" r="6" fill="#FFFFFF" />
    </svg>
  );
};

export const BattleArenaView: React.FC<Props> = ({
  result,
  meta,
  formationId,
  settings,
  onExit,
  onReplay,
  onStartDemo,
}) => {
  const { outlineScale, isIdlePowerSaver } = useRenderMetrics();
  const [frameIdx, setFrameIdx] = useState(0);
  const [beat, setBeat] = useState<StageBeat>('idle');
  const [beatToken, setBeatToken] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [cutIn, setCutIn] = useState<ActiveRageCutIn | null>(null);
  const [floats, setFloats] = useState<FloatingText[]>([]);
  const [projectiles, setProjectiles] = useState<ActiveProjectile[]>([]);
  const [reactions, setReactions] = useState<Record<string, RigAction>>({});
  const [finished, setFinished] = useState(false);

  const seqRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const form = getFormation(formationId);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  useEffect(() => {
    clearAllTimers();
    setFrameIdx(0);
    setBeat('idle');
    setPlaying(true);
    setCutIn(null);
    setFloats([]);
    setProjectiles([]);
    setReactions({});
    setFinished(false);
    return clearAllTimers;
  }, [result, clearAllTimers]);

  const triggerHitReactionsAndFloats = useCallback((frame: BattleActionFrame) => {
    const newFloats: FloatingText[] = [];
    const nextReact: Record<string, RigAction> = {};
    let hasCrit = false;
    let hasDamage = false;
    let hasDodge = false;
    let hasHeal = false;
    let hasShield = false;
    let hasKo = false;
    let hasRevive = false;
    let hasStealth = false;

    for (const ev of frame.events) {
      if (ev.type === 'damage' && ev.targetUid) {
        hasDamage = true;
        if (ev.isCrit) hasCrit = true;
        nextReact[ev.targetUid] = ev.isCrit ? 'crit_hit' : 'hit';
        newFloats.push({
          id: seqRef.current++,
          unitUid: ev.targetUid,
          text: `${ev.isCrit ? 'BẠO KÍCH ' : ''}${ev.isTrueDmg ? 'CHUẨN ' : ''}-${ev.amount}`,
          color: ev.isTrueDmg ? '#00E5FF' : ev.isCrit ? '#FFD000' : '#FF3B3B',
          isBig: Boolean(ev.isCrit || ev.isTrueDmg),
        });
      } else if (ev.type === 'death' && ev.targetUid) {
        hasKo = true;
        nextReact[ev.targetUid] = 'ko';
      } else if (ev.type === 'dodge' && ev.targetUid) {
        hasDodge = true;
        if (!nextReact[ev.targetUid]) nextReact[ev.targetUid] = 'dodge';
        newFloats.push({
          id: seqRef.current++,
          unitUid: ev.targetUid,
          text: 'NÉ ĐÒN!',
          color: '#00E5FF',
        });
      } else if (ev.type === 'heal' && ev.targetUid) {
        hasHeal = true;
        newFloats.push({
          id: seqRef.current++,
          unitUid: ev.targetUid,
          text: `+${ev.amount}`,
          color: '#22C55E',
        });
      } else if (ev.type === 'shield' && ev.targetUid) {
        hasShield = true;
        newFloats.push({
          id: seqRef.current++,
          unitUid: ev.targetUid,
          text: `GIÁP +${ev.amount}`,
          color: '#38BDF8',
        });
      } else if (ev.type === 'revive' && ev.targetUid) {
        hasRevive = true;
        nextReact[ev.targetUid] = 'revive';
        newFloats.push({
          id: seqRef.current++,
          unitUid: ev.targetUid,
          text: 'HỒI SINH!',
          color: '#FFD000',
          isBig: true,
        });
      } else if (ev.type === 'status_add' && ev.statusId === 'stealth' && ev.targetUid) {
        hasStealth = true;
        if (!nextReact[ev.targetUid]) nextReact[ev.targetUid] = 'stealth';
      }
    }

    setReactions(nextReact);
    if (newFloats.length > 0) {
      setFloats((prev) => [...prev.slice(-18), ...newFloats]);
      const cleanup = window.setTimeout(() => {
        setFloats((prev) => prev.filter((f) => !newFloats.some((n) => n.id === f.id)));
      }, 920);
      timersRef.current.push(cleanup);
    }

    if (hasRevive) sfx.revive();
    else if (hasKo) sfx.ko();
    else if (hasCrit) sfx.crit();
    else if (hasDamage) sfx.hit();
    else if (hasDodge) sfx.dodge();
    else if (hasHeal) sfx.heal();
    else if (hasShield) sfx.shield();
    else if (hasStealth) sfx.stealth();
  }, []);

  const spawnProjectilesForFrame = useCallback((frame: BattleActionFrame, durationMs: number) => {
    const actor = frame.snapshot.find((u) => u.uid === frame.actorUid);
    if (!actor) return;
    const v = getHeroVisual(actor.heroId);
    const fromAnchor = getSlotAnchor25D(actor.side, actor.slotIndex);
    const fromX = actor.side === 'ally' ? fromAnchor.xPct + 4.5 : fromAnchor.xPct - 4.5;
    const fromY = fromAnchor.yPct - 13 * fromAnchor.depthScale;

    const targetUids = Array.from(
      new Set(
        frame.events
          .filter((e) => (e.type === 'damage' || e.type === 'dodge') && e.targetUid && e.targetUid !== actor.uid)
          .map((e) => e.targetUid!),
      ),
    );

    const created: ActiveProjectile[] = targetUids.slice(0, 6).map((tUid) => {
      const target = frame.snapshot.find((u) => u.uid === tUid);
      const toAnchor = target
        ? getSlotAnchor25D(target.side, target.slotIndex)
        : { xPct: actor.side === 'ally' ? 72 : 28, yPct: 68, depthScale: 1, zIndex: 20 };
      const toX = toAnchor.xPct;
      const toY = toAnchor.yPct - 11 * toAnchor.depthScale;
      const angleDeg = (Math.atan2(toY - fromY, (toX - fromX) * 1.65) * 180) / Math.PI;
      return {
        id: seqRef.current++,
        fromX,
        fromY,
        toX,
        toY,
        angleDeg,
        durationMs,
        color: v.accent,
        weapon: v.weapon,
        element: actor.element,
      };
    });

    if (created.length > 0) {
      sfx.rangedShot();
      setProjectiles(created);
      const t = window.setTimeout(() => setProjectiles([]), durationMs + 40);
      timersRef.current.push(t);
    }
  }, []);

  /**
   * Phases 2 -> 3 -> 4 of the 4-Phase Sakuga Rage Pipeline (after 0.35s Portrait Cut-in):
   *  - Phase 2 (`rage_windup`, 0.40s): Model crouches/leaps & summons 10★ True Form Phantom
   *  - Phase 3 (`rage_impact`, 0.12s): Binary B&W + 1 Elemental Accent Color + 40ms Vacuum Drop Boom
   *  - Phase 4 (`rage_resolve`, 0.80s): Signature Sakuga Ultimate VFX + damage pop-ups & hit/KO reactions
   */
  const handleCutInDone = useCallback(() => {
    setCutIn(null);
    if (!result || frameIdx >= result.frames.length) return;
    const frame = result.frames[frameIdx];

    const windupMs = Math.round(400 / speed);
    const impactMs = Math.max(95, Math.round(120 / speed));
    const resolveMs = Math.round(800 / speed);

    // Phase 2: Wind-up (0.4s)
    setBeat('rage_windup');
    setBeatToken((k) => k + 1);

    // Phase 3: Impact Frame (0.12s) + Vacuum Drop Boom!
    const tImpact = window.setTimeout(() => {
      sfx.impactFrame();
      setBeat('rage_impact');
    }, windupMs);

    // Phase 4: Resolution (0.8s) + Bespoke Ultimate VFX + Damage Pop-ups
    const tResolve = window.setTimeout(() => {
      setBeat('rage_resolve');
      triggerHitReactionsAndFloats(frame);
    }, windupMs + impactMs);

    const tDone = window.setTimeout(() => {
      setReactions({});
      setBeat('idle');
      setFrameIdx((idx) => idx + 1);
    }, windupMs + impactMs + resolveMs);

    timersRef.current.push(tImpact, tResolve, tDone);
  }, [result, frameIdx, speed, triggerHitReactionsAndFloats]);

  useEffect(() => {
    if (
      !result ||
      !playing ||
      finished ||
      cutIn ||
      beat === 'rage_windup' ||
      beat === 'rage_impact' ||
      beat === 'rage_resolve'
    ) {
      return;
    }

    if (frameIdx >= result.frames.length) {
      setFinished(true);
      setPlaying(false);
      setBeat('idle');
      if (result.winner === 'ally') sfx.victory();
      else sfx.defeat();
      return;
    }

    clearAllTimers();
    setReactions({});
    const frame = result.frames[frameIdx];
    const actionEv = frame.events.find((e) => e.type === 'action');
    const actor = frame.snapshot.find((u) => u.uid === frame.actorUid);
    const hasEnemyTarget = frame.events.some(
      (e) => (e.type === 'damage' || e.type === 'dodge') && e.targetUid && e.targetUid !== frame.actorUid,
    );

    // 1) RAGE SKILL — Phase 1: Cut-in Portrait (0.35s) -> Phases 2..4 on-field!
    if (frame.skillType === 'rage' && actionEv?.heroId) {
      setBeat('cutin');
      sfx.rageCutIn();
      setCutIn({
        id: frameIdx,
        heroId: actionEv.heroId,
        skillName: frame.skillName,
        tier: actionEv.tier ?? 'SSS',
        isOverflow: actionEv.isOverflow,
        overflowBonusPct: actionEv.overflowBonusPct,
        trueForm: actor ? actor.awakening >= 3 || actor.star >= 10 : false,
      });
      return;
    }

    // 2) NORMAL ATTACK — Melee Scissor-Leg Run + Slash (with 70ms Hit-stop) OR Ranged Projectile!
    if (frame.skillType === 'normal' && actor && hasEnemyTarget) {
      const v = getHeroVisual(actor.heroId);
      if (v.isMelee) {
        const approachMs = Math.round(250 / speed);
        const strikeMs = Math.round(480 / speed); // includes 70ms Hit-stop!
        const returnMs = Math.round(200 / speed);

        sfx.stepRun();
        setBeat('approach');
        setBeatToken((k) => k + 1);

        const tStrike = window.setTimeout(() => {
          sfx.slash();
          setBeat('melee_strike');
          setBeatToken((k) => k + 1);
        }, approachMs);

        const tHit = window.setTimeout(() => {
          triggerHitReactionsAndFloats(frame);
        }, approachMs + Math.round(150 / speed));

        const tReturn = window.setTimeout(() => {
          setBeat('return');
        }, approachMs + strikeMs);

        const tDone = window.setTimeout(() => {
          setReactions({});
          setBeat('idle');
          setFrameIdx((idx) => idx + 1);
        }, approachMs + strikeMs + returnMs);

        timersRef.current.push(tStrike, tHit, tReturn, tDone);
        return () => clearAllTimers();
      } else {
        const castMs = Math.round(250 / speed);
        const projMs = Math.round(260 / speed);
        const holdMs = Math.round(310 / speed);

        setBeat('ranged_cast');
        setBeatToken((k) => k + 1);

        const tProj = window.setTimeout(() => {
          spawnProjectilesForFrame(frame, projMs);
        }, castMs);

        const tHit = window.setTimeout(() => {
          setBeat('ranged_impact');
          triggerHitReactionsAndFloats(frame);
        }, castMs + projMs);

        const tDone = window.setTimeout(() => {
          setReactions({});
          setBeat('idle');
          setFrameIdx((idx) => idx + 1);
        }, castMs + projMs + holdMs);

        timersRef.current.push(tProj, tHit, tDone);
        return () => clearAllTimers();
      }
    }

    // 3) FORMATION SLOT 7 / REVIVE / PASSIVE
    setBeat('formation_pulse');
    if (frame.skillType === 'formation') sfx.ringCast();
    triggerHitReactionsAndFloats(frame);
    const tNext = window.setTimeout(() => {
      setReactions({});
      setBeat('idle');
      setFrameIdx((idx) => idx + 1);
    }, Math.round((frame.skillType === 'formation' ? 760 : 520) / speed));
    timersRef.current.push(tNext);

    return () => clearAllTimers();
  }, [
    result,
    frameIdx,
    playing,
    finished,
    cutIn,
    beat,
    speed,
    clearAllTimers,
    spawnProjectilesForFrame,
    triggerHitReactionsAndFloats,
  ]);

  const currentFrame = result ? result.frames[Math.min(frameIdx, result.frames.length - 1)] : undefined;
  const units = useMemo(
    () => (result ? (currentFrame?.snapshot ?? [...result.finalAllies, ...result.finalEnemies]) : []),
    [result, currentFrame],
  );
  const activeActorUnit = useMemo(
    () => (currentFrame ? units.find((u) => u.uid === currentFrame.actorUid) : undefined),
    [currentFrame, units],
  );

  const primaryTargetAnchor = useMemo(() => {
    if (!currentFrame) return null;
    const hitEv = currentFrame.events.find(
      (e) => (e.type === 'damage' || e.type === 'dodge') && e.targetUid && e.targetUid !== currentFrame.actorUid,
    );
    if (!hitEv?.targetUid) return null;
    const target = units.find((u) => u.uid === hitEv.targetUid);
    return target ? getSlotAnchor25D(target.side, target.slotIndex) : null;
  }, [currentFrame, units]);

  if (!result) {
    return (
      <div className="ink-panel p-4 flex flex-col items-center justify-center gap-4" style={{ minHeight: 380 }}>
        <div className="flex items-end gap-4">
          <BattleRigModel heroId={1} size={142} action="idle" outlineScale={outlineScale} />
          <BattleRigModel heroId={9} size={142} action="idle" enemy outlineScale={outlineScale} />
        </div>
        <h2 className="font-display text-2xl font-black uppercase">Đấu Trường Xương Khớp 2.5D Sẵn Sàng</h2>
        <p className="text-sm text-center" style={{ maxWidth: 480 }}>
          Chọn ải tại mục <strong>Phó Bản</strong>, hoặc chạy ngay trận <strong>Biểu Diễn Sakuga 6v6</strong> với{' '}
          <strong>#1 Baal SP</strong>, <strong>#37 Phenex UR</strong>, <strong>#34 Furfur SSS+</strong> và{' '}
          <strong>#70 Seere SSS</strong>.
        </p>
        <button className="ink-btn ink-btn-crimson" onClick={onStartDemo}>
          <Swords size={16} /> Bắt Đầu Trận Biểu Diễn 6v6
        </button>
      </div>
    );
  }

  const turnNow = currentFrame?.turn ?? 1;
  const allyRing = currentFrame?.allyRingEnergy ?? 0;
  const enemyRing = currentFrame?.enemyRingEnergy ?? 0;
  const cleanMode = Boolean(cutIn);
  const liteMode = settings.vfxQuality === 'Low' || isIdlePowerSaver;
  const isImpactFrame = beat === 'rage_impact';

  const renderFramelessUnit = (u: BattleUnit) => {
    const baseAnchor = getSlotAnchor25D(u.side, u.slotIndex);
    const v = getHeroVisual(u.heroId);
    const elem = ELEMENT_COLORS[u.element];
    const isActor = currentFrame?.actorUid === u.uid && !finished;
    const isStealth = u.statuses.some((s) => s.id === 'stealth');

    let posX = baseAnchor.xPct;
    let posY = baseAnchor.yPct;
    let dynZ = baseAnchor.zIndex;

    if (isActor && (beat === 'approach' || beat === 'melee_strike') && primaryTargetAnchor) {
      const standoff = u.side === 'ally' ? -9.5 : 9.5;
      posX = primaryTargetAnchor.xPct + standoff;
      posY = primaryTargetAnchor.yPct;
      dynZ = 65;
    } else if (
      isActor &&
      (beat === 'rage_windup' || beat === 'rage_impact' || beat === 'rage_resolve') &&
      v.isMelee
    ) {
      posX = u.side === 'ally' ? 49 : 51;
      posY = 69;
      dynZ = 68;
    }

    let rigAction: RigAction = isStealth ? 'stealth' : 'idle';
    if (!u.alive && reactions[u.uid] !== 'ko' && reactions[u.uid] !== 'revive') {
      rigAction = 'ko';
    } else if (reactions[u.uid]) {
      rigAction = reactions[u.uid];
    } else if (isActor) {
      if (beat === 'approach') rigAction = 'run_approach';
      else if (beat === 'melee_strike' || beat === 'ranged_cast') rigAction = 'normal_attack';
      else if (beat === 'rage_windup' || beat === 'rage_impact' || beat === 'rage_resolve') {
        rigAction = 'rage_ultimate';
      }
    }

    const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
    const shdPct = Math.max(0, Math.min(100, (u.shield / u.maxHp) * 100));
    const ragePct = Math.max(0, Math.min(100, (u.rage / 100) * 100));
    const isOverflow = u.rage > 100;
    const unitFloats = floats.filter((f) => f.unitUid === u.uid);

    if (!u.alive && reactions[u.uid] !== 'ko' && reactions[u.uid] !== 'revive') {
      return (
        <div
          key={u.uid}
          className="arena-unit-anchor"
          data-unit={u.uid}
          style={
            {
              left: `${posX}%`,
              top: `${posY}%`,
              zIndex: 4,
              '--depth-scale': baseAnchor.depthScale,
              opacity: 0.26,
            } as React.CSSProperties
          }
        >
          <svg width="58" height="20" viewBox="0 0 60 20">
            <ellipse cx="30" cy="12" rx="24" ry="6" fill="#0E0E11" opacity="0.55" />
            <circle cx="22" cy="8" r="3" fill={v.accent} />
            <circle cx="36" cy="10" r="2.2" fill="#FFD000" />
          </svg>
        </div>
      );
    }

    const moveClass =
      isActor && beat === 'approach'
        ? 'approaching'
        : isActor && beat === 'return'
          ? 'returning'
          : '';

    return (
      <div
        key={u.uid}
        data-unit={u.uid}
        className={`arena-unit-anchor ${moveClass}`}
        style={
          {
            left: `${posX}%`,
            top: `${posY}%`,
            zIndex: dynZ,
            '--depth-scale': baseAnchor.depthScale,
            '--arena-speed': speed,
          } as React.CSSProperties
        }
      >
        {!cleanMode && !isImpactFrame && (
          <div className="unit-overhead-hud">
            {u.statuses.length > 0 && (
              <div className="unit-status-row">
                {u.statuses.slice(0, 3).map((s, idx) => (
                  <span
                    key={`${s.id}_${idx}`}
                    className="unit-status-icon"
                    style={{
                      background: s.isBuff ? '#86EFAC' : s.isCC ? '#FCA5A5' : '#FDE047',
                    }}
                  >
                    {s.label.slice(0, 4)}
                    {s.stacks > 1 ? `×${s.stacks}` : ''}
                  </span>
                ))}
              </div>
            )}
            <div className="unit-hud-main">
              <span
                className="unit-elem-pip"
                style={{ background: elem.soft, color: '#0E0E11' }}
                title={u.element}
              >
                {elem.symbol}
              </span>
              <div className="unit-bars-stack">
                <div className="unit-hp-track">
                  <div
                    className="unit-hp-fill"
                    style={{
                      width: `${hpPct}%`,
                      background: u.side === 'ally' ? '#22C55E' : '#EF4444',
                    }}
                  />
                  {shdPct > 0 && <div className="unit-shield-fill" style={{ width: `${shdPct}%` }} />}
                </div>
                <div className="unit-rage-track">
                  <div
                    className={`unit-rage-fill ${isOverflow ? 'overflow' : ''}`}
                    style={{ width: `${ragePct}%` }}
                  />
                </div>
              </div>
            </div>
            <span className="unit-name-tag">{u.name}</span>
          </div>
        )}

        <BattleRigModel
          heroId={u.heroId}
          action={rigAction}
          actionKey={beatToken}
          trueForm={u.awakening >= 3 || u.star >= 10}
          enemy={u.side === 'enemy'}
          size={116}
          outlineScale={outlineScale}
          speed={speed}
          paused={!playing}
          stealth={isStealth}
          showGroundAura={true}
          eyeCareMode={settings.eyeCareMode}
          liteMode={liteMode}
        />

        {unitFloats.map((fl) => (
          <div
            key={fl.id}
            className="float-dmg pointer-events-none font-display font-black"
            style={{
              position: 'absolute',
              top: '14%',
              left: '50%',
              color: fl.color,
              fontSize: fl.isBig ? 18 : 13,
              textShadow:
                '2px 2px 0 #0E0E11, -1px -1px 0 #0E0E11, 1px -1px 0 #0E0E11, -1px 1px 0 #0E0E11',
              zIndex: 90,
              whiteSpace: 'nowrap',
            }}
          >
            {fl.text}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Phase 1 (0.35s): Slanted Portrait Cut-in */}
      <RageCutInOverlay
        cutIn={cutIn}
        eyeCareMode={settings.eyeCareMode}
        speedMult={speed}
        durationMs={350}
        onComplete={handleCutInDone}
      />

      {/* Battle Top Controls */}
      <div
        className="ink-panel px-3 py-1.5 flex items-center justify-between flex-wrap gap-2"
        style={{ opacity: cleanMode ? 0.08 : 1, transition: 'opacity 150ms ease' }}
      >
        <div className="flex items-center gap-2">
          <span className="badge" style={{ background: '#0E0E11', color: '#FFD000', padding: '2px 7px' }}>
            HIỆP {turnNow}/{HARD_CAPS.maxTurns}
          </span>
          <div>
            <div className="font-display font-black text-sm leading-none">
              {meta?.title ?? 'Đấu Trường 6v6 Sunny Pirate 2.5D'}
            </div>
            <div className="text-xs font-mono-tech" style={{ color: '#555' }}>
              {currentFrame?.skillName ? `ĐANG TUNG: ${currentFrame.skillName}` : meta?.subtitle ?? ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            className={`ink-btn ${playing ? '' : 'ink-btn-gold'}`}
            onClick={() => setPlaying((p) => !p)}
            disabled={finished}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'Tạm dừng' : 'Tiếp tục'}
          </button>
          <button
            className={`ink-btn ${speed === 2 ? 'ink-btn-cyan' : ''}`}
            onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
          >
            <FastForward size={13} /> {speed}x
          </button>
          <button
            className="ink-btn ink-btn-dark"
            onClick={() => {
              clearAllTimers();
              setCutIn(null);
              setFrameIdx(result.frames.length);
              setFinished(true);
              setPlaying(false);
            }}
            disabled={finished}
          >
            <SkipForward size={13} /> Bỏ qua
          </button>
          <button className="ink-btn" onClick={onExit}>
            Thoát
          </button>
        </div>
      </div>

      {/* Main 2.5D Perspective Stone & Lemegeton Ritual Battlefield */}
      <div
        className={`arena-25d-stage ${settings.lineBoil ? 'line-boil-active' : ''} ${
          isImpactFrame && !settings.eyeCareMode ? 'sakuga-shake' : ''
        }`}
      >
        {/* Inner scene wrapper inverted to B&W during 0.12s Impact Frame while keeping 1 Accent Color overlay vivid! */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            filter: isImpactFrame
              ? settings.eyeCareMode
                ? 'grayscale(70%) contrast(140%)'
                : 'grayscale(100%) contrast(340%) brightness(106%)'
              : undefined,
          }}
        >
          <svg
            className="arena-25d-bg-svg"
            viewBox="0 0 1200 540"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect x="0" y="0" width="1200" height="126" fill="#171421" />
            {[140, 340, 860, 1060].map((px, i) => (
              <g key={i} transform={`translate(${px}, 16)`}>
                <rect x="-18" y="0" width="36" height="112" fill="#2A2538" stroke="#0E0E11" strokeWidth="3" />
                <path d="M-24,0 L24,0 L18,16 L-18,16 Z" fill="#3D3650" stroke="#0E0E11" strokeWidth="2.5" />
                <circle cx="0" cy="34" r="9" fill={i < 2 ? '#22C55E' : '#EF4444'} opacity="0.78" />
              </g>
            ))}
            <rect x="0" y="122" width="1200" height="10" fill="#0E0E11" />

            {[100, 260, 430, 600, 770, 940, 1100].map((bx, i) => (
              <line
                key={i}
                x1={600 + (bx - 600) * 0.42}
                y1="132"
                x2={bx}
                y2="540"
                stroke="#0E0E11"
                strokeOpacity="0.14"
                strokeWidth="2"
              />
            ))}
            {[168, 216, 278, 354, 444].map((hy, i) => (
              <line
                key={i}
                x1="0"
                y1={hy}
                x2="1200"
                y2={hy}
                stroke="#0E0E11"
                strokeOpacity="0.16"
                strokeWidth={1.5 + i * 0.4}
              />
            ))}

            <g transform="translate(600, 355) scale(1, 0.36)">
              <circle
                cx="0"
                cy="0"
                r="245"
                fill="none"
                stroke={beat === 'formation_pulse' ? '#00E5FF' : '#B48300'}
                strokeOpacity="0.42"
                strokeWidth="6"
              />
              <circle
                cx="0"
                cy="0"
                r="205"
                fill="none"
                stroke="#0E0E11"
                strokeOpacity="0.28"
                strokeWidth="4"
                strokeDasharray="18 10"
              />
              <polygon points="0,-195 169,98 -169,98" fill="none" stroke="#E62020" strokeOpacity="0.26" strokeWidth="5" />
              <polygon points="0,195 169,-98 -169,-98" fill="none" stroke="#B48300" strokeOpacity="0.26" strokeWidth="5" />
            </g>
          </svg>

          {!cleanMode && !isImpactFrame && (
            <div className="arena-ring-hud">
              <GoetiaSigil heroId={9} size={20} color={allyRing >= 80 ? '#00E5FF' : '#FFD000'} spin />
              <span style={{ color: '#22C55E' }}>NHẪN TA {allyRing}%</span>
              <span>· {form.name} ·</span>
              <span style={{ color: '#F87171' }}>ĐỊCH {enemyRing}%</span>
            </div>
          )}

          {units.map((u) => renderFramelessUnit(u))}
        </div>

        {/* Phase 3 (Impact Accent Color Rays) & Phase 4 (Bespoke Ultimate VFX) rendered ABOVE B&W filter! */}
        {activeActorUnit && (beat === 'rage_impact' || beat === 'rage_resolve') && (
          <SakugaUltimateVfx
            heroId={activeActorUnit.heroId}
            phase={beat === 'rage_impact' ? 'impact' : 'resolve'}
            enemy={activeActorUnit.side === 'enemy'}
            eyeCareMode={settings.eyeCareMode}
          />
        )}

        {/* Real Ballistic / Arcane Projectiles */}
        <div className="arena-projectile-layer">
          {projectiles.map((p) => (
            <div
              key={p.id}
              className="arena-projectile"
              style={
                {
                  '--from-x': `${p.fromX}%`,
                  '--from-y': `${p.fromY}%`,
                  '--to-x': `${p.toX}%`,
                  '--to-y': `${p.toY}%`,
                  '--proj-angle': `${p.angleDeg}deg`,
                  '--proj-dur': `${p.durationMs}ms`,
                } as React.CSSProperties
              }
            >
              <ProjectileSvg weapon={p.weapon} color={p.color} />
            </div>
          ))}
        </div>
      </div>

      {/* Live Combat Feed */}
      <div className="ink-panel p-2.5" style={{ opacity: cleanMode ? 0.1 : 1 }}>
        <div className="flex items-center justify-between mb-1">
          <span className="font-bold text-xs uppercase flex items-center gap-1">
            <Zap size={13} color="#E62020" /> Nhật Ký Chiến Đấu (Nhịp{' '}
            {Math.min(frameIdx + 1, result.frames.length)}/{result.frames.length})
          </span>
          <span className="font-mono-tech text-xs">
            SÁT THƯƠNG TA: <strong>{result.totalAllyDamage.toLocaleString()}</strong> · ĐỊCH:{' '}
            <strong>{result.totalEnemyDamage.toLocaleString()}</strong>
          </span>
        </div>
        <div className="flex flex-col gap-0.5 overflow-y-auto font-mono-tech text-xs" style={{ maxHeight: 90 }}>
          {(currentFrame?.events ?? []).slice(0, 5).map((ev, i) => (
            <div
              key={i}
              style={{
                color: ev.isTrueDmg
                  ? '#0369A1'
                  : ev.isCrit
                    ? '#B45309'
                    : ev.type === 'death'
                      ? '#E62020'
                      : ev.type === 'revive'
                        ? '#15803D'
                        : '#26252C',
                fontWeight:
                  ev.skillType === 'rage' || ev.type === 'formation_cast' || ev.type === 'revive' ? 700 : 400,
              }}
            >
              [H{ev.turn}] {ev.text}
            </div>
          ))}
        </div>
      </div>

      {finished && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(14,14,17,0.8)' }}
        >
          <div className="ink-panel p-4 w-full" style={{ maxWidth: 460 }}>
            <div className="flex flex-col items-center text-center gap-2">
              {result.winner === 'ally' ? (
                <Trophy size={44} color="#C99600" />
              ) : (
                <Sparkles size={44} color="#E62020" />
              )}
              <h2
                className="font-display text-4xl font-black uppercase"
                style={{ color: result.winner === 'ally' ? '#C99600' : '#E62020' }}
              >
                {result.winner === 'ally' ? 'CHIẾN THẮNG' : 'THẤT BẠI'}
              </h2>
              <p className="font-mono-tech text-xs">
                Kết thúc sau <strong>{result.turns}</strong> hiệp · Tổng sát thương gây ra:{' '}
                <strong>{result.totalAllyDamage.toLocaleString()}</strong>
              </p>
              {meta?.rewardSummary && (
                <div
                  className="w-full p-2 border-2 border-black text-xs font-bold"
                  style={{ background: '#FFF7D6' }}
                >
                  {meta.rewardSummary}
                </div>
              )}
              <div className="flex items-center gap-2 mt-2">
                <button className="ink-btn ink-btn-gold" onClick={onReplay}>
                  <RotateCcw size={14} /> Đấu Lại
                </button>
                <button className="ink-btn ink-btn-crimson" onClick={onExit}>
                  Tiếp Tục
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
