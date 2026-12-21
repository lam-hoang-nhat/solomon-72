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
            <span className="font-display font-black">Grimoire Realms</span>
          </div>
          <div className="text-xs">Daily dungeons: Eq Q2–4 (capped), Star/Refine Stones, Blood Seals.</div>
          <button className="ink-btn ink-btn-cyan" onClick={() => onStartSpecialMode('grimoire_realms')}>
            <Swords size={14} /> Challenge Realm
          </button>
        </div>
        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Trophy size={18} color="#9333EA" />
            <span className="font-display font-black">Lemegeton Tower (F{state.towerFloor})</span>
          </div>
          <div className="text-xs">Endless floors: Acc Q1–2, Gift Box Q1–2, Grimoire Shards.</div>
          <button className="ink-btn ink-btn-gold" onClick={() => onStartSpecialMode('lemegeton_tower')}>
            <Swords size={14} /> Climb Floor {state.towerFloor}
          </button>
        </div>
        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Flame size={18} color="#E62020" />
            <span className="font-display font-black">Demon King World Boss</span>
          </div>
          <div className="text-xs">Best Damage: <strong>{state.worldBossBestDamage.toLocaleString()}</strong> · Box Q2–4 & Seals.</div>
          <button className="ink-btn ink-btn-crimson" onClick={() => onStartSpecialMode('world_boss')}>
            <Swords size={14} /> Fight World Boss
          </button>
        </div>
        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Crown size={18} color="#B48300" />
            <span className="font-display font-black">Guild Boss</span>
          </div>
          <div className="text-xs">Best: <strong>{state.guildBossBestDamage.toLocaleString()}</strong> · Ancient Souls & Box Q2.</div>
          <button className="ink-btn ink-btn-gold" onClick={() => onStartSpecialMode('guild_boss')}>
            <Swords size={14} /> Attack Guild Boss
          </button>
        </div>
        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Swords size={18} color="#16A34A" />
            <span className="font-display font-black">Sigil Arena ({state.arenaWins}W)</span>
          </div>
          <div className="text-xs">6v6 server duels: Acc Q2, Blood Seals, Gift Box Q1–2.</div>
          <button className="ink-btn" onClick={() => onStartSpecialMode('sigil_arena')}>
            <Swords size={14} /> Enter Arena
          </button>
        </div>
        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Crown size={18} color="#0E0E11" />
            <span className="font-display font-black">72 Legions Cross-Server</span>
          </div>
          <div className="text-xs">14-day Bo3 seasons: Box Q3–4, Titles & Wildcard Shards.</div>
          <button className="ink-btn ink-btn-dark" onClick={() => onStartSpecialMode('cross_server')}>
            <Swords size={14} /> Cross-Server Clash
          </button>
        </div>
      </div>

      {/* 72 Demon Islands (10 Campaign Stages) */}
      <div className="ink-panel p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-display text-lg font-black uppercase flex items-center gap-2">
            <Map size={18} color="#E62020" /> 72 Demon Islands — Campaign (Hard Cap: Eq Q4 / Acc Q2)
          </h2>
          <span className="badge" style={{ background: '#FFD000' }}>
            Cleared {state.campaignCleared} / 10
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
                  <div className="text-xs">{st.subtitle} · Rec CP: {st.recommendedCp.toLocaleString()}</div>
                  <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
                    +{st.rewards.bloodSeals} Seals · +{st.rewards.gold?.toLocaleString()} Gold
                    {st.rewards.ancientSouls ? ` · +${st.rewards.ancientSouls} Souls` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {cleared && (
                    <button className="ink-btn ink-btn-cyan" style={{ fontSize: 11, padding: '5px 8px' }} onClick={() => onSweepCampaign(st.stage)}>
                      <FastForward size={12} /> Sweep
                    </button>
                  )}
                  <button
                    className={`ink-btn ${unlocked ? 'ink-btn-crimson' : ''}`}
                    style={{ fontSize: 11, padding: '5px 10px' }}
                    disabled={!unlocked}
                    onClick={() => onStartCampaign(st.stage)}
                  >
                    Fight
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
