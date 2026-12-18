import {createSelector} from 'reselect';

import type {HyperState} from '../typings/hyper';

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
