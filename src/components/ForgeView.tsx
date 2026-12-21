import React, { useState } from 'react';
import { Hammer, Shield, Sparkles, Star } from 'lucide-react';
import { ACCESSORIES } from '../data/accessories';
import { ACCESSORY_QUALITIES, EQUIP_QUALITIES } from '../data/constants';
import { EQUIPMENT_SETS, getEquipmentSet, getMythicSub, MYTHIC_SUB_EFFECTS } from '../data/equipment';
import { computeEquipmentStats } from '../engine/stats';
import type { GameSaveState } from '../types/game';

interface Props {
  state: GameSaveState;
  onUpgradeEquipmentStar: (uid: string) => void;
}

export const ForgeView: React.FC<Props> = ({ state, onUpgradeEquipmentStar }) => {
  const [subTab, setSubTab] = useState<'inventory' | 'sets' | 'mythic' | 'accessories'>('inventory');

  return (
    <div className="flex flex-col gap-3">
      <div className="ink-panel p-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Hammer size={20} color="#C99600" />
          <h2 className="font-display text-xl font-black uppercase">Forge & Codex</h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button className={`ink-btn ${subTab === 'inventory' ? 'ink-btn-gold' : ''}`} onClick={() => setSubTab('inventory')}>
            Gear ({state.equipmentInventory.length})
          </button>
          <button className={`ink-btn ${subTab === 'sets' ? 'ink-btn-gold' : ''}`} onClick={() => setSubTab('sets')}>
            10 Sets
          </button>
          <button className={`ink-btn ${subTab === 'mythic' ? 'ink-btn-gold' : ''}`} onClick={() => setSubTab('mythic')}>
            32 Mythic Auras
          </button>
          <button className={`ink-btn ${subTab === 'accessories' ? 'ink-btn-gold' : ''}`} onClick={() => setSubTab('accessories')}>
            96 Accessories
          </button>
        </div>
      </div>

      {subTab === 'inventory' && (
        <div className="grid-cards">
          {state.equipmentInventory.map((eq) => {
            const set = getEquipmentSet(eq.setId);
            const q = EQUIP_QUALITIES[eq.quality];
            const st = computeEquipmentStats(eq);
            const sub = getMythicSub(eq.mythicSubId);
            const starCost = 5 + eq.star * 4;
            return (
              <div
                key={eq.uid}
                className="ink-panel p-3 flex flex-col gap-1"
                style={{ background: eq.quality === 7 ? '#16161B' : q.bg, color: eq.quality === 7 ? '#F2EFE9' : '#0E0E11' }}
              >
                <div className="flex items-center justify-between">
                  <span className="badge" style={{ background: q.color, color: '#fff' }}>
                    Q{eq.quality} {q.name}
                  </span>
                  <span className="font-mono-tech text-xs font-bold" style={{ color: '#FFD000' }}>
                    {eq.star}★
                  </span>
                </div>
                <div className="font-bold text-sm">{set.name}</div>
                <div className="text-xs font-mono-tech uppercase">{eq.slot}</div>
                <div className="text-xs font-mono-tech">
                  {st.atk > 0 && `ATK +${st.atk} `}
                  {st.hp > 0 && `HP +${st.hp} `}
                  {st.def > 0 && `DEF +${st.def} `}
                  {st.spd > 0 && `SPD +${st.spd}`}
                </div>
                {sub && (
                  <div className="text-xs font-bold" style={{ color: '#00E5FF' }}>
                    [{sub.code} {sub.name}] {sub.singleDesc}
                  </div>
                )}
                <button
                  className="ink-btn ink-btn-gold mt-1"
                  style={{ fontSize: 10, padding: '4px 8px' }}
                  disabled={eq.star >= 10 || state.currencies.starStones < starCost}
                  onClick={() => onUpgradeEquipmentStar(eq.uid)}
                >
                  <Star size={11} /> {eq.star >= 10 ? 'MAX 10★' : `Upgrade (${starCost} Stones)`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'sets' && (
        <div className="grid-2">
          {EQUIPMENT_SETS.map((s) => (
            <div key={s.id} className="ink-panel p-3 flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-display font-black" style={{ color: s.color }}>{s.name}</span>
                <span className="badge">{s.mythology}</span>
              </div>
              <div className="text-xs"><strong>2pc:</strong> {s.pc2Desc}</div>
              <div className="text-xs"><strong>4pc:</strong> {s.pc4Desc}</div>
              <div className="text-xs" style={{ color: '#B48300' }}><strong>10★ Aura:</strong> {s.aura10Desc}</div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'mythic' && (
        <div className="grid-3">
          {MYTHIC_SUB_EFFECTS.map((m) => (
            <div key={m.id} className="ink-panel p-2 flex flex-col gap-1" style={{ background: '#16161B', color: '#F2EFE9' }}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs" style={{ color: '#FFD000' }}>
                  #{m.code} {m.name}
                </span>
                <span className="badge" style={{ background: '#00E5FF', color: '#0E0E11' }}>{m.category}</span>
              </div>
              <div className="text-xs">1pc: {m.singleDesc}</div>
              <div className="text-xs" style={{ color: '#00E5FF' }}>4/4 Aura: {m.auraDesc}</div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'accessories' && (
        <div className="grid-cards">
          {ACCESSORIES.map((a) => {
            const q = ACCESSORY_QUALITIES[a.quality];
            const ownedCount = state.accessoryInventory[a.id] ?? 0;
            return (
              <div key={a.id} className="ink-panel p-2 flex flex-col gap-1" style={{ background: q.bg }}>
                <div className="flex items-center justify-between">
                  <span className="badge" style={{ background: q.color, color: '#fff' }}>
                    Q{a.quality} {q.name}
                  </span>
                  <span className="font-mono-tech text-xs font-bold">
                    {ownedCount > 0 ? `OWN ×${ownedCount}` : `#${a.id}`}
                  </span>
                </div>
                <div className="font-bold text-xs">{a.name}</div>
                <div className="text-xs" style={{ color: '#26252C' }}>{a.effectDesc}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
