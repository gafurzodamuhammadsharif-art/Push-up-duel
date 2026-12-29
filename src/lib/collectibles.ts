import type { LeagueTier } from './competition';

export type CollectibleRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type CollectibleSlot = 'weapon' | 'gear' | 'emblem';

export interface CollectibleDefinition {
  id: string;
  rarity: CollectibleRarity;
  slot: CollectibleSlot;
  season?: 'winter';
  purchasable: false;
  targetValue: number;
  metric:
    | 'verifiedSessions'
    | 'verifiedReps'
    | 'bestStreak'
    | 'highFormSessions'
    | 'wins'
    | 'level'
    | 'questStages'
    | 'leagueTier';
}

export interface AthleteUnlockStats {
  verifiedSessions: number;
  verifiedReps: number;
  bestStreak: number;
  highFormSessions: number;
  wins: number;
  level: number;
  questStages: number;
  league: LeagueTier;
}

export const COLLECTIBLE_CATALOG: CollectibleDefinition[] = [
  {
    id: 'iron_knuckles',
    rarity: 'common',
    slot: 'weapon',
    purchasable: false,
    metric: 'verifiedSessions',
    targetValue: 1,
  },
  {
    id: 'steel_grips',
    rarity: 'common',
    slot: 'gear',
    purchasable: false,
    metric: 'verifiedReps',
    targetValue: 50,
  },
  {
    id: 'titanium_wristbands',
    rarity: 'rare',
    slot: 'gear',
    purchasable: false,
    metric: 'bestStreak',
    targetValue: 3,
  },
  {
    id: 'precision_visor',
    rarity: 'rare',
    slot: 'gear',
    purchasable: false,
    metric: 'highFormSessions',
    targetValue: 3,
  },
  {
    id: 'obsidian_gauntlets',
    rarity: 'rare',
    slot: 'weapon',
    purchasable: false,
    metric: 'wins',
    targetValue: 1,
  },
  {
    id: 'carbon_katana',
    rarity: 'epic',
    slot: 'weapon',
    purchasable: false,
    metric: 'level',
    targetValue: 5,
  },
  {
    id: 'storm_halberd',
    rarity: 'epic',
    slot: 'weapon',
    purchasable: false,
    metric: 'wins',
    targetValue: 5,
  },
  {
    id: 'vanguard_shield',
    rarity: 'epic',
    slot: 'gear',
    purchasable: false,
    metric: 'questStages',
    targetValue: 5,
  },
  {
    id: 'solar_spear',
    rarity: 'legendary',
    slot: 'weapon',
    purchasable: false,
    metric: 'verifiedReps',
    targetValue: 1500,
  },
  {
    id: 'apex_aegis_blade',
    rarity: 'legendary',
    slot: 'emblem',
    purchasable: false,
    metric: 'level',
    targetValue: 10,
  },
  // Winter Season Weapons & Artifacts (strictly earned via hard battles & verified training)
  {
    id: 'frostfang_dagger',
    rarity: 'rare',
    slot: 'weapon',
    season: 'winter',
    purchasable: false,
    metric: 'wins',
    targetValue: 10,
  },
  {
    id: 'glacial_battleaxe',
    rarity: 'epic',
    slot: 'weapon',
    season: 'winter',
    purchasable: false,
    metric: 'highFormSessions',
    targetValue: 15,
  },
  {
    id: 'winter_aegis_shield',
    rarity: 'epic',
    slot: 'gear',
    season: 'winter',
    purchasable: false,
    metric: 'bestStreak',
    targetValue: 14,
  },
  {
    id: 'borealis_spear',
    rarity: 'legendary',
    slot: 'weapon',
    season: 'winter',
    purchasable: false,
    metric: 'verifiedReps',
    targetValue: 3500,
  },
  {
    id: 'cryo_crown_emblem',
    rarity: 'legendary',
    slot: 'emblem',
    season: 'winter',
    purchasable: false,
    metric: 'wins',
    targetValue: 25,
  },
  {
    id: 'permafrost_gauntlets',
    rarity: 'legendary',
    slot: 'weapon',
    season: 'winter',
    purchasable: false,
    metric: 'level',
    targetValue: 15,
  },
];

const LEAGUE_ORDER: LeagueTier[] = [
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond',
  'Master',
  'Legend',
];

export function getCollectibleProgress(
  item: CollectibleDefinition,
  stats: AthleteUnlockStats
): { current: number; target: number; pct: number; unlocked: boolean } {
  let current = 0;
  switch (item.metric) {
    case 'verifiedSessions':
      current = stats.verifiedSessions;
      break;
    case 'verifiedReps':
      current = stats.verifiedReps;
      break;
    case 'bestStreak':
      current = stats.bestStreak;
      break;
    case 'highFormSessions':
      current = stats.highFormSessions;
      break;
    case 'wins':
      current = stats.wins;
      break;
    case 'level':
      current = stats.level;
      break;
    case 'questStages':
      current = stats.questStages;
      break;
    case 'leagueTier':
      current = LEAGUE_ORDER.indexOf(stats.league) + 1;
      break;
  }
  const safeCurrent = Math.max(0, current);
  const pct = Math.min(100, Math.round((safeCurrent / Math.max(1, item.targetValue)) * 100));
  return {
    current: Math.min(item.targetValue, safeCurrent),
    target: item.targetValue,
    pct,
    unlocked: safeCurrent >= item.targetValue,
  };
}

export function evaluateUnlockedCollectibles(stats: AthleteUnlockStats): string[] {
  return COLLECTIBLE_CATALOG.filter((item) => getCollectibleProgress(item, stats).unlocked).map(
    (item) => item.id
  );
}

export const RARITY_STYLE: Record<
  CollectibleRarity,
  { border: string; bg: string; badgeText: string; glow: string }
> = {
  common: {
    border: 'border-slate-500/40',
    bg: 'bg-[#121722]',
    badgeText: 'text-slate-300',
    glow: 'from-slate-500/15 to-transparent',
  },
  rare: {
    border: 'border-[#38BDF8]/50',
    bg: 'bg-[#0E1B2A]',
    badgeText: 'text-[#38BDF8]',
    glow: 'from-[#38BDF8]/20 to-transparent',
  },
  epic: {
    border: 'border-[#A855F7]/55',
    bg: 'bg-[#1A1328]',
    badgeText: 'text-[#C084FC]',
    glow: 'from-[#A855F7]/25 to-transparent',
  },
  legendary: {
    border: 'border-[#F59E0B]/65',
    bg: 'bg-[#21180D]',
    badgeText: 'text-[#FBBF24]',
    glow: 'from-[#F59E0B]/25 to-transparent',
  },
};
