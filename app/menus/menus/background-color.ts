import type {BrowserWindow, MenuItemConstructorOptions} from 'electron';

import {backgroundPresets} from '../../utils/window-background';

// The same choices, for a whole window or for one tab
export const colorSubmenu = (
  choose: (color: string | undefined, focusedWindow?: BrowserWindow) => void,
  custom: (focusedWindow?: BrowserWindow) => void
): MenuItemConstructorOptions[] => [
  {label: 'Default', click: (_item, focusedWindow) => choose(undefined, focusedWindow as BrowserWindow)},
  {type: 'separator'},
  ...backgroundPresets.map(
    ({name, color}): MenuItemConstructorOptions => ({
      label: name,
      click: (_item, focusedWindow) => choose(color, focusedWindow as BrowserWindow)
    })
  ),
  {type: 'separator'},
  {label: 'Custom…', click: (_item, focusedWindow) => custom(focusedWindow as BrowserWindow)}
];

const commandMenu = (
  label: string,
  prefix: 'window' | 'tab',
  execCommand: (command: string, focusedWindow?: BrowserWindow) => void
): MenuItemConstructorOptions => {
  const name = (color: string | undefined) =>
    color ? backgroundPresets.find((preset) => preset.color === color)!.name.toLowerCase() : 'reset';
  return {
    label,
    submenu: colorSubmenu(
      (color, focusedWindow) => execCommand(`${prefix}:backgroundColor:${name(color)}`, focusedWindow),
      (focusedWindow) => execCommand(`${prefix}:backgroundColor:custom`, focusedWindow)
    )
  };
};

const backgroundColorMenu = (execCommand: (command: string, focusedWindow?: BrowserWindow) => void) =>
  commandMenu('Background Color', 'window', execCommand);

// Acts on the active tab
export const tabColorMenu = (execCommand: (command: string, focusedWindow?: BrowserWindow) => void) =>
  commandMenu('Tab Color', 'tab', execCommand);

export default backgroundColorMenu;
