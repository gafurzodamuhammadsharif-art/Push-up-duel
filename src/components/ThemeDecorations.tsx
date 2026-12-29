import React from 'react';
import { Check, Flower2, Snowflake, Sun, Sunset, Zap } from 'lucide-react';
import { APP_THEMES, THEME_META, type AppThemeId } from '../lib/themes';

interface ParticleSpec {
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: number;
  variant: 'primary' | 'soft';
}

const PARTICLES: ParticleSpec[] = [
  { left: 3, size: 11, duration: 15, delay: -2, opacity: 0.44, drift: 26, variant: 'primary' },
  { left: 8, size: 4.5, duration: 11, delay: -7, opacity: 0.36, drift: -18, variant: 'soft' },
  { left: 13, size: 5.5, duration: 13, delay: -4, opacity: 0.4, drift: 22, variant: 'soft' },
  { left: 19, size: 10.5, duration: 17, delay: -11, opacity: 0.36, drift: -28, variant: 'primary' },
  { left: 24, size: 4, duration: 10, delay: -1, opacity: 0.32, drift: 16, variant: 'soft' },
  { left: 29, size: 5, duration: 14, delay: -9, opacity: 0.38, drift: -20, variant: 'soft' },
  { left: 35, size: 9.5, duration: 16, delay: -6, opacity: 0.32, drift: 30, variant: 'primary' },
  { left: 41, size: 4, duration: 12, delay: -3, opacity: 0.34, drift: -16, variant: 'soft' },
  { left: 47, size: 6, duration: 15, delay: -12, opacity: 0.42, drift: 20, variant: 'soft' },
  { left: 53, size: 4, duration: 11, delay: -5, opacity: 0.3, drift: -24, variant: 'soft' },
  { left: 58, size: 12, duration: 18, delay: -14, opacity: 0.38, drift: 26, variant: 'primary' },
  { left: 64, size: 4.5, duration: 13, delay: -8, opacity: 0.36, drift: -18, variant: 'soft' },
  { left: 69, size: 5, duration: 14, delay: -2, opacity: 0.4, drift: 22, variant: 'soft' },
  { left: 74, size: 10, duration: 16, delay: -10, opacity: 0.34, drift: -26, variant: 'primary' },
  { left: 79, size: 4, duration: 12, delay: -6, opacity: 0.35, drift: 18, variant: 'soft' },
  { left: 84, size: 5.5, duration: 15, delay: -1, opacity: 0.4, drift: -22, variant: 'soft' },
  { left: 89, size: 11, duration: 17, delay: -13, opacity: 0.36, drift: 24, variant: 'primary' },
  { left: 94, size: 4, duration: 11, delay: -4, opacity: 0.36, drift: -16, variant: 'soft' },
  { left: 97, size: 5, duration: 13, delay: -9, opacity: 0.32, drift: -20, variant: 'soft' },
  { left: 16, size: 3.5, duration: 9.5, delay: -6, opacity: 0.28, drift: 14, variant: 'soft' },
  { left: 44, size: 3.5, duration: 10.5, delay: -7, opacity: 0.28, drift: -14, variant: 'soft' },
  { left: 71, size: 3.5, duration: 9.8, delay: -3, opacity: 0.3, drift: 15, variant: 'soft' },
];

const CrystalFlakeSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="block">
    <path
      d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07M12 5l-2 2m2-2l2 2M12 19l-2-2m2 2l2-2M5 12l2-2m-2 2l2 2M19 12l-2-2m2 2l-2 2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const SakuraPetalSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" className="block">
    <path
      d="M10 2C13.5 3.5 16.5 7 15.5 12C14.8 15.2 12.2 17.5 10 18C7.8 17.5 5.2 15.2 4.5 12C3.5 7 6.5 3.5 10 2Z"
      fill="currentColor"
      fillOpacity="0.88"
    />
    <path d="M10 2.5L10.8 5.2L9.2 5.2Z" fill="#0D0910" fillOpacity="0.28" />
  </svg>
);

