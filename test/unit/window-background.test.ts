import test from 'ava';

import toElectronBackgroundColor from '../../app/utils/to-electron-background-color.js';
import {applyBackgroundOverride, backgroundPresets} from '../../app/utils/window-background.js';

test('without an override the configured color is used', (t) => {
  t.is(applyBackgroundOverride('#123456'), '#123456');
});

test('an override replaces an opaque color', (t) => {
  t.is(applyBackgroundOverride('#000', '#0b1d3a'), '#0b1d3a');
});

test('an override keeps the configured opacity', (t) => {
  t.is(applyBackgroundOverride('rgba(0, 0, 0, 0.5)', '#ff0000'), 'rgba(255, 0, 0, 0.5)');
});

test('every preset is a valid color', (t) => {
  backgroundPresets.forEach(({color}) => t.is(toElectronBackgroundColor(color).toLowerCase(), color));
});
