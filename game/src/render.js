// Drawing only: the world in, pixels out. A bright yard under a blue sky, materials
// with grain and shine so a part reads as wood, steel or rubber at a glance, dust and
// flashes for force, and the title and win banners drawn over the scene.
import { PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function drawSky(context, world, time) {
  const gradient = context.createLinearGradient(0, 0, 0, world.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.75, PALETTE.skyBottom);
  gradient.addColorStop(1, '#f4e3c2');
  context.fillStyle = gradient;
  context.fillRect(0, 0, world.width, world.height);
  // Sun with a soft halo.
  context.fillStyle = PALETTE.sun;
  context.beginPath();
  context.arc(1120, 90, 34, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = 'rgba(255,217,77,0.25)';
  context.beginPath();
  context.arc(1120, 90, 52, 0, Math.PI * 2);
  context.fill();
  // Clouds drift slowly with the clock.
  context.fillStyle = PALETTE.cloud;
  for (let index = 0; index < 4; index += 1) {
    const cx = ((index * 340 + time * 12) % (world.width + 240)) - 120;
    const cy = 70 + index * 46;
    context.beginPath();
    context.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    context.ellipse(cx + 44, cy + 8, 44, 16, 0, 0, Math.PI * 2);
    context.ellipse(cx - 46, cy + 9, 40, 14, 0, 0, Math.PI * 2);
    context.fill();
  }
  // Two hill ridges for depth.
  context.fillStyle = PALETTE.hillFar;
  context.beginPath();
  context.moveTo(0, world.groundY);
  context.quadraticCurveTo(320, world.groundY - 150, 640, world.groundY - 40);
  context.quadraticCurveTo(960, world.groundY - 130, world.width, world.groundY - 50);
  context.lineTo(world.width, world.groundY);
  context.closePath();
  context.fill();
  context.fillStyle = PALETTE.hillNear;
  context.beginPath();
  context.moveTo(0, world.groundY);
  context.quadraticCurveTo(260, world.groundY - 70, 560, world.groundY - 10);
  context.quadraticCurveTo(900, world.groundY - 80, world.width, world.groundY - 16);
  context.lineTo(world.width, world.groundY);
  context.closePath();
  context.fill();
}

function drawGround(context, world) {
  for (const segment of world.segments) {
    if (segment.kind === 'ground') {
      context.fillStyle = PALETTE.groundDirt;
      context.fillRect(segment.x1, segment.y1, segment.x2 - segment.x1, world.height - segment.y1);
      context.fillStyle = PALETTE.groundDirtDark;
      for (let x = segment.x1 + 18; x < segment.x2; x += 74) {
        context.beginPath();
        context.ellipse(x, segment.y1 + 34, 12, 6, 0.4, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = PALETTE.groundTop;
      context.fillRect(segment.x1, segment.y1, segment.x2 - segment.x1, 14);
      context.fillStyle = '#5d9c44';
      context.fillRect(segment.x1, segment.y1 + 14, segment.x2 - segment.x1, 4);
    } else if (segment.kind === 'rock') {
      const horizontal = Math.abs(segment.y2 - segment.y1) < Math.abs(segment.x2 - segment.x1);
      if (horizontal) {
        // A stone platform slab on two posts, down to the ground.
        const x = Math.min(segment.x1, segment.x2);
        const width = Math.abs(segment.x2 - segment.x1);
        const y = Math.min(segment.y1, segment.y2);
        context.fillStyle = PALETTE.rock;
        context.fillRect(x, y - 7, width, 14);
        context.fillStyle = PALETTE.rockDark;
        context.fillRect(x, y + 7, width, 4);
        context.fillRect(x + 8, y + 7, 10, world.groundY - (y + 7));
        context.fillRect(x + width - 18, y + 7, 10, world.groundY - (y + 7));
      } else {
        // A rock cliff face under a vertical segment line.
        context.fillStyle = PALETTE.rock;
        context.fillRect(Math.min(segment.x1, segment.x2) - 4, Math.min(segment.y1, segment.y2), 8, Math.abs(segment.y2 - segment.y1));
        context.fillStyle = PALETTE.rockDark;
        context.fillRect(Math.min(segment.x1, segment.x2) - 4, Math.min(segment.y1, segment.y2), 3, Math.abs(segment.y2 - segment.y1));
      }
    }
  }
}

function drawCrate(context, shape) {
  const [a, b, c, d] = shape.particles;
  context.beginPath();
  context.moveTo(a.x, a.y);
  context.lineTo(b.x, b.y);
  context.lineTo(c.x, c.y);
  context.lineTo(d.x, d.y);
  context.closePath();
  context.fillStyle = PALETTE.crate;
  context.fill();
  context.strokeStyle = PALETTE.woodDark;
  context.lineWidth = 3;
  context.stroke();
  // Cross planks and nails.
  context.strokeStyle = PALETTE.woodDark;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(a.x, a.y);
  context.lineTo(c.x, c.y);
  context.moveTo(b.x, b.y);
  context.lineTo(d.x, d.y);
  context.stroke();
  context.fillStyle = PALETTE.plankNail;
  for (const p of shape.particles) {
    context.beginPath();
    context.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    context.fill();
  }
}

function drawPlank(context, shape) {
  const [a, b] = shape.particles;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  context.save();
  context.translate(cx, cy);
  context.rotate(angle);
  context.fillStyle = PALETTE.wood;
  roundRect(context, -length / 2, -7, length, 14, 4);
  context.fill();
  context.strokeStyle = PALETTE.woodDark;
  context.lineWidth = 2;
  context.stroke();
  // Grain lines down the middle.
  context.strokeStyle = PALETTE.woodLight;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(-length / 2 + 8, -2);
  context.lineTo(length / 2 - 8, -2);
  context.moveTo(-length / 2 + 8, 3);
  context.lineTo(length / 2 - 8, 3);
  context.stroke();
  // Nail heads at both ends.
  context.fillStyle = PALETTE.plankNail;
  context.beginPath();
  context.arc(-length / 2 + 9, 0, 2.5, 0, Math.PI * 2);
  context.arc(length / 2 - 9, 0, 2.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawBall(context, shape) {
  const p = shape.particles[0];
  const gradient = context.createRadialGradient(
    p.x - shape.radius * 0.35, p.y - shape.radius * 0.4, shape.radius * 0.1,
    p.x, p.y, shape.radius,
  );
  gradient.addColorStop(0, PALETTE.metalLight);
  gradient.addColorStop(0.55, shape.heavy ? '#7d8894' : PALETTE.metal);
  gradient.addColorStop(1, PALETTE.metalDark);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(p.x, p.y, shape.radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = PALETTE.metalDark;
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = 'rgba(255,255,255,0.55)';
  context.beginPath();
  context.arc(p.x - shape.radius * 0.35, p.y - shape.radius * 0.4, shape.radius * 0.22, 0, Math.PI * 2);
  context.fill();
}

function drawWheel(context, shape) {
  const p = shape.particles[0];
  shape.spin = (shape.spin || 0) + (p.x - p.px) / shape.radius;
  context.fillStyle = PALETTE.rubber;
  context.beginPath();
  context.arc(p.x, p.y, shape.radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#17191c';
  context.lineWidth = 3;
  context.stroke();
  // Tread marks around the rim.
  context.strokeStyle = '#3d4148';
  context.lineWidth = 3;
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    context.beginPath();
    context.moveTo(p.x + Math.cos(angle) * (shape.radius - 3), p.y + Math.sin(angle) * (shape.radius - 3));
    context.lineTo(p.x + Math.cos(angle) * shape.radius, p.y + Math.sin(angle) * shape.radius);
    context.stroke();
  }
  // Hub and spokes that turn with the roll.
  context.fillStyle = PALETTE.metalLight;
  context.beginPath();
  context.arc(p.x, p.y, shape.radius * 0.42, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = PALETTE.metalDark;
  context.lineWidth = 2;
  for (let index = 0; index < 4; index += 1) {
    const angle = shape.spin + (index / 4) * Math.PI * 2;
    context.beginPath();
    context.moveTo(p.x, p.y);
    context.lineTo(p.x + Math.cos(angle) * shape.radius * 0.4, p.y + Math.sin(angle) * shape.radius * 0.4);
    context.stroke();
  }
}

function drawBomb(context, shape) {
  const p = shape.particles[0];
  context.fillStyle = PALETTE.bomb;
  context.beginPath();
  context.arc(p.x, p.y, shape.radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#000';
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = 'rgba(255,255,255,0.35)';
  context.beginPath();
  context.arc(p.x - 6, p.y - 7, 4, 0, Math.PI * 2);
  context.fill();
  // Fuse with a spark that flickers with the clock.
  const flicker = 3 + Math.sin(p.x + p.y + Date.now() / 90) * 1.5;
  context.strokeStyle = PALETTE.fuse;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(p.x + 6, p.y - shape.radius + 4);
  context.quadraticCurveTo(p.x + 16, p.y - shape.radius - 8, p.x + 22, p.y - shape.radius - 2);
  context.stroke();
  context.fillStyle = PALETTE.fireCore;
  context.beginPath();
  context.arc(p.x + 22, p.y - shape.radius - 2, flicker, 0, Math.PI * 2);
  context.fill();
}

function drawWrecker(context, shape) {
  const { anchor, ball } = shape;
  // Chain links from the crane down to the ball.
  context.strokeStyle = PALETTE.metalDark;
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(anchor.x, anchor.y);
  for (let index = 1; index < shape.particles.length - 1; index += 1) {
    context.lineTo(shape.particles[index].x, shape.particles[index].y);
  }
  context.lineTo(ball.x, ball.y);
  context.stroke();
  // The crane arm the chain hangs from.
  context.fillStyle = '#e8a33d';
  context.fillRect(anchor.x - 90, anchor.y - 26, 180, 16);
  context.fillStyle = '#c77f1a';
  context.fillRect(anchor.x - 90, anchor.y - 10, 180, 5);
  context.fillStyle = '#3a3a40';
  context.fillRect(anchor.x - 6, anchor.y - 26, 12, 26);
  const gradient = context.createRadialGradient(
    ball.x - 12, ball.y - 14, 4, ball.x, ball.y, shape.radius,
  );
  gradient.addColorStop(0, PALETTE.metalLight);
  gradient.addColorStop(0.6, PALETTE.metal);
  gradient.addColorStop(1, '#3c444d');
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(ball.x, ball.y, shape.radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#22262b';
  context.lineWidth = 3;
  context.stroke();
}

function drawShape(context, shape) {
  if (shape.kind === 'crate') drawCrate(context, shape);
  else if (shape.kind === 'plank') drawPlank(context, shape);
  else if (shape.kind === 'ball') drawBall(context, shape);
  else if (shape.kind === 'wheel') drawWheel(context, shape);
  else if (shape.kind === 'bomb') drawBomb(context, shape);
  else if (shape.kind === 'wrecker') drawWrecker(context, shape);
  else if (shape.kind === 'rubble') {
    // A snapped crate: its loose corners drawn as small wood chips.
    context.fillStyle = PALETTE.wood;
    for (const p of shape.particles) {
      context.beginPath();
      context.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2);
      context.fill();
    }
  }
}

function drawEffects(context, world) {
  for (const mote of world.dust) {
    const alpha = 1 - mote.age / mote.life;
    context.fillStyle = mote.color;
    context.globalAlpha = alpha * 0.8;
    context.beginPath();
    context.arc(mote.x, mote.y, mote.size * (0.6 + mote.age), 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  for (const flash of world.flashes) {
    const t = flash.age / flash.life;
    const radius = flash.radius * (0.4 + t);
    const gradient = context.createRadialGradient(flash.x, flash.y, 4, flash.x, flash.y, radius);
    gradient.addColorStop(0, `rgba(255,224,102,${0.95 * (1 - t)})`);
    gradient.addColorStop(0.5, `rgba(255,154,61,${0.7 * (1 - t)})`);
    gradient.addColorStop(1, 'rgba(255,154,61,0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawPlankPreview(context, preview) {
  if (!preview) return;
  context.strokeStyle = 'rgba(255,255,255,0.9)';
  context.lineWidth = 14;
  context.lineCap = 'round';
  context.setLineDash([10, 8]);
  context.beginPath();
  context.moveTo(preview.x1, preview.y1);
  context.lineTo(preview.x2, preview.y2);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = '#fff';
  context.font = 'bold 15px system-ui, sans-serif';
  context.textAlign = 'center';
  const length = Math.round(Math.hypot(preview.x2 - preview.x1, preview.y2 - preview.y1));
  context.fillText(`${length} px`, (preview.x1 + preview.x2) / 2, (preview.y1 + preview.y2) / 2 - 16);
}

function drawBanner(context, world, title, lines, prompt) {
  const width = 620;
  const height = 150 + lines.length * 30;
  const x = (world.width - width) / 2;
  const y = (world.height - height) / 2 - 40;
  context.fillStyle = 'rgba(17,22,32,0.88)';
  roundRect(context, x, y, width, height, 18);
  context.fill();
  context.strokeStyle = 'rgba(255,255,255,0.25)';
  context.lineWidth = 2;
  context.stroke();
  context.textAlign = 'center';
  context.fillStyle = '#ffd94d';
  context.font = 'bold 46px system-ui, sans-serif';
  context.fillText(title, world.width / 2, y + 62);
  context.fillStyle = '#eef1f5';
  context.font = '21px system-ui, sans-serif';
  for (let index = 0; index < lines.length; index += 1) {
    context.fillText(lines[index], world.width / 2, y + 104 + index * 30);
  }
  context.fillStyle = '#8be0a4';
  context.font = 'bold 19px system-ui, sans-serif';
  context.fillText(prompt, world.width / 2, y + height - 22);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');

  function resize() {
    // The canvas sits under the DOM toolbar, so its size is its own box, not the window.
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  }

  /** Paint one frame of the world, plus the title or win banner when one is up. */
  function draw(world, view) {
    // The canvas box can change size after boot (or be 0 at the very first paint):
    // re-check it every frame and resize before anything is drawn.
    const ratio = window.devicePixelRatio || 1;
    const wantWidth = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const wantHeight = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== wantWidth || canvas.height !== wantHeight) {
      canvas.width = wantWidth;
      canvas.height = wantHeight;
    }
    const scale = canvas.width / world.width;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#11141b';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (world.shake > 0.2) {
      const magnitude = world.shake;
      context.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
    }
    drawSky(context, world, world.time);
    drawGround(context, world);
    for (const shape of world.shapes) drawShape(context, shape);
    drawEffects(context, world);
    if (view.plankPreview) drawPlankPreview(context, view.plankPreview);
    if (view.screen === SCREEN_TITLE) {
      drawBanner(context, world, 'WRECKYARD', [
        'Build it. Break it. Build it better.',
        'Spawn parts, stack a tower, swing the wrecker.',
      ], 'Click anywhere to start');
    } else if (view.banner) {
      drawBanner(context, world, view.banner.title, view.banner.lines, view.banner.prompt);
    } else if (view.screen === SCREEN_PAUSED) {
      drawBanner(context, world, 'Paused', ['The yard will wait for you.'], 'Press P to resume');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
