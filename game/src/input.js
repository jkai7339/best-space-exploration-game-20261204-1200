// Keyboard and mouse state, in logical 1280x720 coordinates. The game reads
// this each fixed step; the renderer converts mouse pixels to world points.
export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  scan: ['KeyE'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  confirm: ['Enter', 'Space'],
};

/** Fresh input state. `held` is a set of logical actions currently down. */
export function createInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0, clicked: false, down: false },
  };
}

function actionFor(code) {
  for (const [action, codes] of Object.entries(KEYS)) {
    if (codes.includes(code)) return action;
  }
  return null;
}

/** Wire the input state to the window. `onConfirm` fires on Enter/Space. */
export function attachInput(input, canvas, toWorld) {
  window.addEventListener('keydown', (event) => {
    const action = actionFor(event.code);
    if (action) {
      if (!input.held.has(action)) input.pressed.add(action);
      input.held.add(action);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const action = actionFor(event.code);
    if (action) input.held.delete(action);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    const world = toWorld(input.mouse.x, input.mouse.y);
    input.mouse.worldX = world.x;
    input.mouse.worldY = world.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouse.down = true;
    if (event.button === 0) input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  window.addEventListener('blur', () => {
    input.held.clear();
    input.mouse.down = false;
  });
}

/** Clear the one-frame edges (pressed keys, clicks) after a step. */
export function clearEdges(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
