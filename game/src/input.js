// Keyboard + mouse input. Translates raw events into game actions.
export function attachInput(canvas, actions) {
  const held = { space: false, mouse: false };
  const isHolding = () => held.space || held.mouse;

  window.addEventListener('keydown', (e) => {
    if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'Space') {
      e.preventDefault();
      held.space = true;
      actions.press();
    } else if (e.key === 'Enter') actions.confirm();
    else if (e.key === '1' || e.key === '2' || e.key === '3') actions.spot(Number(e.key) - 1);
    else if (e.key === 's' || e.key === 'S') actions.shop();
    else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') actions.pause();
    else if (e.key === 'm' || e.key === 'M') actions.mute();
    else if (e.key === 'ArrowDown') { e.preventDefault(); actions.shopMove(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); actions.shopMove(-1); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      held.space = false;
      actions.release();
    }
  });

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    if (actions.click(p.x, p.y)) return;
    held.mouse = true;
    actions.press();
  });
  window.addEventListener('mouseup', () => {
    if (held.mouse) {
      held.mouse = false;
      actions.release();
    }
  });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const p = toGame(t);
    if (actions.click(p.x, p.y)) return;
    held.mouse = true;
    actions.press();
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (held.mouse) { held.mouse = false; actions.release(); }
  }, { passive: false });

  return { isHolding };
}
