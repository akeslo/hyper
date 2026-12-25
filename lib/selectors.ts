import {createSelector} from 'reselect';

import type {HyperState} from '../typings/hyper';

import {resolveForegroundScheme} from './utils/foreground-scheme';
import type {ForegroundColors} from './utils/foreground-scheme';
import {getTabColor, withOpacityOf} from './utils/tab-background';

const getTermGroups = ({termGroups}: Pick<HyperState, 'termGroups'>) => termGroups.termGroups;
export const getRootGroups = createSelector(getTermGroups, (termGroups) =>
  Object.keys(termGroups)
    .map((uid) => termGroups[uid])
    .filter(({parentUid}) => !parentUid)
);

export const getBackgroundColor = ({ui}: HyperState) => ui.backgroundColorOverride || ui.backgroundColor;

// Each tab with a color of its own, by root group uid
export const getTabBackgrounds = createSelector(
  [getRootGroups, getTermGroups, ({ui}: HyperState) => ui.tabColors, getBackgroundColor],
  (rootGroups, termGroups, tabColors, windowColor) =>
    rootGroups.reduce<Record<string, string>>((backgrounds, {uid}) => {
      const color = getTabColor(termGroups, uid, tabColors);
      if (color) {
        backgrounds[uid] = withOpacityOf(windowColor, color);
      }
      return backgrounds;
    }, {})
);

// The text colors of each tab that has a scheme (its own or the window one), by
// root group uid. Tabs without one are left out and use the config colors.
export const getTabForegrounds = createSelector(
  [
    getRootGroups,
    getTermGroups,
    ({ui}: HyperState) => ui.tabForegroundSchemes,
    ({ui}: HyperState) => ui.windowForegroundScheme,
    ({ui}: HyperState) => ui.colors,
    getTabBackgrounds,
    getBackgroundColor
  ],
  (rootGroups, termGroups, tabSchemes, windowScheme, configColors, tabBackgrounds, windowColor) =>
    rootGroups.reduce<Record<string, ForegroundColors>>((foregrounds, {uid}) => {
      const scheme = getTabColor(termGroups, uid, tabSchemes) ?? windowScheme;
      const resolved = resolveForegroundScheme(scheme, tabBackgrounds[uid] || windowColor, configColors);
      if (resolved) {
        foregrounds[uid] = resolved;
      }
      return foregrounds;
    }, {})
);
