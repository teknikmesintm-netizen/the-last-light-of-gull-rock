// inventory.js — Mara's satchel: what she carries, what is selected, and
// the one combination the game allows (oil + wick = oiled wick). The DOM
// inventory strip in main.js reads this module's state and repaints itself.

import { ITEMS } from './config.js';

const MAX_SLOTS = 8;

// Oil soaked into a wick makes it ready to burn. Any other pair is refused
// with a shake and a line, so the player learns combining is deliberate.
const COMBINATIONS = {
  'oil+wick': 'oiledWick',
  'wick+oil': 'oiledWick',
};

export function createInventory() {
  const items = []; // item ids, in pickup order
  let selected = null; // the id of the selected item, or null

  function has(id) { return items.includes(id); }

  function add(id) {
    if (!ITEMS[id] || has(id) || items.length >= MAX_SLOTS) return false;
    items.push(id);
    return true;
  }

  function remove(id) {
    const i = items.indexOf(id);
    if (i === -1) return false;
    items.splice(i, 1);
    if (selected === id) selected = null;
    return true;
  }

  function list() { return items.slice(); }

  function select(id) {
    if (id !== null && !has(id)) return false;
    selected = id;
    return true;
  }

  function getSelected() { return selected; }

  function clear() {
    items.length = 0;
    selected = null;
  }

  // Try to combine the selected item with `otherId` (an item in the strip).
  // Returns the new item id on success, null when the pair does nothing.
  function combine(otherId) {
    if (!selected || selected === otherId) return null;
    const made = COMBINATIONS[`${selected}+${otherId}`];
    if (!made) return null;
    remove(selected);
    remove(otherId);
    add(made);
    selected = made;
    return made;
  }

  function serialize() { return { items: list(), selected }; }

  function restore(data) {
    clear();
    if (data && Array.isArray(data.items)) {
      for (const id of data.items) add(id);
    }
    if (data && data.selected) select(data.selected);
  }

  return { has, add, remove, list, select, getSelected, clear, combine, serialize, restore };
}
