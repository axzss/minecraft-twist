// The drift, Updrift's one bent rule: gravity is not a constant but a tide. It holds one way for a
// while, warns that it is about to turn, then reverses — for the walker and for every loose block.
// This file owns only that clock and which way it points; the world and the walker just ask.
import { DRIFT } from './config.js';

export function createDrift() {
  const state = {
    /** 1 pulls down the screen, -1 pulls up. */
    dir: 1,
    /** Seconds left before the turn. */
    left: DRIFT.hold,
    /** How many turns have happened in this run. */
    turns: 0,
    /** True while the turn is being announced. */
    warning: false,
  };

  /**
   * Advance the clock. Returns 'warn' on the step the warning starts, 'turn' on the step gravity
   * reverses, and null otherwise; the caller plays the sound and shakes the frame for each.
   */
  function step(dt) {
    state.left -= dt;
    if (!state.warning && state.left <= DRIFT.warn) {
      state.warning = true;
      return 'warn';
    }
    if (state.left <= 0) {
      state.dir = -state.dir;
      state.left += DRIFT.hold;
      state.turns += 1;
      state.warning = false;
      return 'turn';
    }
    return null;
  }

  function reset() {
    state.dir = 1;
    state.left = DRIFT.hold;
    state.turns = 0;
    state.warning = false;
  }

  /** Seconds until the next turn, for the HUD's meter. */
  function remaining() {
    return Math.max(0, state.left);
  }

  return {
    state,
    step,
    reset,
    remaining,
    get dir() {
      return state.dir;
    },
    get warning() {
      return state.warning;
    },
  };
}
