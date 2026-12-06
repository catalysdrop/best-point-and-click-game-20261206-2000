// The painter: every pixel of the harbour is drawn here on one canvas, no
// images and no network. The scene is a dusk harbour — painted sky, sea,
// pier, three usable hotspots, Mira the keeper, a dialogue panel and an
// inventory strip — plus the title, pause and win screens over it.
import { FIELD, FONT, HOTSPOTS, ITEMS, MIRA, PALETTE, PIER, SEA, UI_FONT } from './config.js';
import { inventorySlots } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const DIALOGUE = { x: 24, y: 576, w: 1232, h: 68 };
const INVENTORY_BAR = { x: 0, y: 650, w: 1280, h: 70 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, x, y, radius, colour, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 4, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawSky(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 380);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.55, PALETTE.skyMid);
  gradient.addColorStop(1, PALETTE.skyHorizon);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, 382);

  // Stars, twinkling.
  for (const star of state.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.4 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Low moon with a soft halo.
  glow(ctx, 1080, 108, 120, PALETTE.moon, 0.5);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1080, 108, 42, 0, Math.PI * 2);
  ctx.fill();
  // Faint craters, kept small and off-centre so the moon stays a moon.
  ctx.fillStyle = 'rgba(214, 178, 110, 0.35)';
  ctx.beginPath();
  ctx.arc(1064, 122, 5, 0, Math.PI * 2);
  ctx.arc(1096, 100, 4, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds catching the last orange light.
  ctx.fillStyle = 'rgba(232, 115, 74, 0.28)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((state.time * 6 + i * 430) % 1500) - 110;
    const cy = 70 + i * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 70, cy + 8, 80, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, state) {
  const gradient = ctx.createLinearGradient(0, SEA.topY, 0, SEA.bottomY);
  gradient.addColorStop(0, PALETTE.seaLight);
  gradient.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, SEA.topY, FIELD.width, SEA.bottomY - SEA.topY);

  // Wave strokes.
  ctx.strokeStyle = 'rgba(255, 233, 176, 0.35)';
  ctx.lineWidth = 2;
  for (const wave of state.waves) {
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = wave.y + Math.sin(x * 0.02 + state.time * wave.speed + wave.offset) * 2.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Gold shimmer under the boat lamp once it burns.
  if (state.lit.rowboat) {
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const y = SEA.topY + 22 + i * 14;
      const wobble = Math.sin(state.time * 2 + i * 1.3) * 14;
      ctx.beginPath();
      ctx.moveTo(880 + wobble - 34 - i * 4, y);
      ctx.lineTo(950 + wobble + 34 + i * 4, y);
      ctx.stroke();
    }
  }
}

