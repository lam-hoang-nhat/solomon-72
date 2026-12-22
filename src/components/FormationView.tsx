import React, { useState } from 'react';
import { ArrowUpCircle, Shield, Sparkles } from 'lucide-react';
import { TIER_MULTIPLIERS } from '../data/constants';
import { FORMATIONS } from '../data/formations';
import { getHeroDef } from '../data/heroes';
import { ELEMENT_VI, ROLE_VI } from '../data/i18nVi';
import { computeOwnedHeroCP } from '../engine/stats';
import { GoetiaSigil, HeroInkPortrait } from '../sakuga/HeroArt';
import { useRenderMetrics } from '../sakuga/RenderManager';
import type { FormationId, GameSaveState } from '../types/game';

interface Props {
  state: GameSaveState;
  onAssignSlot: (slotIndex: number, heroId: number | null) => void;
  onSelectFormation: (id: FormationId) => void;
  onUpgradeFormationLevel: () => void;
  onUpgradeFormationEngraving: () => void;
}

export const FormationView: React.FC<Props> = ({
  state,
  onAssignSlot,
  onSelectFormation,
  onUpgradeFormationLevel,
  onUpgradeFormationEngraving,
}) => {
  const { outlineScale } = useRenderMetrics();
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const ownedList = Object.values(state.ownedHeroes);

  const teamCP = state.teamSlots.reduce((sum, s) => {
    if (!s.heroId || !state.ownedHeroes[s.heroId]) return sum;
    return sum + computeOwnedHeroCP(state.ownedHeroes[s.heroId], state.equipmentInventory, state.formationLevel);
  }, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid-2">
        {/* 6-Slot Formation Grid */}
        <div className="ink-panel p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-black uppercase">Đội Hình Xuất Trận 6v6</h2>
            <span className="badge" style={{ background: '#E62020', color: '#fff', fontSize: 12, padding: '3px 8px' }}>
              LỰC CHIẾN: {teamCP.toLocaleString()}
            </span>
          </div>
          <p className="text-xs">Chọn 1 ô bên dưới, sau đó bấm vào Ma Thần đã sở hữu để xuất trận hoặc đổi chỗ.</p>

          <div className="grid-2">
            {/* Back Row */}
            <div className="flex flex-col gap-2">
              <div className="font-mono-tech text-xs font-bold text-center" style={{ color: '#0284C7' }}>
                HÀNG SAU (Ô 4–6)
              </div>
              {[3, 4, 5].map((slotIdx) => {
                const slot = state.teamSlots.find((s) => s.slotIndex === slotIdx);
                const def = slot?.heroId ? getHeroDef(slot.heroId) : null;
                const isSel = selectedSlot === slotIdx;
                return (
                  <button
                    key={slotIdx}
                    onClick={() => setSelectedSlot(slotIdx)}
                    className="flex items-center gap-2 p-2 text-left"
                    style={{
                      border: isSel ? '3px solid #E62020' : '2px solid #0E0E11',
                      background: isSel ? '#FFF7D6' : '#F2EFE9',
                      boxShadow: isSel ? '3px 3px 0 #0E0E11' : 'none',
                      cursor: 'pointer',
                      minHeight: 68,
                    }}
                  >
                    {def ? (
                      <>
                        <HeroInkPortrait heroId={def.id} size={48} showSigil={false} outlineScale={outlineScale} />
                        <div>
                          <div className="font-bold text-sm">#{def.id} {def.name}</div>
                          <div className="text-xs font-mono-tech">
                            {def.tier} · {ELEMENT_VI[def.element]} · {ROLE_VI[def.role]}
                          </div>
                        </div>
                      </>
                    ) : (
                      <span className="font-mono-tech text-xs" style={{ color: '#777' }}>Ô TRỐNG {slotIdx + 1}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Front Row */}
            <div className="flex flex-col gap-2">
              <div className="font-mono-tech text-xs font-bold text-center" style={{ color: '#E62020' }}>
                HÀNG TRƯỚC (Ô 1–3)
              </div>
              {[0, 1, 2].map((slotIdx) => {
                const slot = state.teamSlots.find((s) => s.slotIndex === slotIdx);
                const def = slot?.heroId ? getHeroDef(slot.heroId) : null;
                const isSel = selectedSlot === slotIdx;
                return (
                  <button
                    key={slotIdx}
                    onClick={() => setSelectedSlot(slotIdx)}
                    className="flex items-center gap-2 p-2 text-left"
                    style={{
                      border: isSel ? '3px solid #E62020' : '2px solid #0E0E11',
                      background: isSel ? '#FFF7D6' : '#F2EFE9',
                      boxShadow: isSel ? '3px 3px 0 #0E0E11' : 'none',
                      cursor: 'pointer',
                      minHeight: 68,
                    }}
                  >
                    {def ? (
                      <>
                        <HeroInkPortrait heroId={def.id} size={48} showSigil={false} outlineScale={outlineScale} />
                        <div>
                          <div className="font-bold text-sm">#{def.id} {def.name}</div>
                          <div className="text-xs font-mono-tech">
                            {def.tier} · {ELEMENT_VI[def.element]} · {ROLE_VI[def.role]}
                          </div>
                        </div>
                      </>
                    ) : (
                      <span className="font-mono-tech text-xs" style={{ color: '#777' }}>Ô TRỐNG {slotIdx + 1}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="font-bold text-xs uppercase mt-1">
            Bố trí vào Ô {selectedSlot + 1}:
          </div>
          <div className="flex flex-wrap gap-2">
            {ownedList.map((oh) => {
              const d = getHeroDef(oh.heroId);
              const deployed = state.teamSlots.some((s) => s.heroId === oh.heroId);
              return (
                <button
                  key={oh.heroId}
                  onClick={() => onAssignSlot(selectedSlot, oh.heroId)}
                  className="ink-btn"
                  style={{
                    fontSize: 11,
                    padding: '4px 8px',
                    background: deployed ? '#DCFCE7' : '#F2EFE9',
                  }}
                >
                  <span className="badge" style={{ background: TIER_MULTIPLIERS[d.tier].color, color: '#fff' }}>
                    {d.tier}
                  </span>
                  {d.name}
                </button>
              );
            })}
            <button
              className="ink-btn ink-btn-crimson"
              style={{ fontSize: 11, padding: '4px 8px' }}
              onClick={() => onAssignSlot(selectedSlot, null)}
            >
              Gỡ Khỏi Ô
            </button>
          </div>
        </div>

        {/* Slot 7: Lemegeton Formations */}
        <div className="ink-panel p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-black uppercase flex items-center gap-2">
              <Shield size={20} color="#C99600" /> Ô Thứ 7: Trận Pháp Lemegeton
            </h2>
            <span className="badge" style={{ background: '#0E0E11', color: '#FFD000' }}>
              Cấp {state.formationLevel}/100 · Khắc Ấn Bậc {state.formationEngraving}/5
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              className="ink-btn ink-btn-cyan"
              disabled={state.formationLevel >= 100}
              onClick={onUpgradeFormationLevel}
            >
              <ArrowUpCircle size={14} /> Cường Hóa Vòng Tròn +1 (10 Mảnh Ma Thư)
            </button>
            <button
              className="ink-btn ink-btn-gold"
              disabled={state.formationEngraving >= 5}
              onClick={onUpgradeFormationEngraving}
            >
              <Sparkles size={14} /> Khắc Ấn Nhẫn +1 (10 Đá Khắc Ấn)
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {FORMATIONS.map((f) => {
              const active = state.formationId === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => onSelectFormation(f.id)}
                  className="p-2 text-left flex items-center gap-3"
                  style={{
                    border: active ? `3px solid ${f.color}` : '2px solid #0E0E11',
                    background: active ? '#FFF7D6' : '#F2EFE9',
                    cursor: 'pointer',
                  }}
                >
                  <GoetiaSigil heroId={active ? 9 : 3} size={44} color={f.color} spin={active} />
                  <div>
                    <div className="font-display font-black text-sm">
                      {f.name} — <span style={{ color: f.color }}>{f.skillName}</span>
                    </div>
                    <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
                      {f.skillDesc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
