// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world — the play scene lights the harbour lantern
// through the same activateHotspot the player uses, the end scene lights all
// three and wins — so every frame is what a real game looks like, and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 9;

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'door') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // Play a little first so the scene is alive: the harbour lantern is lit
  // through the real rules, the boat still waits.
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) world.step(STEP);
  world.activateHotspot('harbor-lantern');
  // Let the dialogue type itself out fully for the shot.
  for (let index = 0; index < 4 / STEP; index += 1) world.step(STEP);
  if (name === 'door') {
    // The key moment: the boat lamp burns too, and Mira has just found the
    // brass key under the lighthouse doormat.
    world.activateHotspot('rowboat');
    world.activateHotspot('lighthouse-door');
    for (let index = 0; index < 4 / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    world.activateHotspot('rowboat');
    world.activateHotspot('lighthouse-door'); // finds the key under the mat
    world.activateHotspot('lighthouse-door'); // unlocks the door
    world.activateHotspot('lighthouse-door'); // lights the great lamp: win
    for (let index = 0; index < 5 / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_OVER, best: world.state.steps };
  }
  return { screen: SCREEN_PLAY, best: 0 };
}
