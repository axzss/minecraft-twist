// Keyboard and mouse: held keys walk and jump, the pointer aims at a cell, the left button mines
// while held and the right button sets while held, 1 to 3 choose a block. One-shot presses (start,
// pause, restart) are queued as bit flags and taken once, so a single tap is never missed or doubled.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  let actions = 0;
  let slot = -1;

  const isConfirm = (code) => code === 'Space' || code === 'Enter';

  window.addEventListener('keydown', (event) => {
    if (isConfirm(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) actions |= ACTION_PAUSE;
    if (/^Digit[1-3]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.dig = false;
    mouse.place = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /** Point the aim at the same place in the 1280x720 view whatever size the canvas is drawn. */
  function aimAt(event) {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  }
  canvas.addEventListener('pointermove', aimAt);
  canvas.addEventListener('pointerdown', (event) => {
    aimAt(event);
    if (event.button === 0) mouse.dig = true;
    if (event.button === 2) mouse.place = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.dig = false;
    if (event.button === 2) mouse.place = false;
  });

  return {
    mouse,
    /** -1, 0 or 1: left/right held. */
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    /** The hotbar key pressed since the last call, or -1. */
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Drop a held button, so the click that started a run does not also mine. */
    clearHeld() {
      mouse.dig = false;
      mouse.place = false;
    },
  };
}
