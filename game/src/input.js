// Input for 99 Lentera: keyboard, mouse drag and touch.
// One job: turn whatever the player does into a move target and a
// handful of button presses, so the world never touches the DOM.

export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    // Normalised move direction from keys, or null when idle.
    moveX: 0,
    moveY: 0,
    // Pointer target in canvas pixels, or null when not dragging.
    pointerX: null,
    pointerY: null,
    pointerDown: false,
    // Edge-triggered presses, consumed by the game each frame.
    pressedStart: false,
    pressedRestart: false,
    pressedPause: false,
    pressedMute: false,
  };

  function refreshMove() {
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    state.moveX = x;
    state.moveY = y;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (key === 'enter' || key === ' ') state.pressedStart = true;
    if (key === 'r') state.pressedRestart = true;
    if (key === 'p' || key === 'escape') state.pressedPause = true;
    if (key === 'm') state.pressedMute = true;
    keys.add(key);
    refreshMove();
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
    refreshMove();
  }

  function onPointerDown(event) {
    const p = canvasPoint(event);
    state.pointerDown = true;
    state.pointerX = p.x;
    state.pointerY = p.y;
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (!state.pointerDown) return;
    const p = canvasPoint(event);
    state.pointerX = p.x;
    state.pointerY = p.y;
  }

  function onPointerUp() {
    state.pointerDown = false;
    state.pointerX = null;
    state.pointerY = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // The game calls this after reading the presses each frame.
  state.consumePresses = () => {
    const out = {
      start: state.pressedStart,
      restart: state.pressedRestart,
      pause: state.pressedPause,
      mute: state.pressedMute,
    };
    state.pressedStart = false;
    state.pressedRestart = false;
    state.pressedPause = false;
    state.pressedMute = false;
    return out;
  };

  return state;
}
