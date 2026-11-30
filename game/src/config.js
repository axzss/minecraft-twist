// Every tuning number of Updrift in one place: how long the drift holds one way before it turns,
// the world's size, how the walker moves and reaches, and the palette the renderer paints with.
// Tiles are the unit of length and seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;

/** The drawing surface in pixels; the canvas is letterboxed to the window. */
export const VIEW = { width: 1280, height: 720 };

/** One tile on screen, in pixels. */
export const TILE = 32;

/** The sky below the island and above it, in tiles. The open edges are how a run ends. */
export const WORLD = { width: 88, height: 52 };

/**
 * The drift: gravity holds one way for `hold` seconds, and the last `warn` seconds of that
 * show the turn coming. A turn reverses gravity for the walker and every loose grit block.
 */
export const DRIFT = { hold: 12, warn: 3.5 };

/** How many shards a world hides: three on the hanging islands, five in the main one. */
export const SHARDS_TOTAL = 8;

/** The walker's body, speed, jump and reach, in tiles and tiles per second. */
export const PLAYER = {
  width: 0.7,
  height: 1.65,
  speed: 5.8,
  jump: 10.6,
  gravity: 30,
  maxFall: 27,
  reach: 5.4,
};

/** How often holding the mouse breaks or sets one block, in seconds. */
export const DIG_COOLDOWN = 0.085;
export const PLACE_COOLDOWN = 0.11;

/** Where the best time is kept. */
export const BEST_KEY = 'updrift-best-time';

/** The sky, from the top of the frame down to the horizon. */
export const SKY = ['#0a1220', '#152238', '#20374e', '#31506a'];

/** The walker: coat, pack, skin, lamp. */
export const WALKER = { coat: '#e8b04b', coatDark: '#b07f2c', pack: '#b8623a', skin: '#f2d7b6', lamp: '#ffe9a8' };
