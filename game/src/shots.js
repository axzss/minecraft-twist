// The screenshot scenes behind ?shot=start|play|build|won (with &seed=N). Each one resets the world
// from the seed and then plays the game's own rules forward — the drift clock, the loose grit, the
// walker, the reach of the pick — so the same seed always stages the same frame. Nothing here draws:
// it leaves `game` in a state the renderer paints.
import { BLOCKS, GRIT, LOAM, SHARD } from './blocks.js';
import { PLAYER, STEP, TILE, VIEW } from './config.js';
import { MODE_PLAY, MODE_TITLE } from './game.js';

/** The controls of a still frame: nothing held. */
const IDLE = { move: 0, jump: false, slot: -1, dig: false, place: false };

/** Hold `controls` for `seconds` of real play, one fixed step at a time. */
function play(game, seconds, controls = {}) {
  const input = { ...IDLE, ...controls };
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, input);
}

/** Put the walker's feet on top of cell (cx, cy) and snap the camera to it. */
function stand(game, cx, cy) {
  const b = game.player.body;
  b.x = cx + 0.5 - PLAYER.width / 2;
  b.y = cy - PLAYER.height - 0.01;
  b.vx = 0;
  b.vy = 0;
  b.facing = 1;
  game.follow(1);
}

/**
 * The nearest column to `from` holding grit a few tiles under its turf, near enough for the pick to
 * reach from the surface and shallow enough that the shaft is still inside the island.
 */
function findGritColumn(game, from, maxDistance) {
  const { world } = game;
  for (let d = 1; d <= maxDistance; d += 1) {
    for (const x of [from - d, from + d]) {
      if (x < 4 || x >= world.width - 4) continue;
      const g = world.groundAt(x);
      for (let y = g + 2; y <= g + 4; y += 1) {
        if (game.world.get(x, y) !== GRIT) continue;
        let open = true;
        for (let above = g; above < y && open; above += 1) open = BLOCKS[world.get(x, above)].mine;
        if (open) return { x, y, ground: g };
      }
    }
  }
  return null;
}

/**
 * Start: the title card over the sky, the island and the hanging rocks along the bottom, the walker
 * standing on the turf where a run begins. The camera is pushed up the frame so the words have room.
 */
function stageStart(game) {
  game.run.mode = MODE_TITLE;
  // Off to the right of the middle hanging rock, so the wordmark sits on open sky.
  const x = Math.floor(game.world.width * 0.65);
  stand(game, x, game.world.groundAt(x));
  const b = game.player.body;
  const middle = (b.y + PLAYER.height / 2) * TILE;
  game.camera.y = Math.max(0, Math.min(game.world.height * TILE - VIEW.height, middle - VIEW.height * 0.82));
  game.run.time = 0;
  return 0;
}

/**
 * Play: a shaft dug down to a grit pocket, then the drift flipping up. The shot is taken a little
 * after the turn, with the walker lifted off the island (feet over head) and the loosened grit
 * rising out of the hole beside him — the tide doing what only this island's gravity does.
 */
function stagePlay(game) {
  game.run.mode = MODE_PLAY;
  const { world } = game;
  const mid = Math.floor(world.width / 2);
  const spot = findGritColumn(game, mid, 26);
  // Dig the seam open: everything above the grit goes, so the drift has a column to push it up.
  if (spot) for (let y = spot.ground; y < spot.y; y += 1) game.digAt(spot.x, y);
  const standX = (spot ? spot.x : mid) - 1;
  stand(game, standX, world.groundAt(standX));
  // A third of a second after the turn: just off his feet, with the loosened grit on its way up.
  play(game, 12.34);
  game.run.time = 47;
  return 0;
}

/**
 * Build: a small stone-and-loam shelter raised on the turf, the walker inside with the pack lighter,
 * the drift holding down. Blocks set by the real placeAt, so the pack counts and cooldowns are real.
 */
function stageBuild(game) {
  game.run.mode = MODE_PLAY;
  const { world } = game;
  const x = Math.floor(world.width * 0.42);
  const g = world.groundAt(x);
  stand(game, x, g);
  play(game, 0.3);

  // A roof of loam two tiles over the head, then a stone post either side: a doorway to stand in.
  game.run.slot = 0;
  game.placeAt(x - 1, g - 3);
  game.placeAt(x, g - 3);
  game.placeAt(x + 1, g - 3);
  game.run.slot = 2;
  game.placeAt(x - 2, g - 1);
  game.placeAt(x - 2, g - 2);
  game.placeAt(x + 2, g - 1);
  game.placeAt(x + 2, g - 2);
  // A step of grit on the ground, carried up from the pack.
  game.run.slot = 1;
  game.placeAt(x + 2, g - 1 + 1);
  play(game, 2.4);
  game.run.time = 96;
  return 0;
}

/**
 * Won: every shard taken by the pick, one at a time (the walker moved to each, within reach), so the
 * eighth dig ends the run by the game's own rule. The win card then paints over the island.
 */
function stageWon(game) {
  game.run.mode = MODE_PLAY;
  const { world } = game;
  const x = Math.floor(world.width * 0.62);
  const g = world.groundAt(x);
  // A step raised on the turf first, so the card's tally is a real one.
  stand(game, x, g);
  game.run.slot = 0;
  game.placeAt(x + 1, g - 1);
  game.placeAt(x + 1, g - 2);
  game.run.slot = 1;
  game.placeAt(x + 2, g - 1);
  const rest = game.world.state.shards.slice();
  for (const [sx, sy] of rest) {
    const b = game.player.body;
    b.x = sx + 0.5 - PLAYER.width / 2;
    b.y = sy + 0.5 - PLAYER.height / 2;
    b.vx = 0;
    b.vy = 0;
    game.follow(1);
    game.digAt(sx, sy);
  }
  // The card paints over the island rather than the last cave: set the walker down on the turf,
  // then pan him to the left edge so the card's centred lines do not sit on his head.
  stand(game, x, g);
  game.camera.x = Math.min(world.width * TILE - VIEW.width, game.camera.x + 430);
  game.run.time = 214;
  return 0;
}

/**
 * Stage the named scene on `game` (start, play, build or won; anything else is start) and return the
 * best time the screen should show.
 */
export function stageShot(name, game) {
  game.reset();
  if (name === 'play') return stagePlay(game);
  if (name === 'build') return stageBuild(game);
  if (name === 'won') return stageWon(game);
  return stageStart(game);
}
