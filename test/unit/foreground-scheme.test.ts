import test from 'ava';

import {foregroundSchemes} from '../../app/utils/foreground-schemes.js';
import {
  contrastRatio,
  ensureContrast,
  foregroundPresets,
  isForegroundScheme,
  needsContrastFix,
  NORMAL_TEXT_CONTRAST,
  PALETTE_CONTRAST,
  resolveForegroundScheme
} from '../../lib/utils/foreground-scheme.js';
import type {ColorMap} from '../../typings/config';

const configColors: ColorMap = {
  black: '#000000',
  red: '#C51E14',
  green: '#1DC121',
  yellow: '#C7C329',
  blue: '#0A2FC4',
  magenta: '#C839C5',
  cyan: '#20C5C6',
  white: '#C7C7C7',
  lightBlack: '#686868',
  lightRed: '#FD6F6B',
  lightGreen: '#67F86F',
  lightYellow: '#FFFA72',
  lightBlue: '#6A76FB',
  lightMagenta: '#FD7CFC',
  lightCyan: '#68FDFE',
  lightWhite: '#FFFFFF'
};

test('the menu lists every preset, under the same names', (t) => {
  t.deepEqual(
    foregroundSchemes,
    foregroundPresets.map(({id, name}) => ({id, name}))
  );
});

test('without a scheme the config colors apply unchanged', (t) => {
  t.is(resolveForegroundScheme(null, '#000', configColors), null);
  t.is(resolveForegroundScheme(undefined, '#000', configColors), null);
  t.is(resolveForegroundScheme('no-such-preset', '#000', configColors), null);
});

test('schemes are preset ids or custom #rrggbb colors', (t) => {
  t.true(isForegroundScheme('amber'));
  t.true(isForegroundScheme('#a1b2c3'));
  t.false(isForegroundScheme('red'));
  t.false(isForegroundScheme('#abc'));
  t.false(isForegroundScheme(null));
});

test('a readable color stays as it is', (t) => {
  t.is(ensureContrast('#ffb000', '#000000', NORMAL_TEXT_CONTRAST), '#ffb000');
});

test('a faint color is changed just enough to be readable', (t) => {
  const fixed = ensureContrast('#333333', '#000000', NORMAL_TEXT_CONTRAST);
  t.true(contrastRatio(fixed, '#000000') >= NORMAL_TEXT_CONTRAST);
  t.true(contrastRatio(fixed, '#000000') < NORMAL_TEXT_CONTRAST + 0.2);
  // Darker text on a light background
  const dark = ensureContrast('#bbbbbb', '#ffffff', NORMAL_TEXT_CONTRAST);
  t.true(contrastRatio(dark, '#ffffff') >= NORMAL_TEXT_CONTRAST);
});

test('every preset is readable on the black and on the background presets', (t) => {
  const darkBackgrounds = ['#000000', '#0b1d3a', '#06302f', '#0c2a1a', '#2a1035', '#3a0f14', '#2e1e0f', '#1f2530'];
  foregroundPresets
    .filter(({id}) => id !== 'dark-text')
    .forEach(({id, foreground}) =>
      darkBackgrounds.forEach((background) =>
        t.true(contrastRatio(foreground, background) >= NORMAL_TEXT_CONTRAST, `${id} on ${background}`)
      )
    );
  t.true(contrastRatio(foregroundPresets.find(({id}) => id === 'dark-text')!.foreground, '#fdf6e3') >= 12);
});

test('a resolved scheme keeps text and palette readable', (t) => {
  // Dark text on a dark background has to be brightened
  t.true(needsContrastFix('dark-text', '#000000'));
  const resolved = resolveForegroundScheme('dark-text', '#000000', configColors)!;
  t.true(contrastRatio(resolved.foregroundColor, '#000000') >= NORMAL_TEXT_CONTRAST);
  t.true(contrastRatio(resolved.colors.blue, '#000000') >= PALETTE_CONTRAST);
  t.is(resolved.cursorAccentColor, '#000000');

  const amber = resolveForegroundScheme('amber', '#0b1d3a', configColors)!;
  t.is(amber.foregroundColor, '#ffb000');
  t.false(needsContrastFix('amber', '#0b1d3a'));
});

test('a custom color uses the config palette, kept readable', (t) => {
  const resolved = resolveForegroundScheme('#a0e0ff', '#000000', configColors)!;
  t.is(resolved.foregroundColor, '#a0e0ff');
  t.is(resolved.cursorColor, '#a0e0ff');
  t.is(resolved.colors.red, configColors.red);
  // Black stays black on a dark background: it is used as a background color
  t.is(resolved.colors.black, configColors.black);
  t.true(contrastRatio(resolved.colors.blue, '#000000') >= PALETTE_CONTRAST);
});
