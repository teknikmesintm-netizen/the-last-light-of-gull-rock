// config.js — the game's fixed data: canvas size, item catalogue, objective
// steps and the tuning numbers the other modules read. Nothing here runs;
// it only names things so the rest of the game can stay small and readable.

export const VIEW_W = 1280;
export const VIEW_H = 560; // the painted scene; the HUD lives in the DOM below it
export const GROUND_Y = 470; // where Mara's feet stand on the shore scene
export const WALK_SPEED = 260; // pixels per second

// The items Mara can carry. `icon` is drawn by render.js; `blurb` is the line
// the game speaks when the item is picked up.
export const ITEMS = {
  oil: {
    id: 'oil', name: 'Oil can', icon: 'oil',
    blurb: 'A dented oil can, still half full. Smells of lamp oil.',
  },
  bread: {
    id: 'bread', name: 'Bread roll', icon: 'bread',
    blurb: 'A crusty roll from the cottage table. Still warm.',
  },
  key: {
    id: 'key', name: 'Brass key', icon: 'key',
    blurb: 'A heavy brass key, warm from the gull\u2019s nest.',
  },
  wick: {
    id: 'wick', name: 'Lamp wick', icon: 'wick',
    blurb: 'A fresh cotton wick, coiled like a little rope.',
  },
  matches: {
    id: 'matches', name: 'Matches', icon: 'matches',
    blurb: 'A box of matches. The keeper always kept them dry.',
  },
  crank: {
    id: 'crank', name: 'Crank handle', icon: 'crank',
    blurb: 'A brass crank handle. It fits the lens housing, surely.',
  },
  oiledWick: {
    id: 'oiledWick', name: 'Oiled wick', icon: 'wick',
    blurb: 'A wick soaked in lamp oil, ready to burn.',
  },
};

// The objective line the HUD shows, one per stage of the story.
export const OBJECTIVES = [
  'The lamp is dark and the fleet is out at sea. Find a way inside.',
  'The cottage door is swollen shut. Something slick might free it.',
  'Inside at last. Look for what a lamp needs: wick, oil, flame.',
  'The gull guards the nest. A hungry bird can be bargained with.',
  'The lighthouse door is locked. The nest may hide the key.',
  'The lamp needs a wick, oil and a flame \u2014 then a steady beam.',
  'The lamp burns, but the beam is scattered. The lens must be turned true.',
  'The light is home. Dawn is coming.',
];

// The story beats, in order, for the win screen's tally.
export const BEATS = [
  'Oiled the cottage door',
  'Fed the gull and took the brass key',
  'Fitted the wick and oil',
  'Lit the lamp',
  'Turned the lens true',
];
