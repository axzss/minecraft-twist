// The six block kinds Updrift is made of: what each is called, whether it stops the walker,
// whether the drift pulls it loose, what it gives back when mined, and the four shades the
// renderer paints it in. Nothing here knows about the walker or the shape of the world.

export const AIR = 0;
export const TURF = 1;
export const LOAM = 2;
export const STONE = 3;
export const GRIT = 4;
export const SHARD = 5;

/** Split `#rrggbb` into a colour triple. */
function triple(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** One shade of `hex`, its channels scaled by `factor`. */
function shade(hex, factor) {
  const out = triple(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * factor))));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** The four shades a block is drawn with, darkest first; the sprite picks one by cell. */
function shades(hex) {
  return [shade(hex, 0.82), shade(hex, 0.92), hex, shade(hex, 1.12)];
}

/**
 * Every block kind, indexed by its id: `name` for the HUD, `solid` for collision, `loose` for the
 * drift to pull, `mine` for what the pick takes, `gives` for what lands in the pack, `shades` for art.
 */
export const BLOCKS = [
  { name: 'Air', solid: false, loose: false, mine: false, gives: AIR, shades: [] },
  { name: 'Turf', solid: true, loose: false, mine: true, gives: LOAM, shades: shades('#3c8a6c') },
  { name: 'Loam', solid: true, loose: false, mine: true, gives: LOAM, shades: shades('#7b5236') },
  { name: 'Stone', solid: true, loose: false, mine: true, gives: STONE, shades: shades('#5b6470') },
  { name: 'Grit', solid: true, loose: true, mine: true, gives: GRIT, shades: shades('#bda874') },
  { name: 'Shard', solid: false, loose: false, mine: true, gives: AIR, shades: shades('#5fe6ff') },
];

/** The blocks the walker carries and can set, in hotbar order (keys 1 to 3). */
export const HOTBAR = [LOAM, GRIT, STONE];

/** What the pack starts with: enough for a first roof and a bridge. */
export const STARTING_PACK = { [LOAM]: 12, [GRIT]: 6, [STONE]: 4 };
