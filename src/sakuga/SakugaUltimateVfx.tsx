import React, { memo } from 'react';
import { getHeroVisual } from '../data/heroVisualCatalog';

interface UltimateVfxProps {
  heroId: number;
  phase: 'impact' | 'resolve';
  enemy?: boolean;
  eyeCareMode?: boolean;
}

const ELEMENT_PARTICLE_PATHS = {
  Fire: 'M0,0 Q-7,-8 0,-18 Q4,-10 7,-14 Q8,-4 0,0 Z',
  Wind: 'M-20,2 Q2,-10 22,-4 Q2,-3 -20,2 Z',
  Lightning: 'M-2,6 L6,-6 L0,-6 L8,-18 L-6,-2 L0,-2 Z',
  Water: 'M0,-16 C-10,-4 -8,4 0,4 C8,4 10,-4 0,-16 Z',
  Light: 'M0,-15 L3,-3 L15,0 L3,3 L0,15 L-3,3 L-15,0 L-3,-3 Z',
  Dark: 'M-6,4 Q-12,-8 2,-16 Q8,-20 4,-26 Q18,-16 6,-4 Z',
} as const;

/**
 * On-Field Sakuga Impact Spikes (0.12s) & Resolution Ultimate VFX:
 * - Custom bespoke choreography for #1 Baal, #37 Phenex, #34 Furfur, #70 Seere
 * - Full Element (6) × Role (5) Sakuga Finisher Matrix for all other 68 Demons!
 */
