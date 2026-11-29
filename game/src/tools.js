// The tools: what a pointer press does for each toolbar tool. Spawning drops a part
// under the cursor, the plank drags from one end to the other, grab holds the nearest
// particle to the pointer with a spring, erase deletes the part under the cursor, and
// clicking a bomb sets it off.
import { MAX_SHAPES } from './config.js';
import {
  addShape, createConstraint, createParticle, removeShape, shapeAt, shapeCentre,
} from './physics.js';
import { detonateBomb, spawnBall, spawnBomb, spawnCrate, spawnPlank, spawnWheel, spawnWrecker } from './parts.js';
import { playBoom, playPop } from './audio.js';

export function createToolState() {
  return {
    tool: 'ball',
    plankStart: null,
    grabbed: null,
    grabConstraint: null,
    grabParticle: null,
  };
}

function countShapes(world) {
  return world.shapes.length;
}

function trySpawn(world, shape) {
  if (!shape) return false;
  if (countShapes(world) > MAX_SHAPES) {
    removeShape(world, world.shapes[0]);
  }
  playPop();
  return true;
}

export function toolDown(toolState, world, x, y, rng) {
  const tool = toolState.tool;
  if (tool === 'ball') {
    trySpawn(world, spawnBall(world, x, y, 20, false));
  } else if (tool === 'crate') {
    trySpawn(world, spawnCrate(world, x, y, 56, 0));
  } else if (tool === 'plank') {
    toolState.plankStart = { x, y };
  } else if (tool === 'wheel') {
    trySpawn(world, spawnWheel(world, x, y, 26));
  } else if (tool === 'bomb') {
    // A click on an existing bomb sets it off; anywhere else plants a new one.
    const shape = shapeAt(world, x, y, 26);
    if (shape && shape.kind === 'bomb') {
      detonateBomb(world, shape, rng);
      playBoom();
    } else {
      trySpawn(world, spawnBomb(world, x, y));
    }
  } else if (tool === 'wrecker') {
    const anchorY = 34;
    trySpawn(world, spawnWrecker(world, x, anchorY, x + 40, Math.min(y, 320)));
  } else if (tool === 'grab') {
    let best = null;
    let bestDistance = 34;
    for (const particle of world.particles) {
      if (particle.inv === 0) continue;
      const distance = Math.hypot(particle.x - x, particle.y - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = particle;
      }
    }
    if (best) {
      const mouse = createParticle(x, y, 4, 0);
      world.particles.push(mouse);
      toolState.grabParticle = mouse;
      toolState.grabConstraint = createConstraint(mouse, best, 0.4);
      world.constraints.push(toolState.grabConstraint);
      toolState.grabbed = best;
    }
  } else if (tool === 'erase') {
    const shape = shapeAt(world, x, y, 30);
    if (shape) {
      removeShape(world, shape);
      playPop();
    }
  }
}

export function toolDrag(toolState, world, x, y) {
  if (toolState.grabParticle) {
    toolState.grabParticle.x = x;
    toolState.grabParticle.y = y;
    toolState.grabParticle.px = x;
    toolState.grabParticle.py = y;
  }
}

export function toolUp(toolState, world, x, y) {
  if (toolState.tool === 'plank' && toolState.plankStart) {
    const start = toolState.plankStart;
    const length = Math.hypot(x - start.x, y - start.y);
    if (length >= 24) {
      const shape = spawnPlank(world, start.x, start.y, x, y);
      if (shape) {
        trySpawn(world, shape);
      } else {
        // spawnPlank returned null for a too-short drag: nothing to keep.
        void 0;
      }
    }
    toolState.plankStart = null;
  }
  if (toolState.grabConstraint) {
    toolState.grabConstraint.dead = true;
    world.constraints = world.constraints.filter((c) => !c.dead);
    toolState.grabConstraint = null;
  }
  if (toolState.grabParticle) {
    toolState.grabParticle.dead = true;
    world.particles = world.particles.filter((p) => !p.dead);
    toolState.grabParticle = null;
    toolState.grabbed = null;
  }
}

/** The dashed line the renderer shows while a plank is being dragged out. */
export function plankPreview(toolState, pointer) {
  if (toolState.tool !== 'plank' || !toolState.plankStart || !pointer.down) return null;
  return {
    x1: toolState.plankStart.x, y1: toolState.plankStart.y,
    x2: pointer.x, y2: pointer.y,
  };
}

/** The test ball in the bridge scene gets a rolling start toward the far cliff. */
export function testBridgeBall(world) {
  const balls = world.shapes.filter((s) => s.kind === 'ball' && s.heavy);
  for (const ball of balls) {
    const particle = ball.particles[0];
    const centre = shapeCentre(ball);
    if (centre.x < 520) {
      particle.px = particle.x - 9;
      particle.py = particle.y;
    }
  }
}
