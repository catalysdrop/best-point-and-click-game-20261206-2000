// Input: mouse and keyboard, turned into a small set of actions the loop
// reads once a frame. Nothing here knows the puzzle rules.
import { FIELD, HOTSPOTS, ITEMS, PIER } from './config.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1 << 0;
export const ACTION_CYCLE = 1 << 1;
export const ACTION_CYCLE_BACK = 1 << 2;
export const ACTION_PAUSE = 1 << 3;
export const ACTION_RESTART = 1 << 4;
export const ACTION_MUTE = 1 << 5;
export const ACTION_HINT = 1 << 6;
export const ACTION_HOTKEY = 1 << 7;

const INVENTORY_Y = 652;
const INVENTORY_H = 56;

/** Inventory slot rectangles, in logical coordinates, shared with render.js. */
export function inventorySlots() {
  const slotW = 150;
  const gap = 14;
  const total = ITEMS.length * slotW + (ITEMS.length - 1) * gap;
  const startX = (FIELD.width - total) / 2;
  return ITEMS.map((item, index) => ({
    id: item.id,
    x: startX + index * (slotW + gap),
    y: INVENTORY_Y,
    w: slotW,
    h: INVENTORY_H,
  }));
}

export function createInput(canvas, onPointer) {
  let actions = 0;
  let hotkeyIndex = -1;
  let pointer = { x: -1, y: -1, inside: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function hotspotAt(x, y) {
    for (let i = 0; i < HOTSPOTS.length; i += 1) {
      const spot = HOTSPOTS[i];
      if (x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h) return i;
    }
    return -1;
  }

  function slotAt(x, y) {
    const slots = inventorySlots();
    for (let i = 0; i < slots.length; i += 1) {
      const slot = slots[i];
      if (x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h) return slots[i].id;
    }
    return null;
  }

  canvas.addEventListener('mousemove', (event) => {
    pointer = { ...toLogical(event), inside: true };
    onPointer(pointer, hotspotAt(pointer.x, pointer.y));
  });
  canvas.addEventListener('mouseleave', () => {
    pointer = { x: -1, y: -1, inside: false };
    onPointer(pointer, -1);
  });
  canvas.addEventListener('click', (event) => {
    const point = toLogical(event);
    const slot = slotAt(point.x, point.y);
    if (slot !== null) {
      actions |= ACTION_NONE;
      onPointer(point, hotspotAt(point.x, point.y), { clickSlot: slot });
      return;
    }
    const index = hotspotAt(point.x, point.y);
    onPointer(point, index, { clickHotspot: index });
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.key) {
      case 'Enter':
      case ' ':
        actions |= ACTION_CONFIRM;
        event.preventDefault();
        break;
      case 'Tab':
        actions |= event.shiftKey ? ACTION_CYCLE_BACK : ACTION_CYCLE;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        actions |= ACTION_CYCLE;
        event.preventDefault();
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        actions |= ACTION_CYCLE_BACK;
        event.preventDefault();
        break;
      case 'Escape':
      case 'p':
      case 'P':
        actions |= ACTION_PAUSE;
        break;
      case 'r':
      case 'R':
        actions |= ACTION_RESTART;
        break;
      case 'm':
      case 'M':
        actions |= ACTION_MUTE;
        break;
      case 'h':
      case 'H':
        actions |= ACTION_HINT;
        break;
      case '1':
      case '2':
      case '3': {
        hotkeyIndex = Number(event.key) - 1;
        actions |= ACTION_HOTKEY;
        break;
      }
      default:
        break;
    }
  });

  return {
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    takeHotkey() {
      const taken = hotkeyIndex;
      hotkeyIndex = -1;
      return taken;
    },
    pointer() {
      return pointer;
    },
  };
}

// Re-exported for the loop's pause test: the pier is not clickable, but the
// dialogue panel sits over it, so clicks there do nothing.
export { PIER };