export const SakugaUltimateVfx: React.FC<UltimateVfxProps> = memo(function SakugaUltimateVfx({
  heroId,
  phase,
  enemy = false,
  eyeCareMode = false,
}) {
  const v = getHeroVisual(heroId);

  // Phase 3 (0.12s): Binary B&W + 1 Elemental Accent Color Impact Spikes
  if (phase === 'impact') {
    return (
      <div
        className="arena-ultimate-overlay"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 78,
          pointerEvents: 'none',
          transform: enemy ? 'scaleX(-1)' : undefined,
        }}
      >
        <svg viewBox="0 0 1000 480" preserveAspectRatio="none" width="100%" height="100%">
          {!eyeCareMode && (
            <rect x="0" y="0" width="1000" height="480" fill="#0E0E11" opacity="0.26" />
          )}
          {/* Single-accent Sakuga impact flash rays */}
          <path
            d="M0,70 L390,215 L310,130 L560,240 L210,185 Z M1000,390 L610,255 L690,335 L460,235 L820,300 Z M840,0 L560,210 L650,190 L490,260 L720,90 Z M150,480 L450,265 L370,305 L530,225 L280,410 Z"
            fill={v.accent}
            opacity={eyeCareMode ? 0.55 : 0.95}
          />
          <line
            x1="40"
            y1="380"
            x2="960"
            y2="110"
            stroke="#FFFFFF"
            strokeWidth={eyeCareMode ? '4' : '10'}
            opacity={eyeCareMode ? 0.5 : 0.92}
          />
        </svg>
      </div>
    );
  }

  // Phase 4 (Resolution): Signature Hero Finishers + Element × Role Matrix
  const particlePath = ELEMENT_PARTICLE_PATHS[v.element];

  return (
    <div
      className="arena-ultimate-overlay ultimate-resolve-anim"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 76,
        pointerEvents: 'none',
        transform: enemy ? 'scaleX(-1)' : undefined,
      }}
    >
      <svg viewBox="0 0 1000 480" preserveAspectRatio="none" width="100%" height="100%">
        {/* #1 BAAL — Eclipse of the Triad (Shadow Legion Swarm + Sovereign Slash) */}
        {heroId === 1 && (
          <g>
            {Array.from({ length: 24 }, (_, i) => {
              const x = 360 + (i % 6) * 102;
              const y = 110 + Math.floor(i / 6) * 76 + (i % 2) * 18;
              return (
                <g key={i} transform={`translate(${x}, ${y}) rotate(-12)`}>
                  <path
                    d="M-75,6 L28,-10 L58,0 L24,12 Z"
                    fill="#0E0E11"
                    stroke={v.accent}
                    strokeWidth="3"
                  />
                  <circle cx="24" cy="0" r="4" fill="#FFD000" />
                </g>
              );
            })}
            <path
              d="M280,380 C480,120 740,80 960,190 C740,150 520,220 280,380 Z"
              fill={v.accent}
              stroke="#0E0E11"
              strokeWidth="4"
            />
          </g>
        )}

        {/* #37 PHENEX — Immortal Songflame (Diving Crimson-Gold Phoenix + Plume Burst) */}
        {heroId === 37 && (
          <g>
            <path
              d="M180,30 L680,290 L610,335 L140,80 Z"
              fill="#FFD000"
              opacity="0.65"
            />
            <g transform="translate(650, 275) rotate(26) scale(1.65)">
              <path
                d="M-90,-15 Q-35,-75 20,-20 L58,0 L20,20 Q-35,75 -90,15 L-40,0 Z"
                fill="#E62020"
                stroke="#0E0E11"
                strokeWidth="3"
              />
              <path d="M-55,-8 L38,0 L-55,8 Z" fill="#FFD000" />
            </g>
            {Array.from({ length: 18 }, (_, i) => {
              const ang = (i * 20 * Math.PI) / 180;
              const cx = 670 + Math.cos(ang) * (70 + (i % 3) * 45);
              const cy = 285 + Math.sin(ang) * (45 + (i % 3) * 32);
              return (
                <path
                  key={i}
                  d={ELEMENT_PARTICLE_PATHS.Fire}
                  transform={`translate(${cx.toFixed(0)}, ${cy.toFixed(0)}) scale(1.8)`}
                  fill={i % 2 === 0 ? '#FFD000' : '#E62020'}
                  stroke="#0E0E11"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>
        )}

        {/* #34 FURFUR — Tempest of the Antlered Earl (6 Sky-Splitting Thunder Pillars) */}
        {heroId === 34 && (
          <g>
            {[520, 610, 695, 775, 855, 925].map((tx, idx) => (
              <g key={idx} transform={`translate(${tx}, 0)`}>
                <path
                  d="M-12,0 L-36,145 L-4,132 L-28,275 L6,255 L-18,430 L38,230 L8,244 L42,110 L10,124 L32,0 Z"
                  fill="#FFFFFF"
                  stroke="#00E5FF"
                  strokeWidth="6"
                />
                <ellipse cx="0" cy="422" rx="46" ry="14" fill="#00E5FF" opacity="0.55" />
              </g>
            ))}
          </g>
        )}

        {/* #70 SEERE — Pegasus Starlight Crossing (5-Stroke Silver-Gold Z-Slash) */}
        {heroId === 70 && (
          <g>
            <polyline
              points="220,340 620,95 470,385 880,115 680,410 960,235"
              fill="none"
              stroke="#0E0E11"
              strokeWidth="18"
              strokeLinejoin="round"
            />
            <polyline
              points="220,340 620,95 470,385 880,115 680,410 960,235"
              fill="none"
              stroke="#FFD000"
              strokeWidth="10"
              strokeLinejoin="round"
            />
            <polyline
              points="220,340 620,95 470,385 880,115 680,410 960,235"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* ALL OTHER 68 DEMONS — Element (6) × Role (5) Bespoke Sakuga Matrix */}
        {![1, 34, 37, 70].includes(heroId) && (
          <g>
            {/* Role Choreography Layer */}
            {v.role === 'Tanker' && (
              // Colossal Fortress Bastion Slam & Team Barrier Dome
              <g>
                <ellipse cx="340" cy="330" rx="220" ry="95" fill={v.accent} opacity="0.18" stroke={v.accent} strokeWidth="5" />
                <g transform="translate(660, 260)">
                  <path
                    d="M-70,-95 L0,-125 L70,-95 L58,35 L0,105 L-58,35 Z"
                    fill="#0E0E11"
                    stroke={v.accent}
                    strokeWidth="6"
                  />
                  <path d="M-45,-70 L0,-92 L45,-70 L36,20 L0,72 L-36,20 Z" fill={v.secondary} opacity="0.85" />
                </g>
              </g>
            )}

            {v.role === 'Bruiser' && (
              // Savage Cross-Rending Twin Sakuga Cleaves
              <g>
                <path
                  d="M420,95 C620,165 780,275 930,405 C750,315 590,215 420,95 Z"
                  fill={v.accent}
                  stroke="#0E0E11"
                  strokeWidth="5"
                />
                <path
                  d="M420,405 C620,315 780,195 935,90 C790,235 620,335 420,405 Z"
                  fill={v.secondary}
                  stroke="#0E0E11"
                  strokeWidth="5"
                />
              </g>
            )}

            {v.role === 'DPS' && (
              // High-Velocity Multi-Lance / Meteor Barrage into Enemy Formation
              <g>
                {[0, 1, 2, 3, 4].map((idx) => {
                  const x1 = 260 + idx * 45;
                  const y1 = 60 + (idx % 2) * 35;
                  const x2 = 600 + idx * 72;
                  const y2 = 210 + idx * 46;
                  return (
                    <g key={idx}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0E0E11" strokeWidth="14" strokeLinecap="round" />
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={v.accent} strokeWidth="8" strokeLinecap="round" />
                      <circle cx={x2} cy={y2} r="28" fill={v.secondary} stroke="#0E0E11" strokeWidth="3" opacity="0.88" />
                    </g>
                  );
                })}
              </g>
            )}

            {v.role === 'Control' && (
              // Binding Goetia Hex Seal & Abyssal Chains over Enemy Side
              <g transform="translate(720, 290)">
                <ellipse cx="0" cy="40" rx="210" ry="74" fill="none" stroke={v.accent} strokeWidth="6" strokeDasharray="18 10" />
                <ellipse cx="0" cy="40" rx="155" ry="52" fill={v.accent} opacity="0.22" stroke="#0E0E11" strokeWidth="3" />
                {[-130, -45, 45, 130].map((cx, i) => (
                  <g key={i} transform={`translate(${cx}, 0)`}>
                    <line x1="-24" y1="-150" x2="18" y2="65" stroke="#0E0E11" strokeWidth="7" strokeDasharray="12 6" />
                    <line x1="-24" y1="-150" x2="18" y2="65" stroke={v.secondary} strokeWidth="3.5" strokeDasharray="12 6" />
                  </g>
                ))}
              </g>
            )}

            {v.role === 'Support' && (
              // Grand Lemegeton Sanctum Pillar & Dual Wave
              <g>
                <g transform="translate(260, 310)">
                  <ellipse cx="0" cy="35" rx="195" ry="66" fill={v.secondary} opacity="0.26" stroke={v.accent} strokeWidth="5" />
                  <rect x="-85" y="-260" width="170" height="295" fill={v.accent} opacity="0.22" />
                </g>
                <path
                  d="M320,250 Q560,140 880,260 Q580,220 320,250 Z"
                  fill={v.accent}
                  stroke="#0E0E11"
                  strokeWidth="3.5"
                />
              </g>
            )}

            {/* Elemental Particle Burst Layer */}
            {Array.from({ length: 16 }, (_, i) => {
              const px = 490 + ((i * 73) % 440);
              const py = 110 + ((i * 59) % 290);
              return (
                <path
                  key={i}
                  d={particlePath}
                  transform={`translate(${px}, ${py}) rotate(${(i * 47) % 360}) scale(${1.2 + (i % 3) * 0.45})`}
                  fill={i % 2 === 0 ? v.accent : v.secondary}
                  stroke="#0E0E11"
                  strokeWidth="1.6"
                />
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
});
