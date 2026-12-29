import React, { useState } from 'react';
import apexAegisImg from '../assets/images/gear_apex_aegis_blade_1797695085132.jpg';
import borealisSpearImg from '../assets/images/gear_borealis_spear_1797841243244.jpg';
import carbonKatanaImg from '../assets/images/gear_carbon_katana_1797695083217.jpg';
import cryoCrownImg from '../assets/images/gear_cryo_crown_emblem_1797841243825.jpg';
import frostfangDaggerImg from '../assets/images/gear_frostfang_dagger_1797841241956.jpg';
import glacialBattleaxeImg from '../assets/images/gear_glacial_battleaxe_1797841243776.jpg';
import ironKnucklesImg from '../assets/images/gear_iron_knuckles_1797695081457.jpg';
import permafrostGauntletsImg from '../assets/images/gear_permafrost_gauntlets_1797841244234.jpg';
import precisionVisorImg from '../assets/images/gear_precision_visor_1797695081670.jpg';
import steelGripsImg from '../assets/images/gear_steel_grips_1797695082408.jpg';
import vanguardShieldImg from '../assets/images/gear_vanguard_shield_1797695084333.jpg';
import winterAegisShieldImg from '../assets/images/gear_winter_aegis_shield_1797841242423.jpg';
import { RARITY_STYLE, type CollectibleRarity } from '../lib/collectibles';

const COLLECTIBLE_PHOTOS: Record<string, string> = {
  iron_knuckles: ironKnucklesImg,
  steel_grips: steelGripsImg,
  precision_visor: precisionVisorImg,
  carbon_katana: carbonKatanaImg,
  vanguard_shield: vanguardShieldImg,
  apex_aegis_blade: apexAegisImg,
  frostfang_dagger: frostfangDaggerImg,
  glacial_battleaxe: glacialBattleaxeImg,
  winter_aegis_shield: winterAegisShieldImg,
  borealis_spear: borealisSpearImg,
  cryo_crown_emblem: cryoCrownImg,
  permafrost_gauntlets: permafrostGauntletsImg,
};

interface CollectibleArtworkProps {
  id: string;
  rarity: CollectibleRarity;
  className?: string;
  /** Optional accessible alt text when rendering studio photography. */
  alt?: string;
  /** Rounded corners / framing variant for gallery tiles vs compact avatars. */
  variant?: 'tile' | 'badge';
}

export const CollectibleArtwork: React.FC<CollectibleArtworkProps> = ({
  id,
  rarity,
  className = 'h-12 w-12',
  alt = '',
  variant = 'badge',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const photoSrc = !imgFailed ? COLLECTIBLE_PHOTOS[id] : undefined;

  const accent =
    rarity === 'legendary'
      ? '#FBBF24'
      : rarity === 'epic'
        ? '#C084FC'
        : rarity === 'rare'
          ? '#38BDF8'
          : '#94A3B8';

  const secondary =
    rarity === 'legendary'
      ? '#F59E0B'
      : rarity === 'epic'
        ? '#A855F7'
        : rarity === 'rare'
          ? '#0EA5E9'
          : '#64748B';

  const radiusClass = variant === 'tile' ? 'rounded-2xl' : 'rounded-xl';

  if (photoSrc) {
    return (
      <div
        className={`relative overflow-hidden border bg-[#0E131D] ${RARITY_STYLE[rarity].border} ${radiusClass} ${className}`}
      >
        <img
          src={photoSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-300"
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${RARITY_STYLE[rarity].glow} via-transparent to-transparent`}
        />
      </div>
    );
  }

  const renderShape = () => {
    switch (id) {
      case 'iron_knuckles':
        return (
          <g>
            <rect x="14" y="20" width="36" height="16" rx="8" stroke={accent} strokeWidth="3" fill="none" />
            <circle cx="23" cy="28" r="3" fill={secondary} />
            <circle cx="32" cy="28" r="3" fill={secondary} />
            <circle cx="41" cy="28" r="3" fill={secondary} />
            <path d="M18 42h28" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case 'steel_grips':
        return (
          <g>
            <path d="M18 44V24a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v20" stroke={accent} strokeWidth="3.5" fill="none" />
            <path d="M22 30h20M22 38h20" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'titanium_wristbands':
        return (
          <g>
            <ellipse cx="26" cy="34" rx="10" ry="12" stroke={accent} strokeWidth="3.2" fill="none" />
            <ellipse cx="38" cy="30" rx="10" ry="12" stroke={secondary} strokeWidth="3.2" fill="none" />
          </g>
        );
      case 'precision_visor':
        return (
          <g>
            <path d="M12 28c6-7 34-7 40 0l-4 10c-5 4-27 4-32 0l-4-10z" stroke={accent} strokeWidth="3" fill={secondary} fillOpacity="0.2" />
            <path d="M22 31h20" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'obsidian_gauntlets':
        return (
          <g>
            <path d="M20 48l-4-18 8-12h16l8 12-4 18H20z" stroke={accent} strokeWidth="3" fill={secondary} fillOpacity="0.22" />
            <path d="M26 24l6 8 6-8" stroke={accent} strokeWidth="2.8" fill="none" />
          </g>
        );
      case 'carbon_katana':
        return (
          <g>
            <path d="M14 50L48 14c2-2 5-1 3 3L20 50" stroke={accent} strokeWidth="3" fill={secondary} fillOpacity="0.25" strokeLinejoin="round" />
            <path d="M16 40l8 8" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case 'storm_halberd':
        return (
          <g>
            <path d="M20 52L46 14" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M36 16c8 0 14 6 12 16-4-4-10-4-14-1" stroke={accent} strokeWidth="3" fill={secondary} fillOpacity="0.3" />
            <path d="M32 22l-6-4" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'vanguard_shield':
        return (
          <g>
            <path d="M32 12l16 6v14c0 10-7 17-16 20-9-3-16-10-16-20V18l16-6z" stroke={accent} strokeWidth="3" fill={secondary} fillOpacity="0.22" />
            <path d="M32 20v22M24 28h16" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'solar_spear':
        return (
          <g>
            <path d="M16 50L46 20" stroke={secondary} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M40 14l14-4-4 14-10-10z" stroke={accent} strokeWidth="2.8" fill={accent} fillOpacity="0.35" strokeLinejoin="round" />
            <circle cx="42" cy="22" r="4" fill={accent} />
          </g>
        );
      case 'apex_aegis_blade':
      default:
        return (
          <g>
            <path d="M32 10l8 16-8 24-8-24 8-16z" stroke={accent} strokeWidth="3" fill={secondary} fillOpacity="0.28" strokeLinejoin="round" />
            <path d="M22 40h20" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="32" cy="48" r="3.5" fill={accent} />
          </g>
        );
    }
  };

  return (
    <div
      className={`inline-flex items-center justify-center border bg-gradient-to-br bg-[#0E131D] ${RARITY_STYLE[rarity].border} ${RARITY_STYLE[rarity].glow} ${radiusClass} ${className}`}
    >
      <svg viewBox="0 0 64 64" className="h-[64%] w-[64%]" aria-hidden="true">
        {renderShape()}
      </svg>
    </div>
  );
};