const WinterHorizon: React.FC = () => (
  <svg
    viewBox="0 0 1440 200"
    preserveAspectRatio="xMidYMax slice"
    className="absolute inset-x-0 bottom-0 h-44 sm:h-56 w-full opacity-55"
    fill="none"
    aria-hidden="true"
  >
    {/* Distant arctic peaks */}
    <path
      d="M0 155 L140 72 L240 120 L390 48 L560 132 L720 64 L890 124 L1060 54 L1230 116 L1360 76 L1440 118 L1440 200 L0 200 Z"
      fill="url(#winterFarPeak)"
    />
    {/* Snow-lit ridge caps */}
    <path
      d="M140 72 L168 92 L152 96 L140 84 L122 98 Z M390 48 L430 78 L405 74 L390 66 L364 80 Z M720 64 L756 90 L734 86 L720 76 L695 92 Z M1060 54 L1102 84 L1076 78 L1060 70 L1028 84 Z"
      fill="#BAE6FD"
      fillOpacity="0.22"
    />
    {/* Frosted pine silhouettes */}
    <path
      d="M0 200 L0 165 L52 140 L74 165 L96 132 L118 168 L145 148 L168 175 L220 170 L280 156 L360 172 L450 158 L540 176 L640 166 L760 174 L860 158 L950 174 L1050 162 L1160 172 L1250 150 L1272 170 L1296 136 L1318 166 L1342 128 L1368 164 L1396 142 L1440 168 L1440 200 Z"
      fill="#0B1626"
    />
    {/* Subtle pine tree outlines left & right */}
    <g fill="#12263F">
      <path d="M84 186 L98 118 L112 186 Z" />
      <path d="M128 190 L146 106 L164 190 Z" />
      <path d="M1282 190 L1302 108 L1322 190 Z" />
      <path d="M1332 194 L1350 116 L1368 194 Z" />
    </g>
    <defs>
      <linearGradient id="winterFarPeak" x1="0" y1="48" x2="0" y2="200" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1E3A5F" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#070B12" stopOpacity="0.95" />
      </linearGradient>
    </defs>
  </svg>
);

const SakuraHorizon: React.FC = () => (
  <svg
    viewBox="0 0 1440 220"
    preserveAspectRatio="xMidYMax slice"
    className="absolute inset-x-0 bottom-0 h-48 sm:h-60 w-full opacity-60"
    fill="none"
    aria-hidden="true"
  >
    {/* Soft rose moon */}
    <circle cx="1160" cy="68" r="42" fill="#FBCFE8" fillOpacity="0.14" />
    <circle cx="1160" cy="68" r="32" fill="#F9A8D4" fillOpacity="0.12" />
    {/* Soft rolling hills */}
    <path
      d="M0 156 Q220 118 480 148 T980 138 T1440 152 L1440 220 L0 220 Z"
      fill="url(#sakuraHill)"
    />
    {/* Torii gate silhouette */}
    <g fill="#231024" fillOpacity="0.88" transform="translate(180, 108)">
      <path d="M-8 6 Q48 -4 104 6 L98 14 Q48 6 -2 14 Z" />
      <rect x="6" y="20" width="84" height="6" rx="2" />
      <rect x="18" y="14" width="8" height="66" rx="2" />
      <rect x="70" y="14" width="8" height="66" rx="2" />
      <rect x="44" y="12" width="8" height="12" />
    </g>
    {/* Sweeping sakura branch silhouette on right edge */}
    <path
      d="M1440 135 C1355 126, 1275 110, 1210 128 C1265 130, 1320 140, 1440 160 Z"
      fill="#261224"
    />
    <circle cx="1220" cy="122" r="26" fill="#F472B6" fillOpacity="0.16" />
    <circle cx="1265" cy="108" r="32" fill="#FBCFE8" fillOpacity="0.13" />
    <circle cx="1312" cy="116" r="28" fill="#F472B6" fillOpacity="0.14" />
    <circle cx="1360" cy="96" r="34" fill="#FBCFE8" fillOpacity="0.11" />
    <defs>
      <linearGradient id="sakuraHill" x1="0" y1="120" x2="0" y2="220" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3B1836" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#0D0910" stopOpacity="0.96" />
      </linearGradient>
    </defs>
  </svg>
);

const SunsetHorizon: React.FC = () => (
  <svg
    viewBox="0 0 1440 220"
    preserveAspectRatio="xMidYMax slice"
    className="absolute inset-x-0 bottom-0 h-48 sm:h-60 w-full opacity-65"
    fill="none"
    aria-hidden="true"
  >
    {/* Low glowing setting sun */}
    <circle cx="720" cy="126" r="88" fill="url(#sunsetSunGlow)" />
    <circle cx="720" cy="126" r="46" fill="#FBBF24" fillOpacity="0.22" />
    {/* Far canyon mesas */}
    <path
      d="M0 148 L120 148 L155 112 L290 112 L322 142 L510 142 L560 124 L650 124 L680 146 L840 146 L885 118 L1045 118 L1085 144 L1260 144 L1305 108 L1440 108 L1440 220 L0 220 Z"
      fill="#3A1A10"
      fillOpacity="0.62"
    />
    {/* Foreground ridge */}
    <path
      d="M0 176 Q260 148 540 172 T1120 164 T1440 176 L1440 220 L0 220 Z"
      fill="#1A0E0A"
      fillOpacity="0.92"
    />
    <defs>
      <radialGradient id="sunsetSunGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
        <stop offset="65%" stopColor="#FB7185" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#0E0A08" stopOpacity="0" />
      </radialGradient>
    </defs>
  </svg>
);

