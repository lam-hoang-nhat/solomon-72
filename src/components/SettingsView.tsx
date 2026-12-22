import React, { useRef } from 'react';
import { Download, Monitor, RotateCcw, Upload, Volume2, VolumeX } from 'lucide-react';
import { LOAD_LEVEL_VI, VFX_QUALITY_VI } from '../data/i18nVi';
import { sfx } from '../sakuga/audio';
import { useRenderMetrics } from '../sakuga/RenderManager';
import type { GraphicsSettings } from '../types/game';

interface Props {
  settings: GraphicsSettings;
  onUpdate: (patch: Partial<GraphicsSettings>) => void;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => void;
  onResetSave: () => void;
}

export const SettingsView: React.FC<Props> = ({
  settings,
  onUpdate,
  onExportSave,
  onImportSave,
  onResetSave,
}) => {
  const { actualFps, loadLevel, isIdlePowerSaver, outlineScale, renderScale } = useRenderMetrics();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportSave(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const masterPct = Math.round((settings.masterVolume ?? 0.85) * 100);
  const bgmPct = Math.round((settings.bgmVolume ?? 0.45) * 100);
  const sfxPct = Math.round((settings.sfxVolume ?? 0.8) * 100);

  return (
    <div className="flex flex-col gap-3">
      <div className="ink-panel p-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Monitor size={20} color="#0284C7" />
          <h2 className="font-display text-xl font-black uppercase">Cài Đặt Đồ Họa, Âm Thanh & Lưu Trữ</h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="badge"
            style={{
              background: loadLevel === 'Smooth' ? '#DCFCE7' : loadLevel === 'Heavy' ? '#FEF3C7' : '#FEE2E2',
            }}
          >
            Tải Thiết Bị: {LOAD_LEVEL_VI[loadLevel]}
          </span>
          <span className="badge" style={{ background: '#0E0E11', color: '#00E5FF' }}>
            {actualFps} FPS {isIdlePowerSaver ? '(Tiết Kiệm)' : ''}
          </span>
          <span className="badge">
            Tỉ lệ: {renderScale}x · Nét Mực: {outlineScale}x
          </span>
        </div>
      </div>

      <div className="grid-2">
        {/* Left: Graphics & Audio Mixer */}
        <div className="ink-panel p-4 flex flex-col gap-3">
          <div className="font-bold text-sm uppercase">Độ Phân Giải Hiển Thị</div>
          <div className="flex items-center gap-2 flex-wrap">
            {(['FHD+', '2K', '4K'] as GraphicsSettings['resolution'][]).map((res) => (
              <button
                key={res}
                className={`ink-btn ${settings.resolution === res ? 'ink-btn-gold' : ''}`}
                onClick={() => {
                  sfx.click();
                  onUpdate({ resolution: res });
                }}
              >
                {res} {res === 'FHD+' ? '(1.0x)' : res === '2K' ? '(1.33x)' : '(2.0x)'}
              </button>
            ))}
          </div>
          <div className="text-xs font-mono-tech" style={{ color: '#555' }}>
            Độ dày viền mực Sakuga tự động co giãn theo chuẩn màn hình để không bị mảnh nét ở 2K/4K.
          </div>

          <div className="font-bold text-sm uppercase mt-1">Mục Tiêu Khung Hình (FPS Độc Lập)</div>
          <div className="flex items-center gap-2 flex-wrap">
            {([60, 90, 120, 144] as GraphicsSettings['targetFps'][]).map((fps) => (
              <button
                key={fps}
                className={`ink-btn ${settings.targetFps === fps ? 'ink-btn-cyan' : ''}`}
                onClick={() => {
                  sfx.click();
                  onUpdate({ targetFps: fps });
                }}
              >
                {fps} FPS
              </button>
            ))}
          </div>

          <div className="font-bold text-sm uppercase mt-1">Chất Lượng Hiệu Ứng (VFX)</div>
          <div className="flex items-center gap-2">
            {(['Low', 'Med', 'High'] as GraphicsSettings['vfxQuality'][]).map((q) => (
              <button
                key={q}
                className={`ink-btn ${settings.vfxQuality === q ? 'ink-btn-crimson' : ''}`}
                onClick={() => {
                  sfx.click();
                  onUpdate({ vfxQuality: q });
                }}
              >
                {VFX_QUALITY_VI[q]}
              </button>
            ))}
          </div>

          {/* 3-Channel Hybrid Audio Mixer */}
          <div className="p-3 border-2 border-black flex flex-col gap-2 mt-1" style={{ background: '#F8F6F1' }}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm uppercase">Bàn Trộn Âm Thanh Sakuga (3 Kênh)</span>
              <button
                type="button"
                className={`ink-btn ${settings.soundEnabled ? 'ink-btn-gold' : 'ink-btn-dark'}`}
                style={{ padding: '4px 10px', fontSize: 11 }}
                onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
              >
                {settings.soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                {settings.soundEnabled ? 'Đang Bật Tiếng' : 'Đã Tắt Tiếng'}
              </button>
            </div>

            <label className="flex flex-col gap-1 text-xs font-bold">
              <div className="flex justify-between">
                <span>Âm lượng Tổng (Master)</span>
                <span className="font-mono-tech">{masterPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={masterPct}
                aria-label="Âm lượng Tổng"
                onChange={(e) => onUpdate({ masterVolume: Number(e.target.value) / 100 })}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold">
              <div className="flex justify-between">
                <span>Nhạc nền (BGM)</span>
                <span className="font-mono-tech">{bgmPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={bgmPct}
                aria-label="Nhạc nền"
                onChange={(e) => onUpdate({ bgmVolume: Number(e.target.value) / 100 })}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold">
              <div className="flex justify-between">
                <span>Hiệu ứng Chiến đấu (SFX)</span>
                <span className="font-mono-tech">{sfxPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sfxPct}
                aria-label="Hiệu ứng SFX"
                onChange={(e) => {
                  onUpdate({ sfxVolume: Number(e.target.value) / 100 });
                  sfx.click();
                }}
              />
            </label>
          </div>
        </div>

        {/* Right: Toggles & Cross-Platform Save Sync */}
        <div className="ink-panel p-4 flex flex-col gap-3">
          <div className="font-bold text-sm uppercase">Tùy Chọn Thị Giác & Trợ Năng</div>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Chế độ Bảo Vệ Mắt (Giảm chớp Impact Frame)</span>
            <input
              type="checkbox"
              checked={settings.eyeCareMode}
              onChange={(e) => onUpdate({ eyeCareMode: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Rung Viền Mực Line Boil (7 FPS cổ điển)</span>
            <input
              type="checkbox"
              checked={settings.lineBoil}
              onChange={(e) => onUpdate({ lineBoil: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Hiển Thị Bộ Đếm FPS Thời Gian Thực</span>
            <input
              type="checkbox"
              checked={settings.showFps}
              onChange={(e) => onUpdate({ showFps: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Tự Hạ 30 FPS Tiết Kiệm Pin Sau 3 Phút Nghỉ</span>
            <input
              type="checkbox"
              checked={settings.autoIdleSaver}
              onChange={(e) => onUpdate({ autoIdleSaver: e.target.checked })}
            />
          </label>

          <div className="p-3 border-2 border-black flex flex-col gap-2 mt-1" style={{ background: '#FFF7D6' }}>
            <div className="font-bold text-xs uppercase">Đồng Bộ Lưu Trữ Đa Nền Tảng (PC / Android / iOS)</div>
            <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
              Xuất hoặc nạp file JSON để chuyển toàn bộ tiến trình Ma Thần, Trang Bị & Cài đặt Âm thanh giữa các thiết bị.
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button className="ink-btn ink-btn-gold" onClick={onExportSave}>
                <Download size={14} /> Xuất File Lưu (JSON)
              </button>
              <button className="ink-btn ink-btn-cyan" onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} /> Nạp File Lưu (JSON)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <button className="ink-btn ink-btn-crimson mt-1" onClick={onResetSave}>
            <RotateCcw size={15} /> Đặt Lại Toàn Bộ Dữ Liệu
          </button>
        </div>
      </div>
    </div>
  );
};
