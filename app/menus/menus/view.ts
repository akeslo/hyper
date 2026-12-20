import type {BrowserWindow, MenuItemConstructorOptions} from 'electron';

import backgroundColorMenu, {tabColorMenu} from './background-color';
import textColorMenu, {tabTextColorMenu} from './foreground-scheme';

const viewMenu = (
  commandKeys: Record<string, string>,
  execCommand: (command: string, focusedWindow?: BrowserWindow) => void
): MenuItemConstructorOptions => {
  return {
    label: 'View',
    submenu: [
      {
        label: 'Reload',
        accelerator: commandKeys['window:reload'],
        click(item, focusedWindow) {
          execCommand('window:reload', focusedWindow as BrowserWindow);
        }
      },
      {
        label: 'Full Reload',
        accelerator: commandKeys['window:reloadFull'],
        click(item, focusedWindow) {
          execCommand('window:reloadFull', focusedWindow as BrowserWindow);
        }
      },
      {
        label: 'Developer Tools',
        accelerator: commandKeys['window:devtools'],
        click: (item, focusedWindow) => {
          execCommand('window:devtools', focusedWindow as BrowserWindow);
        }
      },
      {
        type: 'separator'
      },
      {
        label: 'Toggle Sidebar',
        accelerator: commandKeys['window:toggleSidebar'],
        click: (item, focusedWindow) => {
          execCommand('window:toggleSidebar', focusedWindow as BrowserWindow);
        }
      },
      backgroundColorMenu(execCommand),
      tabColorMenu(execCommand),
      textColorMenu(execCommand),
      tabTextColorMenu(execCommand),
      {
        type: 'separator'
      },
      {
        label: 'Reset Zoom Level',
        accelerator: commandKeys['zoom:reset'],
        click(item, focusedWindow) {
          execCommand('zoom:reset', focusedWindow as BrowserWindow);
        }
      },
      {
        label: 'Zoom In',
        accelerator: commandKeys['zoom:in'],
        click(item, focusedWindow) {
          execCommand('zoom:in', focusedWindow as BrowserWindow);
        }
      },
      {
        label: 'Zoom Out',
        accelerator: commandKeys['zoom:out'],
        click(item, focusedWindow) {
          execCommand('zoom:out', focusedWindow as BrowserWindow);
        }
      }
    ]
  };
};

export default viewMenu;
