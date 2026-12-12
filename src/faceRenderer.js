import { ROBOT_COLORS } from './constants.js';

function getAccentHex(colorId) {
  const found = ROBOT_COLORS.find((c) => c.id === colorId);
  return found ? found.hex : ROBOT_COLORS[0].hex;
}

/**
 * Draws the robot's LED face screen onto a 2D canvas.
 * Shared between the 3D CanvasTexture and UI live previews.
 */
export function drawRobotFaceScreen(ctx, size, config, reaction = null) {
  const accent = getAccentHex(config.colorId);
  const expr = reaction || config.expression || 'happy';

  ctx.clearRect(0, 0, size, size);

  // Dark OLED screen backdrop
  ctx.fillStyle = '#0b1222';
  ctx.fillRect(0, 0, size, size);

  // Subtle scanline / visor glow
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.45,
    size * 0.08,
    size * 0.5,
    size * 0.5,
    size * 0.65
  );
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  grad.addColorStop(1, 'rgba(11, 18, 34, 0.95)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const eyeColor =
    expr === 'wipeout'
      ? '#ff4d6d'
      : expr === 'coin' || expr === 'clear'
        ? '#ffd166'
        : expr === 'powerup'
          ? '#4ade80'
          : expr === 'close_call'
            ? '#fb923c'
            : accent;

  ctx.strokeStyle = eyeColor;
  ctx.fillStyle = eyeColor;
  ctx.lineWidth = Math.max(4, size * 0.065);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lx = size * 0.31;
  const rx = size * 0.69;
  const ey = size * 0.42;
  const my = size * 0.72;

  if (expr === 'wipeout') {
    // X_X eyes + dizzy wavy mouth
    const r = size * 0.095;
    for (const cx of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(cx - r, ey - r);
      ctx.lineTo(cx + r, ey + r);
      ctx.moveTo(cx + r, ey - r);
      ctx.lineTo(cx - r, ey + r);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(size * 0.32, my + size * 0.03);
    ctx.quadraticCurveTo(size * 0.41, my - size * 0.06, size * 0.5, my + size * 0.02);
    ctx.quadraticCurveTo(size * 0.59, my + size * 0.09, size * 0.68, my - size * 0.02);
    ctx.stroke();
    return;
  }

  if (expr === 'close_call') {
    // Wide shocked O_O eyes + small O mouth
    for (const cx of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(cx, ey, size * 0.105, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, ey, size * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(size * 0.5, my, size * 0.065, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (expr === 'coin' || expr === 'clear') {
    // Joyful ^ ^ arched eyes + wide celebratory smile
    for (const cx of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(cx, ey + size * 0.04, size * 0.105, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(size * 0.5, my - size * 0.06, size * 0.16, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    if (expr === 'clear') {
      // Sparkles
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(size * 0.16, size * 0.22, size * 0.03, 0, Math.PI * 2);
      ctx.arc(size * 0.84, size * 0.22, size * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (expr === 'powerup') {
    // Glowing star/diamond eyes + hyped grin
    for (const cx of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(cx, ey - size * 0.12);
      ctx.lineTo(cx + size * 0.08, ey);
      ctx.lineTo(cx, ey + size * 0.12);
      ctx.lineTo(cx - size * 0.08, ey);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(size * 0.5, my - size * 0.05, size * 0.15, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    return;
  }

  if (expr === 'determined') {
    // Angled fierce brows + glowing pill eyes + smirk
    ctx.beginPath();
    ctx.moveTo(lx - size * 0.11, ey - size * 0.12);
    ctx.lineTo(lx + size * 0.1, ey - size * 0.03);
    ctx.moveTo(rx + size * 0.11, ey - size * 0.12);
    ctx.lineTo(rx - size * 0.1, ey - size * 0.03);
    ctx.stroke();

    ctx.fillRect(lx - size * 0.075, ey - size * 0.01, size * 0.15, size * 0.1);
    ctx.fillRect(rx - size * 0.075, ey - size * 0.01, size * 0.15, size * 0.1);

    ctx.beginPath();
    ctx.moveTo(size * 0.36, my + size * 0.02);
    ctx.quadraticCurveTo(size * 0.54, my + size * 0.06, size * 0.66, my - size * 0.04);
    ctx.stroke();
    return;
  }

  if (expr === 'cool') {
    // Sleek wrap-around shades bar + chill smile
    ctx.fillStyle = eyeColor;
    ctx.fillRect(size * 0.14, ey - size * 0.09, size * 0.31, size * 0.15);
    ctx.fillRect(size * 0.55, ey - size * 0.09, size * 0.31, size * 0.15);
    ctx.fillRect(size * 0.44, ey - size * 0.05, size * 0.12, size * 0.05);

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(size * 0.18, ey - size * 0.06, size * 0.09, size * 0.035);
    ctx.fillRect(size * 0.59, ey - size * 0.06, size * 0.09, size * 0.035);
    ctx.globalAlpha = 1;

    ctx.beginPath();
    ctx.moveTo(size * 0.37, my);
    ctx.quadraticCurveTo(size * 0.52, my + size * 0.08, size * 0.65, my - size * 0.02);
    ctx.stroke();
    return;
  }

  if (expr === 'playful') {
    // Left eye wide circle, right eye cheerful wink + cheeky grin
    ctx.beginPath();
    ctx.arc(lx, ey, size * 0.095, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx - size * 0.025, ey - size * 0.025, size * 0.028, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(rx, ey + size * 0.02, size * 0.095, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(size * 0.5, my - size * 0.05, size * 0.14, 0.15 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    return;
  }

  // Default: 'happy'
  for (const cx of [lx, rx]) {
    ctx.beginPath();
    ctx.arc(cx, ey, size * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - size * 0.025, ey - size * 0.03, size * 0.028, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeColor;
  }

  ctx.beginPath();
  ctx.arc(size * 0.5, my - size * 0.06, size * 0.145, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

/**
 * Draws a full stylized robot head portrait (head silhouette + face screen)
 * for the Main Menu and Robot Face Customizer UI canvases.
 */
export function drawRobotHeadPortrait(canvas, config, reaction = null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const accent = getAccentHex(config.colorId);

  ctx.clearRect(0, 0, w, h);

  // Soft radial backdrop glow
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.1, w * 0.5, h * 0.5, w * 0.5);
  bg.addColorStop(0, 'rgba(255,255,255,0.12)');
  bg.addColorStop(1, 'rgba(15,23,42,0.0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.54;
  const shape = config.headShape || 'boxy';

  // Antenna / Crest details behind head
  ctx.fillStyle = accent;
  if (shape === 'boxy') {
    ctx.fillRect(cx - 4, h * 0.08, 8, h * 0.16);
    ctx.beginPath();
    ctx.arc(cx, h * 0.08, 8, 0, Math.PI * 2);
    ctx.fill();
    // Side ear bolts
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(w * 0.09, cy - 16, 14, 32);
    ctx.fillRect(w * 0.91 - 14, cy - 16, 14, 32);
  } else if (shape === 'round') {
    // Twin glowing ring ears
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w * 0.14, cy, 16, 0, Math.PI * 2);
    ctx.arc(w * 0.86, cy, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'visor') {
    // Sleek cyber fin on top
    ctx.beginPath();
    ctx.moveTo(cx - 10, h * 0.22);
    ctx.lineTo(cx, h * 0.06);
    ctx.lineTo(cx + 14, h * 0.22);
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'mecha') {
    // Twin mecha horn crests
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.28);
    ctx.lineTo(w * 0.14, h * 0.08);
    ctx.lineTo(w * 0.36, h * 0.22);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w * 0.76, h * 0.28);
    ctx.lineTo(w * 0.86, h * 0.08);
    ctx.lineTo(w * 0.64, h * 0.22);
    ctx.closePath();
    ctx.fill();
  }

  // Head shell silhouette
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;

  const shellW = w * 0.66;
  const shellH = h * 0.58;
  const x0 = cx - shellW / 2;
  const y0 = cy - shellH / 2;

  ctx.beginPath();
  if (shape === 'round') {
    ctx.arc(cx, cy, shellW * 0.52, 0, Math.PI * 2);
  } else if (shape === 'mecha') {
    ctx.moveTo(x0 + 18, y0);
    ctx.lineTo(x0 + shellW - 18, y0);
    ctx.lineTo(x0 + shellW + 6, cy + 6);
    ctx.lineTo(x0 + shellW - 16, y0 + shellH);
    ctx.lineTo(x0 + 16, y0 + shellH);
    ctx.lineTo(x0 - 6, cy + 6);
    ctx.closePath();
  } else if (shape === 'visor') {
    ctx.roundRect(x0 - 4, y0 + 6, shellW + 8, shellH - 8, 28);
  } else {
    ctx.roundRect(x0, y0, shellW, shellH, 14);
  }
  ctx.fill();
  ctx.stroke();

  // Inner face screen
  const scrW = shellW * 0.78;
  const scrH = shellH * 0.72;
  const scrX = cx - scrW / 2;
  const scrY = cy - scrH / 2;

  if (!drawRobotHeadPortrait._offscreen) {
    drawRobotHeadPortrait._offscreen = document.createElement('canvas');
    drawRobotHeadPortrait._offscreen.width = 128;
    drawRobotHeadPortrait._offscreen.height = 128;
  }
  const off = drawRobotHeadPortrait._offscreen;
  drawRobotFaceScreen(off.getContext('2d'), 128, config, reaction);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(scrX, scrY, scrW, scrH, shape === 'round' ? 22 : 10);
  ctx.clip();
  ctx.drawImage(off, scrX, scrY, scrW, scrH);
  ctx.restore();
}
