import type {FontWeight} from '@xterm/xterm';

import type {ColorMap, ThemeAssignments, ThemeRef, ThemeSpec} from '../../typings/config';
import type {ITermGroups} from '../../typings/hyper';

import {needsContrastFix, resolveForegroundScheme} from './foreground-scheme';
import {tabSessionUids, withOpacityOf} from './tab-background';

// The built-in themes, made from the background colors and text schemes that
// came before them. Keep the ids, names and backgrounds in step with
// app/utils/themes.ts.
export const builtinThemes: Record<string, ThemeSpec> = {
  navy: {name: 'Navy', backgroundColor: '#0b1d3a', textScheme: 'soft-white'},
  teal: {name: 'Teal', backgroundColor: '#06302f', textScheme: 'soft-white'},
  forest: {name: 'Forest', backgroundColor: '#0c2a1a', textScheme: 'green-phosphor'},
  plum: {name: 'Plum', backgroundColor: '#2a1035', textScheme: 'soft-white'},
  maroon: {name: 'Maroon', backgroundColor: '#3a0f14', textScheme: 'amber'},
  brown: {name: 'Brown', backgroundColor: '#2e1e0f', textScheme: 'amber'},
  slate: {name: 'Slate', backgroundColor: '#1f2530', textScheme: 'soft-white'},
  'solarized-dark': {name: 'Solarized Dark', backgroundColor: '#002b36', textScheme: 'solarized'},
  'amber-crt': {
    name: 'Amber CRT',
    backgroundColor: '#0d0900',
    textScheme: 'amber',
    fontFamily: 'Monaco, Menlo, "DejaVu Sans Mono", Consolas, monospace'
  },
  'green-phosphor': {
    name: 'Green Phosphor',
    backgroundColor: '#020a04',
    textScheme: 'green-phosphor',
    fontFamily: '"Andale Mono", Menlo, "DejaVu Sans Mono", Consolas, monospace'
  },
  paper: {
    name: 'Paper',
    backgroundColor: '#fdf6e3',
    textScheme: 'dark-text',
    fontFamily: 'Menlo, "DejaVu Sans Mono", Consolas, monospace'
  }
};

// The config values a theme can replace
export type ThemeBase = {
  backgroundColor: string;
  foregroundColor: string;
  cursorColor: string;
  cursorAccentColor: string;
  selectionColor: string;
  colors: ColorMap;
  fontFamily: string;
  fontSize: number;
  fontWeight: FontWeight;
};

export type ResolvedTheme = ThemeBase & {
  // The text colors were changed to stay readable on the background
  contrastFixed: boolean;
};

export type {ThemeAssignments};

export const noAssignments: ThemeAssignments = {global: null, window: null, tabs: {}, panes: {}};

export const allThemes = (configThemes?: Record<string, ThemeSpec> | null): Record<string, ThemeSpec> => ({
  ...builtinThemes,
  ...(configThemes || {})
});

// The theme a tab chose itself, if any
export function ownTabThemeRef(
  assignments: ThemeAssignments,
  termGroups: ITermGroups,
  rootUid: string
): ThemeRef | undefined {
  const uid = tabSessionUids(termGroups, rootUid).find((sessionUid) => assignments.tabs[sessionUid]);
  return uid ? assignments.tabs[uid] : undefined;
}

// The nearest level that is set wins: tab, then window, then all windows
export function tabThemeRef(assignments: ThemeAssignments, termGroups: ITermGroups, rootUid: string): ThemeRef | null {
  return ownTabThemeRef(assignments, termGroups, rootUid) ?? assignments.window ?? assignments.global;
}

// Pane, then tab, then window, then all windows
export function paneThemeRef(
  assignments: ThemeAssignments,
  termGroups: ITermGroups,
  rootUid: string,
  sessionUid: string
): ThemeRef | null {
  return assignments.panes[sessionUid] ?? tabThemeRef(assignments, termGroups, rootUid);
}

// What a theme sets: a named theme, or one of a level's own on top of its base.
// null when nothing is set (or the id is unknown), so the config applies.
export function themeSpecOf(ref: ThemeRef | null | undefined, themes: Record<string, ThemeSpec>): ThemeSpec | null {
  if (ref === null || ref === undefined) {
    return null;
  }
  if (typeof ref === 'string') {
    return themes[ref] ?? null;
  }
  const {base, ...own} = ref;
  const baseSpec = (base && themes[base]) || {};
  return {...baseSpec, ...own, colors: {...baseSpec.colors, ...own.colors}};
}

export const themeName = (id: string, themes: Record<string, ThemeSpec>) => themes[id]?.name || id;

// The colors and font a theme gives, filled in from the config.
// configBackground is the configured window color, whose opacity is kept.
export function resolveTheme(spec: ThemeSpec | null, config: ThemeBase): ResolvedTheme | null {
  if (!spec) {
    return null;
  }
  const backgroundColor = spec.backgroundColor
    ? withOpacityOf(config.backgroundColor, spec.backgroundColor)
    : config.backgroundColor;
  const scheme = spec.textScheme ? resolveForegroundScheme(spec.textScheme, backgroundColor, config.colors) : null;
  return {
    backgroundColor,
    foregroundColor: spec.foregroundColor ?? scheme?.foregroundColor ?? config.foregroundColor,
    cursorColor: spec.cursorColor ?? scheme?.cursorColor ?? config.cursorColor,
    cursorAccentColor: spec.cursorAccentColor ?? scheme?.cursorAccentColor ?? config.cursorAccentColor,
    selectionColor: spec.selectionColor ?? scheme?.selectionColor ?? config.selectionColor,
    colors: {...(scheme?.colors ?? config.colors), ...spec.colors},
    fontFamily: spec.fontFamily ?? config.fontFamily,
    fontSize: spec.fontSize ?? config.fontSize,
    fontWeight: spec.fontWeight ?? config.fontWeight,
    contrastFixed: Boolean(scheme && !spec.foregroundColor && needsContrastFix(spec.textScheme!, backgroundColor))
  };
}

// Resolves many refs that are mostly the same only once each
export function themeResolver(themes: Record<string, ThemeSpec>, config: ThemeBase) {
  const cache = new Map<string, ResolvedTheme | null>();
  return (ref: ThemeRef | null | undefined) => {
    const key = JSON.stringify(ref ?? null);
    if (!cache.has(key)) {
      cache.set(key, resolveTheme(themeSpecOf(ref, themes), config));
    }
    return cache.get(key)!;
  };
}

// A theme font size moves with the zoom (Cmd +/-) like the config one does
export const zoomedFontSize = (themeSize: number, configSize: number, override: number | null) =>
  override ? Math.max(1, themeSize + override - configSize) : themeSize;
