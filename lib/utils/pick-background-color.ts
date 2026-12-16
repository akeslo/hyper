import rpc from '../rpc';

// Called by the main process, with a user gesture (see app/commands.ts)
export default function pickBackgroundColor(current: string) {
  document.getElementById('background-color-picker')?.remove();

  const input = document.createElement('input');
  input.id = 'background-color-picker';
  input.type = 'color';
  // The input only understands #rrggbb
  const context = document.createElement('canvas').getContext('2d')!;
  context.fillStyle = current;
  input.value = /^#/.test(context.fillStyle) ? context.fillStyle : '#000000';
  // The picker opens next to it
  input.style.cssText = 'position: fixed; top: 34px; left: 50%; width: 1px; height: 1px; opacity: 0; border: 0;';

  input.addEventListener('input', () => {
    rpc.emit('set background color', input.value);
  });
  input.addEventListener('change', () => {
    input.remove();
    window.focusActiveTerm();
  });

  document.body.appendChild(input);
  input.showPicker();
}
