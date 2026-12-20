import React, {useEffect, useRef} from 'react';

import type {SidebarProps} from '../../typings/hyper';
import {readableTextColor} from '../utils/tab-background';

export const SIDEBAR_WIDTH = 180;

const Sidebar = ({
  tabs,
  borderColor,
  isMac,
  onChange,
  onClose,
  onHide,
  onColorMenu,
  defaultProfile,
  openNewTab
}: SidebarProps) => {
  const activeRef = useRef<HTMLLIElement>(null);
  const activeUid = tabs.find((tab) => tab.isActive)?.uid;

  useEffect(() => {
    activeRef.current?.scrollIntoView({block: 'nearest'});
  }, [activeUid]);

  return (
    <aside className="sidebar" style={{borderColor}}>
      {isMac && <div className="sidebar_titlebar" />}
      <ul className="sidebar_list" onDoubleClick={(e) => e.stopPropagation()}>
        {tabs.map(({uid, title, isActive, hasActivity, backgroundColor, foregroundColor}) => (
          <li
            key={uid}
            ref={isActive ? activeRef : undefined}
            title={title || 'Shell'}
            className={`sidebar_tab ${isActive ? 'sidebar_tabActive' : ''} ${hasActivity ? 'sidebar_tabActivity' : ''} ${
              backgroundColor ? 'sidebar_tabColored' : ''
            }`}
            style={
              backgroundColor
                ? {backgroundColor, color: foregroundColor ?? readableTextColor(backgroundColor)}
                : undefined
            }
            onClick={() => onChange(uid)}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onColorMenu(uid);
            }}
            onAuxClick={(e) => {
              if (e.button === 1) onClose(uid);
            }}
          >
            <span className="sidebar_text">{title || 'Shell'}</span>
            <button
              className="sidebar_close"
              title="Close Tab"
              onClick={(e) => {
                e.stopPropagation();
                onClose(uid);
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <div className="sidebar_footer" style={{borderColor}} onDoubleClick={(e) => e.stopPropagation()}>
        <button className="sidebar_button" onClick={() => openNewTab(defaultProfile)}>
          + New Tab
        </button>
        <button className="sidebar_button" title="Hide Sidebar" onClick={onHide}>
          «
        </button>
      </div>

      <style jsx>{`
        .sidebar {
          position: fixed;
          top: ${isMac ? '0' : '35px'};
          left: 0;
          bottom: 0;
          width: ${SIDEBAR_WIDTH}px;
          box-sizing: border-box;
          border-right: 1px solid;
          display: flex;
          flex-direction: column;
          font-size: 12px;
          color: #9b9b9b;
          cursor: default;
          -webkit-user-select: none;
        }

        .sidebar_titlebar {
          height: 34px;
          flex-shrink: 0;
          -webkit-app-region: drag;
        }

        .sidebar_list {
          flex: 1;
          min-height: 0;
          margin: 0;
          padding: 4px 6px;
          overflow-y: auto;
          list-style-type: none;
        }

        .sidebar_list::-webkit-scrollbar {
          display: none;
        }

        .sidebar_tab {
          display: flex;
          align-items: center;
          height: 28px;
          padding: 0 4px 0 10px;
          margin-bottom: 2px;
          border-radius: 5px;
        }

        .sidebar_tab:hover {
          background-color: rgba(255, 255, 255, 0.06);
        }

        .sidebar_tabActivity {
          color: #50e3c2;
        }

        .sidebar_tabActive,
        .sidebar_tabActive:hover {
          color: #fff;
          background-color: rgba(255, 255, 255, 0.14);
        }

        /* A tab with its own color keeps it; the active one gets a ring */
        .sidebar_tabColored {
          opacity: 0.8;
        }

        .sidebar_tabColored:hover {
          opacity: 1;
        }

        .sidebar_tabColored.sidebar_tabActive {
          opacity: 1;
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.7);
          font-weight: 600;
        }

        .sidebar_tabColored.sidebar_tabActivity .sidebar_text::before {
          content: '● ';
          color: #50e3c2;
        }

        .sidebar_text {
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .sidebar_close,
        .sidebar_button {
          border: 0;
          background: transparent;
          color: inherit;
          font: inherit;
          cursor: pointer;
        }

        .sidebar_close {
          width: 20px;
          height: 20px;
          padding: 0;
          border-radius: 4px;
          opacity: 0;
        }

        .sidebar_tab:hover .sidebar_close {
          opacity: 1;
        }

        .sidebar_close:hover {
          background-color: rgba(255, 255, 255, 0.13);
        }

        .sidebar_footer {
          display: flex;
          justify-content: space-between;
          flex-shrink: 0;
          height: 34px;
          border-top: 1px solid;
        }

        .sidebar_button {
          padding: 0 14px;
        }

        .sidebar_button:hover {
          color: #fff;
        }
      `}</style>
    </aside>
  );
};

export default Sidebar;
