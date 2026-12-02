// One source of truth for where the clickable things sit, shared by the
// renderer (which draws them) and the input handler (which hit-tests them),
// so a click never lands somewhere the picture did not promise.
import { GARDEN } from './config.js';

export const SIDEBAR = { x: 8, width: 224 };

export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap),
    w: GARDEN.plot,
    h: GARDEN.plot,
  };
}

export function plotAtPoint(x, y) {
  for (let index = 0; index < GARDEN.cols * GARDEN.rows; index += 1) {
    const r = plotRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

export function toolRect(i) {
  return { x: 12, y: 100 + i * 46, w: 216, h: 40 };
}

export function seedRowRect(i) {
  return { x: 12, y: 352 + i * 44, w: 216, h: 38 };
}

export const SELL_RECT = { x: 12, y: 600, w: 216, h: 40 };
export const NEXT_DAY_RECT = { x: 1020, y: 668, w: 216, h: 38 };
export const START_RECT = { x: 490, y: 470, w: 300, h: 56 };
export const AGAIN_RECT = { x: 490, y: 500, w: 300, h: 56 };

export function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}
