// Everything the eye sees, drawn on one canvas: the dock's sky and water, the
// skiff and its harpoons, the three hazards, the pearls, the sparks, the HUD with
// score on top, lives in the corner and the wave, and the title, pause and game
// over screens. No images: every sprite is drawn from shapes.

import { FIELD, FONT, PALETTE, TOOLS, FLARE_RADIUS } from './config.js';
import { KIND_GULL, KIND_MINE, KIND_PEARL, KIND_WISP } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A renderer over `canvas`: draw(state, screen, best) paints one frame. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = FIELD.width * DPR;
  canvas.height = FIELD.height * DPR;

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  function text(str, x, y, size, color, align, weight) {
    ctx.font = `${weight || 700} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  /** The dock's sky, moon, rooftops, water and the far pier: one skyline per dock. */
  function drawHarbour(dock, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.waterY);
    sky.addColorStop(0, dock.sky);
    sky.addColorStop(1, '#0b0f1a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.waterY);
    // Moon.
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath();
    ctx.arc(1120, 90, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dock.sky;
    ctx.beginPath();
    ctx.arc(1108, 82, 30, 0, Math.PI * 2);
    ctx.fill();
    // Rooftops and masts along the far shore, in the dock's accent.
    ctx.fillStyle = '#0a0d16';
    for (let i = 0; i < 9; i += 1) {
      const x = i * 150 + 20;
      const h = 60 + ((i * 37) % 70);
      ctx.fillRect(x, FIELD.waterY - h, 110, h);
      ctx.fillRect(x + 48, FIELD.waterY - h - 26, 6, 26);
    }
    ctx.fillStyle = dock.accent;
    for (let i = 0; i < 9; i += 1) {
      const x = i * 150 + 66;
      const y = FIELD.waterY - 60 - ((i * 37) % 70) - 18;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 2 + i);
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.globalAlpha = 1;
    // Water: dark sea with moving glints.
    const sea = ctx.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
    sea.addColorStop(0, dock.sea);
    sea.addColorStop(1, '#081018');
    ctx.fillStyle = sea;
    ctx.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);
    ctx.strokeStyle = dock.accent;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const y = FIELD.waterY + 22 + row * 26;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + time * 1.6 + row * 2) * 3;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** The warden's skiff: hull, lantern, mast and harpoon rail. */
  function drawSkiff(player, invulnerable, time) {
    const x = player.x;
    const y = player.y;
    const blink = invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.moveTo(x - 42, y);
    ctx.lineTo(x + 42, y);
    ctx.lineTo(x + 30, y + 22);
    ctx.lineTo(x - 30, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.skiff;
    ctx.fillRect(x - 42, y - 4, 84, 6);
    ctx.fillStyle = PALETTE.skiffTrim;
    ctx.fillRect(x - 6, y - 26, 12, 24);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x, y - 32, 8 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.harpoon;
    ctx.fillRect(x - 2, y - 14, 4, 12);
    ctx.globalAlpha = 1;
  }

  function drawHarpoon(shot) {
    ctx.strokeStyle = PALETTE.harpoon;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shot.x, shot.y);
    ctx.lineTo(shot.x, shot.y - 26);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(shot.x, shot.y - 32);
    ctx.lineTo(shot.x - 5, shot.y - 22);
    ctx.lineTo(shot.x + 5, shot.y - 22);
    ctx.closePath();
    ctx.fill();
  }

  /** An ember wisp: a flame with a bright core and a flickering tail. */
  function drawWisp(h, time) {
    const flicker = 1 + Math.sin(time * 9 + h.seed) * 0.12;
    ctx.fillStyle = PALETTE.wisp;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y - h.radius * 1.3 * flicker);
    ctx.quadraticCurveTo(h.x + h.radius, h.y, h.x, h.y + h.radius * 0.8);
    ctx.quadraticCurveTo(h.x - h.radius, h.y, h.x, h.y - h.radius * 1.3 * flicker);
    ctx.fill();
    ctx.fillStyle = PALETTE.wispCore;
    ctx.beginPath();
    ctx.arc(h.x, h.y + 2, h.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0e08';
    ctx.beginPath();
    ctx.arc(h.x - 5, h.y - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(h.x + 5, h.y - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /** A drift mine: a spiked iron ball with a blinking fuse. */
  function drawMine(h, time) {
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8cdd8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + h.seed;
      ctx.beginPath();
      ctx.moveTo(h.x + Math.cos(a) * h.radius * 0.8, h.y + Math.sin(a) * h.radius * 0.8);
      ctx.lineTo(h.x + Math.cos(a) * (h.radius + 9), h.y + Math.sin(a) * (h.radius + 9));
      ctx.stroke();
    }
    ctx.fillStyle = Math.floor(time * 4) % 2 === 0 ? PALETTE.danger : '#7a1f18';
    ctx.beginPath();
    ctx.arc(h.x, h.y - h.radius - 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  /** A harbour gull: white wings beating, beak forward, always coming for the skiff. */
  function drawGull(h, time) {
    const flap = Math.sin(time * 10 + h.seed) * 10;
    ctx.fillStyle = PALETTE.gull;
    ctx.beginPath();
    ctx.moveTo(h.x - 18, h.y);
    ctx.quadraticCurveTo(h.x - 8, h.y - 14 - flap, h.x, h.y);
    ctx.quadraticCurveTo(h.x + 8, h.y - 14 - flap, h.x + 18, h.y);
    ctx.quadraticCurveTo(h.x, h.y + 10, h.x - 18, h.y);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.moveTo(h.x + 16, h.y - 2);
    ctx.lineTo(h.x + 26, h.y + 2);
    ctx.lineTo(h.x + 16, h.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#11141b';
    ctx.beginPath();
    ctx.arc(h.x + 8, h.y - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  /** An ember pearl: a glowing green orb with a bright core. */
  function drawPearl(p, time) {
    const pulse = 1 + Math.sin(time * 5 + p.x) * 0.15;
    ctx.fillStyle = PALETTE.pearl;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 1.8 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.pearl;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.pearlCore;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSparks(sparks) {
    for (const s of sparks) {
      if (!s.active) continue;
      ctx.globalAlpha = 1 - s.life / s.max;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  /** The HUD: score dead centre on top, hull hearts top left, wave and dock top
   *  right, combo under the score, and the tool bar along the bottom. */
  function drawHud(state, dock) {
    ctx.fillStyle = 'rgba(8, 10, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    // Hull: hearts top left.
    for (let i = 0; i < state.maxLives; i += 1) {
      const x = 34 + i * 34;
      const y = 32;
      ctx.fillStyle = i < state.lives ? '#ff5b6e' : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 11, y - 4, x - 6, y - 13, x, y - 5);
      ctx.bezierCurveTo(x + 6, y - 13, x + 11, y - 4, x, y + 8);
      ctx.fill();
    }
    text('HULL', 34, 52, 11, PALETTE.muted, 'left', 800);
    // Score top centre.
    text(`SCORE ${state.score}`, FIELD.width / 2, 26, 34, PALETTE.text, 'center', 800);
    if (state.combo > 1) {
      text(`COMBO x${state.combo}`, FIELD.width / 2, 52, 14, PALETTE.gold, 'center', 800);
    }
    // Wave and dock top right.
    text(`WAVE ${state.wave}`, FIELD.width - 30, 24, 24, PALETTE.text, 'right', 800);
    text(dock.name, FIELD.width - 30, 48, 14, dock.accent, 'right', 800);
    // Tool bar along the bottom.
    const tools = [TOOLS.net, TOOLS.flare, TOOLS.patch];
    tools.forEach((tool, i) => {
      const x = 30 + i * 250;
      const afford = state.score >= tool.cost;
      const label = tool.key === '3' && state.lives >= state.maxLives ? 'MAX HULL' : `${tool.label} ${tool.cost}`;
      ctx.fillStyle = afford ? 'rgba(255, 209, 102, 0.16)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, FIELD.height - 44, 220, 32);
      ctx.strokeStyle = afford ? PALETTE.gold : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, FIELD.height - 44, 220, 32);
      text(`[${tool.key}] ${label}`, x + 110, FIELD.height - 27, 15, afford ? PALETTE.text : PALETTE.muted, 'center', 700);
    });
    text('ARROWS / MOUSE move · SPACE / CLICK harpoon · 1/2/3 tools · P pause', FIELD.width - 30, FIELD.height - 27, 13, PALETTE.muted, 'right', 600);
  }

  /** A floating banner: the dock's name and the crier's line when a wave opens. */
  function drawBanner(state, dock) {
    if (state.bannerTimer <= 0) return;
    const a = Math.min(1, state.bannerTimer);
    ctx.globalAlpha = a;
    text(`WAVE ${state.wave}`, FIELD.width / 2, 150, 44, PALETTE.text, 'center', 800);
    text(dock.name, FIELD.width / 2, 196, 26, dock.accent, 'center', 800);
    text(dock.crier, FIELD.width / 2, 232, 17, PALETTE.muted, 'center', 600);
    ctx.globalAlpha = 1;
  }

  /** The death line: one sentence saying exactly what sank the skiff. */
  function drawDeathNote(state) {
    if (!state.deathNote || state.deathTimer <= 0) return;
    ctx.globalAlpha = Math.min(1, state.deathTimer);
    text(state.deathNote, FIELD.width / 2, 330, 22, PALETTE.danger, 'center', 700);
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, dock, best) {
    text('EMBER HARBOR', FIELD.width / 2, 190, 76, PALETTE.text, 'center', 900);
    text('SIX DOCKS OF CINDERPORT', FIELD.width / 2, 252, 26, dock.accent, 'center', 800);
    text('6 DOCKS · 3 TOOLS · 3 HAZARDS · 1 WARDEN', FIELD.width / 2, 296, 16, PALETTE.muted, 'center', 700);
    text('Steer the skiff. Harpoon the wisps. Catch the pearls.', FIELD.width / 2, 360, 20, PALETTE.text, 'center', 600);
    text('A pearl caught beside a hazard pays TRIPLE — that is the BRAVE bonus.', FIELD.width / 2, 392, 18, PALETTE.gold, 'center', 600);
    text('Tools cost score: [1] NET 40 catches every pearl · [2] FLARE 80 burns hazards', FIELD.width / 2, 424, 16, PALETTE.muted, 'center', 600);
    text('[3] PATCH 150 repairs one hull · a mine or a gull costs one hull', FIELD.width / 2, 448, 16, PALETTE.muted, 'center', 600);
    text('PRESS SPACE OR CLICK TO SET SAIL', FIELD.width / 2, 520, 22, PALETTE.text, 'center', 800);
    if (best > 0) text(`BEST HARBOUR ${best}`, FIELD.width / 2, 560, 16, PALETTE.gold, 'center', 700);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 10, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('BECALMED', FIELD.width / 2, 330, 56, PALETTE.text, 'center', 900);
    text('Press P or Space to sail on', FIELD.width / 2, 390, 20, PALETTE.muted, 'center', 600);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(8, 10, 18, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('THE HARBOUR GOES DARK', FIELD.width / 2, 240, 52, PALETTE.text, 'center', 900);
    if (state.deathNote) text(state.deathNote, FIELD.width / 2, 296, 20, PALETTE.danger, 'center', 700);
    text(`FINAL SCORE ${state.score}`, FIELD.width / 2, 360, 40, PALETTE.gold, 'center', 800);
    text(`WAVES HELD ${state.wave - 1} · BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 410, 18, PALETTE.muted, 'center', 600);
    text('PRESS R TO SAIL AGAIN', FIELD.width / 2, 480, 22, PALETTE.text, 'center', 800);
  }

  /** Paint one frame: harbour, entities, HUD, then the screen on top. */
  function draw(state, screen, dock, best) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawHarbour(dock, state.time);
    for (const shot of state.entities.harpoons) if (shot.active) drawHarpoon(shot);
    for (const h of state.entities.hazards) {
      if (!h.active) continue;
      if (h.kind === KIND_WISP) drawWisp(h, state.time);
      else if (h.kind === KIND_MINE) drawMine(h, state.time);
      else if (h.kind === KIND_GULL) drawGull(h, state.time);
    }
    for (const p of state.entities.pearls) if (p.active) drawPearl(p, state.time);
    drawSparks(state.entities.sparks);
    if (screen !== SCREEN_TITLE) drawSkiff(state.player, state.invulnerable, state.time);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(state, dock);
      drawBanner(state, dock);
      drawDeathNote(state);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, dock, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    // The flare's ring, while it burns.
    if (state.flareTimer > 0) {
      ctx.globalAlpha = state.flareTimer * 2;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(state.player.x, state.player.y, FLARE_RADIUS * (1 - state.flareTimer), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  return { draw };
}
