import React, { useState } from 'react';
import { Hammer, Star } from 'lucide-react';
import { ACCESSORIES } from '../data/accessories';
import { ACCESSORY_QUALITIES, EQUIP_QUALITIES } from '../data/constants';
import { EQUIPMENT_SETS, getEquipmentSet, getMythicSub, MYTHIC_SUB_EFFECTS } from '../data/equipment';
import { ACC_QUALITY_VI, EQUIP_QUALITY_VI, EQUIP_SLOT_VI } from '../data/i18nVi';
import { computeEquipmentStats } from '../engine/stats';
import { sfx } from '../sakuga/audio';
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
          <h2 className="font-display text-xl font-black uppercase">Lò Rèn & Thư Điển Thần Khí</h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            className={`ink-btn ${subTab === 'inventory' ? 'ink-btn-gold' : ''}`}
            onClick={() => {
              sfx.click();
              setSubTab('inventory');
            }}
          >
            Kho Trang Bị ({state.equipmentInventory.length})
          </button>
          <button
            className={`ink-btn ${subTab === 'sets' ? 'ink-btn-gold' : ''}`}
            onClick={() => {
              sfx.click();
              setSubTab('sets');
            }}
          >
            10 Bộ Thần Thoại
          </button>
          <button
            className={`ink-btn ${subTab === 'mythic' ? 'ink-btn-gold' : ''}`}
            onClick={() => {
              sfx.click();
              setSubTab('mythic');
            }}
          >
            32 Thần Thức
          </button>
          <button
            className={`ink-btn ${subTab === 'accessories' ? 'ink-btn-gold' : ''}`}
            onClick={() => {
              sfx.click();
              setSubTab('accessories');
            }}
          >
            96 Phụ Kiện Cổ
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
                    Q{eq.quality} {EQUIP_QUALITY_VI[eq.quality]}
                  </span>
                  <span className="font-mono-tech text-xs font-bold" style={{ color: '#FFD000' }}>
                    {eq.star}★
                  </span>
                </div>
                <div className="font-bold text-sm">{set.name}</div>
                <div className="text-xs font-mono-tech uppercase">{EQUIP_SLOT_VI[eq.slot]}</div>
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
                  <Star size={11} /> {eq.star >= 10 ? 'TỐI ĐA 10★' : `Rèn Sao (${starCost} Tinh Thạch)`}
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
                <span className="font-display font-black" style={{ color: s.color }}>
                  {s.name}
                </span>
                <span className="badge">{s.mythology}</span>
              </div>
              <div className="text-xs">
                <strong>2 món:</strong> {s.pc2Desc}
              </div>
              <div className="text-xs">
                <strong>4 món:</strong> {s.pc4Desc}
              </div>
              <div className="text-xs" style={{ color: '#B48300' }}>
                <strong>Hào Quang 10★:</strong> {s.aura10Desc}
              </div>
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
                <span className="badge" style={{ background: '#00E5FF', color: '#0E0E11' }}>
                  {m.category}
                </span>
              </div>
              <div className="text-xs">1 món: {m.singleDesc}</div>
              <div className="text-xs" style={{ color: '#00E5FF' }}>
                Đồng bộ 4/4: {m.auraDesc}
              </div>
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
                    Q{a.quality} {ACC_QUALITY_VI[a.quality]}
                  </span>
                  <span className="font-mono-tech text-xs font-bold">
                    {ownedCount > 0 ? `SỞ HỮU ×${ownedCount}` : `#${a.id}`}
                  </span>
                </div>
                <div className="font-bold text-xs">{a.name}</div>
                <div className="text-xs" style={{ color: '#26252C' }}>
                  {a.effectDesc}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
