import {createSelector} from 'reselect';

import type {ThemeAssignments, ThemeSpec} from '../typings/config';
import type {HyperState} from '../typings/hyper';

import {tabSessionUids} from './utils/tab-background';
import {allThemes, paneThemeRef, tabThemeRef, themeResolver, zoomedFontSize} from './utils/themes';
import type {ResolvedTheme, ThemeBase} from './utils/themes';

const getTermGroups = ({termGroups}: Pick<HyperState, 'termGroups'>) => termGroups.termGroups;
export const getRootGroups = createSelector(getTermGroups, (termGroups) =>
  Object.keys(termGroups)
    .map((uid) => termGroups[uid])
    .filter(({parentUid}) => !parentUid)
);

export const getBackgroundColor = ({ui}: HyperState) => ui.backgroundColorOverride || ui.backgroundColor;

// The config values that themes replace
const getThemeBase = createSelector(
  [
    ({ui}: HyperState) => ui.backgroundColor,
    ({ui}: HyperState) => ui.foregroundColor,
    ({ui}: HyperState) => ui.cursorColor,
    ({ui}: HyperState) => ui.cursorAccentColor,
    ({ui}: HyperState) => ui.selectionColor,
    ({ui}: HyperState) => ui.colors,
    ({ui}: HyperState) => ui.fontFamily,
    ({ui}: HyperState) => ui.fontSize,
    ({ui}: HyperState) => ui.fontWeight
  ],
  (
    backgroundColor,
    foregroundColor,
    cursorColor,
    cursorAccentColor,
    selectionColor,
    colors,
    fontFamily,
    fontSize,
    fontWeight
  ): ThemeBase => ({
    backgroundColor,
    foregroundColor,
    cursorColor,
    cursorAccentColor: cursorAccentColor || backgroundColor,
    selectionColor,
    colors: colors,
    fontFamily,
    fontSize,
    fontWeight
  })
);

const getThemeResolver = createSelector([({ui}: HyperState) => ui.themes, getThemeBase], (themes, base) =>
  themeResolver(allThemes(themes as Record<string, ThemeSpec>), base)
);

const getAssignments = ({ui}: HyperState) => ui.themeAssignments as ThemeAssignments;

// The theme of each tab (its own, or else the window or all-windows one), by
// root group uid. null: the config applies.
export const getTabThemes = createSelector(
  [getRootGroups, getTermGroups, getAssignments, getThemeResolver],
  (rootGroups, termGroups, assignments, resolve) =>
    Object.fromEntries(rootGroups.map(({uid}) => [uid, resolve(tabThemeRef(assignments, termGroups, uid))]))
);

// The theme of each pane, by session uid: its own, or else its tab's
export const getPaneThemes = createSelector(
  [
    getRootGroups,
    getTermGroups,
    getAssignments,
    getThemeResolver,
    ({ui}: HyperState) => ui.fontSize,
    ({ui}: HyperState) => ui.fontSizeOverride
  ],
  (rootGroups, termGroups, assignments, resolve, fontSize, fontSizeOverride) => {
    const panes: Record<string, ResolvedTheme | null> = {};
    rootGroups.forEach(({uid}) =>
      tabSessionUids(termGroups, uid).forEach((sessionUid) => {
        const theme = resolve(paneThemeRef(assignments, termGroups, uid, sessionUid));
        panes[sessionUid] =
          theme && fontSizeOverride
            ? {...theme, fontSize: zoomedFontSize(theme.fontSize, fontSize, fontSizeOverride)}
            : theme;
      })
    );
    return panes;
  }
);
