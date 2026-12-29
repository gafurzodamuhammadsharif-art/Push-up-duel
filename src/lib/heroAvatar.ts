import { COLLECTIBLE_CATALOG, type CollectibleSlot } from './collectibles';
import type { LeagueTier } from './competition';
import type { AppThemeId } from './themes';

export type HeroWeaponId =
  | 'iron_knuckles'
  | 'obsidian_gauntlets'
  | 'carbon_katana'
  | 'storm_halberd'
  | 'solar_spear'
  | 'frostfang_dagger'
  | 'glacial_battleaxe'
  | 'borealis_spear'
  | 'permafrost_gauntlets';

export type HeroShieldId = 'vanguard_shield' | 'winter_aegis_shield';
export type HeroWristGearId = 'steel_grips' | 'titanium_wristbands';
export type HeroCrownId = 'apex_aegis_blade' | 'cryo_crown_emblem';

export type HeroOrbitalPropId =
  | 'dumbbell'
  | 'level_core'
  | 'arena_trophy'
  | 'streak_flame'
  | 'quest_shield'
  | 'winter_crystal';

export interface HeroOrbitalProp {
  id: HeroOrbitalPropId;
  value: number;
  labelKey: 'reps' | 'level' | 'wins' | 'streak' | 'quest' | 'winter';
  accentHex: string;
  tier: 1 | 2 | 3;
}

export interface HeroOutfitPalette {
  headHex: string;
  hoodieHex: string;
  joggersHex: string;
  trimHex: string;
  armorHex: string;
  armorTrimHex: string;
  capeHex: string;
  glowHex: string;
  sneakerDarkHex: string;
  sneakerLightHex: string;
  zipperHex: string;
}

export interface HeroStudioPalette {
  isLight: boolean;
  backgroundHex: string;
  fogHex: string;
  pedestalTopHex: string;
  pedestalSideHex: string;
  pedestalRingHex: string;
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  shadowOpacity: number;
}

export interface HeroAvatarInput {
  league: LeagueTier;
  level: number;
  wins: number;
  verifiedReps: number;
  bestStreak: number;
  highFormSessions: number;
  questStages: number;
  unlockedCollectibles: readonly string[];
  equippedCollectible: string | null;
  theme: AppThemeId;
}

export interface HeroLoadout {
  armorTier: 0 | 1 | 2 | 3 | 4;
  handWeapon: HeroWeaponId | null;
  shield: HeroShieldId | null;
  wristGear: HeroWristGearId | null;
  hasVisor: boolean;
  crownEmblem: HeroCrownId | null;
  winterAura: boolean;
  hasCape: boolean;
  hasHalo: boolean;
  outfitPalette: HeroOutfitPalette;
  studioPalette: HeroStudioPalette;
  orbitalProps: HeroOrbitalProp[];
  unlockedWeaponIds: HeroWeaponId[];
  unlockedGearSummaryCount: number;
}

const WEAPON_PRIORITY: readonly HeroWeaponId[] = [
  'permafrost_gauntlets',
  'borealis_spear',
  'solar_spear',
  'glacial_battleaxe',
  'storm_halberd',
  'carbon_katana',
  'frostfang_dagger',
  'obsidian_gauntlets',
  'iron_knuckles',
];

const WINTER_IDS = new Set<string>(
  COLLECTIBLE_CATALOG.filter((item) => item.season === 'winter').map((item) => item.id)
);

const WEAPON_IDS = new Set<string>(WEAPON_PRIORITY);

const LEAGUE_INDEX: Record<LeagueTier, number> = {
  Bronze: 0,
  Silver: 1,
  Gold: 2,
  Platinum: 3,
  Diamond: 4,
  Master: 5,
  Legend: 6,
};

export function isHeroWeaponId(id: string | null | undefined): id is HeroWeaponId {
  return typeof id === 'string' && WEAPON_IDS.has(id);
}

export function getCollectibleSlot(id: string | null | undefined): CollectibleSlot | null {
  if (!id) return null;
  return COLLECTIBLE_CATALOG.find((item) => item.id === id)?.slot ?? null;
}

