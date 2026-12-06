// main.js — boot and the one loop: the world advances in fixed steps, the
// renderer paints what is there, and the DOM HUD (objective, dialogue bar,
// inventory strip) speaks for it. Keyboard and mouse both play.

import { VIEW_W, VIEW_H, ITEMS } from './config.js';
import { createSoundBoard } from './audio.js';
import { createWorld } from './world.js';
import { paintScene } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { saveGame, loadSave, hasSave, clearSave } from './save.js';

// Small inline SVG icons for the inventory strip — drawn, not fetched.
const ICONS = {
  oil: '<svg viewBox="0 0 40 40"><rect x="10" y="14" width="18" height="20" rx="3" fill="#8a8f96"/><rect x="18" y="6" width="8" height="8" fill="#6a6f76"/><rect x="10" y="14" width="18" height="5" fill="#c9a13a"/></svg>',
  bread: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="22" rx="15" ry="8" fill="#c98f4a"/><ellipse cx="20" cy="19" rx="13" ry="6" fill="#a86f32"/></svg>',
  key: '<svg viewBox="0 0 40 40"><circle cx="14" cy="20" r="7" fill="none" stroke="#c9a13a" stroke-width="4"/><path d="M20 20h14M30 20v6M25 20v4" stroke="#c9a13a" stroke-width="4" fill="none"/></svg>',
  wick: '<svg viewBox="0 0 40 40"><path d="M12 28c0-8 4-14 12-16" stroke="#e8e2d4" stroke-width="4" fill="none"/><circle cx="26" cy="12" r="4" fill="#e8e2d4"/></svg>',
  matches: '<svg viewBox="0 0 40 40"><rect x="10" y="12" width="20" height="18" rx="2" fill="#a02822"/><rect x="10" y="12" width="20" height="5" fill="#e8e2d4"/><path d="M16 30v-8M22 30v-8" stroke="#e8c39a" stroke-width="3"/></svg>',
  crank: '<svg viewBox="0 0 40 40"><circle cx="16" cy="20" r="7" fill="none" stroke="#c9a13a" stroke-width="4"/><path d="M22 20h10M32 20v-8" stroke="#c9a13a" stroke-width="4" fill="none"/></svg>',
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const dialogueBar = document.getElementById('dialogue');
const dialogueSpeaker = document.getElementById('dialogue-speaker');
const dialogueText = document.getElementById('dialogue-text');
const objectiveEl = document.getElementById('objective');
const inventoryEl = document.getElementById('inventory');
const cursorLabel = document.getElementById('cursor-label');
const titleOverlay = document.getElementById('title-overlay');
const winOverlay = document.getElementById('win-overlay');
const winStats = document.getElementById('win-stats');
const soundButton = document.getElementById('sound-button');
const restartButton = document.getElementById('restart-button');
const beginButton = document.getElementById('begin-button');
const continueButton = document.getElementById('continue-button');
const againButton = document.getElementById('again-button');

const sound = createSoundBoard();
const world = createWorld(sound);
const scene = { world };

// Every world change refreshes the HUD and autosaves, so the HUD never lags
// an action that finished after a walk.
world.setOnChange(() => {
  refreshInventory();
  refreshDialogue();
  refreshObjective();
  if (world.state.screen === 'play') saveGame(world);
});

// ---- HUD ---------------------------------------------------------------

function refreshObjective() {
  objectiveEl.textContent = world.objective();
}

function refreshDialogue() {
  const line = world.dialogue.getCurrent();
  if (!line) {
    dialogueBar.classList.add('hidden');
    return;
  }
  dialogueBar.classList.remove('hidden');
  dialogueSpeaker.textContent = line.speaker;
  dialogueText.textContent = line.text;
  status.textContent = `${line.speaker}: ${line.text}`;
}

function refreshInventory() {
  inventoryEl.innerHTML = '';
  const items = world.inventory.list();
  for (let i = 0; i < 8; i++) {
    const slot = document.createElement('button');
    slot.className = 'slot';
    slot.type = 'button';
    const id = items[i];
    if (id) {
      slot.innerHTML = ICONS[ITEMS[id].icon] || '';
      slot.title = ITEMS[id].name;
      slot.setAttribute('aria-label', ITEMS[id].name);
      if (world.inventory.getSelected() === id) slot.classList.add('selected');
      slot.addEventListener('click', () => {
        sound.resume();
        sound.click();
        const selected = world.inventory.getSelected();
        if (selected && selected !== id) {
          const made = world.inventory.combine(id);
          if (made) {
            world.dialogue.say('Mara', `The oil soaks into the wick. ${ITEMS[made].blurb}`);
            sound.pickup();
          } else {
            world.dialogue.say('Mara', 'Those two do not belong together.');
            sound.denied();
          }
          refreshInventory();
          refreshDialogue();
          return;
        }
        world.inventory.select(selected === id ? null : id);
        refreshInventory();
      });
    } else {
      slot.disabled = true;
      slot.setAttribute('aria-label', 'Empty slot');
    }
    inventoryEl.appendChild(slot);
  }
}

function setCursorLabel(text) {
  cursorLabel.textContent = text;
  cursorLabel.classList.toggle('hidden', !text);
}

function showTitle() {
  titleOverlay.classList.remove('hidden');
  continueButton.classList.toggle('hidden', !hasSave());
}

function showWin() {
  const minutes = Math.floor(world.state.elapsedSec / 60);
  const seconds = Math.floor(world.state.elapsedSec % 60);
  const beats = world.flags.beatsDone.length;
  winStats.textContent = `Finished in ${minutes}m ${seconds}s \u00b7 ${beats} of 5 story beats \u00b7 the fleet is home.`;
  winOverlay.classList.remove('hidden');
}

const ui = {
  refreshDialogue() { refreshDialogue(); refreshObjective(); },
  refreshInventory() { refreshInventory(); },
  setCursorLabel,
  onBegin() {
    sound.resume();
    sound.startWind();
    titleOverlay.classList.add('hidden');
    world.startGame();
    refreshObjective();
    refreshDialogue();
    refreshInventory();
  },
  onToggleMute() {
    sound.resume();
    sound.setMuted(!sound.isMuted());
    soundButton.textContent = sound.isMuted() ? 'Sound: off' : 'Sound: on';
  },
};

const input = attachInput(canvas, world, ui);

// ---- buttons -----------------------------------------------------------

beginButton.addEventListener('click', () => ui.onBegin());
continueButton.addEventListener('click', () => {
  sound.resume();
  sound.startWind();
  const data = loadSave();
  titleOverlay.classList.add('hidden');
  if (data && world.restore(data)) {
    world.dialogue.say('Mara', 'Where was I? The lamp, the lens \u2014 right. Back to it.');
  } else {
    world.startGame();
  }
  refreshObjective();
  refreshDialogue();
  refreshInventory();
});
againButton.addEventListener('click', () => {
  clearSave();
  winOverlay.classList.add('hidden');
  world.restart();
  refreshObjective();
  refreshDialogue();
  refreshInventory();
});
restartButton.addEventListener('click', () => {
  if (world.state.screen !== 'play') return;
  clearSave();
  world.restart();
  refreshObjective();
  refreshDialogue();
  refreshInventory();
});
soundButton.addEventListener('click', () => ui.onToggleMute());
dialogueBar.addEventListener('click', () => {
  world.dialogue.advance();
  refreshDialogue();
});

// Cursor label follows the pointer over the canvas.
canvas.parentElement.addEventListener('pointermove', (event) => {
  const rect = canvas.parentElement.getBoundingClientRect();
  cursorLabel.style.left = `${event.clientX - rect.left + 14}px`;
  cursorLabel.style.top = `${event.clientY - rect.top + 10}px`;
});

// ---- the loop ----------------------------------------------------------

let last = performance.now();
let shotPainted = 0;
let savedAt = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (shot) {
    // Screenshot mode: paint twice with a frozen clock, then signal ready.
    paintScene(ctx, 1.6, world, null);
    shotPainted += 1;
    if (shotPainted >= 2) {
      window.__shotReady = true;
      return;
    }
    requestAnimationFrame(frame);
    return;
  }
  world.update(dt);
  paintScene(ctx, t, world, input.getHovered());
  if (world.state.screen === 'play' && now - savedAt > 5000) {
    savedAt = now;
    saveGame(world);
  }
  if (world.state.screen === 'win' && winOverlay.classList.contains('hidden')) showWin();
  requestAnimationFrame(frame);
}

