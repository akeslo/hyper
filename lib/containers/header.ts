import {createSelector} from 'reselect';

import type {HyperState, HyperDispatch, ITab} from '../../typings/hyper';
import {closeTab, changeTab, maximize, openHamburgerMenu, unmaximize, minimize, close} from '../actions/header';
import {requestTermGroup} from '../actions/term-groups';
import {execCommand, focusPane, openPaneMenu, openTabMenu} from '../actions/ui';
import Header from '../components/header';
import {getBackgroundColor, getPaneThemes, getRootGroups, getTabThemes} from '../selectors';
import {connect} from '../utils/plugins';
import {tabSessionUids} from '../utils/tab-background';
import {ownTabThemeRef} from '../utils/themes';

const isMac = /Mac/.test(navigator.userAgent);

const getSessions = ({sessions}: HyperState) => sessions.sessions;
const getActiveRootGroup = ({termGroups}: HyperState) => termGroups.activeRootGroup;
const getActiveSessions = ({termGroups}: HyperState) => termGroups.activeSessions;
const getActivityMarkers = ({ui}: HyperState) => ui.activityMarkers;
const getAllTermGroups = ({termGroups}: HyperState) => termGroups.termGroups;
const getAssignments = ({ui}: HyperState) => ui.themeAssignments;
const getTabs = createSelector(
  [
    getSessions,
    getRootGroups,
    getActiveSessions,
    getActiveRootGroup,
    getActivityMarkers,
    getAllTermGroups,
    getAssignments,
    getTabThemes,
    getPaneThemes,
    getBackgroundColor,
    ({ui}: HyperState) => ui.foregroundColor
  ],
  (
    sessions,
    rootGroups,
    activeSessions,
    activeRootGroup,
    activityMarkers,
    termGroups,
    assignments,
    tabThemes,
    paneThemes,
    windowBackground,
    configForeground
  ) =>
    rootGroups.map((t): ITab => {
      const activeSessionUid = activeSessions[t.uid];
      const session = sessions[activeSessionUid];
      // The sidebar shows the colors of a tab with a theme of its own
      const tabTheme = ownTabThemeRef(assignments, termGroups, t.uid) ? tabThemes[t.uid] : null;
      const paneUids = tabSessionUids(termGroups, t.uid);
      return {
        uid: t.uid,
        title: session.title,
        isActive: t.uid === activeRootGroup,
        hasActivity: activityMarkers[session.uid],
        backgroundColor: tabTheme?.backgroundColor,
        foregroundColor: tabTheme?.foregroundColor,
        panes:
          paneUids.length > 1
            ? paneUids.map((uid) => ({
                uid,
                title: sessions[uid]?.title || 'Shell',
                isActive: uid === activeSessionUid,
                backgroundColor: paneThemes[uid]?.backgroundColor ?? windowBackground,
                foregroundColor: paneThemes[uid]?.foregroundColor ?? configForeground,
                hasOwnTheme: Boolean(assignments.panes[uid])
              }))
            : undefined
      };
    })
);

const mapStateToProps = (state: HyperState) => {
  return {
    // active is an index
    isMac,
    tabs: getTabs(state),
    activeMarkers: state.ui.activityMarkers,
    borderColor: state.ui.borderColor,
    backgroundColor: getBackgroundColor(state),
    sidebar: state.ui.sidebar,
    maximized: state.ui.maximized,
    fullScreen: state.ui.fullScreen,
    showHamburgerMenu: state.ui.showHamburgerMenu,
    showWindowControls: state.ui.showWindowControls,
    defaultProfile: state.ui.defaultProfile,
    profiles: state.ui.profiles
  };
};

const mapDispatchToProps = (dispatch: HyperDispatch) => {
  return {
    onCloseTab: (i: string) => {
      dispatch(closeTab(i));
    },

    onChangeTab: (i: string) => {
      dispatch(changeTab(i));
    },

    maximize: () => {
      dispatch(maximize());
    },

    unmaximize: () => {
      dispatch(unmaximize());
    },

    openHamburgerMenu: (coordinates: {x: number; y: number}) => {
      dispatch(openHamburgerMenu(coordinates));
    },

    minimize: () => {
      dispatch(minimize());
    },

    close: () => {
      dispatch(close());
    },

    openTabMenu: (uid: string) => {
      dispatch(openTabMenu(uid));
    },

    openPaneMenu: (uid: string) => {
      dispatch(openPaneMenu(uid));
    },

    focusPane: (uid: string) => {
      dispatch(focusPane(uid));
    },

    hideSidebar: () => {
      dispatch(execCommand('window:toggleSidebar', undefined));
    },

    openNewTab: (profile: string) => {
      dispatch(requestTermGroup(undefined, profile));
    }
  };
};

export const HeaderContainer = connect(mapStateToProps, mapDispatchToProps, null)(Header, 'Header');

export type HeaderConnectedProps = ReturnType<typeof mapStateToProps> & ReturnType<typeof mapDispatchToProps>;
