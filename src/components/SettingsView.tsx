import React, { useRef } from 'react';
import { Download, Monitor, RotateCcw, Upload, Volume2, VolumeX } from 'lucide-react';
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
    // Reset input so importing the same file again still triggers onChange
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="ink-panel p-4 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Monitor size={20} color="#0284C7" />
          <h2 className="font-display text-xl font-black uppercase">Graphics & Performance Settings</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge" style={{ background: loadLevel === 'Smooth' ? '#DCFCE7' : loadLevel === 'Heavy' ? '#FEF3C7' : '#FEE2E2' }}>
            Load: {loadLevel}
          </span>
          <span className="badge" style={{ background: '#0E0E11', color: '#00E5FF' }}>
            {actualFps} FPS {isIdlePowerSaver ? '(Idle Saver)' : ''}
          </span>
          <span className="badge">Scale: {renderScale}x · Ink: {outlineScale}x</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="ink-panel p-4 flex flex-col gap-3">
          <div className="font-bold text-sm uppercase">Resolution Scaling</div>
          <div className="flex items-center gap-2 flex-wrap">
            {(['FHD+', '2K', '4K'] as GraphicsSettings['resolution'][]).map((res) => (
              <button
                key={res}
                className={`ink-btn ${settings.resolution === res ? 'ink-btn-gold' : ''}`}
                onClick={() => onUpdate({ resolution: res })}
              >
                {res} {res === 'FHD+' ? '(1.0x)' : res === '2K' ? '(1.33x)' : '(2.0x)'}
              </button>
            ))}
          </div>
          <div className="text-xs font-mono-tech" style={{ color: '#555' }}>
            Normalized Ink Outline rule active: outlines scale proportionally so lines stay crisp at 2K/4K.
          </div>

          <div className="font-bold text-sm uppercase mt-2">FPS Target (Decoupled Animation)</div>
          <div className="flex items-center gap-2 flex-wrap">
            {([60, 90, 120, 144] as GraphicsSettings['targetFps'][]).map((fps) => (
              <button
                key={fps}
                className={`ink-btn ${settings.targetFps === fps ? 'ink-btn-cyan' : ''}`}
                onClick={() => onUpdate({ targetFps: fps })}
              >
                {fps} FPS
              </button>
            ))}
          </div>
          <div className="text-xs font-mono-tech" style={{ color: '#555' }}>
            Line Boil stays stepped at 7 FPS. Impact Frames & Hit-stop use real-time seconds (dt).
          </div>

          <div className="font-bold text-sm uppercase mt-2">VFX Quality</div>
          <div className="flex items-center gap-2">
            {(['Low', 'Med', 'High'] as GraphicsSettings['vfxQuality'][]).map((q) => (
              <button
                key={q}
                className={`ink-btn ${settings.vfxQuality === q ? 'ink-btn-crimson' : ''}`}
                onClick={() => onUpdate({ vfxQuality: q })}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="ink-panel p-4 flex flex-col gap-3">
          <div className="font-bold text-sm uppercase">Visual & Accessibility Toggles</div>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Eye-Care Mode (reduce Impact flash)</span>
            <input
              type="checkbox"
              checked={settings.eyeCareMode}
              onChange={(e) => onUpdate({ eyeCareMode: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Line Boil Shader (6–8 FPS ink jitter)</span>
            <input
              type="checkbox"
              checked={settings.lineBoil}
              onChange={(e) => onUpdate({ lineBoil: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Real-time FPS Counter HUD</span>
            <input
              type="checkbox"
              checked={settings.showFps}
              onChange={(e) => onUpdate({ showFps: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between p-2 border-2 border-black" style={{ background: '#F2EFE9', cursor: 'pointer' }}>
            <span className="text-sm font-bold">Auto-Idle Power Saver (30 FPS after 3m)</span>
            <input
              type="checkbox"
              checked={settings.autoIdleSaver}
              onChange={(e) => onUpdate({ autoIdleSaver: e.target.checked })}
            />
          </label>
          <button
            className="ink-btn"
            onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
          >
            {settings.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            Sound SFX: {settings.soundEnabled ? 'ON' : 'OFF'}
          </button>

          {/* Cross-Platform Save Sync (PC / Android / iOS) */}
          <div className="p-3 border-2 border-black flex flex-col gap-2 mt-1" style={{ background: '#FFF7D6' }}>
            <div className="font-bold text-xs uppercase">Cross-Platform Save Sync (JSON)</div>
            <div className="text-xs font-mono-tech" style={{ color: '#444' }}>
              Export or import your full progress file to sync between Windows PC, Android, and iOS.
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button className="ink-btn ink-btn-gold" onClick={onExportSave}>
                <Download size={14} /> Export Save (JSON)
              </button>
              <button className="ink-btn ink-btn-cyan" onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} /> Import Save (JSON)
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
            <RotateCcw size={15} /> Reset Save Data
          </button>
        </div>
      </div>
    </div>
  );
};