export function resolveHeroArmorTier(league: LeagueTier, level: number): 0 | 1 | 2 | 3 | 4 {
  const rank = LEAGUE_INDEX[league] ?? 0;
  if (rank >= 6 || level >= 15) return 4;
  if (rank >= 4 || level >= 10) return 3;
  if (rank >= 2 || level >= 6) return 2;
  if (rank >= 1 || level >= 3) return 1;
  return 0;
}

export function resolveHeroOutfitPalette(
  league: LeagueTier,
  theme: AppThemeId,
  winterActive: boolean
): HeroOutfitPalette {
  const isWinterLook = winterActive || theme === 'winter';
  const baseHoodie =
    theme === 'light'
      ? '#12151C'
      : theme === 'sakura'
        ? '#18111D'
        : theme === 'sunset'
          ? '#1A110E'
          : '#0E1218';

  const baseJoggers =
    theme === 'light'
      ? '#0F1218'
      : theme === 'sakura'
        ? '#140E18'
        : theme === 'sunset'
          ? '#140E0C'
          : '#0B0E14';

  switch (league) {
    case 'Legend':
      return {
        headHex: '#F3F4F6',
        hoodieHex: '#18161C',
        joggersHex: '#141218',
        trimHex: '#FBBF24',
        armorHex: '#252932',
        armorTrimHex: '#F59E0B',
        capeHex: '#3B1822',
        glowHex: isWinterLook ? '#7DD3FC' : '#FBBF24',
        sneakerDarkHex: '#111318',
        sneakerLightHex: '#F8FAFC',
        zipperHex: '#E5E7EB',
      };
    case 'Master':
    case 'Diamond':
      return {
        headHex: '#F4F6F9',
        hoodieHex: baseHoodie,
        joggersHex: baseJoggers,
        trimHex: '#38BDF8',
        armorHex: '#273142',
        armorTrimHex: '#7DD3FC',
        capeHex: '#13263E',
        glowHex: '#38BDF8',
        sneakerDarkHex: '#111318',
        sneakerLightHex: '#F8FAFC',
        zipperHex: '#E2E8F0',
      };
    case 'Platinum':
      return {
        headHex: '#F3F5F8',
        hoodieHex: baseHoodie,
        joggersHex: baseJoggers,
        trimHex: '#A5B4FC',
        armorHex: '#2D3442',
        armorTrimHex: '#CBD5E1',
        capeHex: '#1E2436',
        glowHex: '#93C5FD',
        sneakerDarkHex: '#111318',
        sneakerLightHex: '#F8FAFC',
        zipperHex: '#E2E8F0',
      };
    case 'Gold':
      return {
        headHex: '#F3F4F6',
        hoodieHex: baseHoodie,
        joggersHex: baseJoggers,
        trimHex: '#F59E0B',
        armorHex: '#2A2622',
        armorTrimHex: '#FBBF24',
        capeHex: '#2A1D12',
        glowHex: '#FBBF24',
        sneakerDarkHex: '#111318',
        sneakerLightHex: '#F8FAFC',
        zipperHex: '#D1D5DB',
      };
    case 'Silver':
      return {
        headHex: '#F3F4F6',
        hoodieHex: baseHoodie,
        joggersHex: baseJoggers,
        trimHex: '#CBD5E1',
        armorHex: '#272B35',
        armorTrimHex: '#94A3B8',
        capeHex: '#1B202C',
        glowHex: theme === 'winter' ? '#38BDF8' : '#34D399',
        sneakerDarkHex: '#111318',
        sneakerLightHex: '#F8FAFC',
        zipperHex: '#CBD5E1',
      };
    default:
      return {
        headHex: theme === 'light' ? '#E5E9F0' : '#F4F6F9',
        hoodieHex: baseHoodie,
        joggersHex: baseJoggers,
        trimHex:
          theme === 'sakura'
            ? '#F472B6'
            : theme === 'sunset'
              ? '#F59E0B'
              : theme === 'winter'
                ? '#38BDF8'
                : '#E5E7EB',
        armorHex: '#22262F',
        armorTrimHex:
          theme === 'winter'
            ? '#38BDF8'
            : theme === 'sakura'
              ? '#F472B6'
              : theme === 'sunset'
                ? '#F59E0B'
                : '#94A3B8',
        capeHex: '#161C28',
        glowHex:
          theme === 'sakura'
            ? '#F472B6'
            : theme === 'sunset'
              ? '#FB923C'
              : theme === 'classic'
                ? '#34D399'
                : '#38BDF8',
        sneakerDarkHex: '#111318',
        sneakerLightHex: '#F8FAFC',
        zipperHex: '#D1D5DB',
      };
  }
}

