import avatarAthleteImg from '../assets/images/avatar_obsidian_athlete_1797697335314.jpg';
import avatarSpartanImg from '../assets/images/avatar_gold_spartan_1797697337054.jpg';
import avatarWolfImg from '../assets/images/avatar_titanium_wolf_1797697337476.jpg';
import clanPhoenixImg from '../assets/images/clan_iron_phoenix_1797697338234.jpg';
import clanTitanImg from '../assets/images/clan_storm_titan_1797697337625.jpg';
import clanViperImg from '../assets/images/clan_emerald_viper_1797697336501.jpg';

export interface MediaPreset {
  id: string;
  src: string;
  labelRu: string;
  labelEn: string;
  labelTg: string;
}

export const PRESET_AVATARS: MediaPreset[] = [
  {
    id: 'preset:avatar_athlete',
    src: avatarAthleteImg,
    labelRu: 'Атлет',
    labelEn: 'Athlete',
    labelTg: 'Варзишгар',
  },
  {
    id: 'preset:avatar_wolf',
    src: avatarWolfImg,
    labelRu: 'Титан-волк',
    labelEn: 'Wolf',
    labelTg: 'Гург',
  },
  {
    id: 'preset:avatar_spartan',
    src: avatarSpartanImg,
    labelRu: 'Спартанец',
    labelEn: 'Spartan',
    labelTg: 'Спартанӣ',
  },
];

export const PRESET_CLAN_EMBLEMS: MediaPreset[] = [
  {
    id: 'preset:clan_phoenix',
    src: clanPhoenixImg,
    labelRu: 'Феникс',
    labelEn: 'Phoenix',
    labelTg: 'Феникс',
  },
  {
    id: 'preset:clan_viper',
    src: clanViperImg,
    labelRu: 'Гадюка',
    labelEn: 'Viper',
    labelTg: 'Афъӣ',
  },
  {
    id: 'preset:clan_titan',
    src: clanTitanImg,
    labelRu: 'Титан',
    labelEn: 'Titan',
    labelTg: 'Титан',
  },
];

const PRESET_MAP: Record<string, string> = Object.fromEntries(
  [...PRESET_AVATARS, ...PRESET_CLAN_EMBLEMS].map((item) => [item.id, item.src])
);

export function resolveMediaUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  if (PRESET_MAP[value]) return PRESET_MAP[value];
  if (
    value.startsWith('https://') ||
    value.startsWith('http://') ||
    value.startsWith('/') ||
    value.startsWith('data:image/')
  ) {
    return value;
  }
  return undefined;
}

/**
 * Center-crops and compresses an uploaded image into a compact square JPEG data URL
 * (<= 18KB by default) to minimize Firestore per-write document billing while
 * staying safely inside the 48KB photoURL rule ceiling.
 */
export async function compressImageToDataUrl(
  file: File,
  targetSize = 128,
  maxBytes = 18000
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('unsupported_image_type');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('image_decode_failed'));
      el.src = objectUrl;
    });

    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas_unavailable');
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    let quality = 0.8;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > maxBytes && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > maxBytes) {
      canvas.width = 144;
      canvas.height = 144;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, 144, 144);
      dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
