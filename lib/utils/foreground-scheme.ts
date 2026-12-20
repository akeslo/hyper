import Color from 'color';

import type {ColorMap} from '../../typings/config';

// The text colors of a terminal. A tab or a window can choose a scheme: the id
// of a preset, or a custom color as #rrggbb. Without one, the config is used.
export type ForegroundColors = {
  foregroundColor: string;
  cursorColor: string;
  cursorAccentColor: string;
  selectionColor: string;
  colors: ColorMap;
};

type Preset = {
  id: string;
  name: string;
  foreground: string;
  cursor: string;
  selection: string;
  colors: ColorMap;
};

// Keep the ids and names in step with app/utils/foreground-schemes.ts
export const foregroundPresets: Preset[] = [
  {
    id: 'soft-white',
    name: 'Soft White',
    foreground: '#d8dee9',
    cursor: '#eceff4',
    selection: 'rgba(216, 222, 233, 0.25)',
    colors: {
      black: '#3b4252',
      red: '#e06c75',
      green: '#a3be8c',
      yellow: '#ebcb8b',
      blue: '#81a1c1',
      magenta: '#b48ead',
      cyan: '#88c0d0',
      white: '#e5e9f0',
      lightBlack: '#7b8394',
      lightRed: '#f08a92',
      lightGreen: '#b9d6a0',
      lightYellow: '#f5dca6',
      lightBlue: '#9cbbe0',
      lightMagenta: '#c9a6c3',
      lightCyan: '#a3d7e5',
      lightWhite: '#eceff4'
    }
  },
  {
    id: 'amber',
    name: 'Amber',
    foreground: '#ffb000',
    cursor: '#ffcc33',
    selection: 'rgba(255, 176, 0, 0.3)',
    colors: {
      black: '#2b1d00',
      red: '#ff6a3d',
      green: '#d9c25a',
      yellow: '#ffc94d',
      blue: '#e0a060',
      magenta: '#ff8f6b',
      cyan: '#f2c27a',
      white: '#ffd27f',
      lightBlack: '#a07a33',
      lightRed: '#ff8c66',
      lightGreen: '#ead77a',
      lightYellow: '#ffdb80',
      lightBlue: '#f0b880',
      lightMagenta: '#ffa98c',
      lightCyan: '#ffd9a0',
      lightWhite: '#ffe8b8'
    }
  },
  {
    id: 'green-phosphor',
    name: 'Green Phosphor',
    foreground: '#33ff66',
    cursor: '#66ff8c',
    selection: 'rgba(51, 255, 102, 0.25)',
    colors: {
      black: '#002b0d',
      red: '#b8e05c',
      green: '#33ff66',
      yellow: '#c4ff4d',
      blue: '#2ee6b8',
      magenta: '#7aff9e',
      cyan: '#4dffc3',
      white: '#a8ffbf',
      lightBlack: '#3a9955',
      lightRed: '#d0f080',
      lightGreen: '#80ff9f',
      lightYellow: '#dcff8c',
      lightBlue: '#6ff2cf',
      lightMagenta: '#a6ffbd',
      lightCyan: '#8cffd9',
      lightWhite: '#d9ffe3'
    }
  },
  {
    id: 'solarized',
    name: 'Solarized',
    foreground: '#93a1a1',
    cursor: '#93a1a1',
    selection: 'rgba(147, 161, 161, 0.25)',
    colors: {
      black: '#073642',
      red: '#dc322f',
      green: '#859900',
      yellow: '#b58900',
      blue: '#268bd2',
      magenta: '#d33682',
      cyan: '#2aa198',
      white: '#eee8d5',
      lightBlack: '#657b83',
      lightRed: '#cb4b16',
      lightGreen: '#a4b83a',
      lightYellow: '#d6a82a',
      lightBlue: '#5fa8e0',
      lightMagenta: '#6c71c4',
      lightCyan: '#5cc0b5',
      lightWhite: '#fdf6e3'
    }
  },
  {
    id: 'dark-text',
    name: 'Dark Text (for light backgrounds)',
    foreground: '#1f2328',
    cursor: '#1f2328',
    selection: 'rgba(9, 105, 218, 0.25)',
    colors: {
      black: '#24292f',
      red: '#b3261e',
      green: '#116329',
      yellow: '#7d4e00',
      blue: '#0550ae',
      magenta: '#8250df',
      cyan: '#1b6b78',
      white: '#6e7781',
      lightBlack: '#57606a',
      lightRed: '#a40e26',
      lightGreen: '#1a7f37',
      lightYellow: '#633c01',
      lightBlue: '#0969da',
      lightMagenta: '#6639ba',
      lightCyan: '#0e5a66',
      lightWhite: '#8c959f'
    }
  }
];

