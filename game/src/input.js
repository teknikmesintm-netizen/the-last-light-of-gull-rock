// input.js — mouse, touch and keyboard: hover a hotspot and the cursor
// answers with its verb; click and Mara walks there and uses it; pick an
// inventory item first and the click uses the item instead.

import { VIEW_W, VIEW_H, ITEMS } from './config.js';

const CURSORS = {
  Look: 'zoom-in',
  Take: 'grab',
  Talk: 'pointer',
  Open: 'pointer',
  Pet: 'pointer',
  Search: 'pointer',
  Use: 'pointer',
  Go: 'pointer',
};

/** Attach pointer + keyboard handling to the canvas. Returns helpers the HUD uses. */
export function attachInput(canvas, world, ui) {
  let hovered = null;
  let mouse = { x: 0, y: 0 };

  function toScene(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function hotspotAt(p) {
    if (world.state.screen !== 'play') return null;
    const list = world.hotspots().filter((h) => !h.when || h.when());
    for (let i = list.length - 1; i >= 0; i--) {
      const h = list[i];
      const dx = (p.x - h.x) / h.rx;
      const dy = (p.y - h.y) / h.ry;
      if (dx * dx + dy * dy <= 1) return h;
    }
    return null;
  }

  function refreshCursor() {
    const selected = world.inventory.getSelected();
    if (world.state.screen !== 'play') {
      canvas.style.cursor = 'pointer';
      ui.setCursorLabel('');
      return;
    }
    if (hovered) {
      canvas.style.cursor = selected ? 'crosshair' : (CURSORS[hovered.verb] || 'pointer');
      ui.setCursorLabel(selected ? `Use ${selectedName()} on ${hovered.label}` : `${hovered.verb}: ${hovered.label}`);
    } else if (selected) {
      canvas.style.cursor = 'crosshair';
      ui.setCursorLabel(`Using ${selectedName()} \u2014 click something, or click the item again to put it away`);
    } else {
      canvas.style.cursor = 'default';
      ui.setCursorLabel('');
    }
  }

  function selectedName() {
    const id = world.inventory.getSelected();
    if (!id) return '';
    return ITEMS[id].name;
  }

  canvas.addEventListener('pointermove', (event) => {
    mouse = toScene(event);
    hovered = hotspotAt(mouse);
    refreshCursor();
  });

  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    refreshCursor();
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (world.state.screen === 'title') { ui.onBegin(); return; }
    if (world.state.screen === 'win') return;
    if (world.dialogue.isBusy()) { world.dialogue.advance(); ui.refreshDialogue(); return; }
    const p = toScene(event);
    const hs = hotspotAt(p);
    const selected = world.inventory.getSelected();
    if (hs && selected) {
      // Walk Mara over, then use the item — never act from across the scene.
      world.walkToAndUse(selected, hs);
      return;
    }
    if (hs) {
      hs.onUse();
      ui.refreshDialogue();
      return;
    }
    // Clicked empty ground: walk there.
    world.state.maraTargetX = Math.max(40, Math.min(VIEW_W - 40, p.x));
    world.state.pendingAction = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (world.inventory.getSelected()) { world.inventory.select(null); ui.refreshInventory(); refreshCursor(); }
      else if (world.dialogue.isBusy()) { world.dialogue.advance(); ui.refreshDialogue(); }
    }
    if (event.key === ' ' || event.key === 'Enter') {
      if (world.state.screen === 'title') { ui.onBegin(); event.preventDefault(); }
      else if (world.dialogue.isBusy()) { world.dialogue.advance(); ui.refreshDialogue(); event.preventDefault(); }
    }
    if (event.key === 'm' || event.key === 'M') ui.onToggleMute();
  });

  return {
    getHovered() { return hovered; },
    refreshCursor,
  };
}
