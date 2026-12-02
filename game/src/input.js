// Keyboard and mouse, translated into game actions. The handler knows the
// layout (toolbelt, seed rows, buttons, beds) and reports what the player did;
// the game loop decides what it means on each screen.
import { CROP_ORDER, TOOLS } from './config.js';
import {
  AGAIN_RECT, NEXT_DAY_RECT, SELL_RECT, START_RECT, inside, plotAtPoint,
  seedRowRect, toolRect,
} from './layout.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_NEXT_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_SELL = 8;
export const ACTION_CYCLE_SEED = 16;
export const ACTION_RESTART = 32;

export function createInput(canvas, hooks) {
  let actions = ACTION_NONE;
  let mouse = { x: 0, y: 0, inside: false };
  let toolIndex = 2; // the watering can, in hand from the start
  let seedIndex = 0;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    mouse = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    const plot = plotAtPoint(p.x, p.y);
    if (plot >= 0) {
      hooks.onPlot(plot);
      return;
    }
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inside(toolRect(i), p.x, p.y)) {
        toolIndex = i;
        hooks.onTool(TOOLS[i].id);
        return;
      }
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (inside(seedRowRect(i), p.x, p.y)) {
        seedIndex = i;
        hooks.onSeed(CROP_ORDER[i]);
        return;
      }
    }
    if (inside(SELL_RECT, p.x, p.y)) {
      actions |= ACTION_SELL;
      return;
    }
    if (inside(START_RECT, p.x, p.y) || inside(AGAIN_RECT, p.x, p.y)) {
      actions |= ACTION_CONFIRM;
      return;
    }
    if (inside(NEXT_DAY_RECT, p.x, p.y)) {
      actions |= ACTION_NEXT_DAY;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const toolAt = TOOLS.findIndex((t) => t.key === key);
    if (toolAt >= 0) {
      toolIndex = toolAt;
      hooks.onTool(TOOLS[toolAt].id);
      return;
    }
    if (key === ' ' || key === 'n') {
      actions |= ACTION_NEXT_DAY;
      event.preventDefault();
    } else if (key === 'enter') {
      actions |= ACTION_CONFIRM;
    } else if (key === 'p' || key === 'escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 's') {
      actions |= ACTION_SELL;
    } else if (key === 'q' || key === 'tab') {
      seedIndex = (seedIndex + 1) % CROP_ORDER.length;
      actions |= ACTION_CYCLE_SEED;
      event.preventDefault();
    } else if (key === 'r') {
      actions |= ACTION_RESTART;
    }
  });

  return {
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    get mouse() {
      return mouse;
    },
    get tool() {
      return TOOLS[toolIndex].id;
    },
    get seed() {
      return CROP_ORDER[seedIndex];
    },
    setTool(id) {
      const i = TOOLS.findIndex((t) => t.id === id);
      if (i >= 0) toolIndex = i;
    },
    setSeed(cropId) {
      const i = CROP_ORDER.indexOf(cropId);
      if (i >= 0) seedIndex = i;
    },
  };
}
