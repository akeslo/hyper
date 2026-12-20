import type {ThemeChange, ThemeLevel, ThemeRef, ThemeSpec} from '../../typings/config';

export type {ThemeChange, ThemeLevel};

// The built-in themes, for the menus and the window background. Their text
// colors and fonts are in lib/utils/themes.ts; keep the two in step.
export const builtinThemes: {id: string; name: string; backgroundColor: string}[] = [
  {id: 'navy', name: 'Navy', backgroundColor: '#0b1d3a'},
  {id: 'teal', name: 'Teal', backgroundColor: '#06302f'},
  {id: 'forest', name: 'Forest', backgroundColor: '#0c2a1a'},
  {id: 'plum', name: 'Plum', backgroundColor: '#2a1035'},
  {id: 'maroon', name: 'Maroon', backgroundColor: '#3a0f14'},
  {id: 'brown', name: 'Brown', backgroundColor: '#2e1e0f'},
  {id: 'slate', name: 'Slate', backgroundColor: '#1f2530'},
  {id: 'solarized-dark', name: 'Solarized Dark', backgroundColor: '#002b36'},
  {id: 'amber-crt', name: 'Amber CRT', backgroundColor: '#0d0900'},
  {id: 'green-phosphor', name: 'Green Phosphor', backgroundColor: '#020a04'},
  {id: 'paper', name: 'Paper', backgroundColor: '#fdf6e3'}
];

// The themes in the menus: the built-in ones, then those of the config
export function themeList(configThemes?: Record<string, ThemeSpec> | null) {
  const own = Object.entries(configThemes || {}).map(([id, spec]) => ({
    id,
    name: spec?.name || id,
    backgroundColor: spec?.backgroundColor
  }));
  return [...builtinThemes.filter(({id}) => !configThemes?.[id]), ...own];
}

// The background a theme gives, if it sets one
export function themeBackground(
  ref: ThemeRef | null | undefined,
  configThemes?: Record<string, ThemeSpec> | null
): string | undefined {
  if (!ref) {
    return undefined;
  }
  const named = (id?: string) =>
    id
      ? (configThemes?.[id]?.backgroundColor ?? builtinThemes.find((theme) => theme.id === id)?.backgroundColor)
      : undefined;
  return typeof ref === 'string' ? named(ref) : (ref.backgroundColor ?? named(ref.base));
}

// The id of the named theme a ref is or starts from
export const themeIdOf = (ref: ThemeRef | null | undefined) => (typeof ref === 'string' ? ref : ref?.base);

// What a level is set to after a change. current is what it is set to now,
// inherited what it gets from the levels above. undefined: it inherits.
export function applyThemeChange(
  current: ThemeRef | undefined,
  inherited: ThemeRef | null | undefined,
  change: ThemeChange
): ThemeRef | undefined {
  if ('theme' in change) {
    return change.theme ?? undefined;
  }
  // A color on top of the theme this level shows now
  const shown = current ?? inherited ?? undefined;
  const own: Exclude<ThemeRef, string> = typeof shown === 'string' ? {base: shown} : {...shown};
  const [key, value] = Object.entries(change)[0] as ['backgroundColor' | 'textScheme', string | null];
  if (value) {
    own[key] = value;
  } else {
    delete own[key];
  }
  const keys = Object.keys(own);
  if (keys.length === 1 && own.base) {
    return own.base;
  }
  return own;
}

// The theme assignments of one window. Tabs are kept by the sessions of their
// panes, so that the main process needs no idea of tabs: every pane of a tab
// has the tab's entry.
export class WindowThemes {
  window: ThemeRef | undefined;
  tabs = new Map<string, ThemeRef>();
  panes = new Map<string, ThemeRef>();

  // What the level of the given sessions is set to
  get(level: Exclude<ThemeLevel, 'global'>, uids: string[]): ThemeRef | undefined {
    if (level === 'window') {
      return this.window;
    }
    const map = level === 'tab' ? this.tabs : this.panes;
    return uids.map((uid) => map.get(uid)).find(Boolean);
  }

  // What the level gets from above it, given the all-windows theme
  inherited(level: Exclude<ThemeLevel, 'global'>, uids: string[], global: ThemeRef | undefined) {
    if (level === 'window') {
      return global;
    }
    const tab = this.get('tab', uids);
    return (level === 'pane' ? tab : undefined) ?? this.window ?? global;
  }

  set(level: Exclude<ThemeLevel, 'global'>, uids: string[], ref: ThemeRef | undefined) {
    if (level === 'window') {
      this.window = ref;
      return;
    }
    const map = level === 'tab' ? this.tabs : this.panes;
    uids.forEach((uid) => {
      if (ref) {
        map.set(uid, ref);
      } else {
        map.delete(uid);
      }
    });
  }

  // A new pane is part of the tab it splits, but has no theme of its own
  split(uid: string, fromUid: string) {
    const tab = this.tabs.get(fromUid);
    if (tab) {
      this.tabs.set(uid, tab);
    }
  }

  remove(uid: string) {
    this.tabs.delete(uid);
    this.panes.delete(uid);
  }

  toJSON(global: ThemeRef | undefined) {
    return {
      global: global ?? null,
      window: this.window ?? null,
      tabs: Object.fromEntries(this.tabs),
      panes: Object.fromEntries(this.panes)
    };
  }
}
