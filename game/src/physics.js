// The physics core: verlet particles joined by distance constraints. A part (ball,
// crate, plank, wheel, bomb) is a shape made of one or more particles; the solver
// moves particles, pulls constraints back to their rest length, then pushes overlapping
// things apart. No library, no canvas here — pure numbers in, impacts out.
import {
  AIR_DAMPING, CONSTRAINT_PASSES, GRAVITY_EARTH, GROUND_FRICTION, SUBSTEPS,
} from './config.js';

let nextShapeId = 1;

export function createParticle(x, y, radius, invMass) {
  return {
    x, y, px: x, py: y, r: radius, inv: invMass, shape: null, dead: false,
  };
}

export function createConstraint(a, b, stiffness) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), stiff: stiffness, dead: false };
}

export function createWorld(width, height) {
  return {
    width, height,
    gravity: GRAVITY_EARTH,
    wind: 0,
    groundY: height - 80,
    particles: [],
    constraints: [],
    shapes: [],
    // Static segments the particles collide with: the ground and the cliffs.
    segments: [],
    dust: [],
    flashes: [],
    events: [],
    shake: 0,
    time: 0,
  };
}

export function addSegment(world, x1, y1, x2, y2, kind) {
  const segment = { x1, y1, x2, y2, kind: kind || 'ground' };
  world.segments.push(segment);
  return segment;
}

export function groundSegments(world) {
  world.segments.length = 0;
  addSegment(world, 0, world.groundY, world.width, world.groundY, 'ground');
}

export function addShape(world, shape) {
  shape.id = nextShapeId;
  nextShapeId += 1;
  for (const particle of shape.particles) {
    particle.shape = shape;
    world.particles.push(particle);
  }
  for (const constraint of shape.constraints) world.constraints.push(constraint);
  world.shapes.push(shape);
  return shape;
}

export function removeShape(world, shape) {
  shape.dead = true;
  for (const particle of shape.particles) particle.dead = true;
  for (const constraint of shape.constraints) constraint.dead = true;
  world.particles = world.particles.filter((p) => !p.dead);
  world.constraints = world.constraints.filter((c) => !c.dead);
  world.shapes = world.shapes.filter((s) => s !== shape);
}

export function shapeAt(world, x, y, slack) {
  let best = null;
  let bestDistance = (slack || 28) + 1;
  for (const particle of world.particles) {
    if (particle.inv === 0) continue;
    const distance = Math.hypot(particle.x - x, particle.y - y) - particle.r;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = particle.shape;
    }
  }
  return best;
}

export function shapeCentre(shape) {
  let x = 0;
  let y = 0;
  for (const particle of shape.particles) {
    x += particle.x;
    y += particle.y;
  }
  const count = shape.particles.length || 1;
  return { x: x / count, y: y / count };
}

export function pushDust(world, x, y, count, power, color, rng) {
  for (let index = 0; index < count; index += 1) {
    const angle = (rng ? rng() : Math.random()) * Math.PI * 2;
    const speed = (rng ? rng() : Math.random()) * power;
    world.dust.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - power * 0.25,
      life: 0.5 + (rng ? rng() : Math.random()) * 0.5,
      age: 0,
      size: 2 + (rng ? rng() : Math.random()) * 4,
      color: color || '#cbb59a',
    });
  }
  if (world.dust.length > 400) world.dust.splice(0, world.dust.length - 400);
}

function integrate(world, dt) {
  const gravityStep = world.gravity * dt * dt;
  const windStep = world.wind * dt * dt;
  for (const particle of world.particles) {
    if (particle.inv === 0) continue;
    let vx = (particle.x - particle.px) * AIR_DAMPING;
    let vy = (particle.y - particle.py) * AIR_DAMPING;
    // Cap the speed per substep: a particle faster than twice its own radius
    // can jump clean through a segment in one substep and fall through the floor.
    const speed = Math.hypot(vx, vy);
    const maxStep = 12;
    if (speed > maxStep) {
      vx = (vx / speed) * maxStep;
      vy = (vy / speed) * maxStep;
    }
    particle.px = particle.x;
    particle.py = particle.y;
    particle.x += vx + windStep;
    particle.y += vy + gravityStep;
  }
}

