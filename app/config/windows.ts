import type {BrowserWindow} from 'electron';

import Config from 'electron-store';

import type {ThemeRef} from '../../typings/config';

export const defaults = {
  windowPosition: [50, 50] as [number, number],
  windowSize: [540, 380] as [number, number],
  sidebar: true
};

// local storage
const cfg = new Config<typeof defaults & {globalTheme?: ThemeRef}>({defaults});

export function get() {
  const position = cfg.get('windowPosition', defaults.windowPosition);
  const size = cfg.get('windowSize', defaults.windowSize);
  return {position, size};
}
// Whether new windows start with the sidebar
export const getSidebar = () => cfg.get('sidebar', defaults.sidebar);
export const setSidebar = (visible: boolean) => cfg.set('sidebar', visible);

// The theme every window inherits, when chosen in the menus (it then
// replaces the theme of the config)
export const getGlobalTheme = () => cfg.get('globalTheme');
export const setGlobalTheme = (theme: ThemeRef | undefined) => {
  if (theme) {
    cfg.set('globalTheme', theme);
  } else {
    cfg.delete('globalTheme');
  }
};

export function recordState(win: BrowserWindow) {
  cfg.set('windowPosition', win.getPosition());
  cfg.set('windowSize', win.getSize());
}
