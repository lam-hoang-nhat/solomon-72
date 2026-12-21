import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Eye, Search, Shield, Sparkles, Star } from 'lucide-react';
import { getAccessory } from '../data/accessories';
import {
  ACCESSORY_QUALITIES,
  ELEMENT_COLORS,
  EQUIP_QUALITIES,
  STAR_UPGRADE_COSTS,
  TIER_MULTIPLIERS,
} from '../data/constants';
import { getEquipmentSet, getMythicSub } from '../data/equipment';
import { ALL_HEROES, getHeroDef } from '../data/heroes';
import { computeHeroStats, getEquippedItemsForHero } from '../engine/stats';
import { GoetiaSigil, HeroInkPortrait } from '../sakuga/HeroArt';
import { useRenderMetrics } from '../sakuga/RenderManager';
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
  const [previewTrueForm, setPreviewTrueForm] = useState(false);

  const filtered = useMemo(() => {
    return ALL_HEROES.filter((h) => {
      if (tierFilter !== 'ALL' && h.tier !== tierFilter) return false;
      if (elemFilter !== 'ALL' && h.element !== elemFilter) return false;
      if (roleFilter !== 'ALL' && h.role !== roleFilter) return false;
      if (ownedOnly && !state.ownedHeroes[h.id]) return false;
      if (search && !h.name.toLowerCase().includes(search.toLowerCase()) && !String(h.id).includes(search)) return false;
      return true;
    });
  }, [tierFilter, elemFilter, roleFilter, ownedOnly, search, state.ownedHeroes]);

  const def = getHeroDef(selectedId);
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

  // All owned accessories
  const ownedAccIds = Object.entries(state.accessoryInventory)
    .filter(([, count]) => count > 0)
    .map(([id]) => Number(id));

  return (
    <div className="grid-2" style={{ gridTemplateColumns: 'minmax(290px, 1.05fr) minmax(340px, 1.35fr)' }}>
      {/* Left: Roster List & Filters */}
      <div className="ink-panel p-3 flex flex-col gap-2" style={{ maxHeight: 'calc(100vh - 150px)' }}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="font-display font-black text-base">
            72 Demons ({filtered.length})
          </span>
          <label className="text-xs font-bold flex items-center gap-1" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={ownedOnly} onChange={(e) => setOwnedOnly(e.target.checked)} />
            Owned Only
          </label>
        </div>

        <div className="flex items-center gap-1">
          <div className="flex items-center flex-1 gap-1 px-2 py-1 border-2 border-black" style={{ background: '#fff' }}>
            <Search size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search # or name..."
              style={{ border: 'none', outline: 'none', width: '100%', fontFamily: 'inherit', fontSize: 12 }}
            />
          </div>
          <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value as 'ALL' | TierType)} className="ink-btn" style={{ padding: '4px 6px', fontSize: 11 }}>
            <option value="ALL">Tier</option>
            <option value="SP">SP (8)</option>
            <option value="UR">UR (16)</option>
            <option value="SSS+">SSS+ (24)</option>
            <option value="SSS">SSS (24)</option>
          </select>
          <select value={elemFilter} onChange={(e) => setElemFilter(e.target.value as 'ALL' | ElementType)} className="ink-btn" style={{ padding: '4px 6px', fontSize: 11 }}>
            <option value="ALL">Elem</option>
            {(['Fire', 'Wind', 'Lightning', 'Water', 'Light', 'Dark'] as ElementType[]).map((el) => (
              <option key={el} value={el}>{el}</option>
            ))}
          </select>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as 'ALL' | RoleType)} className="ink-btn" style={{ padding: '4px 6px', fontSize: 11 }}>
            <option value="ALL">Role</option>
            {(['Tanker', 'DPS', 'Control', 'Support', 'Bruiser'] as RoleType[]).map((rl) => (
              <option key={rl} value={rl}>{rl}</option>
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
                  setSelectedId(h.id);
                  setPreviewTrueForm(Boolean(oh && oh.awakening >= 3));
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
                      <span className="badge" style={{ background: ht.color, color: '#fff' }}>{h.tier}</span>
                      <span className="font-bold text-sm">#{h.id} {h.name}</span>
                    </div>
                    <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
                      {he.symbol} {h.element} · {h.role}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono-tech text-xs">
                  {oh ? (
                    <>
                      <div className="font-bold">Lv.{oh.level}</div>
                      <div style={{ color: oh.star >= 6 ? '#E62020' : '#B48300', fontWeight: 700 }}>
                        {oh.star}★ · {oh.shards} shd
                      </div>
                    </>
                  ) : (
                    <span className="badge" style={{ background: '#0E0E11', color: '#E6E0D4' }}>LOCKED</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Selected Hero Detail */}
      <div className="ink-panel p-4 flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 150px)' }}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center p-1 border-2 border-black" style={{ background: '#0E0E11', width: 112, height: 112 }}>
              <div className="absolute opacity-45">
                <GoetiaSigil heroId={def.id} size={102} color={tier.color} spin />
              </div>
              <div className="relative z-10">
                <HeroInkPortrait
                  heroId={def.id}
                  size={98}
                  trueForm={previewTrueForm}
                  outlineScale={outlineScale}
                  showSigil={false}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1 flex-wrap mb-1">
                <span className="badge" style={{ background: tier.color, color: '#fff' }}>{def.tier} · {tier.label}</span>
                <span className="badge" style={{ background: elem.soft }}>{elem.symbol} {def.element}</span>
                <span className="badge" style={{ background: '#F2EFE9' }}>{def.role}</span>
              </div>
              <h2 className="font-display text-2xl font-black leading-none">
                #{def.id} {def.name}
              </h2>
              <div className="text-xs italic" style={{ color: '#555' }}>{def.title}</div>
              {owned && (
                <div className="flex items-center gap-2 mt-1 text-xs font-mono-tech font-bold">
                  <span>Lv.{owned.level}/{maxLevel}</span>
                  <span style={{ color: owned.star >= 6 ? '#E62020' : '#B48300' }}>{owned.star}★</span>
                  <span style={{ color: '#0284C7' }}>Awk T{owned.awakening}</span>
                  <span style={{ color: '#16A34A' }}>CP {stats.cp.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          <button className="ink-btn" onClick={() => setPreviewTrueForm((v) => !v)}>
            <Eye size={14} /> {previewTrueForm ? 'Base Form' : 'True Form'}
          </button>
        </div>

        {/* Progression Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {!owned ? (
            <button className="ink-btn ink-btn-gold" onClick={() => onSummon(def.id)}>
              <Sparkles size={14} /> Unlock / Summon ({state.currencies.bloodSeals >= 1500 ? '1,500 Seals' : 'Need Seals'})
            </button>
          ) : (
            <>
              <button
                className="ink-btn ink-btn-cyan"
                disabled={owned.level >= maxLevel}
                onClick={() => onLevelUp(def.id, 1)}
              >
                <ArrowUpCircle size={14} /> +1 Lv
              </button>
              <button
                className="ink-btn ink-btn-cyan"
                disabled={owned.level >= maxLevel}
                onClick={() => onLevelUp(def.id, 5)}
              >
                <ArrowUpCircle size={14} /> +5 Lv
              </button>
              {nextStarCost && (
                <button className="ink-btn ink-btn-gold" onClick={() => onStarUp(def.id)}>
                  <Star size={14} /> Star → {nextStarCost.star}★ ({nextStarCost.shards} shd · {nextStarCost.bloodSeals} Seals)
                </button>
              )}
            </>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid-4">
          {[
            ['HP', stats.hp.toLocaleString()],
            ['ATK', stats.atk.toLocaleString()],
            ['DEF', stats.def.toLocaleString()],
            ['SPD', stats.spd],
            ['CRIT', `${Math.round(stats.critRate * 100)}%`],
            ['DODGE', `${Math.round(stats.dodge * 100)}%`],
            ['EFF HIT', `${Math.round(stats.effectHit * 100)}%`],
            ['RAGE CAP', stats.rageCap],
          ].map(([k, v]) => (
            <div key={String(k)} className="p-2 border-2 border-black" style={{ background: '#F8F6F1' }}>
              <div className="font-mono-tech" style={{ fontSize: 10, color: '#555' }}>{k}</div>
              <div className="font-bold text-sm">{v}</div>
            </div>
          ))}
        </div>

        {/* Skills */}
        <div className="flex flex-col gap-2">
          <div className="p-2 border-2 border-black" style={{ background: '#F2EFE9' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#0284C7' }}>
              [NORMAL +50 RAGE] {def.normal.name}
            </div>
            <div className="text-xs">{def.normal.description}</div>
          </div>
          <div className="p-2 border-2 border-black" style={{ background: '#FCE6E6' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#E62020' }}>
              [RAGE 100+] {def.rage.name}
            </div>
            <div className="text-xs">{def.rage.description}</div>
          </div>
          <div className="p-2 border-2 border-black" style={{ background: '#FFF7D6' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#B48300' }}>
              [PASSIVE] Innate Trait
            </div>
            <div className="text-xs">{def.passiveDesc}</div>
          </div>
          <div className="p-2 border-2 border-black" style={{ background: '#E0F2FE' }}>
            <div className="text-xs font-bold uppercase" style={{ color: '#0369A1' }}>
              [AWAKENING T2 · 8★ LEGION] {def.domainName ? `Domain: ${def.domainName}` : 'Legion Aura'}
            </div>
            <div className="text-xs">{def.legionPassiveDesc}</div>
          </div>
        </div>

        {/* Active Gear Synergies */}
        {owned && (
          <div className="flex flex-col gap-2">
            <div className="font-bold text-xs uppercase flex items-center gap-1">
              <Shield size={13} /> Equipment Slots (4/4) & Set Auras
            </div>
            <div className="flex flex-wrap gap-1">
              {synergies.active2PcSets.map((id) => (
                <span key={id} className="badge" style={{ background: '#DCFCE7' }}>
                  2pc {getEquipmentSet(id).name}
                </span>
              ))}
              {synergies.has4PcSetId && (
                <span className="badge" style={{ background: '#FFD000' }}>
                  4pc {getEquipmentSet(synergies.has4PcSetId).name}
                </span>
              )}
              {synergies.has10StarSetId && (
                <span className="badge" style={{ background: '#E62020', color: '#fff' }}>
                  10★ AURA ACTIVE!
                </span>
              )}
              {synergies.mythicSyncAuraId && (
                <span className="badge" style={{ background: '#0E0E11', color: '#00E5FF' }}>
                  SYNC: {getMythicSub(synergies.mythicSyncAuraId)?.name}
                </span>
              )}
            </div>

            <div className="grid-2">
              {(['weapon', 'armor', 'helm', 'boots'] as EquipSlot[]).map((slot) => {
                const eqUid = owned.equipment[slot];
                const pool = state.equipmentInventory.filter((e) => e.slot === slot);
                return (
                  <div key={slot} className="flex flex-col gap-1">
                    <span className="font-mono-tech text-xs uppercase font-bold">{slot}</span>
                    <select
                      className="ink-btn"
                      style={{ justifyContent: 'flex-start', fontSize: 11, padding: '5px 7px' }}
                      value={eqUid ?? ''}
                      onChange={(e) => onEquipGear(def.id, slot, e.target.value || undefined)}
                    >
                      <option value="">— Unequipped —</option>
                      {pool.map((eq) => (
                        <option key={eq.uid} value={eq.uid}>
                          [Q{eq.quality} {EQUIP_QUALITIES[eq.quality].name}] {getEquipmentSet(eq.setId).name} +{eq.star}★
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>

            <div className="font-bold text-xs uppercase mt-1">
              Accessories ({owned.accessories.length}/{maxAccSlots} unique slots unlocked)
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
