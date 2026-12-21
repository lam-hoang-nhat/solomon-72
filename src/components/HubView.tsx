import React from 'react';
import { BookOpen, Gift, Hammer, Map, RefreshCw, Shield, Sparkles, Swords } from 'lucide-react';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { TIER_MULTIPLIERS } from '../data/constants';
import { getFormation } from '../data/formations';
import { getHeroDef } from '../data/heroes';
import { computeOwnedHeroCP } from '../engine/stats';
import { GoetiaSigil, HeroInkPortrait } from '../sakuga/HeroArt';
import { useRenderMetrics } from '../sakuga/RenderManager';
import type { ActiveTab, GameSaveState } from '../types/game';

interface Props {
  state: GameSaveState;
  onNavigate: (tab: ActiveTab) => void;
  onStartNextStage: () => void;
  onStartDemo: () => void;
}

export const HubView: React.FC<Props> = ({
  state,
  onNavigate,
  onStartNextStage,
  onStartDemo,
}) => {
  const { outlineScale } = useRenderMetrics();
  const teamHeroes = state.teamSlots
    .map((s) => (s.heroId ? state.ownedHeroes[s.heroId] : undefined))
    .filter(Boolean);
  const teamCP = teamHeroes.reduce(
    (sum, oh) => sum + computeOwnedHeroCP(oh!, state.equipmentInventory, state.formationLevel),
    0,
  );
  const leadOwned = state.ownedHeroes[1] ?? teamHeroes[0];
  const leadDef = getHeroDef(leadOwned?.heroId ?? 1);
  const form = getFormation(state.formationId);
  const nextStage = CAMPAIGN_STAGES[Math.min(9, state.campaignCleared)];
  const totalBoxes = state.boxes.q1 + state.boxes.q2 + state.boxes.q3 + state.boxes.q4;

  return (
    <div className="flex flex-col gap-3">
      {/* Hero Banner */}
      <div
        className="ink-panel p-4 flex items-center justify-between flex-wrap gap-4 overflow-hidden"
        style={{
          background:
            'linear-gradient(120deg, #F2EFE9 0%, #F2EFE9 56%, #0E0E11 56%, #0E0E11 100%)',
        }}
      >
        <div className="flex flex-col gap-2" style={{ maxWidth: 500 }}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="badge" style={{ background: '#E62020', color: '#fff' }}>
              72 DEMONS OF SOLOMON
            </span>
            <span className="badge" style={{ background: '#FFD000', color: '#0E0E11' }}>
              SAKUGA INK EDITION
            </span>
          </div>
          <h1 className="font-display text-4xl font-black uppercase leading-none">
            Lemegeton Chronicles
          </h1>
          <p className="text-sm font-bold" style={{ color: '#26252C' }}>
            Lead Sovereign: <strong>#{leadDef.id} {leadDef.name}</strong> ({leadDef.tier}) · Team CP:{' '}
            <strong style={{ color: '#E62020' }}>{teamCP.toLocaleString()}</strong> · Ring:{' '}
            <strong>{form.name} Lv.{state.formationLevel}</strong>
          </p>
          <div className="flex items-center gap-2 flex-wrap mt-1">
            <button className="ink-btn ink-btn-crimson" onClick={onStartNextStage}>
              <Swords size={16} /> Battle Stage {nextStage.stage}
            </button>
            <button className="ink-btn ink-btn-gold" onClick={onStartDemo}>
              <Sparkles size={16} /> Vertical-Slice Duel
            </button>
            <button className="ink-btn" onClick={() => onNavigate('boxes')}>
              <Gift size={16} /> Open Boxes ({totalBoxes})
            </button>
          </div>
        </div>

        {/* Showcase Portrait */}
        <div className="relative flex items-center justify-center" style={{ width: 220, height: 190 }}>
          <div className="absolute opacity-60">
            <GoetiaSigil heroId={leadDef.id} size={190} color={TIER_MULTIPLIERS[leadDef.tier].color} spin />
          </div>
          <div className="relative z-10">
            <HeroInkPortrait
              heroId={leadDef.id}
              size={175}
              trueForm={Boolean(leadOwned && leadOwned.awakening >= 3)}
              outlineScale={outlineScale}
              showSigil={false}
            />
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid-4">
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>ROSTER UNLOCKED</div>
          <div className="font-display text-2xl font-black">
            {Object.keys(state.ownedHeroes).length} / 72
          </div>
          <div className="text-xs font-bold" style={{ color: '#16A34A' }}>
            All 72 Seals Indexed
          </div>
        </div>
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>CAMPAIGN PROGRESS</div>
          <div className="font-display text-2xl font-black">
            {state.campaignCleared} / 10 Islands
          </div>
          <div className="text-xs font-bold" style={{ color: '#E62020' }}>
            Next: {nextStage.islandName}
          </div>
        </div>
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>LEMEGETON TOWER</div>
          <div className="font-display text-2xl font-black">Floor {state.towerFloor}</div>
          <div className="text-xs font-bold" style={{ color: '#0284C7' }}>
            Arena Wins: {state.arenaWins}
          </div>
        </div>
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>EVENT BOX PITY</div>
          <div className="font-display text-2xl font-black">
            Q3 {state.pityQ3}/200 · Q4 {state.pityQ4}/80
          </div>
          <div className="text-xs font-bold" style={{ color: '#B48300' }}>
            Mythic / Legendary Guarantee
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid-3">
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('grimoire')}>
          <BookOpen size={28} color="#E62020" />
          <div>
            <div className="font-display font-black">Grimoire (72 Demons)</div>
            <div className="text-xs">Level, 0→10★ Stars, 3-Tier Awakening, Gear & Accessories</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('formation')}>
          <Shield size={28} color="#0284C7" />
          <div>
            <div className="font-display font-black">Formation & Slot 7</div>
            <div className="text-xs">6v6 Grid + 5 Lemegeton Formations & Engraving</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('forge')}>
          <Hammer size={28} color="#C99600" />
          <div>
            <div className="font-display font-black">Forge & 96 Relics</div>
            <div className="text-xs">10 Myth Sets, 7 Qualities, 32 Mythic Sync Auras</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('modes')}>
          <Map size={28} color="#16A34A" />
          <div>
            <div className="font-display font-black">7 Game Modes</div>
            <div className="text-xs">Campaign, Realms, Tower, World/Guild Boss, Arena</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('boxes')}>
          <Gift size={28} color="#9333EA" />
          <div>
            <div className="font-display font-black">Gift Box Ritual</div>
            <div className="text-xs">x1 / x10 / x50 VIP Gear pulls with exact pity counters</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('exchange')}>
          <RefreshCw size={28} color="#E62020" />
          <div>
            <div className="font-display font-black">7-Day Shard Exchange</div>
            <div className="text-xs">Farmable Blood Seals & Ancient Souls carry-over</div>
          </div>
        </button>
      </div>
    </div>
  );
};
