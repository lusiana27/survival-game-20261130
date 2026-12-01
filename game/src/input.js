// CINDERLIGHT — input: keyboard + mouse state, one job only.
// The game polls this; it never touches the canvas or the world.
export const keys = Object.create(null);
export const mouse = { x: 0, y: 0, down: false, clicked: false, clickedX: 0, clickedY: 0 };

export function attachInput(canvas) {
  window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    const r = canvas.getBoundingClientRect();
    mouse.clicked = true;
    mouse.clickedX = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.clickedY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
}

export function consumeClick() {
  const c = mouse.clicked;
  mouse.clicked = false;
  return c ? { x: mouse.clickedX, y: mouse.clickedY } : null;
}

export function moveVector() {
  let x = 0;
  let y = 0;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;
  if (keys['w'] || keys['arrowup']) y -= 1;
  if (keys['s'] || keys['arrowdown']) y += 1;
  const len = Math.hypot(x, y);
  if (len > 0) {
    x /= len;
    y /= len;
  }
  return { x, y };
}

export function pressed(key) {
  return !!keys[key.toLowerCase()];
}
