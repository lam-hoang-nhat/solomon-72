import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpCircle, Eye, FlipHorizontal, Image as ImageIcon, Search, Shield, Sparkles, Star, Swords } from 'lucide-react';
import { getAccessory } from '../data/accessories';
import {
  ACCESSORY_QUALITIES,
  ELEMENT_COLORS,
  STAR_UPGRADE_COSTS,
  TIER_MULTIPLIERS,
} from '../data/constants';
import { getEquipmentSet, getMythicSub } from '../data/equipment';
import { ALL_HEROES, getHeroDef } from '../data/heroes';
import { getHeroVisual } from '../data/heroVisualCatalog';
import { ELEMENT_VI, EQUIP_QUALITY_VI, EQUIP_SLOT_VI, ROLE_VI, TIER_VI } from '../data/i18nVi';
import { computeHeroStats, getEquippedItemsForHero } from '../engine/stats';
import { sfx } from '../sakuga/audio';
import { BattleRigModel, type RigAction } from '../sakuga/BattleRigModel';
import { GoetiaSigil, HeroInkPortrait } from '../sakuga/HeroArt';
import { RageCutInOverlay, type ActiveRageCutIn } from '../sakuga/RageCutInOverlay';
import { useRenderMetrics } from '../sakuga/RenderManager';
import { SakugaUltimateVfx } from '../sakuga/SakugaUltimateVfx';
import type {
  ElementType,
  EquipSlot,
  GameSaveState,
  RoleType,
  TierType,
} from '../types/game';

interface Props {
  state: GameSaveState;
  onSummon: (heroId: number) => void;
  onLevelUp: (heroId: number, amount: number) => void;
  onStarUp: (heroId: number) => void;
  onEquipGear: (heroId: number, slot: EquipSlot, uid: string | undefined) => void;
  onToggleAccessory: (heroId: number, accId: number) => void;
}

type PreviewViewMode = 'portrait' | 'rig';
type StudioBtnKey = 'idle' | 'run_attack' | 'rage_sakuga' | 'hit_dodge' | 'stealth' | 'revive';

