// The walker: a small body that the drift pulls one way, stopped by solid cells on each axis in
// turn, jumping away from whichever way is down, plus the reach and overlap tests the mouse's aim
// is held to. Turned upside down it stands on a ceiling, head to the rock, exactly the same rules.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, grounded: false, facing: 1, dir: 1 };

  /** Stand the body on the island's turf in column `x`, under the sky. */
  function spawn(x) {
    const top = world.groundAt(x);
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = top - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.facing = 1;
    body.dir = 1;
  }

  /** Whether the body's box, moved to (x, y), would sit in a solid cell. */
  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /**
   * One step: `move` is -1, 0 or 1; `jump` asks for a leap; `dir` is which way the drift pulls.
   * Landing snaps the body to the surface it met, on whichever side that is.
   */
  function update(dt, move, jump, dir) {
    body.dir = dir;
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.grounded) body.vy = -dir * PLAYER.jump;
    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy + dir * PLAYER.gravity * dt));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.grounded = false;
    if (!blocked(body.x, ny)) {
      body.y = ny;
    } else {
      if (body.vy * dir > 0) {
        // Met the floor of this gravity: rest on it.
        body.y = dir > 0 ? Math.floor(ny + PLAYER.height) - PLAYER.height - 1e-3 : Math.floor(ny) + 1 + 1e-3;
        body.grounded = true;
      } else {
        // Met a ceiling: stop against it at the body's far edge.
        body.y = dir > 0 ? Math.floor(ny) + 1 + 1e-3 : Math.floor(ny + PLAYER.height) - PLAYER.height - 1e-3;
      }
      body.vy = 0;
    }
    // If a block still ends up inside the body (a neighbour mined out from under one), ease out the
    // way the drift pulls a small step at a time — never through rock, and never more than a tile.
    for (let i = 0; i < 21 && blocked(body.x, body.y); i += 1) {
      const next = body.y + dir * 0.05;
      if (blocked(body.x, next)) break;
      body.y = next;
    }
    return body;
  }

  /** Whether a cell's middle is within reach of the body's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body (no setting a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** Whether the body has left the world through the sky or the void. */
  function adrift() {
    return body.y + PLAYER.height < -0.2 || body.y > world.height + 0.2;
  }

  return { body, spawn, update, reaches, overlaps, adrift };
}
