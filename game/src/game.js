// The rules of a run: the island, the walker, the drift clock, the blocks in the pack, the shards
// gathered, the clock that scores a run, and how a run ends — every shard gathered, or the walker
// carried off into the sky or the void. One step turns the drift, moves the loose rock, walks the
// body, and does the mine or set the mouse asked for. Events are queued for the sound to read.
import { AIR, BLOCKS, HOTBAR, SHARD, STARTING_PACK } from './blocks.js';
import { DIG_COOLDOWN, PLACE_COOLDOWN, PLAYER, SHARDS_TOTAL, TILE, VIEW } from './config.js';
import { createDrift } from './gravity.js';
import { createPlayer } from './player.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const drift = createDrift();
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    shards: 0,
    slot: 0,
    pack: { ...STARTING_PACK },
    dug: 0,
    placed: 0,
    message: '',
    messageFor: 0,
    shake: 0,
    events: [],
    lostTo: '',
    digWait: 0,
    placeWait: 0,
  };

  function say(text, seconds) {
    run.message = text;
    run.messageFor = seconds;
  }

  function reset() {
    world.generate();
    drift.reset();
    player.spawn(Math.floor(world.width / 2));
    run.time = 0;
    run.shards = 0;
    run.slot = 0;
    run.pack = { ...STARTING_PACK };
    run.dug = 0;
    run.placed = 0;
    run.message = '';
    run.messageFor = 0;
    run.shake = 0;
    run.events = [];
    run.lostTo = '';
    run.digWait = 0;
    run.placeWait = 0;
    follow(1);
  }

  /** Ease the camera toward the walker, kept inside the island's frame. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const id = world.get(cx, cy);
    if (!BLOCKS[id].mine) return false;
    const gave = world.dig(cx, cy);
    run.dug += 1;
    if (id === SHARD) {
      run.shards += 1;
      run.events.push('shard');
      run.shake = 0.22;
      if (run.shards >= SHARDS_TOTAL) win();
      else say(`Shard ${run.shards} of ${SHARDS_TOTAL}`, 1.8);
    } else {
      run.pack[gave] = (run.pack[gave] ?? 0) + 1;
      run.events.push('dig');
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if ((run.pack[id] ?? 0) <= 0) return false;
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.pack[id] -= 1;
    run.placed += 1;
    run.events.push('place');
    return true;
  }

  function win() {
    run.mode = MODE_WON;
    run.events.push('win');
  }

  function lose(why) {
    run.mode = MODE_LOST;
    run.lostTo = why;
    run.events.push('lost');
  }

  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    run.digWait = Math.max(0, run.digWait - dt);
    run.placeWait = Math.max(0, run.placeWait - dt);
    if (run.messageFor > 0) run.messageFor = Math.max(0, run.messageFor - dt);
    if (run.shake > 0) run.shake = Math.max(0, run.shake - dt);

    const event = drift.step(dt);
    if (event === 'warn') {
      run.events.push('warn');
      say(`The drift turns in ${Math.ceil(drift.remaining())}s — ${drift.state.dir > 0 ? 'you will fall up' : 'you will fall down'}`, 3.2);
    } else if (event === 'turn') {
      run.events.push('turn');
      run.shake = 0.6;
      say(drift.state.dir < 0 ? 'The drift lifts you up' : 'The drift pulls you down', 1.6);
    }

    world.settle(dt, drift.state.dir, player.overlaps);
    player.update(dt, controls.move, controls.jump, drift.state.dir);
    if (player.adrift()) {
      lose(drift.state.dir < 0 ? 'The drift carried you off into the sky' : 'You fell into the open sky');
      return;
    }

    if (controls.slot >= 0) run.slot = controls.slot;
    if (controls.aim) {
      const cell = cellAt(controls.aim.x, controls.aim.y);
      if (controls.dig && run.digWait <= 0 && digAt(cell.x, cell.y)) run.digWait = DIG_COOLDOWN;
      if (controls.place && run.placeWait <= 0 && placeAt(cell.x, cell.y)) run.placeWait = PLACE_COOLDOWN;
    }
    follow(0.14);
  }

  reset();
  return {
    world,
    player,
    drift,
    run,
    camera,
    reset,
    step,
    follow,
    cellAt,
    digAt,
    placeAt,
    blockName: (id) => BLOCKS[id].name,
  };
}
