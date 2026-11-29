// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, impacts become dust, sound and points, and the renderer paints what is there.
// The toolbar above the canvas is plain DOM; the canvas below it is the yard.
//
// ?seed=N fixes the random pattern. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { GRAVITY_PRESETS, IMPACT_DUST_AT, IMPACT_SCORE_AT, IMPACT_SOUND_AT, SCENES, STEP, TOOLS } from './config.js';
import { makeRng } from './random.js';
import { addSegment, createWorld, groundSegments, pushDust, stepWorld } from './physics.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createToolState, plankPreview, testBridgeBall, toolDown, toolDrag, toolUp } from './tools.js';
import { loadScene, updateGoal } from './scenes.js';
import { detonateBomb } from './parts.js';
import { stageShot } from './shots.js';
import { ensureAudio, isMuted, playBoom, playClick, playPop, playThud, playWin, setMuted } from './audio.js';

const MAX_FRAME = 0.25;
const SCORE_COMBO_WINDOW = 1.2;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const rng = makeRng(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const scoreValue = document.getElementById('score-value');
const goalText = document.getElementById('goal-text');
const goalDetail = document.getElementById('goal-detail');
const hintText = document.getElementById('hint-text');
const partsValue = document.getElementById('parts-value');

const world = createWorld(canvas.clientWidth || 1280, canvas.clientHeight || 736);
const renderer = createRenderer(canvas);
const toolState = createToolState();
const input = createInput(canvas, world);

const state = {
  screen: SCREEN_TITLE,
  scene: 'free',
  goal: null,
  score: 0,
  best: 0,
  combo: 0,
  comboTimer: 0,
  banner: null,
  bannerTimer: 0,
  started: false,
};

function announce(message) {
  status.textContent = message;
}

function setTool(toolId) {
  toolState.tool = toolId;
  for (const button of document.querySelectorAll('[data-tool]')) {
    button.classList.toggle('active', button.dataset.tool === toolId);
  }
  const tool = TOOLS.find((t) => t.id === toolId);
  hintText.textContent = tool ? tool.hint : '';
  playClick();
}

function setScene(sceneId) {
  state.scene = sceneId;
  state.goal = loadScene(world, sceneId, rng);
  state.banner = null;
  for (const button of document.querySelectorAll('[data-scene]')) {
    button.classList.toggle('active', button.dataset.scene === sceneId);
  }
  goalText.textContent = state.goal.text;
  goalDetail.textContent = state.goal.detail;
  document.getElementById('test-ball').style.display = sceneId === 'bridge' ? '' : 'none';
  announce(`${SCENES.find((s) => s.id === sceneId).label}. ${state.goal.text}`);
}

function setGravity(presetId) {
  const preset = GRAVITY_PRESETS.find((p) => p.id === presetId) || GRAVITY_PRESETS[1];
  world.gravity = preset.value;
  for (const button of document.querySelectorAll('[data-gravity]')) {
    button.classList.toggle('active', button.dataset.gravity === presetId);
  }
}

function showBanner(title, lines, prompt, seconds) {
  state.banner = { title, lines, prompt };
  state.bannerTimer = seconds || 4;
}

function addScore(points, x, y) {
  if (points <= 0) return;
  if (state.comboTimer > 0) state.combo += 1;
  else state.combo = 1;
  state.comboTimer = SCORE_COMBO_WINDOW;
  const gained = points * Math.min(state.combo, 5);
  state.score += gained;
}

function consumeEvents() {
  for (const event of world.events) {
    if (event.kind === 'boom') {
      playBoom();
      addScore(25, event.x, event.y);
      continue;
    }
    if (event.power > IMPACT_SOUND_AT) playThud(event.power);
    if (event.power > IMPACT_DUST_AT) pushDust(world, event.x, event.y, 2, 140, '#cbb59a', rng);
    if (event.power > IMPACT_SCORE_AT) addScore(Math.round(event.power / 60), event.x, event.y);
  }
}

function updateHud() {
  scoreValue.textContent = String(state.score);
  partsValue.textContent = String(world.shapes.length);
  if (state.goal) {
    goalText.textContent = state.goal.text;
    goalDetail.textContent = state.goal.detail;
  }
}

function relayout() {
  const width = canvas.clientWidth || 1280;
  const height = canvas.clientHeight || 736;
  const oldGroundY = world.groundY;
  world.width = width;
  world.height = height;
  world.groundY = height - 80;
  const deltaY = world.groundY - oldGroundY;
  for (const segment of world.segments) {
    segment.y1 += deltaY;
    segment.y2 += deltaY;
    if (segment.kind === 'ground') segment.x2 = width;
  }
  renderer.resize();
}

function runShot(name) {
  // Stage only once the page's layout has settled: the toolbar wraps to two
  // rows once its fonts arrive, which changes the yard's height, and staging
  // against the early height leaves a dark band under the world.
  const begin = () => {
    relayout();
    const staged = stageShot(name, world, seed);
    state.screen = staged.screen;
    state.banner = staged.banner;
    state.goal = staged.goal;
    updateHud();
    // Paint once synchronously, so the frame exists even if the screenshot is
    // taken before the first animation frame; then keep repainting, because a
    // late resize clears the canvas and only a repaint brings the frame back.
    const view = { screen: state.screen, banner: state.banner, plankPreview: null };
    renderer.draw(world, view);
    let painted = 0;
    function paint() {
      renderer.draw(world, view);
      painted += 1;
      if (painted < 4) requestAnimationFrame(paint);
      else window.__shotReady = true;
    }
    window.addEventListener('resize', () => renderer.draw(world, view));
    requestAnimationFrame(paint);
  };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestAnimationFrame(begin));
  } else {
    requestAnimationFrame(begin);
  }
}

