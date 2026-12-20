import {createSelector} from 'reselect';

import type {HyperState, HyperDispatch, ITab} from '../../typings/hyper';
import {closeTab, changeTab, maximize, openHamburgerMenu, unmaximize, minimize, close} from '../actions/header';
import {requestTermGroup} from '../actions/term-groups';
import {execCommand, openTabColorMenu} from '../actions/ui';
import Header from '../components/header';
import {getBackgroundColor, getRootGroups, getTabForegrounds} from '../selectors';
import {connect} from '../utils/plugins';
import {getTabColor} from '../utils/tab-background';

const isMac = /Mac/.test(navigator.userAgent);

const getSessions = ({sessions}: HyperState) => sessions.sessions;
const getActiveRootGroup = ({termGroups}: HyperState) => termGroups.activeRootGroup;
const getActiveSessions = ({termGroups}: HyperState) => termGroups.activeSessions;
const getActivityMarkers = ({ui}: HyperState) => ui.activityMarkers;
const getAllTermGroups = ({termGroups}: HyperState) => termGroups.termGroups;
const getTabColors = ({ui}: HyperState) => ui.tabColors;
const getTabs = createSelector(
  [
    getSessions,
    getRootGroups,
    getActiveSessions,
    getActiveRootGroup,
    getActivityMarkers,
    getAllTermGroups,
    getTabColors,
    getTabForegrounds
  ],
  (sessions, rootGroups, activeSessions, activeRootGroup, activityMarkers, termGroups, tabColors, tabForegrounds) =>
    rootGroups.map((t): ITab => {
      const activeSessionUid = activeSessions[t.uid];
      const session = sessions[activeSessionUid];
      const backgroundColor = getTabColor(termGroups, t.uid, tabColors);
      return {
        uid: t.uid,
        title: session.title,
        isActive: t.uid === activeRootGroup,
        hasActivity: activityMarkers[session.uid],
        backgroundColor,
        // The sidebar entry shows the tab text color only on the tab background
        foregroundColor: backgroundColor ? tabForegrounds[t.uid]?.foregroundColor : undefined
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

    openTabColorMenu: (uid: string) => {
      dispatch(openTabColorMenu(uid));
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
