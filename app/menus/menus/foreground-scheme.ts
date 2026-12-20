import type {BrowserWindow, MenuItemConstructorOptions} from 'electron';

import {foregroundSchemes} from '../../utils/foreground-schemes';

// The same text color choices, for a whole window or for one tab.
// scheme is undefined for the default (the config colors).
export const schemeSubmenu = (
  choose: (scheme: string | undefined, focusedWindow?: BrowserWindow) => void,
  custom: (focusedWindow?: BrowserWindow) => void
): MenuItemConstructorOptions[] => [
  {label: 'Default', click: (_item, focusedWindow) => choose(undefined, focusedWindow as BrowserWindow)},
  {type: 'separator'},
  ...foregroundSchemes.map(
    ({id, name}): MenuItemConstructorOptions => ({
      label: name,
      click: (_item, focusedWindow) => choose(id, focusedWindow as BrowserWindow)
    })
  ),
  {type: 'separator'},
  {label: 'Custom…', click: (_item, focusedWindow) => custom(focusedWindow as BrowserWindow)}
];

const commandMenu = (
  label: string,
  prefix: 'window' | 'tab',
  execCommand: (command: string, focusedWindow?: BrowserWindow) => void
): MenuItemConstructorOptions => ({
  label,
  submenu: schemeSubmenu(
    (scheme, focusedWindow) => execCommand(`${prefix}:foregroundScheme:${scheme ?? 'reset'}`, focusedWindow),
    (focusedWindow) => execCommand(`${prefix}:foregroundScheme:custom`, focusedWindow)
  )
});

const textColorMenu = (execCommand: (command: string, focusedWindow?: BrowserWindow) => void) =>
  commandMenu('Text Color', 'window', execCommand);

// Acts on the active tab
export const tabTextColorMenu = (execCommand: (command: string, focusedWindow?: BrowserWindow) => void) =>
  commandMenu('Tab Text Color', 'tab', execCommand);

export default textColorMenu;
