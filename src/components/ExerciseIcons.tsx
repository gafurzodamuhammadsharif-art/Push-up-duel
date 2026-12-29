import React from 'react';
import { Award, Flame, Shield, Swords, Target, Trophy, Zap } from 'lucide-react';
import type { ExerciseType, LeagueTier } from '../lib/competition';

export const EXERCISE_PALETTE: Record<
  ExerciseType,
  { tileBg: string; iconColor: string; playBg: string; playText: string; xpPerUnit: number }
> = {
  pushups: {
    tileBg: 'bg-[#10B981]/15 border border-[#10B981]/25',
    iconColor: '#34D399',
    playBg: 'bg-[#10B981] hover:bg-[#059669]',
    playText: 'text-[#051B14]',
    xpPerUnit: 12,
  },
  squats: {
    tileBg: 'bg-[#38BDF8]/15 border border-[#38BDF8]/25',
    iconColor: '#38BDF8',
    playBg: 'bg-[#38BDF8] hover:bg-[#0EA5E9]',
    playText: 'text-[#061E2E]',
    xpPerUnit: 10,
  },
  planks: {
    tileBg: 'bg-[#A78BFA]/15 border border-[#A78BFA]/25',
    iconColor: '#A78BFA',
    playBg: 'bg-[#A78BFA] hover:bg-[#8B5CF6]',
    playText: 'text-[#1B0D36]',
    xpPerUnit: 3,
  },
  situps: {
    tileBg: 'bg-[#FB923C]/15 border border-[#FB923C]/25',
    iconColor: '#FB923C',
    playBg: 'bg-[#FB923C] hover:bg-[#F97316]',
    playText: 'text-[#2B1203]',
    xpPerUnit: 10,
  },
  pullups: {
    tileBg: 'bg-[#F43F5E]/15 border border-[#F43F5E]/25',
    iconColor: '#FB7185',
    playBg: 'bg-[#FB7185] hover:bg-[#F43F5E]',
    playText: 'text-[#2B0710]',
    xpPerUnit: 25,
  },
};

export const ExerciseSilhouetteIcon: React.FC<{
  exercise: ExerciseType;
  className?: string;
  color?: string;
}> = ({ exercise, className = 'h-7 w-7', color }) => {
  const stroke = color ?? EXERCISE_PALETTE[exercise].iconColor;

  if (exercise === 'pushups') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <circle cx="27" cy="13" r="2.6" fill={stroke} />
        <path
          d="M6 23.5L13.5 18.5L23.5 15.5M22.5 16L24.5 23.5M14.5 18L13.5 23.5M4.5 23.5H9.5"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (exercise === 'squats') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <circle cx="20" cy="8.5" r="2.6" fill={stroke} />
        <path
          d="M19.5 12.5L16.5 19.5L23 22.5L21 29.5M16.5 19.5L11.5 22L13 29.5M18.5 13.5L26 15.5"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (exercise === 'planks') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <circle cx="27.5" cy="16" r="2.5" fill={stroke} />
        <path
          d="M5.5 23.5L14 20.5L24.5 18.5M23.5 18.8V24.5H27.5M5.5 23.5L4.5 25.5"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (exercise === 'situps') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <circle cx="15" cy="10.5" r="2.6" fill={stroke} />
        <path
          d="M13.5 14.5L11.5 23.5L20 20L24.5 26.5M12.5 16L19 14.5"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // pullups
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path d="M5 7.5H31" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="18" cy="13.5" r="2.5" fill={stroke} />
      <path
        d="M12.5 7.5L14.5 15.5M23.5 7.5L21.5 15.5M14.5 15.5H21.5M18 16V24.5M18 24.5L15.5 30.5M18 24.5L20.5 30.5"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const DuelEmblem: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dims =
    size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-10 w-10' : 'h-14 w-14';
  const iconDims =
    size === 'lg' ? 'h-8 w-8' : size === 'sm' ? 'h-5 w-5' : 'h-7 w-7';
  return (
    <div
      className={`${dims} relative flex shrink-0 items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-gradient-to-br from-[#2B2112] to-[#141824]`}
    >
      <Swords className={`${iconDims} text-[#F59E0B]`} />
    </div>
  );
};

export const QuestStageEmblem: React.FC<{
  exercise: ExerciseType;
  isCheckpoint: boolean;
  size?: 'sm' | 'md';
}> = ({ exercise, isCheckpoint, size = 'md' }) => {
  if (isCheckpoint) {
    return (
      <Trophy
        className={size === 'sm' ? 'h-5 w-5 text-[#F59E0B]' : 'h-7 w-7 text-[#F59E0B]'}
      />
    );
  }
  const palette = EXERCISE_PALETTE[exercise];
  return (
    <ExerciseSilhouetteIcon
      exercise={exercise}
      color={palette.iconColor}
      className={size === 'sm' ? 'h-6 w-6' : 'h-8 w-8'}
    />
  );
};

const TIER_COLORS: Record<LeagueTier, { border: string; bg: string; text: string }> = {
  Bronze: { border: 'border-[#CD7F32]/55', bg: 'bg-[#2A1C12]', text: 'text-[#E39E5C]' },
  Silver: { border: 'border-[#94A3B8]/55', bg: 'bg-[#1D2532]', text: 'text-[#CBD5E1]' },
  Gold: { border: 'border-[#F59E0B]/60', bg: 'bg-[#292010]', text: 'text-[#FBBF24]' },
  Platinum: { border: 'border-[#38BDF8]/60', bg: 'bg-[#112433]', text: 'text-[#38BDF8]' },
  Diamond: { border: 'border-[#818CF8]/60', bg: 'bg-[#1B1E3B]', text: 'text-[#A5B4FC]' },
  Master: { border: 'border-[#C084FC]/60', bg: 'bg-[#241638]', text: 'text-[#D8B4FE]' },
  Legend: { border: 'border-[#10B981]/70', bg: 'bg-[#0F2A22]', text: 'text-[#34D399]' },
};

export const TierCrestBadge: React.FC<{ tier: LeagueTier; label: string }> = ({ tier, label }) => {
  const c = TIER_COLORS[tier];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold tracking-wide whitespace-nowrap ${c.border} ${c.bg} ${c.text}`}
    >
      <Shield className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};

export const StatBadgeIcon: React.FC<{ kind: 'xp' | 'league' | 'streak' | 'target' | 'bolt' }> = ({
  kind,
}) => {
  if (kind === 'xp') return <Zap className="h-4 w-4 text-[#34D399]" />;
  if (kind === 'league') return <Shield className="h-4 w-4 text-[#38BDF8]" />;
  if (kind === 'streak') return <Flame className="h-4 w-4 text-[#FB923C]" />;
  if (kind === 'target') return <Target className="h-4 w-4 text-[#F59E0B]" />;
  return <Award className="h-4 w-4 text-[#F59E0B]" />;
};
