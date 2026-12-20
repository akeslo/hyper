import type {BrowserWindow, MenuItemConstructorOptions} from 'electron';

import type {ThemeRef} from '../../../typings/config';
import {getConfig} from '../../config';
import {foregroundSchemes} from '../../utils/foreground-schemes';
import {themeIdOf, themeList} from '../../utils/themes';
import type {ThemeChange, ThemeLevel} from '../../utils/themes';
import {backgroundPresets} from '../../utils/window-background';

type Choose = (change: ThemeChange, focusedWindow?: BrowserWindow) => void;
type Custom = (kind: 'background' | 'text', focusedWindow?: BrowserWindow) => void;

// The choices for one level. With current (a popup menu built for one tab or
// pane) the one in use is checked.
export function themeItems({
  level,
  choose,
  custom,
  current
}: {
  level: ThemeLevel;
  choose: Choose;
  custom: Custom;
  current?: {ref: ThemeRef | undefined};
}): MenuItemConstructorOptions[] {
  const checked = (isIt: boolean) => (current ? {type: 'checkbox' as const, checked: isIt} : {});
  const click =
    (change: ThemeChange) =>
    (_item: unknown, focusedWindow?: unknown): void =>
      choose(change, focusedWindow as BrowserWindow | undefined);
  const customClick =
    (kind: 'background' | 'text') =>
    (_item: unknown, focusedWindow?: unknown): void =>
      custom(kind, focusedWindow as BrowserWindow | undefined);
  const id = themeIdOf(current?.ref);
  const tweaked = typeof current?.ref === 'object';
  return [
    {
      label: level === 'global' ? 'Config Default' : 'Inherit',
      ...checked(Boolean(current && !current.ref)),
      click: click({theme: null})
    },
    {type: 'separator'},
    ...themeList(getConfig()?.themes).map(
      (theme): MenuItemConstructorOptions => ({
        label: theme.name + (tweaked && theme.id === id ? ' (adjusted)' : ''),
        ...checked(theme.id === id),
        click: click({theme: theme.id})
      })
    ),
    {type: 'separator'},
    {
      label: 'Background',
      submenu: [
        {label: 'From the Theme', click: click({backgroundColor: null})},
        {type: 'separator'},
        ...backgroundPresets.map(
          ({name, color}): MenuItemConstructorOptions => ({label: name, click: click({backgroundColor: color})})
        ),
        {type: 'separator'},
        {label: 'Custom…', click: customClick('background')}
      ]
    },
    {
      label: 'Text Colors',
      submenu: [
        {label: 'From the Theme', click: click({textScheme: null})},
        {type: 'separator'},
        ...foregroundSchemes.map(
          ({id: scheme, name}): MenuItemConstructorOptions => ({label: name, click: click({textScheme: scheme})})
        ),
        {type: 'separator'},
        {label: 'Custom…', click: customClick('text')}
      ]
    }
  ];
}

const levels: {level: ThemeLevel; label: string}[] = [
  {level: 'pane', label: 'Pane Theme'},
  {level: 'tab', label: 'Tab Theme'},
  {level: 'window', label: 'Window Theme'},
  {level: 'global', label: 'Default Theme (All Windows)'}
];

// One submenu per level, acting on the focused window and its active tab and pane
export const themeMenus = (): MenuItemConstructorOptions[] =>
  levels.map(({level, label}) => ({
    label,
    submenu: themeItems({
      level,
      choose: (change, focusedWindow) => focusedWindow?.applyTheme(level, change),
      custom: (kind, focusedWindow) => focusedWindow?.pickThemeColor(level, kind)
    })
  }));

const themeMenu = (): MenuItemConstructorOptions => ({label: 'Theme', submenu: themeMenus()});

export default themeMenu;
