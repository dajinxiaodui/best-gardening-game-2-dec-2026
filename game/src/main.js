// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps for its animations, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and the
// year-end summary.
//
// ?seed=N fixes the garden's luck. ?shot=start|play|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FAILED, EVENT_HARVEST, EVENT_PLANTED, EVENT_SEASON, EVENT_SOLD, EVENT_WATERED, EVENT_WEED, EVENT_YEAR_END } from './world.js';
import {
  ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_NEXT_DAY, ACTION_PAUSE,
  ACTION_RESTART, ACTION_SELL, createInput,
} from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { plotRect } from './layout.js';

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
  const fakeInput = {
    tool: scene.tool, seed: scene.seed, mouse: { x: 0, y: 0, inside: false },
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, fakeInput, 1.2, 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let time = 0;
  let last = performance.now();
  let selectedSeed = 'sunflower';
  // A queue, not a single slot: fast clicks must not overwrite each other,
  // and each click keeps the tool and seed it was made with, so a click
  // processed a frame later still does what the player asked for then.
  let pendingPlots = [];

  const input = createInput(canvas, {
    onPlot(index) {
      pendingPlots.push({ index, tool: input.tool, seed: selectedSeed });
    },
    onTool() {},
    onSeed(cropId) {
      // Clicking the seed already in hand buys another one.
      if (cropId === selectedSeed) {
        const events = world.buySeed(cropId);
        if (events & EVENT_PLANTED) audio.plant();
        else audio.fail();
      } else {
        selectedSeed = cropId;
        input.setSeed(cropId);
      }
    },
  });

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Till a bed, sow a seed, water it every day.');
  }

  function endYear() {
    screen = SCREEN_SUMMARY;
    if (world.state.earnedTotal > best) {
      best = world.state.earnedTotal;
      saveBest(best);
    }
    announce(`The year is done. You earned ${world.state.earnedTotal} coins.`);
  }

  function useToolOn(click) {
    const { index, tool, seed } = click;
    let events = 0;
    if (tool === 'hoe') events = world.till(index);
    else if (tool === 'plant') events = world.plant(index, seed);
    else if (tool === 'water') events = world.water(index);
    else if (tool === 'harvest') events = world.harvest(index);
    else if (tool === 'weed') events = world.weed(index);
    if (events & EVENT_PLANTED) {
      audio.plant();
    } else if (events & EVENT_WATERED) {
      audio.water();
      const r = plotRect(index);
      renderer.spawnSplash(r.x + r.w / 2, r.y + r.h / 2);
    } else if (events & EVENT_HARVEST) {
      audio.harvest();
      const r = plotRect(index);
      renderer.spawnSparkle(r.x + r.w / 2, r.y + r.h / 2);
    } else if (events & EVENT_WEED) {
      audio.weed();
    } else if (events & EVENT_FAILED) {
      audio.fail();
    }
    // Every tool use, good or bad, says what happened in the status line.
    announce(world.state.message);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART) {
      startGame();
      return;
    }
    // Starting from the title or summary screen consumes the action: the
    // same keypress must not also end the first day.
    if (screen === SCREEN_TITLE && (actions & (ACTION_CONFIRM | ACTION_NEXT_DAY))) {
      startGame();
      return;
    }
    if (screen === SCREEN_SUMMARY && (actions & (ACTION_CONFIRM | ACTION_NEXT_DAY))) {
      startGame();
      return;
    }
    if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_NEXT_DAY) {
        const events = world.nextDay();
        if (events & EVENT_YEAR_END) endYear();
        else if (events & EVENT_SEASON) audio.season();
        announce(world.state.message);
      }
      if (actions & ACTION_SELL) {
        const events = world.sellHarvest();
        if (events & EVENT_SOLD) audio.sell();
        else audio.fail();
        announce(world.state.message);
      }
      if (actions & ACTION_CYCLE_SEED) {
        selectedSeed = input.seed;
        announce(`${selectedSeed} seeds in hand.`);
      }
    }
    if (pendingPlots.length > 0) {
      const plots = pendingPlots;
      pendingPlots = [];
      for (const click of plots) {
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_SUMMARY) startGame();
        else if (screen === SCREEN_PLAY) useToolOn(click);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    time += dt;
    handleActions();
    renderer.draw(world.state, screen, best, input, time, dt);
  }

  // Leaving the tab pauses a running game rather than letting days pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunnypatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
