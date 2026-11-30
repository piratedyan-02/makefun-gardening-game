// Keyboard + mouse input. One object, read by the update step.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    startPressed: false, // Space / Enter / click: start or restart, consumed by the update step
    pausePressed: false,
    act: false, // Space held or mouse button held: act on the plot under the gardener
    spaceHeld: false,
    mouseDown: false,
    seed: -1, // Digit1/2/3: select a seed, consumed by the update step
    mouseX: 0,
    mouseY: 0,
    mouseSeen: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };
  const SEEDMAP = { Digit1: 0, Digit2: 1, Digit3: 2 };

  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code] !== undefined) {
      input[KEYMAP[e.code]] = true;
      e.preventDefault();
    }
    if (SEEDMAP[e.code] !== undefined) input.seed = SEEDMAP[e.code];
    if (e.code === 'Space' || e.code === 'Enter') {
      input.startPressed = true;
      input.spaceHeld = true;
      input.act = true;
      e.preventDefault();
    }
    if (e.code === 'KeyP') input.pausePressed = true;
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
    if (e.code === 'Space' || e.code === 'Enter') {
      input.spaceHeld = false;
      input.act = input.mouseDown === true;
    }
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    input.mouseDown = true;
    input.act = true;
    input.startPressed = true;
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.mouseSeen = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button !== 0) return;
    input.mouseDown = false;
    input.act = input.spaceHeld === true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
