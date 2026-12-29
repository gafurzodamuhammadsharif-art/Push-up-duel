import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHeroLoadout, resolveHeroArmorTier } from './heroAvatar';

test('beginner athlete renders sleek streetwear hoodie with starter orbital props', () => {
  const loadout = buildHeroLoadout({
    league: 'Bronze',
    level: 1,
    wins: 0,
    verifiedReps: 0,
    bestStreak: 0,
    highFormSessions: 0,
    questStages: 0,
    unlockedCollectibles: [],
    equippedCollectible: null,
    theme: 'light',
  });

  assert.equal(loadout.armorTier, 0);
  assert.equal(loadout.handWeapon, null);
  assert.equal(loadout.shield, null);
  assert.equal(loadout.hasVisor, false);
  assert.equal(loadout.crownEmblem, null);
  assert.equal(loadout.hasCape, false);
  assert.equal(loadout.hasHalo, false);
  assert.equal(loadout.studioPalette.isLight, true);
  assert.equal(loadout.orbitalProps.length, 2);
  assert.deepEqual(
    loadout.orbitalProps.map((p) => p.id),
    ['dumbbell', 'level_core']
  );
});

test('equipped weapon overrides auto-priority among unlocked weapons', () => {
  const loadout = buildHeroLoadout({
    league: 'Gold',
    level: 6,
    wins: 8,
    verifiedReps: 600,
    bestStreak: 7,
    highFormSessions: 4,
    questStages: 5,
    unlockedCollectibles: ['iron_knuckles', 'carbon_katana', 'storm_halberd', 'vanguard_shield'],
    equippedCollectible: 'carbon_katana',
    theme: 'classic',
  });

  assert.equal(loadout.handWeapon, 'carbon_katana');
  assert.equal(loadout.shield, 'vanguard_shield');
  assert.equal(loadout.armorTier, 2);
  assert.equal(loadout.hasCape, false);
  assert.ok(loadout.unlockedWeaponIds.includes('storm_halberd'));
  assert.ok(loadout.unlockedWeaponIds.includes('carbon_katana'));
});

test('winter veteran equips winter weapons, aegis shield, cryo crown, cape, and orbital trophies', () => {
  const loadout = buildHeroLoadout({
    league: 'Legend',
    level: 16,
    wins: 30,
    verifiedReps: 4000,
    bestStreak: 20,
    highFormSessions: 18,
    questStages: 12,
    unlockedCollectibles: [
      'iron_knuckles',
      'precision_visor',
      'titanium_wristbands',
      'winter_aegis_shield',
      'borealis_spear',
      'cryo_crown_emblem',
      'permafrost_gauntlets',
    ],
    equippedCollectible: 'borealis_spear',
    theme: 'winter',
  });

  assert.equal(loadout.armorTier, 4);
  assert.equal(loadout.handWeapon, 'borealis_spear');
  assert.equal(loadout.shield, 'winter_aegis_shield');
  assert.equal(loadout.wristGear, 'titanium_wristbands');
  assert.equal(loadout.hasVisor, true);
  assert.equal(loadout.crownEmblem, 'cryo_crown_emblem');
  assert.equal(loadout.winterAura, true);
  assert.equal(loadout.hasCape, true);
  assert.equal(loadout.hasHalo, true);
  assert.equal(loadout.studioPalette.isLight, false);

  const propIds = loadout.orbitalProps.map((p) => p.id);
  for (const expected of [
    'dumbbell',
    'level_core',
    'arena_trophy',
    'streak_flame',
    'quest_shield',
    'winter_crystal',
  ] as const) {
    assert.ok(propIds.includes(expected), `missing orbital prop ${expected}`);
  }
});

test('armor tier scales smoothly with league and level', () => {
  assert.equal(resolveHeroArmorTier('Bronze', 1), 0);
  assert.equal(resolveHeroArmorTier('Silver', 2), 1);
  assert.equal(resolveHeroArmorTier('Gold', 4), 2);
  assert.equal(resolveHeroArmorTier('Diamond', 8), 3);
  assert.equal(resolveHeroArmorTier('Legend', 10), 4);
  assert.equal(resolveHeroArmorTier('Bronze', 15), 4);
});