function solveConstraints(world) {
  for (let pass = 0; pass < CONSTRAINT_PASSES; pass += 1) {
    for (const constraint of world.constraints) {
      const { a, b } = constraint;
      if (a.dead || b.dead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance === 0) continue;
      const difference = (distance - constraint.rest) / distance;
      const totalInv = a.inv + b.inv;
      if (totalInv === 0) continue;
      const pull = difference * constraint.stiff;
      const ax = dx * pull * (a.inv / totalInv);
      const ay = dy * pull * (a.inv / totalInv);
      const bx = dx * pull * (b.inv / totalInv);
      const by = dy * pull * (b.inv / totalInv);
      a.x += ax;
      a.y += ay;
      b.x -= bx;
      b.y -= by;
    }
  }
}

function collideParticles(world) {
  const particles = world.particles;
  for (let i = 0; i < particles.length; i += 1) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j += 1) {
      const b = particles[j];
      if (a.shape === b.shape) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDistance = a.r + b.r;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq >= minDistance * minDistance || distanceSq === 0) continue;
      const distance = Math.sqrt(distanceSq);
      const nx = dx / distance;
      const ny = dy / distance;
      const overlap = minDistance - distance;
      const totalInv = a.inv + b.inv;
      if (totalInv === 0) continue;
      const pushA = overlap * (a.inv / totalInv);
      const pushB = overlap * (b.inv / totalInv);
      a.x -= nx * pushA;
      a.y -= ny * pushA;
      b.x += nx * pushB;
      b.y += ny * pushB;
      // The closing speed along the normal is the impact: report it, the caller
      // turns hard ones into dust, sound and points.
      const avx = a.x - a.px;
      const avy = a.y - a.py;
      const bvx = b.x - b.px;
      const bvy = b.y - b.py;
      const closing = (bvx - avx) * nx + (bvy - avy) * ny;
      if (closing > 2.2) {
        world.events.push({
          x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: closing * 60, kind: 'hit',
        });
      }
    }
  }
}

function collideSegment(world, particle, segment) {
  const dx = segment.x2 - segment.x1;
  const dy = segment.y2 - segment.y1;
  const lengthSq = dx * dx + dy * dy;
  let t = 0;
  if (lengthSq > 0) {
    t = ((particle.x - segment.x1) * dx + (particle.y - segment.y1) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
  }
  const closestX = segment.x1 + dx * t;
  const closestY = segment.y1 + dy * t;
  const ox = particle.x - closestX;
  const oy = particle.y - closestY;
  const distance = Math.hypot(ox, oy);
  if (distance >= particle.r || distance === 0) return;
  const nx = ox / distance;
  const ny = oy / distance;
  const overlap = particle.r - distance;
  particle.x += nx * overlap;
  particle.y += ny * overlap;
  // Friction drags the tangential velocity down on contact.
  const vx = particle.x - particle.px;
  const vy = particle.y - particle.py;
  const normalSpeed = vx * nx + vy * ny;
  if (normalSpeed < 0) {
    particle.px = particle.x - (vx - nx * normalSpeed) * (1 - GROUND_FRICTION * 0.4) - nx * normalSpeed * 0.25;
    particle.py = particle.y - (vy - ny * normalSpeed) * (1 - GROUND_FRICTION * 0.4) - ny * normalSpeed * 0.25;
  }
  const impact = -normalSpeed * 60;
  if (impact > 2.2) {
    world.events.push({ x: particle.x, y: particle.y, power: impact, kind: 'hit' });
  }
}

function collideWorld(world) {
  collideParticles(world);
  for (const particle of world.particles) {
    if (particle.inv === 0) continue;
    for (const segment of world.segments) collideSegment(world, particle, segment);
    // Side walls: a soft clamp, so nothing ever leaves the yard.
    if (particle.x < particle.r) {
      particle.x = particle.r;
    } else if (particle.x > world.width - particle.r) {
      particle.x = world.width - particle.r;
    }
    if (particle.y < -600) {
      particle.y = -600;
      particle.py = particle.y;
    }
  }
}

export function stepWorld(world, dt) {
  world.events.length = 0;
  const subDt = dt / SUBSTEPS;
  for (let sub = 0; sub < SUBSTEPS; sub += 1) {
    integrate(world, subDt);
    solveConstraints(world);
    collideWorld(world);
  }
  for (let index = world.dust.length - 1; index >= 0; index -= 1) {
    const mote = world.dust[index];
    mote.age += dt;
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.vy += 300 * dt;
    if (mote.age >= mote.life) world.dust.splice(index, 1);
  }
  for (let index = world.flashes.length - 1; index >= 0; index -= 1) {
    world.flashes[index].age += dt;
    if (world.flashes[index].age >= world.flashes[index].life) world.flashes.splice(index, 1);
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  world.time += dt;
}
