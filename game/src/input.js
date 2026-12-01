// Keyboard and mouse state for the game. The rest of the code reads the
// plain `input` object; this file is the only place that touches events.

export const input = {
  keys: new Set(),
  mouseX: 480,
  mouseY: 360,
  mouseDown: false,
  pressed: new Set(),   // keys that went down since the last frame
};

export function bindInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (!input.keys.has(event.code)) input.pressed.add(event.code);
    input.keys.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });

  const track = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  };
  canvas.addEventListener('mousemove', track);
  canvas.addEventListener('mousedown', (event) => { track(event); input.mouseDown = true; });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
}

export function moveAxis() {
  const k = input.keys;
  const x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0)
          - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
  const y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0)
          - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
  return { x, y };
}

export function wantsFire() {
  return input.mouseDown || input.keys.has('Space');
}

export function wantsDash() {
  return input.pressed.has('ShiftLeft') || input.pressed.has('ShiftRight');
}

export function endFrameInput() {
  input.pressed.clear();
}