export const ThemeBackdrop: React.FC<{ theme: AppThemeId; active?: boolean }> = ({
  theme,
  active = true,
}) => {
  if (!active) return null;

  if (theme === 'classic') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
    );
  }

  if (theme === 'light') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(15,23,42,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.035) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-72"
          style={{
            background:
              'radial-gradient(58% 100% at 18% 0%, rgba(14,165,233,0.11) 0%, rgba(14,165,233,0) 70%), radial-gradient(54% 95% at 84% 0%, rgba(16,185,129,0.09) 0%, rgba(16,185,129,0) 70%)',
          }}
        />
      </div>
    );
  }

  const auroraBg =
    theme === 'winter'
      ? 'radial-gradient(62% 100% at 22% 0%, rgba(56, 189, 248, 0.16) 0%, rgba(56, 189, 248, 0) 70%), radial-gradient(52% 90% at 82% 0%, rgba(186, 230, 253, 0.12) 0%, rgba(186, 230, 253, 0) 68%)'
      : theme === 'sakura'
        ? 'radial-gradient(62% 100% at 20% 0%, rgba(244, 114, 182, 0.16) 0%, rgba(244, 114, 182, 0) 70%), radial-gradient(52% 90% at 80% 0%, rgba(251, 207, 232, 0.11) 0%, rgba(251, 207, 232, 0) 68%)'
        : 'radial-gradient(68% 100% at 25% 0%, rgba(245, 158, 11, 0.17) 0%, rgba(245, 158, 11, 0) 70%), radial-gradient(55% 95% at 78% 0%, rgba(251, 113, 133, 0.13) 0%, rgba(251, 113, 133, 0) 68%)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div className="absolute inset-x-0 top-0 h-80 opacity-90" style={{ background: auroraBg }} />

      {/* Structurally distinct horizon silhouette per theme */}
      {theme === 'winter' && <WinterHorizon />}
      {theme === 'sakura' && <SakuraHorizon />}
      {theme === 'sunset' && <SunsetHorizon />}

      {theme === 'winter' &&
        PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="winter-flake absolute top-0 text-[#E0F2FE]"
            style={
              {
                left: `${p.left}%`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                '--flake-opacity': `${p.opacity}`,
                '--flake-drift': `${p.drift}px`,
              } as React.CSSProperties
            }
          >
            {p.variant === 'primary' ? (
              <CrystalFlakeSvg size={p.size} />
            ) : (
              <span
                className="block rounded-full bg-[#E0F2FE] shadow-[0_0_6px_rgba(186,230,253,0.55)]"
                style={{ width: p.size, height: p.size }}
              />
            )}
          </span>
        ))}

      {theme === 'sakura' &&
        PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="sakura-petal absolute top-0"
            style={
              {
                left: `${p.left}%`,
                color: p.variant === 'primary' ? '#F472B6' : '#FBCFE8',
                animationDuration: `${p.duration + 1.5}s`,
                animationDelay: `${p.delay}s`,
                '--flake-opacity': `${Math.min(0.62, p.opacity + 0.12)}`,
                '--flake-drift': `${p.drift * 1.4}px`,
              } as React.CSSProperties
            }
          >
            <SakuraPetalSvg size={p.variant === 'primary' ? p.size + 2 : p.size + 4} />
          </span>
        ))}

      {theme === 'sunset' &&
        PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="sunset-ember absolute bottom-0"
            style={
              {
                left: `${p.left}%`,
                animationDuration: `${p.duration * 0.9}s`,
                animationDelay: `${p.delay}s`,
                '--flake-opacity': `${Math.min(0.7, p.opacity + 0.2)}`,
                '--flake-drift': `${p.drift * 0.85}px`,
              } as React.CSSProperties
            }
          >
            <span
              className="block rounded-full"
              style={{
                width: p.variant === 'primary' ? 5 : 3.5,
                height: p.variant === 'primary' ? 5 : 3.5,
                background: p.variant === 'primary' ? '#FBBF24' : '#FB7185',
                boxShadow:
                  p.variant === 'primary'
                    ? '0 0 8px rgba(251, 191, 36, 0.7)'
                    : '0 0 6px rgba(251, 113, 133, 0.6)',
              }}
            />
          </span>
        ))}
    </div>
  );
};