export const GrimoireView: React.FC<Props> = ({
  state,
  onSummon,
  onLevelUp,
  onStarUp,
  onEquipGear,
  onToggleAccessory,
}) => {
  const { outlineScale } = useRenderMetrics();
  const [selectedId, setSelectedId] = useState<number>(1);
  const [tierFilter, setTierFilter] = useState<'ALL' | TierType>('ALL');
  const [elemFilter, setElemFilter] = useState<'ALL' | ElementType>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | RoleType>('ALL');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [search, setSearch] = useState('');

  // Dual Display System: [Tranh Minh Họa] <-> [Model Chiến Đấu]
  const [previewMode, setPreviewMode] = useState<PreviewViewMode>('rig');
  const [previewTrueForm, setPreviewTrueForm] = useState(false);
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [activeBtn, setActiveBtn] = useState<StudioBtnKey>('idle');
  const [rigAction, setRigAction] = useState<RigAction>('idle');
  const [rigActionKey, setRigActionKey] = useState<number>(1);
  const [lungeOffset, setLungeOffset] = useState<number>(0);
  const [previewCutIn, setPreviewCutIn] = useState<ActiveRageCutIn | null>(null);
  const [ultPhase, setUltPhase] = useState<null | 'impact' | 'resolve'>(null);
  const [previewProjectile, setPreviewProjectile] = useState<number | null>(null);
  const reactionToggleRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const clearStudioTimers = useCallback(() => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  }, []);

  useEffect(() => clearStudioTimers, [clearStudioTimers]);

  const filtered = useMemo(() => {
    return ALL_HEROES.filter((h) => {
      if (tierFilter !== 'ALL' && h.tier !== tierFilter) return false;
      if (elemFilter !== 'ALL' && h.element !== elemFilter) return false;
      if (roleFilter !== 'ALL' && h.role !== roleFilter) return false;
      if (ownedOnly && !state.ownedHeroes[h.id]) return false;
      if (
        search &&
        !h.name.toLowerCase().includes(search.toLowerCase()) &&
        !String(h.id).includes(search)
      ) {
        return false;
      }
      return true;
    });
  }, [tierFilter, elemFilter, roleFilter, ownedOnly, search, state.ownedHeroes]);

  const def = getHeroDef(selectedId);
  const visual = getHeroVisual(selectedId);
  const owned = state.ownedHeroes[selectedId];
  const equipped = owned ? getEquippedItemsForHero(owned, state.equipmentInventory) : [];
  const { stats, synergies } = computeHeroStats(
    def,
    owned?.level ?? 1,
    owned?.star ?? 0,
    owned?.awakening ?? 0,
    equipped,
    owned?.accessories ?? [],
    state.formationLevel,
  );
  const tier = TIER_MULTIPLIERS[def.tier];
  const elem = ELEMENT_COLORS[def.element];
  const maxAccSlots = owned ? (owned.star >= 5 ? 3 : owned.star >= 2 ? 2 : 1) : 1;
  const nextStarCost = owned && owned.star < 10 ? STAR_UPGRADE_COSTS[owned.star] : null;
  const maxLevel = owned && owned.awakening >= 3 ? 120 : 100;

  const ownedAccIds = Object.entries(state.accessoryInventory)
    .filter(([, count]) => count > 0)
    .map(([id]) => Number(id));

  const playStudioClip = useCallback(
    (kind: StudioBtnKey) => {
      clearStudioTimers();
      setUltPhase(null);
      setLungeOffset(0);
      setPreviewMode('rig');
      setActiveBtn(kind);

      if (kind === 'idle') {
        sfx.click();
        setRigAction('idle');
        setRigActionKey((k) => k + 1);
        return;
      }

      if (kind === 'run_attack') {
        if (visual.isMelee) {
          sfx.stepRun();
          setRigAction('run_approach');
          setRigActionKey((k) => k + 1);
          setLungeOffset(previewFlipped ? -58 : 58);

          const tSlash = window.setTimeout(() => {
            sfx.slash();
            setRigAction('normal_attack');
            setRigActionKey((k) => k + 1);
          }, 300);

          const tBack = window.setTimeout(() => {
            setLungeOffset(0);
            setRigAction('idle');
            setActiveBtn('idle');
          }, 1020);
          timersRef.current.push(tSlash, tBack);
        } else {
          sfx.stepRun();
          setRigAction('normal_attack');
          setRigActionKey((k) => k + 1);
        }
        return;
      }

      if (kind === 'rage_sakuga') {
        sfx.rageCutIn();
        setPreviewCutIn({
          id: Date.now(),
          heroId: def.id,
          skillName: def.rage.name,
          tier: def.tier,
          trueForm: previewTrueForm,
        });
        return;
      }

      if (kind === 'hit_dodge') {
        const mode = reactionToggleRef.current++ % 2;
        if (mode === 0) {
          sfx.hit();
          setRigAction('hit');
          setRigActionKey((k) => k + 1);
          const tDodge = window.setTimeout(() => {
            sfx.dodge();
            setRigAction('dodge');
            setRigActionKey((k) => k + 1);
          }, 470);
          const tEnd = window.setTimeout(() => {
            setRigAction('idle');
            setActiveBtn('idle');
          }, 980);
          timersRef.current.push(tDodge, tEnd);
        } else {
          sfx.ko();
          setRigAction('ko');
          setRigActionKey((k) => k + 1);
          const tRev = window.setTimeout(() => {
            sfx.revive();
            setRigAction('revive');
            setRigActionKey((k) => k + 1);
          }, 920);
          const tEnd = window.setTimeout(() => {
            setRigAction('idle');
            setActiveBtn('idle');
          }, 1820);
          timersRef.current.push(tRev, tEnd);
        }
        return;
      }

      if (kind === 'stealth') {
        sfx.stealth();
        setRigAction('stealth');
        setRigActionKey((k) => k + 1);
        return;
      }

      if (kind === 'revive') {
        sfx.revive();
        setRigAction('revive');
        setRigActionKey((k) => k + 1);
      }
    },
    [clearStudioTimers, def.id, def.rage.name, def.tier, previewFlipped, previewTrueForm, visual.isMelee],
  );

  // Phases 2 -> 3 -> 4 right inside Grimoire Studio after 0.35s Cut-in!
  const handlePreviewCutInComplete = useCallback(() => {
    setPreviewCutIn(null);
    setRigAction('rage_ultimate');
    setRigActionKey((k) => k + 1);

    const tImpact = window.setTimeout(() => {
      sfx.impactFrame();
      setUltPhase('impact');
    }, 400);

    const tResolve = window.setTimeout(() => {
      setUltPhase('resolve');
    }, 520);

    const tDone = window.setTimeout(() => {
      setUltPhase(null);
      setRigAction('idle');
      setActiveBtn('idle');
    }, 1280);

    timersRef.current.push(tImpact, tResolve, tDone);
  }, []);

  return (
    <div className="grid-2" style={{ gridTemplateColumns: 'minmax(280px, 1fr) minmax(340px, 1.45fr)' }}>
      <RageCutInOverlay
        cutIn={previewCutIn}
        eyeCareMode={state.settings.eyeCareMode}
        speedMult={1}
        durationMs={350}
        onComplete={handlePreviewCutInComplete}
      />

      {/* Left: 72-Demon Roster List */}
      <div className="ink-panel p-3 flex flex-col gap-2" style={{ maxHeight: 'calc(100dvh - 115px)' }}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="font-display font-black text-base">72 Ma Thần ({filtered.length})</span>
          <label className="text-xs font-bold flex items-center gap-1" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={ownedOnly} onChange={(e) => setOwnedOnly(e.target.checked)} />
            Đã sở hữu
          </label>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          <div className="flex items-center flex-1 gap-1 px-2 py-1 border-2 border-black" style={{ background: '#fff', minWidth: 110 }}>
            <Search size={13} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm số # hoặc tên..."
              style={{ border: 'none', outline: 'none', width: '100%', fontFamily: 'inherit', fontSize: 12 }}
            />
          </div>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as 'ALL' | TierType)}
            className="ink-btn"
            style={{ padding: '4px 5px', fontSize: 11 }}
          >
            <option value="ALL">Bậc</option>
            <option value="SP">SP (8)</option>
            <option value="UR">UR (16)</option>
            <option value="SSS+">SSS+ (24)</option>
            <option value="SSS">SSS (24)</option>
          </select>
          <select
            value={elemFilter}
            onChange={(e) => setElemFilter(e.target.value as 'ALL' | ElementType)}
            className="ink-btn"
            style={{ padding: '4px 5px', fontSize: 11 }}
          >
            <option value="ALL">Hệ</option>
            {(['Fire', 'Wind', 'Lightning', 'Water', 'Light', 'Dark'] as ElementType[]).map((el) => (
              <option key={el} value={el}>
                {ELEMENT_VI[el]}
              </option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'ALL' | RoleType)}
            className="ink-btn"
            style={{ padding: '4px 5px', fontSize: 11 }}
          >
            <option value="ALL">Vai trò</option>
            {(['Tanker', 'DPS', 'Control', 'Support', 'Bruiser'] as RoleType[]).map((rl) => (
              <option key={rl} value={rl}>
                {ROLE_VI[rl]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 overflow-y-auto flex-1">
          {filtered.map((h) => {
            const oh = state.ownedHeroes[h.id];
            const ht = TIER_MULTIPLIERS[h.tier];
            const he = ELEMENT_COLORS[h.element];
            const isSel = h.id === selectedId;
            return (
              <button
                key={h.id}
                onClick={() => {
                  sfx.click();
                  clearStudioTimers();
                  setUltPhase(null);
                  setLungeOffset(0);
                  setSelectedId(h.id);
                  setPreviewTrueForm(Boolean(oh && (oh.awakening >= 3 || oh.star >= 10)));
                  setRigAction('idle');
                  setActiveBtn('idle');
                  setRigActionKey((k) => k + 1);
                }}
                className="flex items-center justify-between gap-2 p-2 text-left"
                style={{
                  border: '2px solid #0E0E11',
                  background: isSel ? '#FFF7D6' : oh ? '#F2EFE9' : '#E2DDD2',
                  opacity: oh ? 1 : 0.72,
                  cursor: 'pointer',
                  boxShadow: isSel ? '3px 3px 0 #E62020' : 'none',
                }}
              >
                <div className="flex items-center gap-2">
                  <HeroInkPortrait heroId={h.id} size={42} showSigil={false} outlineScale={outlineScale} />
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="badge" style={{ background: ht.color, color: '#fff' }}>
                        {h.tier}
                      </span>
                      <span className="font-bold text-sm">
                        #{h.id} {h.name}
                      </span>
                    </div>
                    <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
                      {he.symbol} {ELEMENT_VI[h.element]} · {ROLE_VI[h.role]}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono-tech text-xs">
                  {oh ? (
                    <>
                      <div className="font-bold">Cấp {oh.level}</div>
                      <div style={{ color: oh.star >= 6 ? '#E62020' : '#B48300', fontWeight: 700 }}>
                        {oh.star}★ · {oh.shards} mảnh
                      </div>
                    </>
                  ) : (
                    <span className="badge" style={{ background: '#0E0E11', color: '#E6E0D4' }}>
                      CHƯA MỞ
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Hero Detail + Dual Mode Studio */}
      <div className="ink-panel p-3 flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: 'calc(100dvh - 115px)' }}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="flex items-center gap-1 flex-wrap mb-1">
              <span className="badge" style={{ background: tier.color, color: '#fff' }}>
                {def.tier} · {TIER_VI[def.tier]}
              </span>
              <span className="badge" style={{ background: elem.soft }}>
                {elem.symbol} {ELEMENT_VI[def.element]}
              </span>
              <span className="badge" style={{ background: '#F2EFE9' }}>
                {ROLE_VI[def.role]}
              </span>
              <span className="badge" style={{ background: '#0E0E11', color: '#FFD000' }}>
                {visual.weapon.toUpperCase()} · {visual.mount !== 'none' ? `THÚ: ${visual.mount.toUpperCase()}` : visual.backAccessory.toUpperCase()}
              </span>
            </div>
            <h2 className="font-display text-2xl font-black leading-none">
              #{def.id} {def.name}
            </h2>
            <div className="text-xs italic" style={{ color: '#555' }}>
              {def.title}
            </div>
            {owned && (
              <div className="flex items-center gap-2 mt-1 text-xs font-mono-tech font-bold">
                <span>
                  Cấp {owned.level}/{maxLevel}
                </span>
                <span style={{ color: owned.star >= 6 ? '#E62020' : '#B48300' }}>{owned.star}★</span>
                <span style={{ color: '#0284C7' }}>Thức Tỉnh Bậc {owned.awakening}</span>
                <span style={{ color: '#16A34A' }}>LC {stats.cp.toLocaleString()}</span>
              </div>
            )}
          </div>

          <button
            className="ink-btn"
            style={{ padding: '5px 10px', fontSize: 11 }}
            onClick={() => {
              sfx.click();
              setPreviewFlipped((f) => !f);
            }}
          >
            <FlipHorizontal size={13} /> Lật Hướng
          </button>
        </div>

        {/* Dual-Mode Preview Showcase: [Tranh Minh Họa] <-> [Model Chiến Đấu] */}
        <div className="grimoire-preview-box">
          <div className="grimoire-mode-tabs">
            <button
              type="button"
              className={`grimoire-mode-tab ${previewMode === 'portrait' ? 'active' : ''}`}
              aria-pressed={previewMode === 'portrait'}
              onClick={() => {
                sfx.click();
                setPreviewMode('portrait');
              }}
            >
              <ImageIcon size={14} /> Tranh Minh Họa
            </button>
            <button
              type="button"
              className={`grimoire-mode-tab ${previewMode === 'rig' ? 'active' : ''}`}
              aria-pressed={previewMode === 'rig'}
              onClick={() => {
                sfx.click();
                setPreviewMode('rig');
              }}
            >
              <Swords size={14} /> Model Chiến Đấu
            </button>
          </div>

          <div
            className={`grimoire-stage-canvas ${state.settings.lineBoil ? 'line-boil-active' : ''}`}
            style={{
              filter:
                ultPhase === 'impact'
                  ? state.settings.eyeCareMode
                    ? 'grayscale(70%) contrast(140%)'
                    : 'grayscale(100%) contrast(320%)'
                  : undefined,
            }}
          >
            <svg
              viewBox="0 0 600 248"
              preserveAspectRatio="none"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
              aria-hidden="true"
            >
              <line x1="0" y1="186" x2="600" y2="186" stroke="#0E0E11" strokeOpacity="0.18" strokeWidth="2" />
              <line x1="120" y1="186" x2="40" y2="248" stroke="#0E0E11" strokeOpacity="0.12" strokeWidth="1.5" />
              <line x1="300" y1="186" x2="300" y2="248" stroke="#0E0E11" strokeOpacity="0.12" strokeWidth="1.5" />
              <line x1="480" y1="186" x2="560" y2="248" stroke="#0E0E11" strokeOpacity="0.12" strokeWidth="1.5" />
            </svg>

            {previewMode === 'portrait' ? (
              <div className="relative flex items-center justify-center" style={{ height: '100%', paddingTop: 10 }}>
                <div className="absolute opacity-35">
                  <GoetiaSigil heroId={def.id} size={206} color={tier.color} spin />
                </div>
                <HeroInkPortrait
                  heroId={def.id}
                  size={204}
                  trueForm={previewTrueForm}
                  flipped={previewFlipped}
                  outlineScale={outlineScale}
                  showSigil={false}
                />
              </div>
            ) : (
              <div
                className="relative flex items-end justify-center"
                style={{
                  width: '100%',
                  height: '100%',
                  transform: `translateX(${lungeOffset}px)`,
                  transition: 'transform 260ms ease-out',
                }}
              >
                <BattleRigModel
                  heroId={def.id}
                  action={rigAction}
                  actionKey={rigActionKey}
                  trueForm={previewTrueForm}
                  enemy={previewFlipped}
                  size={194}
                  outlineScale={outlineScale}
                  showGroundAura={true}
                  eyeCareMode={state.settings.eyeCareMode}
                  onActionComplete={() => {
                    if (rigAction === 'normal_attack' || rigAction === 'revive') {
                      setRigAction('idle');
                      setActiveBtn('idle');
                    }
                  }}
                  onProjectileRelease={() => {
                    sfx.rangedShot();
                    const pid = Date.now();
                    setPreviewProjectile(pid);
                    window.setTimeout(() => {
                      setPreviewProjectile((cur) => (cur === pid ? null : cur));
                    }, 320);
                  }}
                />

                {previewProjectile && (
                  <div
                    key={previewProjectile}
                    className="arena-projectile"
                    style={
                      {
                        '--from-x': '52%',
                        '--from-y': '48%',
                        '--to-x': previewFlipped ? '8%' : '92%',
                        '--to-y': '50%',
                        '--proj-angle': previewFlipped ? '180deg' : '0deg',
                        '--proj-dur': '300ms',
                      } as React.CSSProperties
                    }
                  >
                    <svg viewBox="0 0 80 30" width="100%" height="100%">
                      <path
                        d="M6,15 Q28,4 58,10 L76,15 L58,20 Q28,26 6,15 Z"
                        fill={visual.accent}
                        stroke="#0E0E11"
                        strokeWidth="2.4"
                      />
                    </svg>
                  </div>
                )}
              </div>
            )}

            {ultPhase && (
              <SakugaUltimateVfx
                heroId={def.id}
                phase={ultPhase}
                enemy={previewFlipped}
                eyeCareMode={state.settings.eyeCareMode}
              />
            )}
          </div>

          {/* Synchronized Visual + Audio Action Test Bar */}
          <div className="grimoire-action-bar">
            <button
              type="button"
              className={`grimoire-act-btn ${previewMode === 'rig' && activeBtn === 'idle' ? 'active' : ''}`}
              onClick={() => playStudioClip('idle')}
            >
              Đứng Yên
            </button>
            <button
              type="button"
              className={`grimoire-act-btn ${previewMode === 'rig' && activeBtn === 'run_attack' ? 'active' : ''}`}
              onClick={() => playStudioClip('run_attack')}
            >
              Chạy & Đánh Thường
            </button>
            <button
              type="button"
              className={`grimoire-act-btn ${previewMode === 'rig' && activeBtn === 'rage_sakuga' ? 'active' : ''}`}
              onClick={() => playStudioClip('rage_sakuga')}
            >
              Chiêu Nộ Sakuga
            </button>
            <button
              type="button"
              className={`grimoire-act-btn ${previewMode === 'rig' && activeBtn === 'hit_dodge' ? 'active' : ''}`}
              onClick={() => playStudioClip('hit_dodge')}
            >
              Trúng Đòn / Né
            </button>
            <button
              type="button"
              className={`grimoire-act-btn ${previewTrueForm ? 'active' : ''}`}
              onClick={() => {
                sfx.ringCast();
                setPreviewTrueForm((v) => !v);
              }}
            >
              <Eye size={11} style={{ display: 'inline', verticalAlign: 'middle' }} /> Chân Hình 10★
            </button>
          </div>
        </div>

        {/* Progression Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {!owned ? (
            <button className="ink-btn ink-btn-gold" onClick={() => onSummon(def.id)}>
              <Sparkles size={14} /> Triệu Hồi ({state.currencies.bloodSeals >= 1500 ? 'Đổi Huyết Ấn' : 'Thiếu Huyết Ấn'})
            </button>
          ) : (
            <>
              <button
                className="ink-btn ink-btn-cyan"
                disabled={owned.level >= maxLevel}
                onClick={() => onLevelUp(def.id, 1)}
              >
                <ArrowUpCircle size={14} /> +1 Cấp
              </button>
              <button
                className="ink-btn ink-btn-cyan"
                disabled={owned.level >= maxLevel}
                onClick={() => onLevelUp(def.id, 5)}
              >
                <ArrowUpCircle size={14} /> +5 Cấp
              </button>
              {nextStarCost && (
                <button className="ink-btn ink-btn-gold" onClick={() => onStarUp(def.id)}>
                  <Star size={14} /> Nâng Sao → {nextStarCost.star}★ ({nextStarCost.shards} mảnh · {nextStarCost.bloodSeals} Ấn)
                </button>
              )}
            </>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid-4">
          {[
            ['SINH LỰC (HP)', stats.hp.toLocaleString()],
            ['CÔNG (ATK)', stats.atk.toLocaleString()],
            ['THỦ (DEF)', stats.def.toLocaleString()],
            ['TỐC ĐỘ (SPD)', stats.spd],
            ['BẠO KÍCH', `${Math.round(stats.critRate * 100)}%`],
            ['NÉ TRÁNH', `${Math.round(stats.dodge * 100)}%`],
            ['CHÍNH XÁC HIỆU ỨNG', `${Math.round(stats.effectHit * 100)}%`],
            ['GIỚI HẠN NỘ', stats.rageCap],
          ].map(([k, v]) => (
            <div key={String(k)} className="p-2 border-2 border-black" style={{ background: '#F8F6F1' }}>
              <div className="font-mono-tech" style={{ fontSize: 9.5, color: '#555' }}>
                {k}
              </div>
              <div className="font-bold text-sm">{v}</div>
            </div>
          ))}
        </div>

        {/* Skills */}
        <div className="flex flex-col gap-2">
          <div className="p-2 border-2 border-black" style={{ background: '#F2EFE9' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#0284C7' }}>
              [ĐÁNH THƯỜNG +50 NỘ] {def.normal.name}
            </div>
            <div className="text-xs">{def.normal.description}</div>
          </div>
          <div className="p-2 border-2 border-black" style={{ background: '#FCE6E6' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#E62020' }}>
              [TUYỆT KỸ NỘ 100+] {def.rage.name}
            </div>
            <div className="text-xs">{def.rage.description}</div>
          </div>
          <div className="p-2 border-2 border-black" style={{ background: '#FFF7D6' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#B48300' }}>
              [NỘI TẠI MA THẦN]
            </div>
            <div className="text-xs">{def.passiveDesc}</div>
          </div>
          <div className="p-2 border-2 border-black" style={{ background: '#E0F2FE' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#0369A1' }}>
              [THỨC TỈNH BẬC 2 · 8★ QUÂN ĐOÀN] {def.domainName ? `Lãnh Địa: ${def.domainName}` : 'Hào Quang Quân Đoàn'}
            </div>
            <div className="text-xs">{def.legionPassiveDesc}</div>
          </div>
        </div>

        {/* Equipment & Accessories */}
        {owned && (
          <div className="flex flex-col gap-2">
            <div className="font-bold text-xs uppercase flex items-center gap-1">
              <Shield size={13} /> Ô Trang Bị (4/4) & Hào Quang Bộ
            </div>
            <div className="flex flex-wrap gap-1">
              {synergies.active2PcSets.map((id) => (
                <span key={id} className="badge" style={{ background: '#DCFCE7' }}>
                  2 món {getEquipmentSet(id).name}
                </span>
              ))}
              {synergies.has4PcSetId && (
                <span className="badge" style={{ background: '#FFD000' }}>
                  4 món {getEquipmentSet(synergies.has4PcSetId).name}
                </span>
              )}
              {synergies.has10StarSetId && (
                <span className="badge" style={{ background: '#E62020', color: '#fff' }}>
                  HÀO QUANG 10★!
                </span>
              )}
              {synergies.mythicSyncAuraId && (
                <span className="badge" style={{ background: '#0E0E11', color: '#00E5FF' }}>
                  THẦN THỨC: {getMythicSub(synergies.mythicSyncAuraId)?.name}
                </span>
              )}
            </div>

            <div className="grid-2">
              {(['weapon', 'armor', 'helm', 'boots'] as EquipSlot[]).map((slot) => {
                const eqUid = owned.equipment[slot];
                const pool = state.equipmentInventory.filter((e) => e.slot === slot);
                return (
                  <div key={slot} className="flex flex-col gap-1">
                    <span className="font-mono-tech text-xs uppercase font-bold">{EQUIP_SLOT_VI[slot]}</span>
                    <select
                      className="ink-btn"
                      style={{ justifyContent: 'flex-start', fontSize: 11, padding: '5px 7px' }}
                      value={eqUid ?? ''}
                      onChange={(e) => onEquipGear(def.id, slot, e.target.value || undefined)}
                    >
                      <option value="">— Chưa mặc —</option>
                      {pool.map((eq) => (
                        <option key={eq.uid} value={eq.uid}>
                          [Q{eq.quality} {EQUIP_QUALITY_VI[eq.quality]}] {getEquipmentSet(eq.setId).name} +{eq.star}★
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>

            <div className="font-bold text-xs uppercase mt-1">
              Phụ Kiện Cổ ({owned.accessories.length}/{maxAccSlots} ô mở khóa)
            </div>
            <div className="flex flex-wrap gap-1">
              {ownedAccIds.map((accId) => {
                const a = getAccessory(accId);
                const equippedHere = owned.accessories.includes(accId);
                const q = ACCESSORY_QUALITIES[a.quality];
                return (
                  <button
                    key={accId}
                    onClick={() => onToggleAccessory(def.id, accId)}
                    className="badge"
                    style={{
                      background: equippedHere ? '#FFD000' : q.bg,
                      color: '#0E0E11',
                      borderColor: equippedHere ? '#E62020' : '#0E0E11',
                      cursor: 'pointer',
                      padding: '3px 6px',
                    }}
                    title={a.effectDesc}
                  >
                    {equippedHere ? '✓ ' : ''}#{a.id} {a.name} (Q{a.quality})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
