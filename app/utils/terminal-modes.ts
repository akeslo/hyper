// Remembers the terminal state a program sets once and does not send again:
// DEC private modes (alternate screen, mouse reporting, bracketed paste...),
// keypad mode and the title. A session that outlives its renderer needs it
// again, because the new terminal starts from defaults and a redraw does not
// bring it back.

// Modes that are only a moment's state (2026, synchronized output) or that
// carry a side effect (3, 1048) are left out on purpose.
const TRACKED = new Set([
  '1',
  '6',
  '7',
  '9',
  '25',
  '45',
  '47',
  '66',
  '1000',
  '1002',
  '1003',
  '1004',
  '1005',
  '1006',
  '1015',
  '1016',
  '1047',
  '1049',
  '2004'
]);
const SOFT_RESET = ['1', '6', '7', '25', '66'];

// A title longer than this is dropped instead of being buffered.
const MAX_PARTIAL = 2048;

/* eslint-disable no-control-regex */
const SEQUENCE = /\x1b(?:\[\?([\d;]+)([hl])|(\[!p)|(c)|([=>])|\][02];([^\x07\x1b]*)(?:\x07|\x1b\\))/g;
// The start of one of the sequences above, cut off by the end of a chunk
const PARTIAL = /\x1b(?:\[(?:!|\?[\d;]*)?|\](?:[02](?:;[^\x07\x1b]*\x1b?)?)?)?$/;
/* eslint-enable no-control-regex */

export default class TerminalModes {
  private modes = new Map<string, boolean>();
  private keypad = false;
  private title = '';
  private partial = '';

  write(chunk: string) {
    const data = this.partial + chunk;
    for (const [, modes, set, softReset, reset, keypad, title] of data.matchAll(SEQUENCE)) {
      if (modes !== undefined) {
        for (const mode of modes.split(';')) {
          if (TRACKED.has(mode)) {
            this.modes.delete(mode);
            this.modes.set(mode, set === 'h');
          }
        }
      } else if (softReset) {
        SOFT_RESET.forEach((mode) => this.modes.delete(mode));
        this.keypad = false;
      } else if (reset) {
        this.modes.clear();
        this.keypad = false;
      } else if (keypad) {
        this.keypad = keypad === '=';
      } else {
        this.title = title;
      }
    }
    const partial = PARTIAL.exec(data)?.[0] ?? '';
    this.partial = partial.length > MAX_PARTIAL ? '' : partial;
  }

  // The sequences that bring a fresh terminal to the remembered state
  restore(): string {
    const modes = Array.from(this.modes, ([mode, set]) => `\x1b[?${mode}${set ? 'h' : 'l'}`).join('');
    return `${modes}${this.keypad ? '\x1b=' : ''}${this.title ? `\x1b]0;${this.title}\x07` : ''}`;
  }
}