const WINTER_BULBS = [
  { x: 40, y: 7.5, color: '#BAE6FD', delay: '0s', dur: '3.2s' },
  { x: 110, y: 9.5, color: '#FDE68A', delay: '0.8s', dur: '2.8s' },
  { x: 185, y: 6.5, color: '#E0F2FE', delay: '1.4s', dur: '3.6s' },
  { x: 260, y: 9, color: '#38BDF8', delay: '0.3s', dur: '3.1s' },
  { x: 335, y: 6, color: '#FEF3C7', delay: '1.9s', dur: '2.9s' },
  { x: 410, y: 9.5, color: '#BAE6FD', delay: '0.6s', dur: '3.4s' },
  { x: 485, y: 6.5, color: '#FDE68A', delay: '1.2s', dur: '3.0s' },
  { x: 560, y: 9, color: '#E0F2FE', delay: '2.1s', dur: '3.5s' },
  { x: 635, y: 6, color: '#38BDF8', delay: '0.5s', dur: '2.7s' },
  { x: 710, y: 9.5, color: '#FEF3C7', delay: '1.6s', dur: '3.3s' },
  { x: 785, y: 6.5, color: '#BAE6FD', delay: '0.9s', dur: '3.2s' },
  { x: 860, y: 9, color: '#FDE68A', delay: '1.8s', dur: '2.9s' },
  { x: 935, y: 6.5, color: '#E0F2FE', delay: '0.2s', dur: '3.6s' },
  { x: 1010, y: 9.5, color: '#38BDF8', delay: '1.1s', dur: '3.1s' },
  { x: 1085, y: 6.5, color: '#FEF3C7', delay: '2.0s', dur: '3.0s' },
  { x: 1160, y: 9, color: '#BAE6FD', delay: '0.4s', dur: '3.4s' },
];

const SAKURA_BULBS = WINTER_BULBS.map((b, i) => ({
  ...b,
  color: i % 3 === 0 ? '#F472B6' : i % 3 === 1 ? '#FBCFE8' : '#FDE68A',
}));

export const ThemeHeaderGarland: React.FC<{ theme: AppThemeId }> = ({ theme }) => {
  if (theme === 'classic') return null;

  if (theme === 'light') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(14,165,233,0) 0%, rgba(14,165,233,0.5) 35%, rgba(16,185,129,0.55) 65%, rgba(16,185,129,0) 100%)',
        }}
      />
    );
  }

  if (theme === 'sunset') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(245,158,11,0) 0%, rgba(251,191,36,0.9) 28%, rgba(251,113,133,0.92) 72%, rgba(251,113,133,0) 100%)',
        }}
      />
    );
  }

  const bulbs = theme === 'winter' ? WINTER_BULBS : SAKURA_BULBS;
  const lineStops =
    theme === 'winter'
      ? ['rgba(56,189,248,0)', 'rgba(186,230,253,0.75)', 'rgba(255,255,255,0.85)']
      : ['rgba(244,114,182,0)', 'rgba(251,207,232,0.75)', 'rgba(244,114,182,0.9)'];
  const cordColor =
    theme === 'winter' ? 'rgba(186,230,253,0.28)' : 'rgba(251,207,232,0.28)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-[11px] h-3 overflow-hidden"
    >
      <svg
        viewBox="0 0 1200 14"
        preserveAspectRatio="none"
        className="h-full w-full block"
        fill="none"
      >
        <path d="M0 1 H1200" stroke={`url(#themeLine_${theme})`} strokeWidth="1.2" opacity="0.78" />
        <path
          d="M0 1 Q75 13 150 1 Q225 13 300 1 Q375 13 450 1 Q525 13 600 1 Q675 13 750 1 Q825 13 900 1 Q975 13 1050 1 Q1125 13 1200 1"
          stroke={cordColor}
          strokeWidth="0.9"
        />
        {bulbs.map((b, i) => (
          <g key={i}>
            <circle
              cx={b.x}
              cy={b.y}
              r="3.2"
              fill={b.color}
              opacity="0.22"
              className="winter-bulb"
              style={{ animationDelay: b.delay, animationDuration: b.dur }}
            />
            <circle
              cx={b.x}
              cy={b.y}
              r="1.7"
              fill={b.color}
              className="winter-bulb"
              style={{ animationDelay: b.delay, animationDuration: b.dur }}
            />
          </g>
        ))}
        <defs>
          <linearGradient id={`themeLine_${theme}`} x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={lineStops[0]} />
            <stop offset="25%" stopColor={lineStops[1]} />
            <stop offset="50%" stopColor={lineStops[2]} />
            <stop offset="75%" stopColor={lineStops[1]} />
            <stop offset="100%" stopColor={lineStops[0]} />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

