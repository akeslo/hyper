import React, {forwardRef, useEffect, useState} from 'react';

import debounce from 'lodash/debounce';

import type {ITab, TabsProps} from '../../typings/hyper';
import {decorate, getTabProps} from '../utils/plugins';

import DropdownButton from './new-tab';
import {SIDEBAR_WIDTH} from './sidebar';
import Tab_ from './tab';

const Tab = decorate(Tab_, 'Tab');
const isMac = /Mac/.test(navigator.userAgent);

const Tabs = forwardRef<HTMLElement, TabsProps>((props, ref) => {
  const {tabs = [], borderColor, onChange, onClose, fullScreen, sidebar} = props;
  const showTabs = tabs.length > 1 && !sidebar;
  const titleTab = sidebar ? tabs.find((tab) => tab.isActive) : tabs[0];

  const [shouldFocusCounter, setShouldFocusCounter] = useState({
    index: 0,
    when: undefined as Date | undefined
  });

  const scrollToActiveTab = debounce((currTabs: ITab[]) => {
    const activeTab = currTabs.findIndex((t) => t.isActive);
    setShouldFocusCounter({
      index: activeTab,
      when: new Date()
    });
  }, 100);

  useEffect(() => {
    scrollToActiveTab(tabs);
  }, [tabs, tabs.length]);

  const hide = !isMac && !showTabs;

  const handleWheel = (event: React.WheelEvent<HTMLUListElement>) => {
    // A plain vertical mouse wheel only ever reports deltaY. macOS trackpads
    // generate real deltaX for horizontal swipes, but a wheel mouse (common
    // on Linux/Windows) doesn't, so without this the tab list never scrolls.
    if (event.deltaX === 0 && event.deltaY !== 0) {
      event.currentTarget.scrollLeft += event.deltaY;
    }
  };

  return (
    <nav className={`tabs_nav ${hide ? 'tabs_hiddenNav' : ''}`} ref={ref}>
      {props.customChildrenBefore}
      {!showTabs && titleTab && isMac ? <div className="tabs_title">{titleTab.title}</div> : null}
      {showTabs ? (
        <>
          <ul key="list" className={`tabs_list ${fullScreen && isMac ? 'tabs_fullScreen' : ''}`} onWheel={handleWheel}>
            {tabs.map((tab, i) => {
              const {uid, title, isActive, hasActivity} = tab;
              const tabProps = getTabProps(tab, props, {
                text: title === '' ? 'Shell' : title,
                isFirst: i === 0,
                isLast: tabs.length - 1 === i,
                borderColor,
                isActive,
                hasActivity,
                onSelect: onChange.bind(null, uid),
                onClose: onClose.bind(null, uid),
                lastFocused: undefined as Date | undefined,
                paneCount: tab.panes?.length,
                onMenu: props.onTabMenu ? () => props.onTabMenu!(uid) : undefined
              });
              if (shouldFocusCounter.index === i) {
                tabProps.lastFocused = shouldFocusCounter.when;
              }
              return <Tab key={`tab-${uid}`} {...tabProps} />;
            })}
          </ul>
          {isMac && (
            <div
              key="shim"
              style={{borderColor}}
              className={`tabs_borderShim ${fullScreen ? 'tabs_borderShimUndo' : ''}`}
            />
          )}
        </>
      ) : null}
      <DropdownButton {...props} tabsVisible={showTabs} />
      {props.customChildren}

      <style jsx>{`
        .tabs_nav {
          font-size: 12px;
          height: 34px;
          line-height: 34px;
          vertical-align: middle;
          color: #9b9b9b;
          cursor: default;
          position: relative;
          -webkit-user-select: none;
          -webkit-app-region: ${isMac ? 'drag' : ''};
          top: ${isMac ? '0px' : '34px'};
          display: flex;
          flex-flow: row;
        }

        .tabs_hiddenNav {
          display: none;
        }

        .tabs_title {
          text-align: center;
          color: #fff;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          padding-left: ${sidebar ? SIDEBAR_WIDTH + 34 : 76}px;
          padding-right: 76px;
          flex-grow: 1;
        }

        .tabs_list {
          max-height: 34px;
          display: flex;
          flex-flow: row;
          margin-left: ${isMac ? '76px' : '0'};
          flex-grow: 1;
          overflow-x: auto;
        }

        .tabs_list::-webkit-scrollbar,
        .tabs_list::-webkit-scrollbar-button {
          display: none;
        }

        .tabs_fullScreen {
          margin-left: -1px;
        }

        .tabs_borderShim {
          position: absolute;
          width: 76px;
          bottom: 0;
          border-color: #ccc;
          border-bottom-style: solid;
          border-bottom-width: 1px;
        }

        .tabs_borderShimUndo {
          border-bottom-width: 0px;
        }
      `}</style>
    </nav>
  );
});

Tabs.displayName = 'Tabs';

export default Tabs;
