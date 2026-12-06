// dialogue.js — every spoken line in the game. Tomas the fisherman is the
// one NPC, and he remembers what Mara has done: his greeting changes with
// the flags the world passes in, so a second visit is never the same line.

/** The line queue the HUD speaks, one line at a time. */
export function createDialogue() {
  let queue = []; // { speaker, text }
  let current = null;

  function say(speaker, text) {
    queue.push({ speaker, text });
    if (!current) current = queue.shift();
  }

  function sayMany(lines) {
    for (const [speaker, text] of lines) say(speaker, text);
  }

  function advance() {
    current = queue.length > 0 ? queue.shift() : null;
    return current;
  }

  function getCurrent() { return current; }
  function isBusy() { return current !== null; }
  function clear() { queue = []; current = null; }

  return { say, sayMany, advance, getCurrent, isBusy, clear };
}

/** Tomas's greeting, chosen by what Mara has already done. He remembers. */
export function tomasGreeting(flags) {
  if (flags.lampLit && flags.lensFocused) {
    return 'Tomas: "There she burns, bright and true! The fleet will see her for miles. You did it, Mara \u2014 you brought the light home."';
  }
  if (flags.lampLit) {
    return 'Tomas: "She burns! But look \u2014 the beam is scattered all over the sea. The lens wants turning, girl. Find the crank."';
  }
  if (flags.doorUnlocked) {
    return 'Tomas: "You got the key, then. Mind the stairs \u2014 ninety-nine of them, and every one of them wet. The lamp wants wick, oil and flame."';
  }
  if (flags.gullFed) {
    return 'Tomas: "Ha! You outwitted old Greta the gull. That bird has stolen three of my lunches. The key is yours now \u2014 use it well."';
  }
  if (flags.cottageOpen) {
    return 'Tomas: "So the cottage let you in. The keeper kept his wick and matches in there, and his bread on the table. Greta the gull loves bread, mind."';
  }
  if (flags.metTomas) {
    return 'Tomas: "Still dark up there, Mara. The cottage door is swollen shut with the damp \u2014 a bit of oil on the hinges would sweeten it."';
  }
  return 'Tomas: "Mara! Thank the sea you came. The lamp went dark an hour ago and the fleet is out there in the black. You are the keeper now \u2014 get that light burning."';
}

/** What Tomas says when Mara shows him an item instead of talking. */
export function tomasOnItem(itemId, flags) {
  switch (itemId) {
    case 'oil':
      return 'Tomas: "Oil, good. The cottage door drinks it like a thirsty sailor."';
    case 'bread':
      return 'Tomas: "Bread? Greta the gull would sell her own mother for bread. The nest, Mara \u2014 look at the nest."';
    case 'key':
      return 'Tomas: "The brass key! That opens the lighthouse door. Up you go."';
    case 'wick':
      return 'Tomas: "A wick, aye. The lamp eats one a week. You will need oil with it."';
    case 'matches':
      return 'Tomas: "Matches. Keep them dry, girl \u2014 the wind up there eats a flame for breakfast."';
    case 'crank':
      return 'Tomas: "The crank! That turns the lens true. The keeper lost it years ago, or so he told me."';
    default:
      return 'Tomas: "Aye?"';
  }
}

/** Narration lines for the world to speak at story beats. */
export const NARRATION = {
  intro: [
    ['Mara', 'The lamp went dark an hour ago. The fleet is out in the black, and dawn is still hours away.'],
    ['Mara', 'I am the keeper now. Wick, oil, flame \u2014 and a lens turned true.'],
  ],
  doorOiled: [
    ['Mara', 'The hinges drink the oil. The door swings open on the first pull.'],
  ],
  gullFed: [
    ['Mara', 'Greta snatches the bread and flaps off, squawking at the moon. The nest is unguarded.'],
  ],
  keyTaken: [
    ['Mara', 'There \u2014 tangled in the nest, a heavy brass key. The lighthouse door, at last.'],
  ],
  lampReady: [
    ['Mara', 'Wick, oil, all in place. One spark and the dark has somewhere to go.'],
  ],
  lampLit: [
    ['Mara', 'The lamp catches! Light climbs the glass \u2014 but the beam is scattered, wild. The lens is out of true.'],
  ],
  lensTrue: [
    ['Mara', 'The crank turns, the lens swings, and the beam snaps into one bright road across the sea.'],
  ],
  win: [
    ['Mara', 'Dawn breaks over Gull Rock. Out on the water, the fleet\u2019s lanterns answer, one by one. They are coming home.'],
  ],
  catHint: [
    ['Miso', 'Mrrp. (The cat bats at the shelf above the workbench. Something small and dry rattles there.)'],
  ],
};