export const ThemeCardAccent: React.FC<{ theme: AppThemeId }> = ({ theme }) => {
  if (theme === 'classic') return null;

  if (theme === 'winter') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 240 16"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -top-[1px] right-4 h-3.5 w-36 sm:w-44 opacity-90"
      >
        <path
          d="M0 1 C28 1, 34 7, 56 7 C82 7, 88 2, 118 2 C148 2, 158 10, 184 9 C206 8, 214 1, 240 1 Z"
          fill="url(#snowCapFill)"
        />
        <path
          d="M12 1.5 C34 1.5, 38 6.5, 56 6.5 C80 6.5, 86 2.5, 118 2.5"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="snowCapFill" x1="0" y1="0" x2="0" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(240,249,255,0.92)" />
            <stop offset="100%" stopColor="rgba(186,230,253,0.28)" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  if (theme === 'sakura') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 28"
        fill="none"
        className="pointer-events-none absolute top-0 right-3 h-7 w-40 opacity-85"
      >
        <path
          d="M180 2 C145 4, 118 11, 86 13 C62 15, 38 14, 16 18"
          stroke="rgba(244,114,182,0.45)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="142" cy="6" r="4" fill="#FBCFE8" opacity="0.82" />
        <circle cx="116" cy="12" r="3" fill="#F472B6" opacity="0.85" />
        <circle cx="88" cy="13" r="4.2" fill="#FBCFE8" opacity="0.78" />
        <circle cx="60" cy="15" r="2.6" fill="#F472B6" opacity="0.75" />
        <circle cx="38" cy="17" r="3.2" fill="#FCE7F3" opacity="0.72" />
      </svg>
    );
  }

  if (theme === 'light') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-[2px] rounded-full"
        style={{
          background:
            'linear-gradient(90deg, rgba(14,165,233,0) 0%, rgba(14,165,233,0.65) 40%, rgba(16,185,129,0.65) 65%, rgba(16,185,129,0) 100%)',
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-6 top-0 h-[2px] rounded-full opacity-90"
      style={{
        background:
          'linear-gradient(90deg, rgba(245,158,11,0) 0%, rgba(251,191,36,0.9) 35%, rgba(251,113,133,0.9) 65%, rgba(251,113,133,0) 100%)',
      }}
    />
  );
};

export const ThemeIcon: React.FC<{ theme: AppThemeId; className?: string }> = ({
  theme,
  className = 'h-4 w-4',
}) => {
  if (theme === 'winter') return <Snowflake className={className} />;
  if (theme === 'sakura') return <Flower2 className={className} />;
  if (theme === 'sunset') return <Sunset className={className} />;
  if (theme === 'light') return <Sun className={className} />;
  return <Zap className={className} />;
};

