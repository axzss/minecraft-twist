// A small seeded random number generator (xorshift32), so the same seed lays out the same
// island, the same hanging rocks and the same buried shards on every visit and every shot.

export function createRandom(seed) {
  let state = (seed | 0) || 0x1a2b3c4d;
  return function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

/** A stable hash of a cell, 0 to 1: the renderer uses it for grit and stone speckle. */
export function cellNoise(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