function runGame() {
  const toolButtons = document.querySelectorAll('[data-tool]');
  for (const button of toolButtons) {
    button.addEventListener('click', () => {
      ensureAudio();
      setTool(button.dataset.tool);
    });
  }
  for (const button of document.querySelectorAll('[data-scene]')) {
    button.addEventListener('click', () => {
      ensureAudio();
      setScene(button.dataset.scene);
    });
  }
  for (const button of document.querySelectorAll('[data-gravity]')) {
    button.addEventListener('click', () => {
      ensureAudio();
      setGravity(button.dataset.gravity);
    });
  }
  document.getElementById('pause-btn').addEventListener('click', () => {
    ensureAudio();
    if (state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (state.screen === SCREEN_PAUSED) {
      state.screen = SCREEN_PLAY;
      announce('Playing.');
    }
  });
  document.getElementById('clear-btn').addEventListener('click', () => {
    ensureAudio();
    setScene(state.scene);
    playPop();
  });
  document.getElementById('sound-btn').addEventListener('click', (event) => {
    ensureAudio();
    setMuted(!isMuted());
    event.currentTarget.textContent = isMuted() ? 'Sound off' : 'Sound on';
  });
  document.getElementById('test-ball').addEventListener('click', () => {
    ensureAudio();
    testBridgeBall(world);
    announce('Test ball rolling.');
  });
  window.addEventListener('resize', relayout);

  setTool('ball');
  setScene('free');
  setGravity('earth');
  state.screen = SCREEN_TITLE;
  announce('Wreckyard. Click anywhere to start building.');

  let accumulator = 0;
  let last = performance.now();

  function handleKeys() {
    const pressed = input.takePressed();
    for (const code of pressed) {
      if (code === 'KeyP' || code === 'Escape') {
        if (state.screen === SCREEN_PLAY) state.screen = SCREEN_PAUSED;
        else if (state.screen === SCREEN_PAUSED) state.screen = SCREEN_PLAY;
      } else if (code === 'Space' || code === 'Enter') {
        if (state.screen === SCREEN_TITLE) {
          state.screen = SCREEN_PLAY;
          state.started = true;
          announce('Playing. Build something, then break it.');
        }
      } else if (code.startsWith('Digit')) {
        const tool = TOOLS.find((t) => t.key === code.slice(5));
        if (tool) setTool(tool.id);
      } else if (code === 'KeyB') {
        // Detonate every planted bomb at once.
        const bombs = [...world.shapes.filter((s) => s.kind === 'bomb')];
        for (const bomb of bombs) detonateBomb(world, bomb, rng);
        if (bombs.length > 0) playBoom();
      }
    }
    const edges = input.takePointerEdges();
    const pointer = input.pointer;
    if (edges.justDown) {
      ensureAudio();
      if (state.screen === SCREEN_TITLE) {
        state.screen = SCREEN_PLAY;
        state.started = true;
      } else if (state.screen === SCREEN_PLAY) {
        toolDown(toolState, world, pointer.x, pointer.y, rng);
      }
    }
    if (pointer.down && state.screen === SCREEN_PLAY) toolDrag(toolState, world, pointer.x, pointer.y);
    if (edges.justUp && state.screen === SCREEN_PLAY) toolUp(toolState, world, pointer.x, pointer.y);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // The yard follows the window: a toolbar wrap or a window resize changes
    // the canvas box, and the world stretches with it.
    if (canvas.clientWidth !== world.width || canvas.clientHeight !== world.height) relayout();
    handleKeys();
    if (state.comboTimer > 0) state.comboTimer -= Math.min(0.1, accumulator);
    if (state.bannerTimer > 0) {
      state.bannerTimer -= Math.min(0.1, accumulator);
      if (state.bannerTimer <= 0) state.banner = null;
    }
    if (state.screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepWorld(world, STEP);
        consumeEvents();
        updateGoal(world, state.goal);
        if (state.goal && state.goal.done && !state.goal.announced) {
          state.goal.announced = true;
          playWin();
          showBanner('GOAL!', [state.goal.text, `Score ${state.score} — keep building.`], 'Press Clear to play the scene again', 5);
          announce(state.goal.text);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, {
      screen: state.screen,
      banner: state.banner,
      plankPreview: plankPreview(toolState, input.pointer),
    });
    updateHud();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.screen === SCREEN_PLAY) state.screen = SCREEN_PAUSED;
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
