import React from 'react';
import { Crown, FastForward, Flame, Map, Shield, Swords, Trophy } from 'lucide-react';
import { CAMPAIGN_STAGES } from '../data/campaign';
import type { GameModeId, GameSaveState } from '../types/game';

interface Props {
  state: GameSaveState;
  onStartCampaign: (stage: number) => void;
  onSweepCampaign: (stage: number) => void;
  onStartSpecialMode: (mode: Exclude<GameModeId, 'campaign'>) => void;
}

export const ModesView: React.FC<Props> = ({
  state,
  onStartCampaign,
  onSweepCampaign,
  onStartSpecialMode,
}) => {
  return (
    <div className="flex flex-col gap-3">
      {/* 6 Non-Campaign Modes */}
      <div className="grid-3">
        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Shield size={18} color="#0284C7" />
            <span className="font-display font-black">Bí Cảnh Ma Thư</span>
          </div>
          <div className="text-xs">Phó bản ngày: Trang bị Q2–4, Tinh Thạch Sao, Đá Tinh Luyện & Huyết Ấn.</div>
          <button className="ink-btn ink-btn-cyan" onClick={() => onStartSpecialMode('grimoire_realms')}>
            <Swords size={14} /> Khiêu Chiến Bí Cảnh
          </button>
        </div>

        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Trophy size={18} color="#9333EA" />
            <span className="font-display font-black">Tháp Lemegeton (Tầng {state.towerFloor})</span>
          </div>
          <div className="text-xs">Leo tháp vô tận: Phụ kiện Q1–2, Hộp Quà Q1–2 & Mảnh Ma Thư.</div>
          <button className="ink-btn ink-btn-gold" onClick={() => onStartSpecialMode('lemegeton_tower')}>
            <Swords size={14} /> Đánh Tầng {state.towerFloor}
          </button>
        </div>

        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Flame size={18} color="#E62020" />
            <span className="font-display font-black">Boss Thế Giới — Baal</span>
          </div>
          <div className="text-xs">
            Kỷ lục sát thương: <strong>{state.worldBossBestDamage.toLocaleString()}</strong> · Hộp Q2–3 & Huyết Ấn.
          </div>
          <button className="ink-btn ink-btn-crimson" onClick={() => onStartSpecialMode('world_boss')}>
            <Swords size={14} /> Săn Boss Thế Giới
          </button>
        </div>

        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Crown size={18} color="#B48300" />
            <span className="font-display font-black">Boss Quân Đoàn</span>
          </div>
          <div className="text-xs">
            Kỷ lục: <strong>{state.guildBossBestDamage.toLocaleString()}</strong> · Linh Hồn Cổ Đại & Hộp Q2.
          </div>
          <button className="ink-btn ink-btn-gold" onClick={() => onStartSpecialMode('guild_boss')}>
            <Swords size={14} /> Đánh Boss Quân Đoàn
          </button>
        </div>

        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Swords size={18} color="#16A34A" />
            <span className="font-display font-black">Đấu Trường Ấn Chú ({state.arenaWins} Thắng)</span>
          </div>
          <div className="text-xs">So tài 6v6: Phụ kiện Q2, Huyết Ấn & Hộp Quà Q1–2.</div>
          <button className="ink-btn" onClick={() => onStartSpecialMode('sigil_arena')}>
            <Swords size={14} /> Vào Đấu Trường
          </button>
        </div>

        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Crown size={18} color="#0E0E11" />
            <span className="font-display font-black">72 Quân Đoàn Liên Server</span>
          </div>
          <div className="text-xs">Mùa giải đỉnh cao: Hộp Quà Q3–Q4, Danh Hiệu & Mảnh Vạn Năng.</div>
          <button className="ink-btn ink-btn-dark" onClick={() => onStartSpecialMode('cross_server')}>
            <Swords size={14} /> Chiến Liên Server
          </button>
        </div>
      </div>

      {/* 10 Campaign Islands */}
      <div className="ink-panel p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display text-lg font-black uppercase flex items-center gap-2">
            <Map size={18} color="#E62020" /> Quần Đảo 72 Ma Thần — Chiến Dịch (Trần rơi đồ: TB Q4 / PK Q2)
          </h2>
          <span className="badge" style={{ background: '#FFD000' }}>
            Đã vượt {state.campaignCleared} / 10
          </span>
        </div>

        <div className="grid-2">
          {CAMPAIGN_STAGES.map((st) => {
            const cleared = state.campaignCleared >= st.stage;
            const unlocked = state.campaignCleared >= st.stage - 1;
            return (
              <div
                key={st.stage}
                className="p-3 border-2 border-black flex items-center justify-between gap-2"
                style={{
                  background: cleared ? '#DCFCE7' : unlocked ? '#FFF7D6' : '#E5E0D5',
                  opacity: unlocked ? 1 : 0.65,
                }}
              >
                <div>
                  <div className="font-display font-black text-sm">
                    {st.islandName} {cleared && '✓'}
                  </div>
                  <div className="text-xs">
                    {st.subtitle} · LC đề nghị: {st.recommendedCp.toLocaleString()}
                  </div>
                  <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
                    +{st.rewards.bloodSeals} Huyết Ấn · +{st.rewards.gold?.toLocaleString()} Vàng
                    {st.rewards.ancientSouls ? ` · +${st.rewards.ancientSouls} Linh Hồn` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {cleared && (
                    <button
                      className="ink-btn ink-btn-cyan"
                      style={{ fontSize: 11, padding: '5px 8px' }}
                      onClick={() => onSweepCampaign(st.stage)}
                    >
                      <FastForward size={12} /> Càn Quét
                    </button>
                  )}
                  <button
                    className={`ink-btn ${unlocked ? 'ink-btn-crimson' : ''}`}
                    style={{ fontSize: 11, padding: '5px 10px' }}
                    disabled={!unlocked}
                    onClick={() => onStartCampaign(st.stage)}
                  >
                    Khiêu Chiến
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
