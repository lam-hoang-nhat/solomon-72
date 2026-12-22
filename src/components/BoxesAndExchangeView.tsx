import React from 'react';
import { Gift, RefreshCw, Sparkles } from 'lucide-react';
import { ROTATING_EXCHANGE_BANNERS } from '../data/campaign';
import { GIFT_BOX_TABLES, SHARD_EXCHANGE_COSTS, TIER_MULTIPLIERS } from '../data/constants';
import { getHeroDef } from '../data/heroes';
import { TIER_VI } from '../data/i18nVi';
import { HeroInkPortrait } from '../sakuga/HeroArt';
import { useRenderMetrics } from '../sakuga/RenderManager';
import type { GameSaveState, GiftBoxReward } from '../types/game';

export const GiftBoxView: React.FC<{
  state: GameSaveState;
  lastRewards: GiftBoxReward[];
  onOpenBox: (tier: 'q1' | 'q2' | 'q3' | 'q4', count: number) => void;
}> = ({ state, lastRewards, onOpenBox }) => {
  const keys: Array<'q1' | 'q2' | 'q3' | 'q4'> = ['q1', 'q2', 'q3', 'q4'];
  const vipCount = lastRewards.filter((r) => r.isVip).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="ink-panel p-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Gift size={20} color="#9333EA" />
          <h2 className="font-display text-xl font-black uppercase">Nghi Thức Mở Hộp Quà Sự Kiện (Q1–Q4)</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge" style={{ background: '#EA580C', color: '#fff' }}>
            Bảo hiểm Q3: {state.pityQ3} / 200
          </span>
          <span className="badge" style={{ background: '#E62020', color: '#fff' }}>
            Bảo hiểm Q4: {state.pityQ4} / 80
          </span>
        </div>
      </div>

      <div className="grid-2">
        {keys.map((k) => {
          const info = GIFT_BOX_TABLES[k];
          const count = state.boxes[k];
          const pity = k === 'q3' ? state.pityQ3 : k === 'q4' ? state.pityQ4 : 0;
          return (
            <div key={k} className="ink-panel p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="badge" style={{ background: info.color, color: '#fff' }}>
                    {info.qualityLabel}
                  </span>
                  <div className="font-display text-lg font-black mt-1">{info.name}</div>
                </div>
                <div className="font-display text-2xl font-black">×{count}</div>
              </div>
              <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
                {info.rates}
              </div>
              {info.pityLimit > 0 && (
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.min(100, (pity / info.pityLimit) * 100)}%`, background: info.color }}
                  />
                </div>
              )}
              <div className="flex items-center gap-2 mt-1">
                <button className="ink-btn" disabled={count < 1} onClick={() => onOpenBox(k, 1)}>
                  Mở x1
                </button>
                <button className="ink-btn ink-btn-gold" disabled={count < 10} onClick={() => onOpenBox(k, 10)}>
                  Mở x10
                </button>
                <button className="ink-btn ink-btn-crimson" disabled={count < 50} onClick={() => onOpenBox(k, 50)}>
                  Mở x50
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {lastRewards.length > 0 && (
        <div className="ink-panel p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-display font-black uppercase flex items-center gap-1">
              <Sparkles size={16} color="#C99600" /> Kết Quả Mở Hộp ({lastRewards.length} vật phẩm · {vipCount} rơi VIP)
            </span>
          </div>
          <div className="grid-4" style={{ maxHeight: 240, overflowY: 'auto' }}>
            {lastRewards.slice(0, 40).map((r, i) => (
              <div
                key={i}
                className="p-2 border-2 border-black text-xs font-bold"
                style={{
                  background: r.quality >= 7 ? '#0E0E11' : r.isVip ? '#FFF7D6' : '#F2EFE9',
                  color: r.quality >= 7 ? '#FFD000' : '#0E0E11',
                }}
              >
                {r.isPity ? '★ BẢO HIỂM ' : r.isVip ? '✦ VIP ' : ''}
                {r.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const ExchangeView: React.FC<{
  state: GameSaveState;
  onRotateBanner: () => void;
  onExchangeHero: (heroId: number) => void;
}> = ({ state, onRotateBanner, onExchangeHero }) => {
  const { outlineScale } = useRenderMetrics();
  const banner = ROTATING_EXCHANGE_BANNERS[state.exchangeBannerDay % ROTATING_EXCHANGE_BANNERS.length];

  return (
    <div className="flex flex-col gap-3">
      <div className="ink-panel p-3 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="font-display text-xl font-black uppercase">
            Đổi Mảnh Ma Thần Xoay Tua (Chu Kỳ 7 Ngày)
          </h2>
          <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
            Kỳ hiện tại: <strong>{banner.dayLabel}</strong> · Huyết Ấn & Linh Hồn Cổ Đại được bảo lưu vĩnh viễn!
          </div>
        </div>
        <button className="ink-btn ink-btn-cyan" onClick={onRotateBanner}>
          <RefreshCw size={14} /> Chuyển Sang Ngày Tiếp
        </button>
      </div>

      <div className="grid-2">
        {banner.heroIds.map((id) => {
          const def = getHeroDef(id);
          const cost = SHARD_EXCHANGE_COSTS[def.tier];
          const canAfford =
            state.currencies.bloodSeals >= cost.bloodSeals &&
            state.currencies.ancientSouls >= cost.ancientSouls;
          return (
            <div key={id} className="ink-panel p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <HeroInkPortrait heroId={def.id} size={72} showSigil outlineScale={outlineScale} />
                <div>
                  <span className="badge" style={{ background: TIER_MULTIPLIERS[def.tier].color, color: '#fff' }}>
                    {def.tier} · {TIER_VI[def.tier]}
                  </span>
                  <div className="font-display text-lg font-black">
                    #{def.id} {def.name}
                  </div>
                  <div className="text-xs">
                    {cost.shards} Mảnh · {cost.daysNote}
                  </div>
                  <div className="text-xs font-mono-tech font-bold" style={{ color: '#E62020' }}>
                    {cost.bloodSeals.toLocaleString()} Huyết Ấn
                    {cost.ancientSouls > 0 ? ` + ${cost.ancientSouls.toLocaleString()} Linh Hồn` : ''}
                  </div>
                </div>
              </div>
              <button className="ink-btn ink-btn-gold" disabled={!canAfford} onClick={() => onExchangeHero(id)}>
                Đổi Mảnh
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
