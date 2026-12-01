// Keyboard and mouse, read once a frame. The skiff answers in the same frame:
// arrows or A/D steer, Space or a click fires a harpoon, 1/2/3 buy the tools,
// P pauses, R restarts from game over, Enter or Space starts from the title.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_NET = 8;
export const ACTION_FLARE = 16;
export const ACTION_PATCH = 32;
export const ACTION_FIRE = 64;

/** Input over `canvas`: direction() is -1, 0 or 1; takeActions() drains one frame's presses. */
export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = null;
  let mouseDown = false;

  function keyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') actions |= ACTION_PAUSE;
    if (event.key === 'r' || event.key === 'R') actions |= ACTION_RESTART;
    if (event.key === '1') actions |= ACTION_NET;
    if (event.key === '2') actions |= ACTION_FLARE;
    if (event.key === '3') actions |= ACTION_PATCH;
  }
  function keyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
  }
  function pointerDown(event) {
    pointerMove(event);
    mouseDown = true;
    actions |= ACTION_FIRE | ACTION_CONFIRM;
  }
  function pointerUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /** -1 left, 1 right, 0 still; the mouse steers toward the pointer when it moved. */
  function direction() {
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }
  /** The pointer's x in field coordinates, or null when the mouse never moved. */
  function pointerX() {
    return mouseX;
  }
  /** Whether the mouse button is held: hold to keep firing. */
  function firing() {
    return mouseDown || keys.has(' ');
  }
  /** One frame's edge-triggered actions, then cleared. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }
  return { direction, pointerX, firing, takeActions };
}
