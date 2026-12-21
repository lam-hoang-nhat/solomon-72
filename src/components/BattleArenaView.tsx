import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward, Pause, Play, RotateCcw, Shield, SkipForward, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import { ELEMENT_COLORS, HARD_CAPS, TIER_MULTIPLIERS } from '../data/constants';
import { getFormation } from '../data/formations';
import { getHeroDef } from '../data/heroes';
import { sfx } from '../sakuga/audio';
import { GoetiaSigil, HeroInkPortrait } from '../sakuga/HeroArt';
import { RageCutInOverlay, type ActiveRageCutIn } from '../sakuga/RageCutInOverlay';
import { useRenderMetrics } from '../sakuga/RenderManager';
import type {
  BattleActionFrame,
  BattleResult,
  BattleUnit,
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

export interface BattleLaunchMeta {
  title: string;
  subtitle: string;
  mode: string;
  rewardSummary?: string;
}

interface Props {
  result: BattleResult | null;
  meta: BattleLaunchMeta | null;
  formationId: FormationId;
  settings: GraphicsSettings;
  onExit: () => void;
  onReplay: () => void;
  onStartDemo: () => void;
}

export const BattleArenaView: React.FC<Props> = ({
  result,
  meta,
  formationId,
  settings,
  onExit,
  onReplay,
  onStartDemo,
}) => {
  const { outlineScale } = useRenderMetrics();
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [cutIn, setCutIn] = useState<ActiveRageCutIn | null>(null);
  const [floats, setFloats] = useState<FloatingText[]>([]);
  const [hitSet, setHitSet] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);
  const floatSeq = useRef(1);
  const timerRef = useRef<number | null>(null);

  const form = getFormation(formationId);

  // Reset playback when new battle arrives
  useEffect(() => {
    setFrameIdx(0);
    setPlaying(true);
    setCutIn(null);
    setFloats([]);
    setHitSet({});
    setFinished(false);
  }, [result]);

  const spawnFloatsForFrame = useCallback((frame: BattleActionFrame) => {
    const newFloats: FloatingText[] = [];
    const newHits: Record<string, boolean> = {};
    for (const ev of frame.events) {
      if (ev.type === 'damage' && ev.targetUid) {
        newHits[ev.targetUid] = true;
        newFloats.push({
          id: floatSeq.current++,
          unitUid: ev.targetUid,
          text: `${ev.isCrit ? 'CRIT ' : ''}${ev.isTrueDmg ? 'TRUE ' : ''}-${ev.amount}`,
          color: ev.isTrueDmg ? '#00E5FF' : ev.isCrit ? '#FFD000' : '#E62020',
          isBig: Boolean(ev.isCrit || ev.isTrueDmg),
        });
      } else if (ev.type === 'heal' && ev.targetUid) {
        newFloats.push({
          id: floatSeq.current++,
          unitUid: ev.targetUid,
          text: `+${ev.amount}`,
          color: '#16A34A',
        });
      } else if (ev.type === 'shield' && ev.targetUid) {
        newFloats.push({
          id: floatSeq.current++,
          unitUid: ev.targetUid,
          text: `SHD +${ev.amount}`,
          color: '#0284C7',
        });
      } else if (ev.type === 'dodge' && ev.targetUid) {
        newFloats.push({
          id: floatSeq.current++,
          unitUid: ev.targetUid,
          text: 'DODGE!',
          color: '#F2EFE9',
        });
      } else if (ev.type === 'revive' && ev.targetUid) {
        newFloats.push({
          id: floatSeq.current++,
          unitUid: ev.targetUid,
          text: 'REBIRTH!',
          color: '#FFD000',
          isBig: true,
        });
      }
    }

    if (newFloats.length > 0) {
      setFloats((prev) => [...prev.slice(-18), ...newFloats]);
      setHitSet(newHits);
      setTimeout(() => {
        setHitSet({});
        setFloats((prev) => prev.filter((f) => !newFloats.some((n) => n.id === f.id)));
      }, 950);
    }
  }, []);

  const handleCutInDone = useCallback(() => {
    setCutIn(null);
    if (result && frameIdx < result.frames.length) {
      const f = result.frames[frameIdx];
      spawnFloatsForFrame(f);
      sfx.impactFrame();
    }
  }, [result, frameIdx, spawnFloatsForFrame]);

  // Step through frames
  useEffect(() => {
    if (!result || !playing || finished || cutIn) return;
    if (frameIdx >= result.frames.length) {
      setFinished(true);
      setPlaying(false);
      if (result.winner === 'ally') sfx.victory();
      else sfx.defeat();
      return;
    }

    const frame = result.frames[frameIdx];
    const actionEv = frame.events.find((e) => e.type === 'action');
    const isRage = frame.skillType === 'rage' && actionEv?.heroId;

    // Trigger Sakuga Rage Cut-in Pipeline!
    if (isRage && actionEv && actionEv.heroId) {
      const delay = 100;
      timerRef.current = window.setTimeout(() => {
        sfx.rageCutIn();
        const actor = frame.snapshot.find((u) => u.uid === actionEv.actorUid);
        setCutIn({
          id: frameIdx,
          heroId: actionEv.heroId!,
          skillName: frame.skillName,
          tier: actionEv.tier ?? 'SSS',
          isOverflow: actionEv.isOverflow,
          overflowBonusPct: actionEv.overflowBonusPct,
          trueForm: actor ? actor.awakening >= 3 : false,
        });
      }, delay);
      // Advance index when cut-in resolves next cycle
      const advTimer = window.setTimeout(() => {
        setFrameIdx((idx) => idx + 1);
      }, (actionEv.tier === 'SP' ? 1750 : actionEv.tier === 'UR' ? 1450 : 1050) / (speed * 0.85) + 220);
      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        clearTimeout(advTimer);
      };
    }

    spawnFloatsForFrame(frame);
    if (frame.skillType === 'formation') sfx.ringCast();
    else if (frame.events.some((e) => e.isCrit)) sfx.crit();
    else if (frame.events.some((e) => e.type === 'damage')) sfx.slash();

    const stepMs = (frame.skillType === 'formation' ? 950 : 620) / speed;
    timerRef.current = window.setTimeout(() => {
      setFrameIdx((idx) => idx + 1);
    }, stepMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [result, frameIdx, playing, finished, cutIn, speed, spawnFloatsForFrame]);

  if (!result) {
    return (
      <div className="ink-panel p-4 flex flex-col items-center justify-center gap-4" style={{ minHeight: 400 }}>
        <GoetiaSigil heroId={1} size={130} spin color="#E62020" />
        <h2 className="font-display text-2xl font-black uppercase">6v6 Sakuga Arena Ready</h2>
        <p className="text-sm text-center" style={{ maxWidth: 460 }}>
          Launch a Campaign stage from <strong>Modes</strong>, or run the instant <strong>Vertical-Slice Exhibition</strong> featuring{' '}
          <strong>#1 Baal SP</strong>, <strong>#37 Phenex UR</strong>, <strong>#34 Furfur SSS+</strong>, and <strong>#70 Seere SSS</strong>.
        </p>
        <button className="ink-btn ink-btn-crimson" onClick={onStartDemo}>
          <Swords size={16} /> Start Vertical-Slice Battle
        </button>
      </div>
    );
  }

  const currentFrame = result.frames[Math.min(frameIdx, result.frames.length - 1)];
  const units = currentFrame?.snapshot ?? [...result.finalAllies, ...result.finalEnemies];
  const allies = units.filter((u) => u.side === 'ally');
  const enemies = units.filter((u) => u.side === 'enemy');
  const turnNow = currentFrame?.turn ?? 1;
  const allyRing = currentFrame?.allyRingEnergy ?? 0;
  const enemyRing = currentFrame?.enemyRingEnergy ?? 0;
  const cleanMode = Boolean(cutIn);

  const renderUnit = (u: BattleUnit | undefined, fallbackLabel: string) => {
    if (!u) {
      return (
        <div
          className="unit-card items-center justify-center"
          style={{ opacity: 0.35, borderStyle: 'dashed' }}
        >
          <span className="font-mono-tech text-xs">{fallbackLabel}</span>
        </div>
      );
    }
    const def = getHeroDef(u.heroId);
    const tier = TIER_MULTIPLIERS[u.tier];
    const elem = ELEMENT_COLORS[u.element];
    const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
    const shdPct = Math.max(0, Math.min(100, (u.shield / u.maxHp) * 100));
    const ragePct = Math.max(0, Math.min(100, (u.rage / 100) * 100));
    const isOverflow = u.rage > 100;
    const isActor = currentFrame?.actorUid === u.uid && !finished;
    const isHit = Boolean(hitSet[u.uid]);
    const unitFloats = floats.filter((f) => f.unitUid === u.uid);

    return (
      <div
        key={u.uid}
        className={`unit-card ${isActor ? 'active-actor' : ''} ${!u.alive ? 'dead' : ''} ${
          isActor ? (u.side === 'ally' ? 'lunge-ally' : 'lunge-enemy') : ''
        } ${isHit ? 'unit-hit' : ''}`}
      >
        {/* Tier & Element Header */}
        <div className="w-full flex items-center justify-between gap-1 mb-1">
          <span className="badge" style={{ background: tier.color, color: '#fff', borderColor: '#0E0E11' }}>
            {u.tier}
          </span>
          <span className="font-bold text-xs truncate" style={{ maxWidth: 82 }}>
            {u.name}
          </span>
          <span className="badge" style={{ background: elem.soft, color: '#0E0E11' }}>
            {elem.symbol}
          </span>
        </div>

        {/* Portrait */}
        <div className="relative flex items-center justify-center">
          <HeroInkPortrait
            heroId={u.heroId}
            size={74}
            trueForm={u.awakening >= 3}
            flipped={u.side === 'enemy'}
            outlineScale={outlineScale}
            showSigil={u.tier === 'SP' || u.tier === 'UR'}
          />
          {u.star >= 5 && (
            <span
              className="absolute"
              style={{
                top: -2,
                right: -2,
                fontSize: 9,
                fontWeight: 900,
                background: u.star >= 6 ? '#E62020' : '#FFD000',
                color: u.star >= 6 ? '#fff' : '#0E0E11',
                padding: '0 4px',
                border: '1.5px solid #0E0E11',
              }}
            >
              {u.star}★
            </span>
          )}
        </div>

        {/* HP + Shield Bar */}
        <div className="w-full mt-1 flex flex-col gap-1">
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${hpPct}%`, background: u.side === 'ally' ? '#16A34A' : '#E62020' }} />
            {shdPct > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  height: '100%',
                  width: `${shdPct}%`,
                  background: 'rgba(0,229,255,0.6)',
                  borderRight: '2px solid #0E0E11',
                }}
              />
            )}
          </div>
          {/* Rage Bar (cyan glow on overflow!) */}
          <div className={`bar-track ${isOverflow ? 'overflow-glow' : ''}`} style={{ height: 5 }}>
            <div
              className="bar-fill"
              style={{
                width: `${ragePct}%`,
                background: isOverflow ? '#00E5FF' : '#FFD000',
              }}
            />
          </div>
          <div className="flex justify-between font-mono-tech" style={{ fontSize: 9 }}>
            <span>{u.hp.toLocaleString()}</span>
            <span style={{ color: isOverflow ? '#0284C7' : '#854D0E', fontWeight: 700 }}>
              R:{u.rage}/{u.rageCap}
            </span>
          </div>
        </div>

        {/* Status Pills */}
        {u.statuses.length > 0 && (
          <div className="w-full flex flex-wrap gap-1 mt-1">
            {u.statuses.slice(0, 4).map((s, i) => (
              <span
                key={`${s.id}_${i}`}
                style={{
                  fontSize: 8,
                  fontWeight: 700,
                  padding: '0 3px',
                  border: '1px solid #0E0E11',
                  background: s.isBuff ? '#DCFCE7' : s.isCC ? '#FEE2E2' : '#FEF3C7',
                  color: '#0E0E11',
                }}
              >
                {s.label}
                {s.stacks > 1 ? `×${s.stacks}` : ''}
              </span>
            ))}
          </div>
        )}

        {/* Floating Damage / Heal Pop-ups */}
        {unitFloats.map((fl) => (
          <div
            key={fl.id}
            className="float-dmg pointer-events-none font-display font-black"
            style={{
              position: 'absolute',
              top: '28%',
              left: '50%',
              color: fl.color,
              fontSize: fl.isBig ? 20 : 14,
              textShadow: '2px 2px 0 #0E0E11, -1px -1px 0 #0E0E11, 1px -1px 0 #0E0E11, -1px 1px 0 #0E0E11',
              zIndex: 30,
              whiteSpace: 'nowrap',
            }}
          >
            {fl.text}
          </div>
        ))}
        {/* Hidden unused def warning guard */}
        <span className="hidden">{def.id}</span>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Rage Skill 4-Phase Animation Pipeline Overlay */}
      <RageCutInOverlay
        cutIn={cutIn}
        eyeCareMode={settings.eyeCareMode}
        speedMult={speed}
        onComplete={handleCutInDone}
      />

      {/* Battle Top Controls (Hidden during Clean Sakuga Mode!) */}
      <div
        className="ink-panel px-4 py-2 flex items-center justify-between flex-wrap gap-2"
        style={{ opacity: cleanMode ? 0.08 : 1, transition: 'opacity 150ms ease' }}
      >
        <div className="flex items-center gap-3">
          <span className="badge" style={{ background: '#0E0E11', color: '#FFD000', padding: '3px 8px' }}>
            TURN {turnNow}/{HARD_CAPS.maxTurns}
          </span>
          <div>
            <div className="font-display font-black text-base leading-none">
              {meta?.title ?? '6v6 Tactical Clash'}
            </div>
            <div className="text-xs font-mono-tech" style={{ color: '#555' }}>
              {currentFrame?.skillName ? `NOW: ${currentFrame.skillName}` : meta?.subtitle ?? ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            className={`ink-btn ${playing ? '' : 'ink-btn-gold'}`}
            onClick={() => setPlaying((p) => !p)}
            disabled={finished}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? 'Pause' : 'Play'}
          </button>
          <button
            className={`ink-btn ${speed === 2 ? 'ink-btn-cyan' : ''}`}
            onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
          >
            <FastForward size={14} /> {speed}x
          </button>
          <button
            className="ink-btn ink-btn-dark"
            onClick={() => {
              setCutIn(null);
              setFrameIdx(result.frames.length);
              setFinished(true);
              setPlaying(false);
            }}
            disabled={finished}
          >
            <SkipForward size={14} /> Skip
          </button>
          <button className="ink-btn" onClick={onExit}>
            Exit
          </button>
        </div>
      </div>

      {/* Main 6v6 Arena */}
      <div className={`battle-stage ${settings.lineBoil ? 'line-boil-active' : ''}`}>
        {/* Ally Side: Back Row (Left) | Front Row (Right) */}
        <div className="battle-side-grid">
          <div className="battle-col">
            <div className="font-mono-tech text-xs text-center font-bold" style={{ color: '#16A34A' }}>
              BACK ROW
            </div>
            {renderUnit(allies.find((u) => u.slotIndex === 3), 'SLOT 4')}
            {renderUnit(allies.find((u) => u.slotIndex === 4), 'SLOT 5')}
            {renderUnit(allies.find((u) => u.slotIndex === 5), 'SLOT 6')}
          </div>
          <div className="battle-col">
            <div className="font-mono-tech text-xs text-center font-bold" style={{ color: '#16A34A' }}>
              FRONT ROW
            </div>
            {renderUnit(allies.find((u) => u.slotIndex === 0), 'SLOT 1')}
            {renderUnit(allies.find((u) => u.slotIndex === 1), 'SLOT 2')}
            {renderUnit(allies.find((u) => u.slotIndex === 2), 'SLOT 3')}
          </div>
        </div>

        {/* Center Slot 7: Solomon's Ring Formation */}
        <div className="flex flex-col items-center justify-center gap-2">
          <div
            className="flex flex-col items-center justify-center p-2 border-2 border-black"
            style={{ background: '#0E0E11', color: '#FFD000', width: 70 }}
          >
            <GoetiaSigil heroId={9} size={46} color={allyRing >= 80 ? '#00E5FF' : '#FFD000'} spin />
            <span className="font-mono-tech text-xs font-bold mt-1">{allyRing}%</span>
            <span style={{ fontSize: 8, textAlign: 'center', color: '#E6E0D4' }}>
              {form.name.replace('Ars ', '')}
            </span>
          </div>
          <div className="font-display font-black text-xl" style={{ color: '#E62020' }}>
            VS
          </div>
          <div
            className="flex flex-col items-center p-1 border-2 border-black font-mono-tech"
            style={{ background: '#F2EFE9', fontSize: 9, width: 64 }}
          >
            <Shield size={12} />
            <span>ENM {enemyRing}%</span>
          </div>
        </div>

        {/* Enemy Side: Front Row (Left) | Back Row (Right) */}
        <div className="battle-side-grid">
          <div className="battle-col">
            <div className="font-mono-tech text-xs text-center font-bold" style={{ color: '#E62020' }}>
              FRONT ROW
            </div>
            {renderUnit(enemies.find((u) => u.slotIndex === 0), 'ENM 1')}
            {renderUnit(enemies.find((u) => u.slotIndex === 1), 'ENM 2')}
            {renderUnit(enemies.find((u) => u.slotIndex === 2), 'ENM 3')}
          </div>
          <div className="battle-col">
            <div className="font-mono-tech text-xs text-center font-bold" style={{ color: '#E62020' }}>
              BACK ROW
            </div>
            {renderUnit(enemies.find((u) => u.slotIndex === 3), 'ENM 4')}
            {renderUnit(enemies.find((u) => u.slotIndex === 4), 'ENM 5')}
            {renderUnit(enemies.find((u) => u.slotIndex === 5), 'ENM 6')}
          </div>
        </div>
      </div>

      {/* Live Combat Feed */}
      <div className="ink-panel p-3" style={{ opacity: cleanMode ? 0.1 : 1 }}>
        <div className="flex items-center justify-between mb-1">
          <span className="font-bold text-xs uppercase flex items-center gap-1">
            <Zap size={13} color="#E62020" /> Live Combat Chronicle (Frame {Math.min(frameIdx + 1, result.frames.length)}/{result.frames.length})
          </span>
          <span className="font-mono-tech text-xs">
            ALLY DMG: <strong>{result.totalAllyDamage.toLocaleString()}</strong> · ENEMY DMG: <strong>{result.totalEnemyDamage.toLocaleString()}</strong>
          </span>
        </div>
        <div className="flex flex-col gap-1 overflow-y-auto font-mono-tech text-xs" style={{ maxHeight: 112 }}>
          {(currentFrame?.events ?? []).slice(0, 6).map((ev, i) => (
            <div
              key={i}
              style={{
                color: ev.isTrueDmg ? '#0369A1' : ev.isCrit ? '#B45309' : ev.type === 'death' ? '#E62020' : ev.type === 'revive' ? '#15803D' : '#26252C',
                fontWeight: ev.skillType === 'rage' || ev.type === 'formation_cast' || ev.type === 'revive' ? 700 : 400,
              }}
            >
              [T{ev.turn}] {ev.text}
            </div>
          ))}
        </div>
      </div>

      {/* Victory / Defeat Result Modal */}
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
                {result.winner === 'ally' ? 'VICTORY' : 'DEFEAT'}
              </h2>
              <p className="font-mono-tech text-xs">
                Cleared in <strong>{result.turns}</strong> turns · Total Ally Damage:{' '}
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
                  <RotateCcw size={14} /> Replay
                </button>
                <button className="ink-btn ink-btn-crimson" onClick={onExit}>
                  Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
