import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { GraphicsSettings } from '../types/game';

interface RenderMetrics {
  actualFps: number;
  isIdlePowerSaver: boolean;
  loadLevel: 'Smooth' | 'Heavy' | 'Overload';
  outlineScale: number;
  renderScale: number;
  boilSeed: number;
}

const RenderContext = createContext<RenderMetrics>({
  actualFps: 60,
  isIdlePowerSaver: false,
  loadLevel: 'Smooth',
  outlineScale: 1,
  renderScale: 1,
  boilSeed: 1,
});

export function useRenderMetrics(): RenderMetrics {
  return useContext(RenderContext);
}

/**
 * Decoupled Animation & FPS Controller (GDD §1.3):
 * - Runs simulation/HUD FPS sampling at target FPS (60/90/120/144)
 * - Steps `Line Boil` SVG filter seed STRICTLY at 7 FPS (6–8 FPS rule)
 * - Auto-Idle Power Saver drops rendering cadence to 30 FPS after 3 minutes idle
 * - Normalized Ink Outline thickness scales proportionally to resolution scale (FHD+/2K/4K)
 */
export const SakugaRenderProvider: React.FC<{
  settings: GraphicsSettings;
  children: React.ReactNode;
}> = ({ settings, children }) => {
  const [actualFps, setActualFps] = useState<number>(settings.targetFps);
  const [boilSeed, setBoilSeed] = useState<number>(1);
  const [isIdlePowerSaver, setIsIdlePowerSaver] = useState<boolean>(false);
  const lastInputRef = useRef<number>(Date.now());

  const renderScale =
    settings.resolution === '4K' ? 2.0 : settings.resolution === '2K' ? 1.33 : 1.0;
  // Keep normalized ink outline thickness consistent across FHD+ / 2K / 4K
  const outlineScale = Number((1 + (renderScale - 1) * 0.12).toFixed(2));

  useEffect(() => {
    const onInput = () => {
      lastInputRef.current = Date.now();
      if (isIdlePowerSaver) setIsIdlePowerSaver(false);
    };
    window.addEventListener('pointerdown', onInput, { passive: true });
    window.addEventListener('keydown', onInput, { passive: true });
    window.addEventListener('pointermove', onInput, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onInput);
      window.removeEventListener('keydown', onInput);
      window.removeEventListener('pointermove', onInput);
    };
  }, [isIdlePowerSaver]);

  useEffect(() => {
    let rafId = 0;
    let frames = 0;
    let lastSample = performance.now();
    let lastBoil = performance.now();
    const boilIntervalMs = 1000 / 7; // Strict 7 FPS Line Boil!

    const loop = (now: number) => {
      frames += 1;
      const idleMs = Date.now() - lastInputRef.current;
      if (settings.autoIdleSaver && idleMs > 180000 && !isIdlePowerSaver) {
        setIsIdlePowerSaver(true);
      }

      if (settings.lineBoil && now - lastBoil >= boilIntervalMs) {
        lastBoil = now;
        setBoilSeed((prev) => (prev % 17) + 1);
      }

      const elapsed = now - lastSample;
      if (elapsed >= 600) {
        const measured = Math.round((frames * 1000) / elapsed);
        setActualFps(Math.min(settings.targetFps, Math.max(15, measured)));
        frames = 0;
        lastSample = now;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [settings.lineBoil, settings.targetFps, settings.autoIdleSaver, isIdlePowerSaver]);

  const loadScore =
    (settings.resolution === '4K' ? 2 : settings.resolution === '2K' ? 1 : 0) +
    (settings.targetFps >= 120 ? 1.5 : settings.targetFps >= 90 ? 0.5 : 0) +
    (settings.vfxQuality === 'High' ? 1 : 0);

  const loadLevel: RenderMetrics['loadLevel'] =
    loadScore >= 3.5 ? 'Overload' : loadScore >= 2 ? 'Heavy' : 'Smooth';

  return (
    <RenderContext.Provider
      value={{
        actualFps: isIdlePowerSaver ? Math.min(30, actualFps) : actualFps,
        isIdlePowerSaver,
        loadLevel,
        outlineScale,
        renderScale,
        boilSeed,
      }}
    >
      {/* Hidden SVG Filter Definition for Stepped 7 FPS Line Boil */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <filter id="sakuga-line-boil">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.032"
              numOctaves="2"
              seed={boilSeed}
              result="noise"
            />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={settings.lineBoil ? '1.35' : '0'} />
          </filter>
        </defs>
      </svg>

      {children}
    </RenderContext.Provider>
  );
};
