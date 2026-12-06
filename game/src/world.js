// world.js — the game itself: its state, its three scenes, every hotspot and
// what happens when Mara walks to it and uses it. The renderer only paints
// this state; the input module only asks it what lies under the cursor.

import { GROUND_Y, OBJECTIVES, BEATS } from './config.js';
import { createDialogue, tomasGreeting, tomasOnItem, NARRATION } from './dialogue.js';
import { createInventory } from './inventory.js';

export const SCENES = ['shore', 'cottage', 'lamp'];

/** A fresh game state. `save.js` restores one of these from localStorage. */
export function freshFlags() {
  return {
    metTomas: false,
    doorOiled: false,
    cottageOpen: false,
    gullFed: false,
    keyTaken: false,
    doorUnlocked: false,
    wickInLamp: false,
    oilInLamp: false,
    lampLit: false,
    lensFocused: false,
    pettedCat: false,
    won: false,
    beatsDone: [],
  };
}

export function createWorld(sound) {
  const flags = freshFlags();
  const inventory = createInventory();
  const dialogue = createDialogue();
  const state = {
    screen: 'title', // title | play | win
    scene: 'shore',
    maraX: 640,
    maraTargetX: null, // walking toward this x, or null
    maraFacing: 1,
    pendingAction: null, // hotspot action to run once Mara arrives
    objectiveIndex: 0,
    startedAt: 0,
    elapsedSec: 0,
    showLabels: false, // screenshot mode: paint every hotspot label
    beamAngle: 0,
  };

  let onChange = null; // main.js sets this: refresh the HUD + autosave
  function notify() { if (onChange) onChange(); }
  function setOnChange(fn) { onChange = fn; }

  function objective() { return OBJECTIVES[Math.min(state.objectiveIndex, OBJECTIVES.length - 1)]; }

  function setObjective(i) { state.objectiveIndex = Math.max(state.objectiveIndex, i); }

  function beat(name) {
    if (!flags.beatsDone.includes(name)) flags.beatsDone.push(name);
  }

  function walkTo(x, then) {
    state.maraTargetX = x;
    state.pendingAction = then || null;
  }

  function arrive() {
    const action = state.pendingAction;
    state.pendingAction = null;
    if (action) action();
    notify();
  }

  function update(dt) {
    if (state.screen !== 'play') return;
    state.elapsedSec += dt;
    if (state.maraTargetX !== null) {
      const dx = state.maraTargetX - state.maraX;
      const step = 260 * dt;
      if (Math.abs(dx) <= step) {
        state.maraX = state.maraTargetX;
        state.maraTargetX = null;
        arrive();
      } else {
        state.maraX += Math.sign(dx) * step;
        state.maraFacing = Math.sign(dx);
      }
    }
    if (flags.lampLit) state.beamAngle += dt * 0.25;
  }

  // ---- scene changes -------------------------------------------------------

  function goTo(scene) {
    state.scene = scene;
    state.maraX = scene === 'cottage' ? 300 : scene === 'lamp' ? 640 : 640;
    state.maraTargetX = null;
    state.pendingAction = null;
    sound.door();
    notify();
  }

  // ---- hotspot actions -----------------------------------------------------

  function talkToTomas() {
    flags.metTomas = true;
    setObjective(1);
    dialogue.say('Tomas', tomasGreeting(flags).replace(/^Tomas: /, ''));
    sound.click();
  }

  function useItemOnHotspot(itemId, hotspot) {
    const done = hotspot.onItem ? hotspot.onItem(itemId) : false;
    if (!done) {
      dialogue.say('Mara', `That does nothing here.`);
      sound.denied();
    }
    inventory.select(null);
    notify();
    return done;
  }

  // Walk Mara to the hotspot first, then use the item on it — walking and
  // using answer at once, instead of acting from across the scene.
  function walkToAndUse(itemId, hotspot) {
    walkTo(hotspot.x, () => useItemOnHotspot(itemId, hotspot));
  }

  // Every hotspot: where it is (scene space), what the cursor calls it, and
  // what happens. `when` hides a hotspot once its job is done.
  function hotspots() {
    if (state.scene === 'shore') {
      return [
        {
          id: 'tomas', label: 'Talk to Tomas', verb: 'Talk', x: 180, y: 330, rx: 70, ry: 110,
          onUse: () => walkTo(300, talkToTomas),
          onItem: (item) => { dialogue.say('Tomas', tomasOnItem(item, flags).replace(/^Tomas: /, '')); return true; },
        },
        {
          id: 'oilcan', label: 'Take the oil can', verb: 'Take', x: 470, y: 430, rx: 55, ry: 40,
          when: () => !inventory.has('oil') && !flags.oilInLamp,
          onUse: () => walkTo(470, () => {
            if (inventory.add('oil')) {
              dialogue.say('Mara', 'A dented oil can, still half full. Smells of lamp oil.');
              sound.pickup();
            }
          }),
        },
        {
          id: 'cottageDoor', label: 'Cottage door', verb: 'Open', x: 950, y: 300, rx: 80, ry: 130,
          onUse: () => walkTo(880, () => {
            if (flags.cottageOpen) { goTo('cottage'); return; }
            dialogue.say('Mara', 'Swollen shut with the damp. It will not budge \u2014 not without oil on the hinges.');
            sound.denied();
          }),
          onItem: (item) => {
            if (item === 'oil' && !flags.doorOiled) {
              flags.doorOiled = true;
              flags.cottageOpen = true;
              inventory.remove('oil');
              setObjective(2);
              beat(BEATS[0]);
              dialogue.sayMany(NARRATION.doorOiled);
              sound.door();
              return true;
            }
            return false;
          },
        },
        {
          id: 'gull', label: 'Greta the gull', verb: 'Look', x: 1120, y: 180, rx: 70, ry: 55,
          when: () => !flags.gullFed,
          onUse: () => walkTo(1020, () => {
            dialogue.say('Mara', 'Greta the gull, guarding her nest like a dragon guards gold. She looks hungry.');
            sound.gull();
          }),
          onItem: (item) => {
            if (item === 'bread') {
              flags.gullFed = true;
              inventory.remove('bread');
              setObjective(4);
              beat(BEATS[1]);
              dialogue.sayMany(NARRATION.gullFed);
              sound.gull();
              return true;
            }
            if (item === 'oil') {
              dialogue.say('Mara', 'Oil on a gull? She would never forgive me. And it would not help.');
              return true;
            }
            return false;
          },
        },
        {
          id: 'nest', label: 'Search the nest', verb: 'Search', x: 1120, y: 240, rx: 60, ry: 35,
          when: () => flags.gullFed && !flags.keyTaken,
          onUse: () => walkTo(1020, () => {
            flags.keyTaken = true;
            inventory.add('key');
            setObjective(5);
            dialogue.sayMany(NARRATION.keyTaken);
            sound.pickup();
          }),
        },
        {
          id: 'lighthouseDoor', label: 'Lighthouse door', verb: 'Open', x: 640, y: 330, rx: 60, ry: 120,
          onUse: () => walkTo(640, () => {
            if (flags.doorUnlocked) { goTo('lamp'); return; }
            dialogue.say('Mara', 'Locked. The key must be somewhere on this rock \u2014 and the gull watches everything.');
            sound.denied();
          }),
          onItem: (item) => {
            if (item === 'key' && !flags.doorUnlocked) {
              flags.doorUnlocked = true;
              inventory.remove('key');
              setObjective(5);
              dialogue.say('Mara', 'The brass key turns with a deep, happy clunk. The lighthouse is open.');
              sound.door();
              return true;
            }
            return false;
          },
        },
        {
          id: 'boat', label: 'Look at the boats', verb: 'Look', x: 90, y: 430, rx: 90, ry: 40,
          onUse: () => walkTo(200, () => {
            dialogue.say('Mara', 'The fishing boats rock in the dark. Without the light, they cannot find the rock \u2014 or the way home.');
            sound.splash();
          }),
        },
        {
          id: 'sea', label: 'Look at the sea', verb: 'Look', x: 300, y: 400, rx: 150, ry: 28,
          onUse: () => {
            dialogue.say('Mara', 'Black water, black sky. Somewhere out there, the fleet is waiting for a light that is not burning.');
          },
        },
      ];
    }

    if (state.scene === 'cottage') {
      return [
        {
          id: 'table', label: 'Take the bread', verb: 'Take', x: 420, y: 330, rx: 90, ry: 50,
          when: () => !inventory.has('bread') && !flags.gullFed,
          onUse: () => walkTo(420, () => {
            if (inventory.add('bread')) {
              dialogue.say('Mara', 'A crusty roll from the cottage table. Still warm.');
              sound.pickup();
            }
          }),
        },
        {
          id: 'drawer', label: 'Open the drawer', verb: 'Open', x: 830, y: 340, rx: 70, ry: 45,
          when: () => !inventory.has('wick') && !flags.wickInLamp && !inventory.has('oiledWick'),
          onUse: () => walkTo(830, () => {
            if (inventory.add('wick')) {
              dialogue.say('Mara', 'A fresh cotton wick, coiled like a little rope. The lamp will need this.');
              sound.pickup();
            }
          }),
        },
        {
          id: 'shelf', label: 'Take the matches', verb: 'Take', x: 1030, y: 210, rx: 60, ry: 45,
          when: () => !inventory.has('matches'),
          onUse: () => walkTo(1000, () => {
            if (inventory.add('matches')) {
              dialogue.say('Mara', 'A box of matches. The keeper always kept them dry.');
              sound.pickup();
            }
          }),
        },
        {
          id: 'cat', label: 'Pet Miso the cat', verb: 'Pet', x: 640, y: 440, rx: 60, ry: 35,
          onUse: () => walkTo(640, () => {
            if (!flags.pettedCat) {
              flags.pettedCat = true;
              dialogue.sayMany(NARRATION.catHint);
            } else {
              dialogue.say('Miso', 'Mrrp. (Miso curls tighter by the fire, purring like a small engine.)');
            }
            sound.meow();
          }),
        },
        {
          id: 'fireplace', label: 'Warm by the fire', verb: 'Look', x: 150, y: 330, rx: 80, ry: 110,
          onUse: () => walkTo(260, () => {
            dialogue.say('Mara', 'The fire is the only warm thing on Gull Rock tonight. The lamp must burn like this \u2014 steady, and bright.');
          }),
        },
        {
          id: 'window', label: 'Look out the window', verb: 'Look', x: 640, y: 180, rx: 90, ry: 70,
          onUse: () => {
            dialogue.say('Mara', 'Through the glass: the lighthouse, dark against the stars. My light. My job now.');
          },
        },
        {
          id: 'exit', label: 'Back outside', verb: 'Go', x: 1150, y: 400, rx: 60, ry: 90,
          onUse: () => walkTo(1150, () => goTo('shore')),
        },
      ];
    }

    // lamp room
    return [
      {
        id: 'lamp', label: 'The lamp', verb: 'Use', x: 640, y: 310, rx: 82, ry: 72,
        onUse: () => walkTo(640, () => {
          if (flags.lampLit) {
            dialogue.say('Mara', flags.lensFocused
              ? 'The lamp burns bright and true. One beam, straight across the sea.'
              : 'The lamp burns, but the beam is scattered. The lens must be turned true.');
            return;
          }
          if (!flags.wickInLamp) { dialogue.say('Mara', 'The lamp is empty \u2014 no wick. The keeper kept spares in the cottage drawer.'); sound.denied(); return; }
          if (!flags.oilInLamp) { dialogue.say('Mara', 'The wick is in, but the lamp is dry. It needs oil.'); sound.denied(); return; }
          dialogue.say('Mara', 'Wick and oil, both in place. Now \u2014 a flame.');
          sound.denied();
        }),
        onItem: (item) => {
          if (item === 'wick' && !flags.wickInLamp) {
            flags.wickInLamp = true;
            inventory.remove('wick');
            dialogue.say('Mara', 'The wick slides into the lamp, neat as a sailor\u2019s knot.');
            sound.click();
            return true;
          }
          if (item === 'oiledWick' && !flags.wickInLamp) {
            flags.wickInLamp = true;
            flags.oilInLamp = true;
            inventory.remove('oiledWick');
            setObjective(5);
            dialogue.sayMany(NARRATION.lampReady);
            sound.click();
            return true;
          }
          if (item === 'oil' && flags.wickInLamp && !flags.oilInLamp) {
            flags.oilInLamp = true;
            inventory.remove('oil');
            dialogue.say('Mara', 'Oil glugs into the lamp. It smells of long nights and safe harbours.');
            sound.splash();
            return true;
          }
          if (item === 'matches' && flags.wickInLamp && flags.oilInLamp && !flags.lampLit) {
            flags.lampLit = true;
            inventory.remove('matches');
            setObjective(6);
            beat(BEATS[2]);
            beat(BEATS[3]);
            dialogue.sayMany(NARRATION.lampLit);
            sound.match();
            sound.lampLit();
            return true;
          }
          return false;
        },
      },
      {
        id: 'lens', label: 'The great lens', verb: 'Look', x: 640, y: 140, rx: 190, ry: 62,
        onUse: () => walkTo(640, () => {
          if (!flags.lampLit) {
            dialogue.say('Mara', 'The great lens, cold and dark. It can throw a beam for miles \u2014 when the lamp beneath it burns.');
            return;
          }
          if (flags.lensFocused) {
            dialogue.say('Mara', 'The lens is true. One bright road across the sea, all the way to the fleet.');
            return;
          }
          dialogue.say('Mara', 'The lens is out of true \u2014 the beam scatters like spilled stars. It needs the crank handle, turned slow and steady.');
        }),
        onItem: (item) => {
          if (item === 'crank' && flags.lampLit && !flags.lensFocused) {
            flags.lensFocused = true;
            inventory.remove('crank');
            setObjective(7);
            beat(BEATS[4]);
            dialogue.sayMany(NARRATION.lensTrue);
            sound.success();
            setTimeout(() => winGame(), 1800);
            return true;
          }
          return false;
        },
      },
      {
        id: 'cabinet', label: 'Open the cabinet', verb: 'Open', x: 150, y: 330, rx: 70, ry: 90,
        when: () => !inventory.has('crank') && !flags.lensFocused,
        onUse: () => walkTo(220, () => {
          if (inventory.add('crank')) {
            dialogue.say('Mara', 'Inside the cabinet, wrapped in oilcloth: a brass crank handle. It fits the lens housing, surely.');
            sound.pickup();
          }
        }),
      },
      {
        id: 'stairs', label: 'Down the stairs', verb: 'Go', x: 1150, y: 420, rx: 60, ry: 90,
        onUse: () => walkTo(1150, () => goTo('shore')),
      },
      {
        id: 'windowLamp', label: 'Look out to sea', verb: 'Look', x: 1080, y: 150, rx: 90, ry: 80,
        onUse: () => {
          dialogue.say('Mara', flags.lampLit
            ? 'From up here the sea is a black field \u2014 and now, at last, a road of light runs across it.'
            : 'From up here the sea is nothing but black. No lights. No fleet. Not yet.');
        },
      },
    ];
  }

  function winGame() {
    if (flags.won) return;
    flags.won = true;
    dialogue.sayMany(NARRATION.win);
    sound.success();
    setTimeout(() => { state.screen = 'win'; }, 2600);
  }

  function startGame() {
    state.screen = 'play';
    state.startedAt = performance.now();
    dialogue.sayMany(NARRATION.intro);
    sound.startWind();
  }

  function restart() {
    const keep = state.showLabels;
    Object.assign(flags, freshFlags());
    inventory.clear();
    dialogue.clear();
    state.scene = 'shore';
    state.maraX = 640;
    state.maraTargetX = null;
    state.pendingAction = null;
    state.objectiveIndex = 0;
    state.elapsedSec = 0;
    state.screen = 'play';
    state.showLabels = keep;
    dialogue.sayMany(NARRATION.intro);
  }

  function serialize() {
    return {
      scene: state.scene,
      maraX: state.maraX,
      objectiveIndex: state.objectiveIndex,
      elapsedSec: state.elapsedSec,
      flags: { ...flags },
      inventory: inventory.serialize(),
    };
  }

  function restore(data) {
    if (!data) return false;
    Object.assign(flags, freshFlags(), data.flags || {});
    inventory.restore(data.inventory);
    state.scene = SCENES.includes(data.scene) ? data.scene : 'shore';
    state.maraX = typeof data.maraX === 'number' ? data.maraX : 640;
    state.objectiveIndex = data.objectiveIndex || 0;
    state.elapsedSec = data.elapsedSec || 0;
    state.screen = 'play';
    return true;
  }

  return {
    state, flags, inventory, dialogue,
    objective, setObjective, beat, setOnChange,
    update, goTo, hotspots, useItemOnHotspot, walkToAndUse,
    startGame, restart, winGame, serialize, restore,
  };
}

// Where Mara stands on the ground in each scene (for the renderer).
export function groundYFor(scene) {
  if (scene === 'shore') return GROUND_Y;
  if (scene === 'cottage') return 460;
  return 480;
}
