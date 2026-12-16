import type {BrowserWindow, MenuItemConstructorOptions} from 'electron';

import {backgroundPresets} from '../../utils/window-background';

const backgroundColorMenu = (
  execCommand: (command: string, focusedWindow?: BrowserWindow) => void
): MenuItemConstructorOptions => {
  const item = (label: string, command: string): MenuItemConstructorOptions => ({
    label,
    click: (_item, focusedWindow) => {
      execCommand(command, focusedWindow as BrowserWindow);
    }
  });

  return {
    label: 'Background Color',
    submenu: [
      item('Default', 'window:backgroundColor:reset'),
      {type: 'separator'},
      ...backgroundPresets.map(({name}) => item(name, `window:backgroundColor:${name.toLowerCase()}`)),
      {type: 'separator'},
      item('Custom…', 'window:backgroundColor:custom')
    ]
  };
};

export default backgroundColorMenu;
