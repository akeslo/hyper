import Color from 'color';

import type {ITermGroups} from '../../typings/hyper';

// The sessions of a tab: its own and those of all its panes
export function tabSessionUids(termGroups: ITermGroups, rootUid: string): string[] {
  const group = termGroups[rootUid];
  if (!group) {
    return [];
  }
  if (group.sessionUid) {
    return [group.sessionUid];
  }
  return group.children.flatMap((child) => tabSessionUids(termGroups, child));
}

// A tab has the color of its first pane that has one
export function getTabColor(
  termGroups: ITermGroups,
  rootUid: string,
  tabColors: Record<string, string>
): string | undefined {
  const uid = tabSessionUids(termGroups, rootUid).find((sessionUid) => tabColors[sessionUid]);
  return uid ? tabColors[uid] : undefined;
}

// A tab color replaces the window one, but keeps its opacity
export function withOpacityOf(windowColor: string, tabColor: string) {
  const alpha = Color(windowColor).alpha();
  return alpha < 1 ? Color(tabColor).alpha(alpha).string() : tabColor;
}

// Text that stays readable on the given background
export function readableTextColor(background: string) {
  return Color(background).isLight() ? '#1a1a1a' : '#ffffff';
}
