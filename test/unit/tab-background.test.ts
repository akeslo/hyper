import test from 'ava';

import {getTabColor, readableTextColor, tabSessionUids, withOpacityOf} from '../../lib/utils/tab-background.js';
import type {ITermGroups} from '../../typings/hyper';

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

test('a tab lists the sessions of all its panes', (t) => {
  t.deepEqual(tabSessionUids(termGroups, 'a'), ['s1', 's2']);
  t.deepEqual(tabSessionUids(termGroups, 'b'), ['s3']);
  t.deepEqual(tabSessionUids(termGroups, 'missing'), []);
});

test('a tab has the color of a pane that has one', (t) => {
  t.is(getTabColor(termGroups, 'a', {s2: '#0b1d3a'}), '#0b1d3a');
  t.is(getTabColor(termGroups, 'b', {s2: '#0b1d3a'}), undefined);
});

test('a tab color keeps the window opacity', (t) => {
  t.is(withOpacityOf('#000', '#0b1d3a'), '#0b1d3a');
  t.is(withOpacityOf('rgba(0, 0, 0, 0.5)', '#ff0000'), 'rgba(255, 0, 0, 0.5)');
});

test('sidebar text stays readable', (t) => {
  t.is(readableTextColor('#0b1d3a'), '#ffffff');
  t.is(readableTextColor('#f5f0c8'), '#1a1a1a');
});
