// shots.js — stages the game for its screenshots, the way the kit's starter
// does: ?shot=start|play|lamp|win (with &seed=N) paints one scene instead of
// running the loop, twice, then sets window.__shotReady for the screenshot.
// Every shot is a real render of the game's own code, with the inventory
// strip and a dialogue line visible, as the bounty asks.

import { NARRATION } from './dialogue.js';

const SHOTS = {
  // The cover: the shore at night, Mara, Tomas, three visible hotspots,
  // a dialogue line, and two objects in the inventory strip.
  start(scene) {
    scene.world.state.scene = 'shore';
    scene.world.state.screen = 'play';
    scene.world.state.maraX = 560;
    scene.world.inventory.add('oil');
    scene.world.inventory.add('bread');
    scene.world.dialogue.say('Tomas', 'Mara! The lamp went dark an hour ago and the fleet is out there in the black. You are the keeper now.');
    scene.world.state.showLabels = true;
  },
  // The cottage: warm firelight, the cat, the drawer and the shelf.
  play(scene) {
    scene.world.state.scene = 'cottage';
    scene.world.state.screen = 'play';
    scene.world.state.maraX = 520;
    scene.world.flags.cottageOpen = true;
    scene.world.inventory.add('key');
    scene.world.inventory.add('wick');
    scene.world.inventory.add('matches');
    scene.world.dialogue.say('Mara', 'Wick, matches\u2026 the keeper kept everything within reach. Now \u2014 the lamp upstairs.');
    scene.world.state.showLabels = true;
  },
  // The lamp room: the great lens, the unlit lamp, the crank cabinet.
  lamp(scene) {
    scene.world.state.scene = 'lamp';
    scene.world.state.screen = 'play';
    scene.world.state.maraX = 560;
    scene.world.flags.doorUnlocked = true;
    scene.world.inventory.add('crank');
    scene.world.inventory.add('matches');
    scene.world.dialogue.say('Mara', 'The great lens, cold and dark. Wick, oil, flame \u2014 then turn it true.');
    scene.world.state.showLabels = true;
  },
  // The win: dawn over Gull Rock, the beam sweeping, the fleet coming home.
  win(scene) {
    scene.world.state.screen = 'win';
    scene.world.flags.lampLit = true;
    scene.world.flags.lensFocused = true;
    scene.world.flags.won = true;
    scene.world.state.beamAngle = 0.28; // the beam sweeps down to the sea
    scene.world.setObjective(7);
    scene.world.dialogue.sayMany(NARRATION.win);
  },
};

/** Stage a named shot. Returns false when the name is unknown. */
export function stageShot(name, scene) {
  const stage = SHOTS[name];
  if (!stage) return false;
  stage(scene);
  return true;
}