export const ThemeSeasonAccent: React.FC<{ theme: AppThemeId; label: string }> = ({
  theme,
  label,
}) => {
  if (theme === 'classic' || !label) return null;
  const meta = THEME_META[theme];
  return (
    <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.accentTextClass}`}>
      <ThemeIcon theme={theme} className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </div>
  );
};

interface ThemeLabels {
  name: string;
  desc: string;
}

const ThemeMiniScene: React.FC<{ id: AppThemeId }> = ({ id }) => {
  if (id === 'winter') {
    return (
      <svg viewBox="0 0 80 34" className="h-full w-full block" preserveAspectRatio="none" aria-hidden="true">
        <rect width="80" height="34" fill="#07111F" />
        <path d="M0 30 L18 14 L34 24 L52 10 L70 24 L80 18 L80 34 L0 34 Z" fill="#173859" />
        <circle cx="16" cy="8" r="1.3" fill="#E0F2FE" />
        <circle cx="42" cy="6" r="1" fill="#BAE6FD" />
        <circle cx="64" cy="9" r="1.4" fill="#E0F2FE" />
      </svg>
    );
  }
  if (id === 'sakura') {
    return (
      <svg viewBox="0 0 80 34" className="h-full w-full block" preserveAspectRatio="none" aria-hidden="true">
        <rect width="80" height="34" fill="#140B18" />
        <circle cx="60" cy="11" r="7" fill="#FBCFE8" fillOpacity="0.45" />
        <path d="M0 28 Q26 19 52 26 T80 24 L80 34 L0 34 Z" fill="#3B1836" />
        <path d="M16 14 H34 M20 14 V28 M30 14 V28" stroke="#F472B6" strokeWidth="1.6" />
      </svg>
    );
  }
  if (id === 'sunset') {
    return (
      <svg viewBox="0 0 80 34" className="h-full w-full block" preserveAspectRatio="none" aria-hidden="true">
        <rect width="80" height="34" fill="#1A0E09" />
        <circle cx="40" cy="19" r="9" fill="#F59E0B" fillOpacity="0.6" />
        <path d="M0 24 L18 24 L24 18 L34 18 L40 25 L56 25 L62 19 L80 19 L80 34 L0 34 Z" fill="#451A0D" />
      </svg>
    );
  }
  if (id === 'light') {
    return (
      <svg viewBox="0 0 80 34" className="h-full w-full block" preserveAspectRatio="none" aria-hidden="true">
        <rect width="80" height="34" fill="#F1F5F9" />
        <path d="M0 17 H80 M26 0 V34 M54 0 V34" stroke="#CBD5E1" strokeWidth="0.9" />
        <circle cx="62" cy="10" r="5" fill="#0EA5E9" fillOpacity="0.35" />
        <rect x="8" y="21" width="38" height="7" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 34" className="h-full w-full block" preserveAspectRatio="none" aria-hidden="true">
      <rect width="80" height="34" fill="#0A0D12" />
      <rect x="8" y="20" width="64" height="5" rx="2.5" fill="#10B981" fillOpacity="0.3" />
      <circle cx="18" cy="11" r="1.4" fill="#34D399" />
      <circle cx="38" cy="11" r="1.4" fill="#34D399" fillOpacity="0.5" />
      <circle cx="58" cy="11" r="1.4" fill="#34D399" fillOpacity="0.3" />
    </svg>
  );
};

export const ThemePickerGrid: React.FC<{
  value: AppThemeId;
  onSelect: (theme: AppThemeId) => void;
  labels: Record<AppThemeId, ThemeLabels>;
}> = ({ value, onSelect, labels }) => {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
      {APP_THEMES.map((id) => {
        const meta = THEME_META[id];
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(id)}
            className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all min-h-[106px] ${
              active
                ? 'border-[#10B981]/80 bg-white/[0.06] ring-1 ring-[#10B981]/35'
                : 'border-white/[0.08] bg-[#0E131D]/80 hover:border-white/25 hover:bg-white/[0.03]'
            }`}
          >
            <div className="theme-preserve-dark relative h-12 w-full overflow-hidden border-b border-white/[0.08]">
              <ThemeMiniScene id={id} />
              <span
                className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-lg border border-white/20 text-white"
                style={{ background: meta.swatchGradient }}
              >
                <ThemeIcon theme={id} className={`h-3 w-3 ${id === 'light' ? 'text-slate-900' : 'text-white'}`} />
              </span>
              {active && (
                <span
                  className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-[#05080D]"
                  style={{ backgroundColor: meta.accentHex }}
                >
                  <Check className="h-3 w-3 stroke-[3] text-white" />
                </span>
              )}
            </div>
            <div className="min-w-0 p-2.5">
              <p className="text-xs font-bold text-white truncate">{labels[id].name}</p>
              <p className="text-[11px] leading-tight text-[#8F96A8] line-clamp-1">
                {labels[id].desc}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export const ThemeQuickBar: React.FC<{
  value: AppThemeId;
  onSelect: (theme: AppThemeId) => void;
  labels: Record<AppThemeId, ThemeLabels>;
}> = ({ value, onSelect, labels }) => {
  return (
    <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#0E131D]/85 p-1 backdrop-blur-md">
      {APP_THEMES.map((id) => {
        const meta = THEME_META[id];
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-label={labels[id].name}
            title={labels[id].name}
            aria-pressed={active}
            onClick={() => onSelect(id)}
            className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
              active
                ? `${id === 'light' ? 'text-slate-900' : 'text-white'} ring-1 ring-white/40`
                : 'text-[#8F96A8] hover:text-white'
            }`}
            style={active ? { background: meta.swatchGradient } : undefined}
          >
            <ThemeIcon theme={id} className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
};