export function resolveHeroStudioPalette(theme: AppThemeId): HeroStudioPalette {
  switch (theme) {
    case 'light':
      return {
        isLight: true,
        backgroundHex: '#F4F7FB',
        fogHex: '#F4F7FB',
        pedestalTopHex: '#FFFFFF',
        pedestalSideHex: '#DCE3EE',
        pedestalRingHex: '#0284C7',
        keyColor: '#FFF7ED',
        keyIntensity: 2.35,
        hemiSky: '#FFFFFF',
        hemiGround: '#CBD5E1',
        hemiIntensity: 1.45,
        rimColor: '#BAE6FD',
        rimIntensity: 0.9,
        shadowOpacity: 0.24,
      };
    case 'sakura':
      return {
        isLight: false,
        backgroundHex: '#140D18',
        fogHex: '#140D18',
        pedestalTopHex: '#251829',
        pedestalSideHex: '#18101C',
        pedestalRingHex: '#F472B6',
        keyColor: '#FFF0F6',
        keyIntensity: 2.4,
        hemiSky: '#FBCFE8',
        hemiGround: '#241528',
        hemiIntensity: 0.95,
        rimColor: '#F472B6',
        rimIntensity: 1.35,
        shadowOpacity: 0.48,
      };
    case 'sunset':
      return {
        isLight: false,
        backgroundHex: '#150F0B',
        fogHex: '#150F0B',
        pedestalTopHex: '#2A1B14',
        pedestalSideHex: '#19110D',
        pedestalRingHex: '#F59E0B',
        keyColor: '#FFEDD5',
        keyIntensity: 2.45,
        hemiSky: '#FDE68A',
        hemiGround: '#2C1810',
        hemiIntensity: 0.9,
        rimColor: '#FB7185',
        rimIntensity: 1.35,
        shadowOpacity: 0.48,
      };
    case 'classic':
      return {
        isLight: false,
        backgroundHex: '#0C1118',
        fogHex: '#0C1118',
        pedestalTopHex: '#18222F',
        pedestalSideHex: '#101620',
        pedestalRingHex: '#10B981',
        keyColor: '#F8FAFC',
        keyIntensity: 2.35,
        hemiSky: '#D1FAE5',
        hemiGround: '#0F172A',
        hemiIntensity: 0.92,
        rimColor: '#34D399',
        rimIntensity: 1.25,
        shadowOpacity: 0.46,
      };
    default: // winter
      return {
        isLight: false,
        backgroundHex: '#0B1320',
        fogHex: '#0B1320',
        pedestalTopHex: '#152236',
        pedestalSideHex: '#0D1726',
        pedestalRingHex: '#38BDF8',
        keyColor: '#F0F9FF',
        keyIntensity: 2.45,
        hemiSky: '#BAE6FD',
        hemiGround: '#0F1E33',
        hemiIntensity: 1.0,
        rimColor: '#38BDF8',
        rimIntensity: 1.4,
        shadowOpacity: 0.46,
      };
  }
}

