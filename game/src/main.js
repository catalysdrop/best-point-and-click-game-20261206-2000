// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over (the win).
//
// ?seed=N fixes the stars, fireflies and waves. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_KEY, EVENT_LIGHT, EVENT_LOCKED, EVENT_WIN } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_CYCLE,
  ACTION_CYCLE_BACK,
  ACTION_HINT,
  ACTION_HOTKEY,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { HOTSPOTS } from './config.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each light that catches.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Light all three harbour lights.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (best === 0 || world.state.steps < best) {
      best = world.state.steps;
      saveBest(best);
    }
    announce(`The harbour glows again. Finished in ${world.state.steps} steps.`);
  }

  // Pointer clicks arrive here from input.js: a hotspot click, or an
  // inventory slot click.
  function handlePointer(_point, _index, action) {
    if (!action || screen !== SCREEN_PLAY) return;
    if (action.clickSlot) {
      world.selectItem(action.clickSlot);
      audio.click();
      return;
    }
    if (typeof action.clickHotspot === 'number' && action.clickHotspot >= 0) {
      world.state.focused = action.clickHotspot;
      useHotspot(action.clickHotspot);
    }
  }

  const input = createInput(canvas, handlePointer);

  function useHotspot(index) {
    const spot = HOTSPOTS[index];
    audio.unlock();
    const events = world.activateHotspot(spot.id);
    if (events & EVENT_LIGHT) audio.light();
    else if (events & EVENT_KEY) audio.key();
    else if (events & EVENT_LOCKED) audio.locked();
    else audio.click();
    if (events & EVENT_WIN) {
      audio.win();
      endGame();
    }
    announce(world.state.line);
  }

  function cycleFocus(direction) {
    const state = world.state;
    state.focused = (state.focused + direction + HOTSPOTS.length) % HOTSPOTS.length;
    state.hovered = state.focused;
    audio.hover();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY && world.state.focused >= 0) {
      useHotspot(world.state.focused);
      return;
    }
    if (actions & ACTION_HOTKEY && screen === SCREEN_PLAY) {
      const index = input.takeHotkey();
      if (index >= 0 && index < HOTSPOTS.length) {
        world.state.focused = index;
        world.state.hovered = index;
        useHotspot(index);
      }
      return;
    }
    if (actions & ACTION_CYCLE && screen === SCREEN_PLAY) cycleFocus(1);
    else if (actions & ACTION_CYCLE_BACK && screen === SCREEN_PLAY) cycleFocus(-1);
    if (actions & ACTION_HINT && screen === SCREEN_PLAY) {
      const unlit = HOTSPOTS.find((spot) => !world.state.lit[spot.id]);
      if (unlit) {
        world.setLine('Mira', `Hint: ${unlit.label} is still dark — ${unlit.verb.toLowerCase()}.`);
        announce(world.state.line);
      }
    }
  }

  function step() {
    world.step(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting dusk fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Exposed for play-tests: the live state, read-only enough for a smoke test.
  window.__lantern = {
    state() {
      return {
        screen,
        lit: { ...world.state.lit },
        keyFound: world.state.keyFound,
        doorOpen: world.state.doorOpen,
        won: world.state.won,
        steps: world.state.steps,
        line: world.state.line,
        items: [...world.state.items],
      };
    },
  };

  announce('The Lantern Keeper. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
