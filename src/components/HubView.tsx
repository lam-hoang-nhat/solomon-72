import React from 'react';
import { BookOpen, Gift, Hammer, Map, RefreshCw, Shield, Sparkles, Swords } from 'lucide-react';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { TIER_MULTIPLIERS } from '../data/constants';
import { getFormation } from '../data/formations';
import { getHeroDef } from '../data/heroes';
import { TIER_VI } from '../data/i18nVi';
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
            'linear-gradient(120deg, #F2EFE9 0%, #F2EFE9 58%, #0E0E11 58%, #0E0E11 100%)',
        }}
      >
        <div className="flex flex-col gap-2" style={{ maxWidth: 520 }}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="badge" style={{ background: '#E62020', color: '#fff' }}>
              72 MA THẦN SOLOMON
            </span>
            <span className="badge" style={{ background: '#FFD000', color: '#0E0E11' }}>
              PHIÊN BẢN SAKUGA 2.5D
            </span>
          </div>
          <h1 className="font-display text-4xl font-black uppercase leading-none">
            Biên Niên Lemegeton
          </h1>
          <p className="text-sm font-bold" style={{ color: '#26252C' }}>
            Chủ Soái: <strong>#{leadDef.id} {leadDef.name}</strong> ({leadDef.tier} · {TIER_VI[leadDef.tier]}) · Lực Chiến Đội:{' '}
            <strong style={{ color: '#E62020' }}>{teamCP.toLocaleString()}</strong> · Trận Pháp:{' '}
            <strong>{form.name} Cấp {state.formationLevel}</strong>
          </p>
          <div className="flex items-center gap-2 flex-wrap mt-1">
            <button className="ink-btn ink-btn-crimson" onClick={onStartNextStage}>
              <Swords size={15} /> Chiến Đấu Ải {nextStage.stage}
            </button>
            <button className="ink-btn ink-btn-gold" onClick={onStartDemo}>
              <Sparkles size={15} /> Trận Biểu Diễn Sakuga 6v6
            </button>
            <button className="ink-btn" onClick={() => onNavigate('boxes')}>
              <Gift size={15} /> Mở Hộp Quà ({totalBoxes})
            </button>
          </div>
        </div>

        {/* Showcase Portrait */}
        <div className="relative flex items-center justify-center" style={{ width: 205, height: 180 }}>
          <div className="absolute opacity-60">
            <GoetiaSigil heroId={leadDef.id} size={180} color={TIER_MULTIPLIERS[leadDef.tier].color} spin />
          </div>
          <div className="relative z-10">
            <HeroInkPortrait
              heroId={leadDef.id}
              size={168}
              trueForm={Boolean(leadOwned && (leadOwned.awakening >= 3 || leadOwned.star >= 10))}
              outlineScale={outlineScale}
              showSigil={false}
            />
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid-4">
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>MA THẦN ĐÃ SỞ HỮU</div>
          <div className="font-display text-2xl font-black">
            {Object.keys(state.ownedHeroes).length} / 72
          </div>
          <div className="text-xs font-bold" style={{ color: '#16A34A' }}>
            Đủ 72 Ấn Chú Goetia
          </div>
        </div>
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>TIẾN ĐỘ CHIẾN DỊCH</div>
          <div className="font-display text-2xl font-black">
            {state.campaignCleared} / 10 Đảo
          </div>
          <div className="text-xs font-bold" style={{ color: '#E62020' }}>
            Tiếp theo: {nextStage.islandName}
          </div>
        </div>
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>THÁP LEMEGETON</div>
          <div className="font-display text-2xl font-black">Tầng {state.towerFloor}</div>
          <div className="text-xs font-bold" style={{ color: '#0284C7' }}>
            Thắng Đấu Trường: {state.arenaWins}
          </div>
        </div>
        <div className="ink-panel p-3">
          <div className="font-mono-tech text-xs" style={{ color: '#555' }}>BẢO HIỂM HỘP SỰ KIỆN</div>
          <div className="font-display text-2xl font-black">
            Q3 {state.pityQ3}/200 · Q4 {state.pityQ4}/80
          </div>
          <div className="text-xs font-bold" style={{ color: '#B48300' }}>
            Cam kết Thần Thoại / Huyền Thoại
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid-3">
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('grimoire')}>
          <BookOpen size={26} color="#E62020" />
          <div>
            <div className="font-display font-black">72 Ma Thần (Ma Thư)</div>
            <div className="text-xs">Model 2D, Nâng Cấp, 0→10★ Chân Hình, Trang Bị & Phụ Kiện</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('formation')}>
          <Shield size={26} color="#0284C7" />
          <div>
            <div className="font-display font-black">Đội Hình 6v6 & Ô Thứ 7</div>
            <div className="text-xs">Sắp xếp Hàng Trước / Sau & 5 Trận Pháp Lemegeton</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('forge')}>
          <Hammer size={26} color="#C99600" />
          <div>
            <div className="font-display font-black">Lò Rèn & 96 Phụ Kiện</div>
            <div className="text-xs">10 Bộ Thần Thoại, 7 Phẩm Chất & 32 Thần Thức Đồng Bộ</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('modes')}>
          <Map size={26} color="#16A34A" />
          <div>
            <div className="font-display font-black">7 Chế Độ Phó Bản</div>
            <div className="text-xs">Chiến Dịch, Bí Cảnh, Tháp, Boss Thế Giới/Quân Đoàn, Đấu Trường</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('boxes')}>
          <Gift size={26} color="#9333EA" />
          <div>
            <div className="font-display font-black">Nghi Thức Mở Hộp Q1–Q4</div>
            <div className="text-xs">Mở x1 / x10 / x50 săn Trang Bị Thần Thoại có bảo hiểm</div>
          </div>
        </button>
        <button className="ink-panel p-3 text-left flex items-center gap-3" style={{ cursor: 'pointer' }} onClick={() => onNavigate('exchange')}>
          <RefreshCw size={26} color="#E62020" />
          <div>
            <div className="font-display font-black">Đổi Mảnh Xoay Tua 7 Ngày</div>
            <div className="text-xs">Tích lũy Huyết Ấn & Linh Hồn Cổ Đại không mất khi sang kỳ</div>
          </div>
        </button>
      </div>
    </div>
  );
};
