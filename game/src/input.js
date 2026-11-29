// Pointer and keyboard input for the sandbox: the pointer's position in world
// coordinates, whether it is down, and one-shot key presses the loop takes once.
// The canvas is scaled to the window, so every pointer event is mapped back through
// the canvas bounding box into the world's own pixels.
export function createInput(canvas, world) {
  const pointer = { x: 0, y: 0, down: false, justDown: false, justUp: false };
  const keys = new Set();
  let pressed = new Set();

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = world.width / rect.width;
    const scaleY = world.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const at = toWorld(event);
    pointer.x = at.x;
    pointer.y = at.y;
    pointer.down = true;
    pointer.justDown = true;
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    const at = toWorld(event);
    pointer.x = at.x;
    pointer.y = at.y;
  });
  canvas.addEventListener('pointerup', (event) => {
    const at = toWorld(event);
    pointer.x = at.x;
    pointer.y = at.y;
    pointer.down = false;
    pointer.justUp = true;
  });
  canvas.addEventListener('pointercancel', () => {
    pointer.down = false;
    pointer.justUp = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    pointer.down = false;
  });

  return {
    pointer,
    held(code) {
      return keys.has(code);
    },
    /** The keys pressed since the last call, taken once. */
    takePressed() {
      const taken = pressed;
      pressed = new Set();
      return taken;
    },
    /** The pointer edges since the last call, taken once. */
    takePointerEdges() {
      const edges = { justDown: pointer.justDown, justUp: pointer.justUp };
      pointer.justDown = false;
      pointer.justUp = false;
      return edges;
    },
  };
}
