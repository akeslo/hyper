import test from 'ava';

import {
  applyThemeChange,
  builtinThemes as builtinThemeList,
  themeBackground,
  themeList,
  WindowThemes
} from '../../app/utils/themes.js';
import {foregroundPresets} from '../../lib/utils/foreground-scheme.js';
import {
  allThemes,
  builtinThemes,
  ownTabThemeRef,
  paneThemeRef,
  resolveTheme,
  tabThemeRef,
  themeResolver,
  themeSpecOf,
  zoomedFontSize
} from '../../lib/utils/themes.js';
import type {ThemeBase} from '../../lib/utils/themes.js';
import type {ThemeAssignments} from '../../typings/config';
import type {ITermGroups} from '../../typings/hyper';

const config: ThemeBase = {
  backgroundColor: '#000000',
  foregroundColor: '#ffffff',
  cursorColor: 'rgba(248,28,229,0.8)',
  cursorAccentColor: '#000000',
  selectionColor: 'rgba(248,28,229,0.3)',
  colors: {
    black: '#000000',
    red: '#C51E14',
    green: '#1DC121',
    yellow: '#C7C329',
    blue: '#0A2FC4',
    magenta: '#C839C5',
    cyan: '#20C5C6',
    white: '#C7C7C7',
    lightBlack: '#686868',
    lightRed: '#FD6F6B',
    lightGreen: '#67F86F',
    lightYellow: '#FFFA72',
    lightBlue: '#6A76FB',
    lightMagenta: '#FD7CFC',
    lightCyan: '#68FDFE',
    lightWhite: '#FFFFFF'
  },
  fontFamily: 'Menlo, monospace',
  fontSize: 12,
  fontWeight: 'normal'
};

// Tab a has two panes (sessions s1 and s2), tab b has one (s3)
const group = (uid: string, sessionUid: string | null, parentUid: string | null, children: string[] = []) => ({
  uid,
  sessionUid,
  parentUid,
  direction: children.length ? ('VERTICAL' as const) : null,
  sizes: null,
  children
});
const termGroups = {
  a: group('a', null, null, ['a1', 'a2']),
  a1: group('a1', 's1', 'a'),
  a2: group('a2', 's2', 'a'),
  b: group('b', 's3', null)
} as unknown as ITermGroups;

const assign = (assignments: Partial<ThemeAssignments>): ThemeAssignments => ({
  global: null,
  window: null,
  tabs: {},
  panes: {},
  ...assignments
});

test('the built-in themes are the same in the main process and the renderer', (t) => {
  t.deepEqual(
    builtinThemeList,
    Object.entries(builtinThemes).map(([id, {name, backgroundColor}]) => ({id, name, backgroundColor}))
  );
});

test('every built-in theme uses a text scheme that exists', (t) => {
  Object.values(builtinThemes).forEach(({textScheme}) =>
    t.truthy(
      foregroundPresets.find(({id}) => id === textScheme),
      textScheme
    )
  );
});

test('with nothing set every pane uses the config', (t) => {
  const none = assign({});
  t.is(paneThemeRef(none, termGroups, 'a', 's1'), null);
  t.is(resolveTheme(themeSpecOf(null, builtinThemes), config), null);
});

test('the nearest level that is set wins: pane, tab, window, all windows', (t) => {
  const assignments = assign({global: 'navy'});
  t.is(paneThemeRef(assignments, termGroups, 'a', 's1'), 'navy');

  assignments.window = 'teal';
  t.is(paneThemeRef(assignments, termGroups, 'a', 's1'), 'teal');
  t.is(paneThemeRef(assignments, termGroups, 'b', 's3'), 'teal');

  // Every pane of a tab has the tab's entry
  assignments.tabs = {s1: 'paper', s2: 'paper'};
  t.is(paneThemeRef(assignments, termGroups, 'a', 's2'), 'paper');
  t.is(tabThemeRef(assignments, termGroups, 'a'), 'paper');
  t.is(paneThemeRef(assignments, termGroups, 'b', 's3'), 'teal');

  assignments.panes = {s2: 'amber-crt'};
  t.is(paneThemeRef(assignments, termGroups, 'a', 's1'), 'paper');
  t.is(paneThemeRef(assignments, termGroups, 'a', 's2'), 'amber-crt');
  // A pane theme does not change the tab's
  t.is(tabThemeRef(assignments, termGroups, 'a'), 'paper');
  t.is(ownTabThemeRef(assignments, termGroups, 'b'), undefined);
});

test('a theme sets the background, text colors and font, and the config fills in the rest', (t) => {
  const crt = resolveTheme(themeSpecOf('amber-crt', builtinThemes), config)!;
  t.is(crt.backgroundColor, '#0d0900');
  t.is(crt.foregroundColor, '#ffb000');
  t.is(crt.colors.black, foregroundPresets.find(({id}) => id === 'amber')!.colors.black);
  t.true(crt.fontFamily.startsWith('Monaco'));
  t.is(crt.fontSize, config.fontSize);
  t.false(crt.contrastFixed);
});