function drawVillage(ctx, state) {
  // Distant houses on the far shore, left side, a few windows already lit.
  ctx.fillStyle = PALETTE.houseWall;
  const houses = [
    { x: 30, y: 330, w: 90, h: 46 },
    { x: 130, y: 318, w: 110, h: 58 },
    { x: 250, y: 336, w: 80, h: 40 },
  ];
  for (const house of houses) {
    ctx.fillRect(house.x, house.y, house.w, house.h);
    ctx.fillStyle = PALETTE.houseRoof;
    ctx.beginPath();
    ctx.moveTo(house.x - 6, house.y);
    ctx.lineTo(house.x + house.w / 2, house.y - 26);
    ctx.lineTo(house.x + house.w + 6, house.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.houseWall;
  }
  ctx.fillStyle = PALETTE.windowLit;
  const windows = [
    [52, 344], [158, 334], [188, 334], [272, 348], [96, 344],
  ];
  for (const [x, y] of windows) {
    const flicker = 0.75 + 0.25 * Math.sin(state.time * 3 + x);
    ctx.globalAlpha = flicker;
    ctx.fillRect(x, y, 12, 14);
  }
  ctx.globalAlpha = 1;
}

function drawPier(ctx, state) {
  // Deck planks.
  ctx.fillStyle = PALETTE.pierWood;
  ctx.fillRect(0, PIER.topY, FIELD.width, PIER.bottomY - PIER.topY);
  ctx.strokeStyle = PALETTE.pierWoodDark;
  ctx.lineWidth = 2;
  for (let y = PIER.topY + 14; y < PIER.bottomY; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(78, 52, 33, 0.6)';
  for (let x = 90; x < FIELD.width; x += 170) {
    ctx.beginPath();
    ctx.moveTo(x, PIER.topY);
    ctx.lineTo(x, PIER.bottomY);
    ctx.stroke();
  }
  // Plank nails.
  ctx.fillStyle = PALETTE.pierWoodDark;
  for (let x = 40; x < FIELD.width; x += 85) {
    ctx.beginPath();
    ctx.arc(x, PIER.topY + 30, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Support posts under the deck edge and a coiled rope.
  ctx.fillStyle = PALETTE.pierWoodDark;
  for (const x of [120, 640, 1000]) {
    ctx.fillRect(x, PIER.bottomY - 8, 18, 10);
  }
  // A coiled rope left on the pier, with one loose end.
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(700, 516, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(700, 516, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(712, 522);
  ctx.quadraticCurveTo(726, 530, 738, 524);
  ctx.stroke();
  void state;
}

function drawLanternPost(ctx, state) {
  const lit = state.lit['harbor-lantern'];
  const postX = 186;
  // Post and curved arm.
  ctx.fillStyle = PALETTE.pierWoodDark;
  ctx.fillRect(postX - 7, 296, 14, 252);
  ctx.strokeStyle = PALETTE.pierWoodDark;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(postX, 300);
  ctx.quadraticCurveTo(postX + 44, 296, postX + 52, 322);
  ctx.stroke();
  // Hanging lantern.
  const lx = postX + 52;
  const ly = 348;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lx, 322);
  ctx.lineTo(lx, 332);
  ctx.stroke();
  if (lit) glow(ctx, lx, ly, 130, PALETTE.glassWarm, 0.85);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(lx - 20, ly - 26, 40, 8);
  ctx.fillRect(lx - 20, ly + 20, 40, 8);
  ctx.fillStyle = lit ? PALETTE.glassWarm : '#5a5148';
  ctx.fillRect(lx - 16, ly - 18, 32, 38);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(lx - 16, ly - 18, 4, 38);
  ctx.fillRect(lx + 12, ly - 18, 4, 38);
  if (lit) {
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.ellipse(lx, ly + 2, 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 4, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRowboat(ctx, state) {
  const lit = state.lit.rowboat;
  const bob = Math.sin(state.time * 1.1) * 3;
  const bx = 800;
  const by = 390 + bob;
  // Hull.
  ctx.fillStyle = '#7a3b26';
  ctx.beginPath();
  ctx.moveTo(bx, by + 34);
  ctx.quadraticCurveTo(bx + 110, by + 62, bx + 226, by + 34);
  ctx.lineTo(bx + 210, by + 58);
  ctx.quadraticCurveTo(bx + 110, by + 78, bx + 16, by + 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9c5233';
  ctx.fillRect(bx + 12, by + 30, 202, 10);
  // Bench and oar.
  ctx.fillStyle = PALETTE.pierWoodLight;
  ctx.fillRect(bx + 96, by + 14, 34, 8);
  ctx.strokeStyle = PALETTE.pierWoodLight;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bx + 150, by + 18);
  ctx.lineTo(bx + 190, by - 18);
  ctx.stroke();
  // Bow lamp on a short mast.
  const mx = bx + 196;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mx, by + 30);
  ctx.lineTo(mx, by - 6);
  ctx.stroke();
  if (lit) glow(ctx, mx, by + 6, 90, PALETTE.glassWarm, 0.8);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(mx - 12, by - 6, 24, 5);
  ctx.fillRect(mx - 12, by + 16, 24, 5);
  ctx.fillStyle = lit ? PALETTE.glassWarm : '#5a5148';
  ctx.fillRect(mx - 9, by - 1, 18, 17);
  if (lit) {
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.ellipse(mx, by + 8, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLighthouse(ctx, state) {
  const lit = state.lit['lighthouse-door'];
  const lx = 1120;
  // Tower: tapered, with a red band.
  ctx.fillStyle = PALETTE.lighthouse;
  ctx.beginPath();
  ctx.moveTo(lx, 556);
  ctx.lineTo(lx + 18, 150);
  ctx.lineTo(lx + 66, 150);
  ctx.lineTo(lx + 84, 556);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.lighthouseBand;
  ctx.beginPath();
  ctx.moveTo(lx + 6, 340);
  ctx.lineTo(lx + 78, 340);
  ctx.lineTo(lx + 80, 400);
  ctx.lineTo(lx + 4, 400);
  ctx.closePath();
  ctx.fill();
  // Lamp room and cap.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(lx + 12, 118, 60, 34);
  ctx.fillStyle = lit ? PALETTE.glassWarm : '#4a4238';
  ctx.fillRect(lx + 18, 122, 48, 26);
  ctx.fillStyle = PALETTE.lighthouseBand;
  ctx.beginPath();
  ctx.moveTo(lx + 8, 118);
  ctx.lineTo(lx + 42, 92);
  ctx.lineTo(lx + 76, 118);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    glow(ctx, lx + 42, 135, 110, PALETTE.glassWarm, 0.9);
    // Sweeping beam.
    const angle = Math.sin(state.time * 0.55) * 0.55;
    ctx.save();
    ctx.translate(lx + 42, 135);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, -700, 0);
    beam.addColorStop(0, 'rgba(255, 217, 122, 0.5)');
    beam.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-700, -70);
    ctx.lineTo(-700, 70);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Door at the foot.
  ctx.fillStyle = '#5a3a22';
  roundRect(ctx, lx + 20, 452, 52, 104, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(lx + 62, 508, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx + 20, 500);
  ctx.lineTo(lx + 72, 500);
  ctx.stroke();
  // Doormat, where the key hides.
  ctx.fillStyle = state.keyFound ? '#8a6a4a' : '#a37c4e';
  roundRect(ctx, lx + 12, 556, 68, 12, 4);
  ctx.fill();
}

function drawMira(ctx, state) {
  const { x, feetY } = MIRA;
  const sway = Math.sin(state.time * 1.3) * 1.5;
  // Shadow.
  ctx.fillStyle = 'rgba(20, 12, 30, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, feetY + 4, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = PALETTE.miraCloak;
  ctx.beginPath();
  ctx.moveTo(x - 14, feetY - 118);
  ctx.quadraticCurveTo(x - 46, feetY - 40, x - 40, feetY);
  ctx.lineTo(x + 40, feetY);
  ctx.quadraticCurveTo(x + 46, feetY - 40, x + 14, feetY - 118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.miraCloakDark;
  ctx.beginPath();
  ctx.moveTo(x - 14, feetY - 118);
  ctx.lineTo(x + 14, feetY - 118);
  ctx.lineTo(x + 8, feetY - 60);
  ctx.lineTo(x - 8, feetY - 60);
  ctx.closePath();
  ctx.fill();
  // Belt and clasp.
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(x - 20, feetY - 58, 40, 6);
  ctx.beginPath();
  ctx.arc(x, feetY - 55, 6, 0, Math.PI * 2);
  ctx.fill();
  // Head: hair framing the face, then the face itself, so she reads as a
  // person at a glance rather than a plain circle.
  ctx.fillStyle = PALETTE.miraHair;
  ctx.beginPath();
  ctx.arc(x, feetY - 144, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.miraSkin;
  ctx.beginPath();
  ctx.arc(x, feetY - 141, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.miraHair;
  ctx.beginPath();
  ctx.arc(x, feetY - 148, 21, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, feetY - 166, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.miraScarf;
  ctx.fillRect(x - 18, feetY - 124, 36, 9);
  ctx.save();
  ctx.translate(x + 16, feetY - 116);
  ctx.rotate(0.15 + Math.sin(state.time * 1.6) * 0.08);
  ctx.fillRect(0, 0, 8, 22 + sway);
  ctx.restore();
  // Eyes, looking toward the lighthouse, and a small smile.
  ctx.fillStyle = '#241a33';
  ctx.beginPath();
  ctx.arc(x + 6, feetY - 143, 3, 0, Math.PI * 2);
  ctx.arc(x + 15, feetY - 143, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + 10, feetY - 134, 5, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Arm holding her small hand lantern.
  ctx.strokeStyle = PALETTE.miraCloakDark;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 12, feetY - 108);
  ctx.quadraticCurveTo(x + 44, feetY - 92, x + 52, feetY - 66);
  ctx.stroke();
  ctx.fillStyle = PALETTE.miraSkin;
  ctx.beginPath();
  ctx.arc(x + 52, feetY - 66, 6, 0, Math.PI * 2);
  ctx.fill();
  const lx = x + 52;
  const ly = feetY - 44;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, feetY - 66);
  ctx.lineTo(lx, ly - 12);
  ctx.stroke();
  glow(ctx, lx, ly, 46, PALETTE.glassWarm, 0.55);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(lx - 10, ly - 14, 20, 5);
  ctx.fillRect(lx - 10, ly + 10, 20, 5);
  ctx.fillStyle = PALETTE.glassWarm;
  ctx.fillRect(lx - 8, ly - 9, 16, 19);
  ctx.fillStyle = PALETTE.flame;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 3.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFireflies(ctx, state) {
  for (const fly of state.fireflies) {
    const x = fly.x + Math.sin(state.time * fly.speed + fly.phase) * 22;
    const y = fly.y + Math.cos(state.time * fly.speed * 0.8 + fly.phase) * 10;
    const alpha = 0.3 + 0.7 * Math.abs(Math.sin(state.time * 2 + fly.phase));
    glow(ctx, x, y, 10, '#ffe9a0', alpha * 0.7);
    ctx.fillStyle = '#fff3c4';
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawHotspotRings(ctx, state, screen) {
  if (screen !== SCREEN_PLAY) return;
  for (let i = 0; i < HOTSPOTS.length; i += 1) {
    const spot = HOTSPOTS[i];
    const lit = state.lit[spot.id];
    const active = state.hovered === i || state.focused === i;
    const pulse = 1 + 0.08 * Math.sin(state.time * 3 + i * 2);
    const r = spot.ringR * pulse;
    // Dashed gold ring.
    ctx.save();
    ctx.strokeStyle = lit ? 'rgba(255, 217, 122, 0.95)' : 'rgba(255, 217, 122, 0.75)';
    ctx.lineWidth = active ? 4 : 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(spot.ringX, spot.ringY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (lit) {
      // A lit hotspot gets a tick instead of a ring glow.
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 26px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', spot.ringX, spot.ringY - r - 14);
    }
    // Label chip under the ring — or above it when the ring sits low, so the
    // chip never slides under the dialogue panel.
    const label = lit ? `${spot.label} — lit ✓` : spot.label;
    ctx.font = `bold 17px ${UI_FONT}`;
    const width = ctx.measureText(label).width + 24;
    const chipX = spot.ringX - width / 2;
    let chipY = spot.ringY + r + 6;
    let above = false;
    if (chipY + 28 > 576) {
      chipY = spot.ringY - r - 34;
      above = true;
    }
    ctx.fillStyle = active ? 'rgba(36, 26, 51, 0.95)' : 'rgba(36, 26, 51, 0.8)';
    roundRect(ctx, chipX, chipY, width, 28, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = active ? 2 : 1;
    roundRect(ctx, chipX, chipY, width, 28, 14);
    ctx.stroke();
    ctx.fillStyle = lit ? '#b8f0c0' : PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, spot.ringX, chipY + 15);
    // Verb hint while hovered or focused: below the chip, or above it when
    // the chip itself sits above the ring.
    if (active && !lit) {
      ctx.font = `15px ${UI_FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(spot.verb, spot.ringX, above ? chipY - 8 : chipY + 48);
    }
  }
}

function drawDialogue(ctx, state, screen) {
  if (screen === SCREEN_TITLE) return;
  const panel = DIALOGUE;
  ctx.fillStyle = 'rgba(246, 232, 200, 0.96)';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark;
  ctx.lineWidth = 2;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.stroke();
  // Speaker tag.
  ctx.fillStyle = PALETTE.miraScarf;
  roundRect(ctx, panel.x + 14, panel.y - 14, 76, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = `bold 15px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.speaker, panel.x + 52, panel.y + 1);
  // Progress pill floating just above the panel's top-right corner, so it
  // never collides with the dialogue text.
  const litCount = Object.values(state.lit).filter(Boolean).length;
  const progress = `Lights ${litCount}/3  •  Steps ${state.steps}`;
  ctx.font = `bold 15px ${UI_FONT}`;
  const progressW = ctx.measureText(progress).width + 24;
  ctx.fillStyle = 'rgba(36, 26, 51, 0.92)';
  roundRect(ctx, panel.x + panel.w - progressW - 6, panel.y - 32, progressW, 24, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1;
  roundRect(ctx, panel.x + panel.w - progressW - 6, panel.y - 32, progressW, 24, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(progress, panel.x + panel.w - progressW / 2 - 6, panel.y - 19);
  // The line, typed out.
  const shown = state.line.slice(0, Math.floor(state.lineShown));
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `21px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  wrapText(ctx, shown, panel.x + 24, panel.y + 18, panel.w - 48, 26);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, lineY);
}

function drawItemIcon(ctx, id, x, y) {
  if (id === 'oil') {
    // A small glass flask of lamp oil.
    ctx.fillStyle = '#c98f2e';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 2);
    ctx.lineTo(x + 14, y + 2);
    ctx.lineTo(x + 14, y + 10);
    ctx.lineTo(x + 18, y + 16);
    ctx.lineTo(x + 18, y + 30);
    ctx.quadraticCurveTo(x + 18, y + 38, x + 10, y + 38);
    ctx.quadraticCurveTo(x + 2, y + 38, x + 2, y + 30);
    ctx.lineTo(x + 2, y + 16);
    ctx.lineTo(x + 6, y + 10);
    ctx.lineTo(x + 6, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6420';
    ctx.fillRect(x + 6, y, 10, 5);
    ctx.fillStyle = 'rgba(255, 217, 122, 0.85)';
    ctx.fillRect(x + 6, y + 20, 8, 14);
  } else {
    // Flint striker: two stones and a spark.
    ctx.fillStyle = '#8d8578';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 28);
    ctx.lineTo(x + 14, y + 16);
    ctx.lineTo(x + 24, y + 28);
    ctx.lineTo(x + 14, y + 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b6455';
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 30);
    ctx.lineTo(x + 28, y + 20);
    ctx.lineTo(x + 36, y + 30);
    ctx.lineTo(x + 26, y + 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.moveTo(x + 30, y + 4);
    ctx.lineTo(x + 33, y + 12);
    ctx.lineTo(x + 38, y + 12);
    ctx.lineTo(x + 34, y + 18);
    ctx.lineTo(x + 36, y + 26);
    ctx.lineTo(x + 30, y + 19);
    ctx.lineTo(x + 25, y + 19);
    ctx.lineTo(x + 29, y + 12);
    ctx.lineTo(x + 25, y + 12);
    ctx.closePath();
    ctx.fill();
  }
}

function drawInventory(ctx, state, screen) {
  if (screen === SCREEN_TITLE) return;
  const bar = INVENTORY_BAR;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.pierWoodDark;
  ctx.fillRect(bar.x, bar.y, bar.w, 4);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 13px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('I N V E N T O R Y', 24, bar.y + 35);
  ctx.textAlign = 'right';
  ctx.fillText('Click an item to select it  •  Tab: next hotspot  •  1/2/3: jump', bar.w - 24, bar.y + 35);
  const slots = inventorySlots();
  for (const slot of slots) {
    const item = ITEMS.find((entry) => entry.id === slot.id);
    const selected = state.selectedItem === slot.id;
    ctx.fillStyle = selected ? '#3a2b4d' : '#2c2140';
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : '#5a4a72';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.stroke();
    drawItemIcon(ctx, slot.id, slot.x + 12, slot.y + 8);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(item.name, slot.x + 56, slot.y + 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${UI_FONT}`;
    ctx.fillText(selected ? 'Selected — click a hotspot' : 'Click to select', slot.x + 56, slot.y + 42);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20, 12, 30, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 15px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('A POINT-AND-CLICK ERRAND  •  TELUK SENJA HARBOUR', FIELD.width / 2, 168);
  ctx.fillStyle = '#fff6e0';
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText('The Lantern Keeper', FIELD.width / 2, 248);
  ctx.fillStyle = PALETTE.glassWarm;
  ctx.font = `italic 24px ${FONT}`;
  ctx.fillText('Three lights are dark. Dusk is falling. The tide will not wait.', FIELD.width / 2, 296);
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 2.5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff6e0';
  ctx.font = `bold 22px ${UI_FONT}`;
  ctx.fillText('Click or press Enter to begin', FIELD.width / 2, 380);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `16px ${UI_FONT}`;
  ctx.fillText('Mouse: click the glowing hotspots  •  Keyboard: Tab to cycle, Enter to use, 1/2/3 to jump', FIELD.width / 2, 424);
  ctx.fillText('Light the harbour lantern, the rowboat lamp and the great lighthouse lamp.', FIELD.width / 2, 450);
  void state;
}

function drawWin(ctx, state, best) {
  ctx.fillStyle = 'rgba(20, 12, 30, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const panel = { x: 340, y: 150, w: 600, h: 250 };
  ctx.fillStyle = 'rgba(246, 232, 200, 0.97)';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('The harbour glows again!', FIELD.width / 2, panel.y + 64);
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Three lights, one keeper — and the tide can wait.', FIELD.width / 2, panel.y + 106);
  ctx.font = `17px ${UI_FONT}`;
  ctx.fillStyle = PALETTE.mutedInk;
  ctx.fillText(`Finished in ${state.steps} steps`, FIELD.width / 2, panel.y + 148);
  if (best > 0) ctx.fillText(`Fewest steps yet: ${best}`, FIELD.width / 2, panel.y + 176);
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 2.5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 18px ${UI_FONT}`;
  ctx.fillText('Press R to play again', FIELD.width / 2, panel.y + 216);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 30, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#fff6e0';
  ctx.font = `bold 44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Paused', FIELD.width / 2, 340);
  ctx.font = `18px ${UI_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press Esc to keep playing', FIELD.width / 2, 380);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    scale.x = canvas.width / FIELD.width;
    scale.y = canvas.height / FIELD.height;
  }
  resize();
  window.addEventListener('resize', resize);

  function draw(state, screen, best) {
    ctx.setTransform(scale.x, 0, 0, scale.y, 0, 0);
    drawSky(ctx, state);
    drawVillage(ctx, state);
    drawSea(ctx, state);
    drawPier(ctx, state);
    drawLanternPost(ctx, state);
    drawRowboat(ctx, state);
    drawLighthouse(ctx, state);
    drawMira(ctx, state);
    drawFireflies(ctx, state);
    if (screen === SCREEN_PLAY || screen === SCREEN_OVER || screen === SCREEN_PAUSED) {
      drawHotspotRings(ctx, state, screen === SCREEN_PAUSED ? SCREEN_PLAY : screen);
      drawDialogue(ctx, state, screen);
      drawInventory(ctx, state, screen);
    }
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    if (screen === SCREEN_OVER) drawWin(ctx, state, best);
    if (screen === SCREEN_PAUSED) drawPaused(ctx);
  }

  return { draw, resize };
}
