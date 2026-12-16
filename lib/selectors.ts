import {createSelector} from 'reselect';

import type {HyperState} from '../typings/hyper';

const getTermGroups = ({termGroups}: Pick<HyperState, 'termGroups'>) => termGroups.termGroups;
export const getRootGroups = createSelector(getTermGroups, (termGroups) =>
  Object.keys(termGroups)
    .map((uid) => termGroups[uid])
    .filter(({parentUid}) => !parentUid)
);

export const getBackgroundColor = ({ui}: HyperState) => ui.backgroundColorOverride || ui.backgroundColor;