test('a theme keeps the opacity of the configured background', (t) => {
  const navy = resolveTheme(themeSpecOf('navy', builtinThemes), {...config, backgroundColor: 'rgba(0, 0, 0, 0.5)'})!;
  t.is(navy.backgroundColor, 'rgba(11, 29, 58, 0.5)');
});

test('config themes are added to the built-in ones and can replace them', (t) => {
  const themes = allThemes({
    mine: {
      name: 'Mine',
      backgroundColor: '#101010',
      foregroundColor: '#e0e0e0',
      fontSize: 15,
      colors: {red: '#ff0000'}
    },
    navy: {backgroundColor: '#000080'}
  });
  const mine = resolveTheme(themeSpecOf('mine', themes), config)!;
  t.is(mine.foregroundColor, '#e0e0e0');
  t.is(mine.fontSize, 15);
  t.is(mine.colors.red, '#ff0000');
  t.is(mine.colors.green, config.colors.green);
  t.is(resolveTheme(themeSpecOf('navy', themes), config)!.foregroundColor, config.foregroundColor);
  // An unknown id is the config
  t.is(themeSpecOf('nope', themes), null);

  const list = themeList({navy: {backgroundColor: '#000080'}, mine: {name: 'Mine'}});
  t.is(list.filter(({id}) => id === 'navy').length, 1);
  t.is(list.find(({id}) => id === 'navy')!.backgroundColor, '#000080');
  t.is(list[list.length - 1].name, 'Mine');
});

test('text that would be too faint is made readable, and said so', (t) => {
  const darkOnNavy = resolveTheme(themeSpecOf({base: 'navy', textScheme: 'dark-text'}, builtinThemes), config)!;
  t.true(darkOnNavy.contrastFixed);
  t.not(darkOnNavy.foregroundColor, '#1f2328');
});

test('a level can adjust a theme with a background or a text color', (t) => {
  // On top of the theme the level inherits
  const own = applyThemeChange(undefined, 'navy', {backgroundColor: '#123456'});
  t.deepEqual(own, {base: 'navy', backgroundColor: '#123456'});
  const spec = themeSpecOf(own, builtinThemes)!;
  t.is(spec.backgroundColor, '#123456');
  t.is(spec.textScheme, 'soft-white');

  const both = applyThemeChange(own, 'teal', {textScheme: 'amber'});
  t.deepEqual(both, {base: 'navy', backgroundColor: '#123456', textScheme: 'amber'});

  // Back to the theme's own colors, then the plain theme
  const back = applyThemeChange(both, null, {textScheme: null});
  t.deepEqual(applyThemeChange(back, null, {backgroundColor: null}), 'navy');

  // Without any theme, on top of the config
  t.deepEqual(applyThemeChange(undefined, null, {textScheme: 'amber'}), {textScheme: 'amber'});

  // Choosing a theme replaces the adjustments; none inherits again
  t.is(applyThemeChange(both, null, {theme: 'paper'}), 'paper');
  t.is(applyThemeChange('paper', null, {theme: null}), undefined);
});

test('the window keeps the assignments of its tabs and panes by session', (t) => {
  const themes = new WindowThemes();
  themes.set('window', [], 'slate');
  themes.set('tab', ['s1'], 'paper');
  // A new pane joins its tab, without a pane theme
  themes.split('s2', 's1');
  t.is(themes.get('tab', ['s2']), 'paper');
  t.is(themes.get('pane', ['s2']), undefined);
  t.is(themes.inherited('pane', ['s2'], 'navy'), 'paper');
  t.is(themes.inherited('tab', ['s2'], 'navy'), 'slate');
  t.is(themes.inherited('window', [], 'navy'), 'navy');

  themes.set('pane', ['s2'], 'forest');
  t.deepEqual(themes.toJSON('navy'), {
    global: 'navy',
    window: 'slate',
    tabs: {s1: 'paper', s2: 'paper'},
    panes: {s2: 'forest'}
  });

  // The tab keeps its theme when its first pane closes
  themes.remove('s1');
  t.is(themes.get('tab', ['s2']), 'paper');
  themes.set('tab', ['s2'], undefined);
  t.deepEqual(themes.toJSON(undefined).tabs, {});
});

test('the window background comes from its theme', (t) => {
  t.is(themeBackground('navy'), '#0b1d3a');
  t.is(themeBackground({base: 'navy', backgroundColor: '#222222'}), '#222222');
  t.is(themeBackground({base: 'navy', textScheme: 'amber'}), '#0b1d3a');
  t.is(themeBackground('mine', {mine: {backgroundColor: '#101010'}}), '#101010');
  t.is(themeBackground(undefined), undefined);
  t.is(themeBackground({textScheme: 'amber'}), undefined);
});

test('a theme font size follows the zoom', (t) => {
  t.is(zoomedFontSize(15, 12, null), 15);
  t.is(zoomedFontSize(15, 12, 14), 17);
  t.is(zoomedFontSize(3, 12, 6), 1);
});

test('the same theme is resolved once', (t) => {
  const resolve = themeResolver(builtinThemes, config);
  t.is(resolve('navy'), resolve('navy'));
  t.is(resolve({base: 'navy'}), resolve({base: 'navy'}));
  t.true(resolve(null) === null);
});
