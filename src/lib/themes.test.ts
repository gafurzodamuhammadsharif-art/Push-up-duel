import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_THEMES,
  DEFAULT_APP_THEME,
  isValidAppTheme,
  THEME_META,
} from './themes';

test('APP_THEMES includes winter, sakura, sunset, light, and classic and validates strictly', () => {
  assert.deepEqual([...APP_THEMES], ['winter', 'sakura', 'sunset', 'light', 'classic']);
  assert.equal(DEFAULT_APP_THEME, 'winter');

  for (const id of APP_THEMES) {
    assert.equal(isValidAppTheme(id), true);
    assert.equal(THEME_META[id].id, id);
    assert.ok(THEME_META[id].canvasBg.startsWith('#'));
    assert.ok(THEME_META[id].accentHex.startsWith('#'));
  }

  assert.equal(THEME_META.light.isLight, true);
  assert.equal(THEME_META.winter.isLight, false);
  assert.equal(THEME_META.sakura.isLight, false);
  assert.equal(THEME_META.sunset.isLight, false);
  assert.equal(THEME_META.classic.isLight, false);

  assert.equal(isValidAppTheme('invalid'), false);
  assert.equal(isValidAppTheme(''), false);
  assert.equal(isValidAppTheme(null), false);
  assert.equal(isValidAppTheme(undefined), false);
  assert.equal(THEME_META.classic.hasDecorations, false);
  assert.equal(THEME_META.winter.hasDecorations, true);
  assert.equal(THEME_META.sakura.hasDecorations, true);
  assert.equal(THEME_META.sunset.hasDecorations, true);
  assert.equal(THEME_META.light.hasDecorations, true);
});
