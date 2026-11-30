// The block grid: a floating island and three hanging rocks generated from a seed, cells read and
// written by index, the eight shards buried in the rock, and the one rule that moves on its own —
// grit, which the drift pulls in whichever way gravity points, one tile at a time.
import { AIR, BLOCKS, GRIT, LOAM, SHARD, STONE, TURF } from './blocks.js';
import { WORLD } from './config.js';

/** How often the loose blocks move one tile, in seconds. */
const GRIT_TICK = 0.09;

export function createWorld(random) {
  const W = WORLD.width;
  const H = WORLD.height;
  const cells = new Uint8Array(W * H);
  const state = {
    cells,
    shards: [],
    surface: new Int16Array(W),
    floor: new Int16Array(W),
    falling: 0,
    gritClock: 0,
  };

  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const get = (x, y) => (inside(x, y) ? cells[y * W + x] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[y * W + x] = id;
  };
  /** Solid to the walker. The sides are walls, so nobody strolls off the map; the sky and the void are open. */
  const solid = (x, y) => {
    if (x < 0 || x >= W) return true;
    if (y < 0 || y >= H) return false;
    return BLOCKS[cells[y * W + x]].solid;
  };

  function fillDisc(cx, cy, rx, ry, id, only) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        if (!inside(x, y)) continue;
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        if (only !== undefined && get(x, y) !== only) continue;
        set(x, y, id);
      }
    }
  }

  function generate() {
    cells.fill(AIR);
    state.shards.length = 0;
    state.falling = 0;
    state.gritClock = 0;

    // The main island: a lens of rock, its turf top rolling, its underside tapering into the sky.
    for (let x = 0; x < W; x += 1) {
      const rim = Math.min(1, Math.min(x, W - 1 - x) / 13);
      const top = Math.round(
        25 + Math.sin(x * 0.11) * 1.8 + Math.sin(x * 0.037 + 2) * 2.4 + (random() - 0.5) * 1.6 - (1 - rim) * 5,
      );
      const depth = Math.max(3, Math.round(5 + rim * 13 + Math.sin(x * 0.07 + 1) * 2.2));
      state.surface[x] = top;
      state.floor[x] = top + depth;
      for (let y = Math.max(0, top); y <= top + depth && y < H; y += 1) {
        const d = y - top;
        set(x, y, d === 0 ? TURF : d < 4 ? LOAM : STONE);
      }
    }

    // Caverns, kept well inside the rock so no cave opens on the void below.
    for (let i = 0; i < 5; i += 1) {
      const cx = 10 + random() * (W - 20);
      const col = Math.max(0, Math.min(W - 1, Math.round(cx)));
      const cy = state.surface[col] + 6 + random() * 6;
      const rx = 2.4 + random() * 3.2;
      const ry = 1.5 + random() * 1.8;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
          if (!inside(x, y)) continue;
          const nx = (x - cx) / rx;
          const ny = (y - cy) / ry;
          if (nx * nx + ny * ny > 1) continue;
          if (y > state.surface[x] + 2 && y < state.floor[x] - 2) set(x, y, AIR);
        }
      }
    }

    // Three hanging rocks above the island: where the drift carries a digger who has a roof.
    const hanging = [
      { cx: Math.round(W * 0.18), cy: 9, rx: 7.5, ry: 3.4 },
      { cx: Math.round(W * 0.5), cy: 7, rx: 6, ry: 3 },
      { cx: Math.round(W * 0.82), cy: 10, rx: 8, ry: 3.6 },
    ];
    for (const rock of hanging) {
      fillDisc(rock.cx, rock.cy, rock.rx, rock.ry, STONE);
    }

    // Grit crusts on the face the drift presses each hanging rock against: its underside, so the
    // rock sheds that crust the moment gravity turns the other way.
    for (const rock of hanging) {
      for (let x = Math.floor(rock.cx - rock.rx); x <= Math.ceil(rock.cx + rock.rx); x += 1) {
        for (let y = Math.floor(rock.cy + rock.ry); y >= Math.floor(rock.cy - rock.ry); y -= 1) {
          if (get(x, y) === STONE) {
            if (get(x, y + 1) === AIR) set(x, y, GRIT);
            break;
          }
        }
      }
    }

    // Grit pockets in the main island: loose fill that only moves once a dig opens a way out.
    for (let i = 0; i < 5; i += 1) {
      const cx = 8 + random() * (W - 16);
      const col = Math.max(0, Math.min(W - 1, Math.round(cx)));
      const cy = state.surface[col] + 2 + random() * 5;
      fillDisc(cx, cy, 1.6 + random() * 1.6, 1.2 + random(), GRIT, LOAM);
    }

    // The shards: three at the heart of the hanging rocks, five spread through the island's stone.
    for (const rock of hanging) set(rock.cx, rock.cy, SHARD);
    for (let i = 0; i < 5; i += 1) {
      const x = Math.round(((i + 0.5) / 5) * (W - 16) + 8 + (random() - 0.5) * 5);
      const top = state.surface[x];
      const floor = state.floor[x];
      let y = top + 3 + Math.floor(random() * Math.max(1, floor - top - 5));
      while (y < floor - 1 && get(x, y) === AIR) y += 1;
      set(x, y, SHARD);
    }

    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        if (get(x, y) === SHARD) state.shards.push([x, y]);
      }
    }
  }

  /** Mine a cell; returns the block that was there (turf as loam), or AIR when nothing could be mined. */
  function dig(x, y) {
    if (!inside(x, y)) return AIR;
    const id = get(x, y);
    if (!BLOCKS[id].mine) return AIR;
    set(x, y, AIR);
    if (id === SHARD) {
      const at = state.shards.findIndex(([sx, sy]) => sx === x && sy === y);
      if (at >= 0) state.shards.splice(at, 1);
    }
    return BLOCKS[id].gives;
  }

  /** Set block `id` in an empty cell; false when the cell is taken or the edge of the world. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * The drift's own motion: every loose block with open space in the direction of gravity falls one
   * tile. `dir` is 1 for down and -1 for up. `occupied(x, y)` says a cell a body stands in, so the
   * drift piles grit on the walker instead of setting it inside him. Returns how many fell.
   */
  function settle(dt, dir, occupied = () => false) {
    state.gritClock += dt;
    if (state.gritClock < GRIT_TICK) return 0;
    state.gritClock -= GRIT_TICK;
    let moved = 0;
    if (dir > 0) {
      for (let y = H - 1; y >= 0; y -= 1) {
        for (let x = 0; x < W; x += 1) {
          if (get(x, y) !== GRIT || get(x, y + 1) !== AIR || occupied(x, y + 1)) continue;
          set(x, y + 1, GRIT);
          set(x, y, AIR);
          moved += 1;
        }
      }
    } else {
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          if (get(x, y) !== GRIT || get(x, y - 1) !== AIR || occupied(x, y - 1)) continue;
          set(x, y - 1, GRIT);
          set(x, y, AIR);
          moved += 1;
        }
      }
    }
    state.falling = moved;
    return moved;
  }

  /** The turf row of the main island in column x: where a walker starts a run. */
  function groundAt(x) {
    const col = Math.max(0, Math.min(W - 1, Math.round(x)));
    return state.surface[col];
  }

  /** The first solid cell of a column, top down; the floor of the world when the column is empty. */
  function topAt(x) {
    const col = Math.max(0, Math.min(W - 1, Math.round(x)));
    for (let y = 0; y < H; y += 1) if (solid(col, y)) return y;
    return H;
  }

  generate();
  return { state, get, set, solid, dig, place, settle, topAt, groundAt, generate, width: W, height: H };
}