export const NORMAL_TEXT_CONTRAST = 4.5;
// Palette colors are often used for short labels and syntax, so a lower bar
export const PALETTE_CONTRAST = 3;

const CUSTOM = /^#[0-9a-f]{6}$/i;

export const isForegroundScheme = (scheme: unknown): scheme is string =>
  typeof scheme === 'string' && (CUSTOM.test(scheme) || foregroundPresets.some(({id}) => id === scheme));

const opaque = (color: string) => Color(color).alpha(1);

export const contrastRatio = (foreground: string, background: string) =>
  opaque(foreground).contrast(opaque(background));

// The color itself if it is readable enough on the background, or else the
// nearest color that is: mixed towards white on a dark background and towards
// black on a light one (or the other way if that is the only way to get there)
export function ensureContrast(color: string, background: string, min: number): string {
  if (contrastRatio(color, background) >= min) {
    return color;
  }
  const bg = opaque(background);
  const towards = bg.isDark() ? ['#ffffff', '#000000'] : ['#000000', '#ffffff'];
  for (const target of towards) {
    if (contrastRatio(target, background) < min) {
      continue;
    }
    // Binary search for the smallest change that is enough
    let low = 0;
    let high = 1;
    for (let i = 0; i < 16; i++) {
      const mid = (low + high) / 2;
      if (opaque(color).mix(Color(target), mid).contrast(bg) >= min) {
        high = mid;
      } else {
        low = mid;
      }
    }
    // Rounding to #rrggbb can fall just short, so step on until it does not
    let fixed = opaque(color).mix(Color(target), high).hex().toLowerCase();
    while (high < 1 && contrastRatio(fixed, background) < min) {
      high = Math.min(1, high + 0.01);
      fixed = opaque(color).mix(Color(target), high).hex().toLowerCase();
    }
    return fixed;
  }
  // No color reaches it on this background: the most readable one
  return contrastRatio('#ffffff', background) >= contrastRatio('#000000', background) ? '#ffffff' : '#000000';
}

// Palette entries that programs use as a background on this kind of
// background (black on dark, white on light) stay as they are
const keepsColor = (key: keyof ColorMap, darkBackground: boolean) =>
  darkBackground ? key === 'black' : key === 'white' || key === 'lightWhite';

// The colors of a scheme on the given background, with text kept readable.
// null when there is no scheme, so that the config applies unchanged.
export function resolveForegroundScheme(
  scheme: string | null | undefined,
  background: string,
  configColors: ColorMap
): ForegroundColors | null {
  if (!isForegroundScheme(scheme)) {
    return null;
  }
  const preset = foregroundPresets.find(({id}) => id === scheme);
  const foreground = preset ? preset.foreground : scheme.toLowerCase();
  const cursor = preset ? preset.cursor : foreground;
  const selection = preset ? preset.selection : Color(foreground).alpha(0.3).string();
  const colors = preset ? preset.colors : configColors;

  const darkBackground = opaque(background).isDark();
  const readableColors = Object.fromEntries(
    Object.entries(colors).map(([key, value]) => [
      key,
      keepsColor(key as keyof ColorMap, darkBackground) ? value : ensureContrast(value, background, PALETTE_CONTRAST)
    ])
  ) as ColorMap;

  return {
    foregroundColor: ensureContrast(foreground, background, NORMAL_TEXT_CONTRAST),
    cursorColor: ensureContrast(cursor, background, PALETTE_CONTRAST),
    // The text under a block cursor
    cursorAccentColor: opaque(background).hex().toLowerCase(),
    selectionColor: selection,
    colors: readableColors
  };
}

// Whether a scheme had to be changed to stay readable on the background
export const needsContrastFix = (scheme: string, background: string) => {
  const preset = foregroundPresets.find(({id}) => id === scheme);
  const foreground = preset ? preset.foreground : scheme;
  return contrastRatio(foreground, background) < NORMAL_TEXT_CONTRAST;
};
