// The four scenes: what is built when a scene loads, and what counts as winning it.
// Free Build has no win, only chaos points. Tower Takedown watches crates fall off
// the platform. Bridge the Gap waits for the player to span it and roll the test
// ball across. Domino Run counts dominoes that have tipped past 40 degrees.
import { addSegment, groundSegments, removeShape, shapeCentre } from './physics.js';
import { spawnBall, spawnCrate, spawnPlank, spawnWheel } from './parts.js';

export function loadScene(world, sceneId, rng) {
  for (const shape of [...world.shapes]) removeShape(world, shape);
  world.dust.length = 0;
  world.flashes.length = 0;
  world.events.length = 0;
  groundSegments(world);
  const goal = { scene: sceneId, progress: 0, done: false, text: '', detail: '' };

  if (sceneId === 'tower') {
    // A platform raised above the ground on the right, and a pyramid of crates
    // and planks on it. Its height is relative to the ground, so the scene fits
    // whatever window the game opens in.
    const platform = { x: 760, y: world.groundY - 120, width: 320, top: world.groundY - 132 };
    goal.platform = platform;
    addSegment(world, platform.x, platform.y, platform.x + platform.width, platform.y, 'rock');
    const baseY = platform.top;
    const crateSize = 56;
    const startX = platform.x + 40;
    for (let row = 0; row < 4; row += 1) {
      const count = 4 - row;
      for (let index = 0; index < count; index += 1) {
        const x = startX + index * crateSize + row * (crateSize / 2);
        const y = baseY - crateSize / 2 - row * crateSize;
        spawnCrate(world, x, y, crateSize, 0);
      }
      if (row < 3) {
        const plankY = baseY - (row + 1) * crateSize - 4;
        spawnPlank(world, startX - 10 + row * (crateSize / 2), plankY, startX + (4 - row) * crateSize + 10 + row * (crateSize / 2), plankY);
      }
    }
    goal.text = 'Knock the tower off its platform';
    goal.detail = '0% down';
    goal.target = 0.8;
  } else if (sceneId === 'bridge') {
    // The ground ends, a gap opens, and a cliff waits on the other side.
    world.segments.length = 0;
    addSegment(world, 0, world.groundY, 520, world.groundY, 'ground');
    addSegment(world, 760, world.groundY, world.width, world.groundY, 'ground');
    addSegment(world, 520, world.groundY, 520, world.groundY + 80, 'rock');
    addSegment(world, 760, world.groundY, 760, world.groundY + 80, 'rock');
    spawnBall(world, 120, world.groundY - 60, 22, true);
    goal.text = 'Build a bridge, then press Test Ball';
    goal.detail = 'gap 240 wide';
    goal.target = 1;
  } else if (sceneId === 'domino') {
    const size = 52;
    const startX = 180;
    const gap = 46;
    for (let index = 0; index < 14; index += 1) {
      const x = startX + index * gap;
      const top = { x, y: world.groundY - size };
      const bottom = { x, y: world.groundY - 4 };
      spawnPlank(world, top.x, top.y, bottom.x, bottom.y);
    }
    spawnBall(world, 110, world.groundY - 24, 20, true);
    goal.text = 'Tip the first domino — topple them all';
    goal.detail = '0 / 14 down';
    goal.target = 1;
  } else {
    // Free Build: a starter pile so the yard never looks empty.
    spawnCrate(world, 300, world.groundY - 28, 56, 0.1);
    spawnCrate(world, 360, world.groundY - 28, 56, -0.08);
    spawnCrate(world, 330, world.groundY - 84, 56, 0.05);
    spawnPlank(world, 280, world.groundY - 116, 390, world.groundY - 116);
    spawnBall(world, 700, world.groundY - 120, 20, false);
    spawnWheel(world, 900, world.groundY - 26, 26);
    goal.text = 'Build anything. Chaos earns points.';
    goal.detail = '';
    goal.target = 0;
  }
  return goal;
}

function crateAngle(crate) {
  const [a, b] = crate.particles;
  return Math.atan2(b.y - a.y, b.x - a.x);
}

export function updateGoal(world, goal) {
  if (!goal || goal.done) return goal;
  if (goal.scene === 'tower') {
    const platform = goal.platform;
    const crates = world.shapes.filter((s) => s.kind === 'crate' || s.kind === 'rubble');
    const total = crates.length || 1;
    let down = 0;
    for (const crate of crates) {
      const centre = shapeCentre(crate);
      const offPlatform = centre.x < platform.x - 10 || centre.x > platform.x + platform.width + 10;
      const onGround = centre.y > platform.y + 30;
      if (offPlatform || onGround) down += 1;
    }
    goal.progress = down / total;
    goal.detail = `${Math.round(goal.progress * 100)}% down`;
    if (goal.progress >= goal.target) {
      goal.done = true;
      goal.text = 'Tower down! The yard is yours.';
    }
  } else if (goal.scene === 'bridge') {
    // The test ball is the heavy one; it wins when it rests past the far cliff.
    const balls = world.shapes.filter((s) => s.kind === 'ball' && s.heavy);
    for (const ball of balls) {
      const centre = shapeCentre(ball);
      if (centre.x > 780 && centre.y > world.groundY - 40) {
        goal.progress = 1;
        goal.done = true;
        goal.text = 'Bridge holds! The ball made it across.';
      }
    }
  } else if (goal.scene === 'domino') {
    const planks = world.shapes.filter((s) => s.kind === 'plank');
    let down = 0;
    for (const plank of planks) {
      const [a, b] = plank.particles;
      const angle = Math.abs(Math.atan2(b.y - a.y, b.x - a.x));
      const tilt = Math.min(angle, Math.PI - angle);
      if (tilt > 0.7) down += 1;
    }
    goal.progress = planks.length ? down / planks.length : 0;
    goal.detail = `${down} / ${planks.length} down`;
    if (planks.length > 0 && down === planks.length) {
      goal.done = true;
      goal.text = 'Perfect chain! Every domino fell.';
    }
  }
  return goal;
}

export { crateAngle };
