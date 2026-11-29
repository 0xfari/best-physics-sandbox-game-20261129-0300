// Part factories: every thing a player can spawn, built from the physics core's
// particles and constraints. A ball is one heavy particle, a crate is four corners
// held square by edges and diagonals, a plank is two ends held apart, a wheel rolls
// on one particle, a bomb is a ball that goes boom, a wrecker is a heavy ball hung
// from the crane on a chain of small links.
import { BOMB_BREAK_RADIUS, BOMB_IMPULSE, BOMB_RADIUS, PALETTE } from './config.js';
import { addShape, createConstraint, createParticle, pushDust, removeShape, shapeCentre } from './physics.js';

function baseShape(kind, particles, constraints, props) {
  return Object.assign({ kind, particles, constraints, dead: false }, props || {});
}

export function spawnBall(world, x, y, radius, heavy) {
  const particle = createParticle(x, y, radius || 20, heavy ? 0.35 : 1);
  const shape = baseShape('ball', [particle], [], { radius: radius || 20, heavy: !!heavy });
  return addShape(world, shape);
}

export function spawnCrate(world, x, y, size, angle) {
  const half = (size || 56) / 2;
  const cos = Math.cos(angle || 0);
  const sin = Math.sin(angle || 0);
  const corners = [
    [-half, -half], [half, -half], [half, half], [-half, half],
  ].map(([cx, cy]) => createParticle(
    x + cx * cos - cy * sin,
    y + cx * sin + cy * cos,
    7, 1,
  ));
  const constraints = [];
  for (let index = 0; index < 4; index += 1) {
    constraints.push(createConstraint(corners[index], corners[(index + 1) % 4], 1));
  }
  constraints.push(createConstraint(corners[0], corners[2], 1));
  constraints.push(createConstraint(corners[1], corners[3], 1));
  const shape = baseShape('crate', corners, constraints, { size: size || 56 });
  return addShape(world, shape);
}

export function spawnPlank(world, x1, y1, x2, y2) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 24) return null;
  const a = createParticle(x1, y1, 8, 1);
  const b = createParticle(x2, y2, 8, 1);
  const shape = baseShape('plank', [a, b], [createConstraint(a, b, 1)], {
    thickness: 14, length,
  });
  return addShape(world, shape);
}

export function spawnWheel(world, x, y, radius) {
  const particle = createParticle(x, y, radius || 26, 1);
  const shape = baseShape('wheel', [particle], [], {
    radius: radius || 26, spin: 0,
  });
  return addShape(world, shape);
}

export function spawnBomb(world, x, y) {
  const particle = createParticle(x, y, 18, 1);
  const shape = baseShape('bomb', [particle], [], { radius: 18, fuse: 0 });
  return addShape(world, shape);
}

export function spawnWrecker(world, anchorX, anchorY, ballX, ballY) {
  const links = 7;
  const particles = [];
  const constraints = [];
  const anchor = createParticle(anchorX, anchorY, 6, 0);
  particles.push(anchor);
  let previous = anchor;
  for (let index = 1; index <= links; index += 1) {
    const t = index / links;
    const link = createParticle(
      anchorX + (ballX - anchorX) * t,
      anchorY + (ballY - anchorY) * t,
      5, 1,
    );
    particles.push(link);
    constraints.push(createConstraint(previous, link, 1));
    previous = link;
  }
  const ball = createParticle(ballX, ballY, 34, 0.22);
  particles.push(ball);
  constraints.push(createConstraint(previous, ball, 1));
  const shape = baseShape('wrecker', particles, constraints, {
    anchor, ball, radius: 34,
  });
  return addShape(world, shape);
}

/** A bomb goes off: a radial shove, nearby wood snaps, dust, smoke, a flash, a shake. */
export function detonateBomb(world, bomb, rng) {
  const centre = shapeCentre(bomb);
  removeShape(world, bomb);
  world.flashes.push({ x: centre.x, y: centre.y, radius: BOMB_RADIUS, age: 0, life: 0.28 });
  world.shake = Math.min(14, world.shake + 11);
  for (const particle of world.particles) {
    const dx = particle.x - centre.x;
    const dy = particle.y - centre.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= BOMB_RADIUS || particle.inv === 0 || distance === 0) continue;
    const falloff = 1 - distance / BOMB_RADIUS;
    const shove = BOMB_IMPULSE * falloff * 0.016;
    particle.px -= (dx / distance) * shove;
    particle.py -= (dy / distance) * shove - shove * 0.35;
  }
  for (const shape of [...world.shapes]) {
    if (shape.kind !== 'plank' && shape.kind !== 'crate') continue;
    const at = shapeCentre(shape);
    if (Math.hypot(at.x - centre.x, at.y - centre.y) > BOMB_BREAK_RADIUS) continue;
    for (const constraint of shape.constraints) constraint.dead = true;
    world.constraints = world.constraints.filter((c) => !c.dead);
    if (shape.kind === 'crate') {
      // A snapped crate becomes loose corners; the particles stay, the box is gone.
      shape.kind = 'rubble';
    }
  }
  pushDust(world, centre.x, centre.y, 26, 340, PALETTE.smoke, rng);
  pushDust(world, centre.x, centre.y, 14, 520, PALETTE.fire, rng);
  world.events.push({ x: centre.x, y: centre.y, power: 900, kind: 'boom' });
}
