import test from 'ava';

import TerminalModes from '../../app/utils/terminal-modes';

const after = (...chunks: string[]) => {
  const modes = new TerminalModes();
  chunks.forEach((chunk) => modes.write(chunk));
  return modes.restore();
};

test('a plain shell needs nothing restored', (t) => {
  t.is(after('hello \x1b[31mworld\x1b[0m\r\n'), '');
});

test('modes are restored in their latest state', (t) => {
  t.is(after('\x1b[?1049h\x1b[?25l\x1b[?2004h'), '\x1b[?1049h\x1b[?25l\x1b[?2004h');
  t.is(after('\x1b[?25l text \x1b[?25h'), '\x1b[?25h');
  t.is(after('\x1b[?1000;1006h'), '\x1b[?1000h\x1b[?1006h');
});

test('the last alternate screen switch wins', (t) => {
  t.is(after('\x1b[?1049h', '\x1b[?1049l'), '\x1b[?1049l');
});

test('synchronized output and column mode are not restored', (t) => {
  t.is(after('\x1b[?2026h\x1b[?3h'), '');
});

test('sequences split at any point between chunks are still seen', (t) => {
  for (const sequence of ['\x1b[?1049h', '\x1b]0;a title\x07', '\x1b=', '\x1b]2;a title\x1b\\']) {
    const whole = after(sequence);
    t.not(whole, '');
    for (let i = 1; i < sequence.length; i++) {
      t.is(after(`text${sequence.slice(0, i)}`, `${sequence.slice(i)}more`), whole);
    }
  }
});

test('the keypad mode and the latest title are restored', (t) => {
  t.is(after('\x1b=\x1b]0;one\x07\x1b]2;two\x1b\\'), '\x1b=\x1b]0;two\x07');
  t.is(after('\x1b=\x1b>'), '');
});

test('resets', (t) => {
  t.is(after('\x1b[?1000h\x1b[?25l\x1b=\x1b[!p'), '\x1b[?1000h');
  t.is(after('\x1b[?1000h\x1b[?25l\x1b=\x1bc'), '');
});

test('an endless title is not buffered', (t) => {
  t.is(after(`\x1b]0;${'x'.repeat(5000)}`, 'y\x07'), '');
});