export function buildHeroLoadout(input: HeroAvatarInput): HeroLoadout {
  const unlockedSet = new Set(input.unlockedCollectibles);
  if (input.equippedCollectible) {
    unlockedSet.add(input.equippedCollectible);
  }

  const unlockedWeaponIds = WEAPON_PRIORITY.filter((id) => unlockedSet.has(id));

  let handWeapon: HeroWeaponId | null = null;
  if (isHeroWeaponId(input.equippedCollectible) && unlockedSet.has(input.equippedCollectible)) {
    handWeapon = input.equippedCollectible;
  } else if (unlockedWeaponIds.length > 0) {
    handWeapon = unlockedWeaponIds[0];
  }

  let shield: HeroShieldId | null = null;
  if (input.equippedCollectible === 'winter_aegis_shield') {
    shield = 'winter_aegis_shield';
  } else if (input.equippedCollectible === 'vanguard_shield') {
    shield = 'vanguard_shield';
  } else if (unlockedSet.has('winter_aegis_shield')) {
    shield = 'winter_aegis_shield';
  } else if (unlockedSet.has('vanguard_shield')) {
    shield = 'vanguard_shield';
  }

  let wristGear: HeroWristGearId | null = null;
  if (input.equippedCollectible === 'titanium_wristbands' || unlockedSet.has('titanium_wristbands')) {
    wristGear = 'titanium_wristbands';
  } else if (input.equippedCollectible === 'steel_grips' || unlockedSet.has('steel_grips')) {
    wristGear = 'steel_grips';
  }

  const hasVisor =
    input.equippedCollectible === 'precision_visor' || unlockedSet.has('precision_visor');

  let crownEmblem: HeroCrownId | null = null;
  if (input.equippedCollectible === 'cryo_crown_emblem' || unlockedSet.has('cryo_crown_emblem')) {
    crownEmblem = 'cryo_crown_emblem';
  } else if (
    input.equippedCollectible === 'apex_aegis_blade' ||
    unlockedSet.has('apex_aegis_blade')
  ) {
    crownEmblem = 'apex_aegis_blade';
  }

  let hasWinterGear = false;
  for (const id of unlockedSet) {
    if (WINTER_IDS.has(id)) {
      hasWinterGear = true;
      break;
    }
  }
  const winterAura = hasWinterGear || input.theme === 'winter';
  const armorTier = resolveHeroArmorTier(input.league, input.level);
  const outfitPalette = resolveHeroOutfitPalette(input.league, input.theme, hasWinterGear);
  const studioPalette = resolveHeroStudioPalette(input.theme);

  const orbitalProps: HeroOrbitalProp[] = [
    {
      id: 'dumbbell',
      value: Math.max(0, input.verifiedReps),
      labelKey: 'reps',
      accentHex: '#94A3B8',
      tier: input.verifiedReps >= 1500 ? 3 : input.verifiedReps >= 250 ? 2 : 1,
    },
    {
      id: 'level_core',
      value: Math.max(1, input.level),
      labelKey: 'level',
      accentHex: outfitPalette.glowHex,
      tier: input.level >= 10 ? 3 : input.level >= 5 ? 2 : 1,
    },
  ];

  if (input.wins >= 1) {
    orbitalProps.push({
      id: 'arena_trophy',
      value: input.wins,
      labelKey: 'wins',
      accentHex: '#FBBF24',
      tier: input.wins >= 15 ? 3 : input.wins >= 5 ? 2 : 1,
    });
  }

  if (input.bestStreak >= 1) {
    orbitalProps.push({
      id: 'streak_flame',
      value: input.bestStreak,
      labelKey: 'streak',
      accentHex: '#FB923C',
      tier: input.bestStreak >= 14 ? 3 : input.bestStreak >= 5 ? 2 : 1,
    });
  }

  if (input.questStages >= 1) {
    orbitalProps.push({
      id: 'quest_shield',
      value: input.questStages,
      labelKey: 'quest',
      accentHex: '#34D399',
      tier: input.questStages >= 10 ? 3 : input.questStages >= 5 ? 2 : 1,
    });
  }

  if (hasWinterGear || input.theme === 'winter') {
    orbitalProps.push({
      id: 'winter_crystal',
      value: [...unlockedSet].filter((id) => WINTER_IDS.has(id)).length,
      labelKey: 'winter',
      accentHex: '#7DD3FC',
      tier: hasWinterGear ? 3 : 1,
    });
  }

  return {
    armorTier,
    handWeapon,
    shield,
    wristGear,
    hasVisor,
    crownEmblem,
    winterAura,
    hasCape: armorTier >= 3 || shield === 'winter_aegis_shield',
    hasHalo: armorTier >= 4 || crownEmblem !== null,
    outfitPalette,
    studioPalette,
    orbitalProps,
    unlockedWeaponIds,
    unlockedGearSummaryCount: unlockedSet.size,
  };
}