refreshObjective();
refreshInventory();
refreshDialogue();

if (shot) {
  // Stage the requested scene, then paint it. No title overlay in shot mode.
  titleOverlay.classList.add('hidden');
  stageShot(shot, scene);
  refreshObjective();
  refreshInventory();
  refreshDialogue();
  requestAnimationFrame(frame);
} else {
  showTitle();
  requestAnimationFrame(frame);
}

// ---- scripted play-through (?autotest=1) ---------------------------------
// Drives the whole game with its own handlers (walk, take, use, combine) so
// a headless browser can prove it is completable. Writes the result into
// #autotest-result and sets window.__testDone. Not part of normal play.

async function autoPlay() {
  const log = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const hs = (id) => world.hotspots().find((h) => h.id === id);
  async function useHotspot(id) {
    const h = hs(id);
    if (!h) { log.push(`MISSING hotspot ${id} in ${world.state.scene}`); return false; }
    h.onUse();
    await sleep(2600); // walk there, then the action runs
    return true;
  }
  async function useItemOn(id, hotspotId) {
    const h = hs(hotspotId);
    if (!h) { log.push(`MISSING hotspot ${hotspotId} in ${world.state.scene}`); return false; }
    world.inventory.select(id);
    world.walkToAndUse(id, h); // walks Mara over, then uses the item
    await sleep(3400);
    return true;
  }
  try {
    ui.onBegin();
    await sleep(300);
    await useHotspot('oilcan');
    log.push(`oil=${world.inventory.has('oil')}`);
    await useItemOn('oil', 'cottageDoor');
    log.push(`cottageOpen=${world.flags.cottageOpen}`);
    await useHotspot('cottageDoor'); // walks in
    await sleep(500);
    log.push(`scene=${world.state.scene}`);
    await useHotspot('table');
    await useHotspot('drawer');
    await useHotspot('shelf');
    await useHotspot('cat');
    log.push(`inv=${world.inventory.list().join(',')}`);
    await useHotspot('exit');
    await sleep(500);
    await useItemOn('bread', 'gull');
    log.push(`gullFed=${world.flags.gullFed}`);
    await useHotspot('nest');
    log.push(`key=${world.inventory.has('key')}`);
    await useItemOn('key', 'lighthouseDoor');
    log.push(`doorUnlocked=${world.flags.doorUnlocked}`);
    await useHotspot('lighthouseDoor');
    await sleep(500);
    log.push(`scene=${world.state.scene}`);
    await useHotspot('cabinet');
    await useItemOn('wick', 'lamp');
    await useItemOn('oil', 'lamp');
    log.push(`wickInLamp=${world.flags.wickInLamp} oilInLamp=${world.flags.oilInLamp}`);
    await useItemOn('matches', 'lamp');
    log.push(`lampLit=${world.flags.lampLit}`);
    await useItemOn('crank', 'lens');
    log.push(`lensFocused=${world.flags.lensFocused}`);
    await sleep(6000); // winGame's two timers
    log.push(`screen=${world.state.screen} won=${world.flags.won}`);
    log.push(world.state.screen === 'win' && world.flags.won ? 'AUTOTEST PASS' : 'AUTOTEST FAIL');
  } catch (err) {
    log.push(`AUTOTEST ERROR ${err.message}`);
  }
  const el = document.createElement('div');
  el.id = 'autotest-result';
  el.textContent = log.join('\n');
  document.body.appendChild(el);
  window.__testDone = true;
}

if (params.get('autotest') === '1') {
  setTimeout(autoPlay, 500);
}

// For play-testing from the console or an automation script.
window.__game = { world, sound, refreshInventory, refreshDialogue };
