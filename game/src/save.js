// save.js — autosave to localStorage, guarded: the game plays fine with
// storage off (private windows, the hosted site), it simply does not persist.

const KEY = 'gull-rock-save-v1';

export function saveGame(world) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(world.serialize()));
    return true;
  } catch {
    return false;
  }
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function hasSave() {
  return loadSave() !== null;
}

export function clearSave() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Storage can be off: nothing to clear.
  }
}
