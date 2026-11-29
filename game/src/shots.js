// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh scene for a fixed number of steps, so the frame is what a short
// game really looks like and the same seed always gives the same frame. Impacts during
// the staging raise dust the same way live play does.
import { STEP } from './config.js';
import { pushDust, stepWorld } from './physics.js';
import { detonateBomb, spawnBall, spawnBomb, spawnPlank, spawnWrecker } from './parts.js';
import { loadScene, updateGoal } from './scenes.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { makeRng } from './random.js';

function runSteps(world, steps, rng) {
  for (let index = 0; index < steps; index += 1) {
    stepWorld(world, STEP);
    for (const event of world.events) {
      if (event.power > 320) pushDust(world, event.x, event.y, 3, 160, '#cbb59a', rng);
    }
  }
}

function swingWreckerInto(world, anchorX, ballX, ballY, speed) {
  const wrecker = spawnWrecker(world, anchorX, 34, ballX, ballY);
  const ball = wrecker.ball;
  ball.px = ball.x - speed;
  ball.py = ball.y;
  return wrecker;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * banner to show (or null). The caller owns the world; this only stages it.
 */
export function stageShot(name, world, seed) {
  const rng = makeRng(seed || 1);
  if (name === 'play') {
    const goal = loadScene(world, 'tower', rng);
    swingWreckerInto(world, 620, 470, 300, 13);
    runSteps(world, 150, rng);
    updateGoal(world, goal);
    return { screen: SCREEN_PLAY, banner: null, goal };
  }
  if (name === 'end') {
    const goal = loadScene(world, 'tower', rng);
    swingWreckerInto(world, 620, 470, 300, 15);
    runSteps(world, 40, rng);
    const bomb = spawnBomb(world, 900, world.groundY - 170);
    detonateBomb(world, bomb, rng);
    runSteps(world, 260, rng);
    updateGoal(world, goal);
    const percent = Math.round(goal.progress * 100);
    return {
      screen: SCREEN_PLAY,
      banner: {
        title: 'TOWER DOWN!',
        lines: [`${percent}% of the tower is off its platform`, 'Score the wreck, then build it taller.'],
        prompt: 'Wreckyard — build it, break it, build it better',
      },
      goal,
    };
  }
  // start: the free-build yard with parts mid-flight, under the title banner.
  const goal = loadScene(world, 'free', rng);
  spawnBall(world, 520, 140, 20, false);
  spawnBall(world, 640, 90, 20, false);
  spawnBall(world, 760, 160, 20, true);
  spawnPlank(world, 420, 300, 560, 260);
  runSteps(world, 72, rng);
  return { screen: SCREEN_TITLE, banner: null, goal };
}
