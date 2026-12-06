// render.js — every pixel of the game, painted in code. Three night scenes
// (shore, cottage, lamp room), Mara the keeper, the gull, Tomas, the cat,
// the lamp and its beam, plus the title and win screens. No image files.

import { VIEW_W, VIEW_H } from './config.js';
import { groundYFor } from './world.js';

// A fixed star field, so every frame (and every screenshot) agrees.
const STARS = [];
{
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 130; i++) STARS.push({ x: rnd() * VIEW_W, y: rnd() * 300, r: 0.6 + rnd() * 1.6, tw: rnd() * 6.28 });
}

function sky(ctx, t, top, mid, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function stars(ctx, t) {
  for (const s of STARS) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function moon(ctx, x, y, r) {
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.2);
  halo.addColorStop(0, 'rgba(255,244,200,0.55)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  ctx.fillStyle = '#ffefb8';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,190,130,0.6)';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.18, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.12, 0, 6.283); ctx.fill();
}

function sea(ctx, t, y, lit, beamAngle) {
  const g = ctx.createLinearGradient(0, y, 0, VIEW_H);
  g.addColorStop(0, lit ? '#1d3a52' : '#0a1a2e');
  g.addColorStop(1, '#050d1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, VIEW_W, VIEW_H - y);
  // Moon road on the water.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 7; i++) {
    const w = 60 + i * 34;
    const yy = y + 8 + i * 16;
    const wob = Math.sin(t * 1.3 + i * 1.7) * 14;
    ctx.fillRect(600 - w / 2 + wob, yy, w, 5);
  }
  ctx.restore();
  if (lit) {
    // The lamp's beam road across the sea.
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffe9a8';
    const bx = 640 + Math.cos(beamAngle) * 260;
    ctx.beginPath();
    ctx.moveTo(640, y + 4);
    ctx.lineTo(bx - 190, VIEW_H);
    ctx.lineTo(bx + 190, VIEW_H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Wave lines.
  ctx.strokeStyle = 'rgba(180,210,240,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const yy = y + 22 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const wob = Math.sin(x * 0.02 + t * 1.6 + i * 2.1) * 5;
      if (x === 0) ctx.moveTo(x, yy + wob);
      else ctx.lineTo(x, yy + wob);
    }
    ctx.stroke();
  }
}

function lighthouse(ctx, t, x, baseY, h, lit, beamAngle) {
  const w = 84;
  const top = baseY - h;
  // Tower: warm white with two red bands, slightly tapered.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 6, baseY);
  ctx.lineTo(x - w / 2 + 6, top + 46);
  ctx.lineTo(x + w / 2 - 6, top + 46);
  ctx.lineTo(x + w / 2 + 6, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b23a2e';
  ctx.fillRect(x - w / 2 - 2, top + 120, w + 4, 34);
  ctx.fillRect(x - w / 2 + 1, top + 200, w - 2, 30);
  // Gallery + lamp room.
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(x - 58, top + 18, 116, 10);
  ctx.fillStyle = lit ? '#ffe9a8' : '#3a3f4a';
  ctx.fillRect(x - 44, top - 26, 88, 46);
  ctx.fillStyle = 'rgba(255,233,168,0.35)';
  ctx.fillRect(x - 44, top - 26, 88, 46);
  ctx.strokeStyle = '#1c1c22';
  ctx.lineWidth = 4;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 30, top - 26);
    ctx.lineTo(x + i * 30, top + 20);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.moveTo(x - 50, top - 26);
  ctx.lineTo(x, top - 52);
  ctx.lineTo(x + 50, top - 26);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    // The sweeping beam.
    ctx.save();
    ctx.globalAlpha = 0.75;
    const grad = ctx.createLinearGradient(x, top, x + Math.cos(beamAngle) * 640, top + Math.sin(beamAngle) * 120);
    grad.addColorStop(0, 'rgba(255,233,168,0.9)');
    grad.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, top - 4);
    const bx = x + Math.cos(beamAngle) * 700;
    const by = top - 4 + Math.sin(beamAngle) * 130;
    ctx.lineTo(bx, by - 34);
    ctx.lineTo(bx, by + 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const glow = ctx.createRadialGradient(x, top, 4, x, top, 90);
    glow.addColorStop(0, 'rgba(255,240,180,0.9)');
    glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 90, top - 90, 180, 180);
  }
}

function cottageExterior(ctx, t, x, y) {
  // A small stone cottage with a warm window and a crooked chimney.
  ctx.fillStyle = '#5a4a38';
  ctx.fillRect(x - 110, y - 120, 220, 120);
  ctx.fillStyle = '#3d2f24';
  ctx.beginPath();
  ctx.moveTo(x - 128, y - 118);
  ctx.lineTo(x, y - 190);
  ctx.lineTo(x + 128, y - 118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e5a44';
  ctx.fillRect(x + 62, y - 210, 26, 60);
  ctx.fillStyle = 'rgba(255,180,90,0.85)';
  ctx.fillRect(x - 78, y - 88, 44, 44);
  ctx.fillRect(x + 34, y - 88, 44, 44);
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 78, y - 88, 44, 44);
  ctx.strokeRect(x + 34, y - 88, 44, 44);
  ctx.beginPath(); ctx.moveTo(x - 56, y - 88); ctx.lineTo(x - 56, y - 44); ctx.moveTo(x - 78, y - 66); ctx.lineTo(x - 34, y - 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 56, y - 88); ctx.lineTo(x + 56, y - 44); ctx.moveTo(x + 34, y - 66); ctx.lineTo(x + 78, y - 66); ctx.stroke();
  // Door, with hinges that can be oiled.
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(x - 22, y - 96, 44, 96);
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(x + 14, y - 48, 4, 0, 6.283); ctx.fill();
  // Smoke curling from the chimney.
  ctx.fillStyle = 'rgba(220,220,230,0.35)';
  for (let i = 0; i < 3; i++) {
    const yy = y - 220 - i * 22 - ((t * 14 + i * 30) % 60);
    ctx.beginPath();
    ctx.arc(x + 75 + Math.sin(t + i * 2) * 8, yy, 9 + i * 3, 0, 6.283);
    ctx.fill();
  }
}

function gull(ctx, t, x, y) {
  const bob = Math.sin(t * 2.2) * 2;
  ctx.fillStyle = '#f2f2ee';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 26, 15, 0, 0, 6.283);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 22, y - 12 + bob, 10, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(x + 30, y - 14 + bob);
  ctx.lineTo(x + 42, y - 10 + bob);
  ctx.lineTo(x + 30, y - 8 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath(); ctx.arc(x + 24, y - 14 + bob, 2.5, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#d8d8d2';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 4 + bob);
  ctx.quadraticCurveTo(x - 34, y - 26 + bob, x - 44, y - 12 + bob);
  ctx.stroke();
}

function nest(ctx, x, y) {
  ctx.strokeStyle = '#7a5c38';
  ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + i * 3, 52 - i * 4, 12, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
}

function tomas(ctx, t, x, y) {
  const bob = Math.sin(t * 1.4) * 1.5;
  // Old Tomas: broad shoulders, blue fisherman's coat, grey beard, flat cap.
  ctx.fillStyle = '#2e4a63';
  ctx.beginPath();
  ctx.moveTo(x - 26, y);
  ctx.quadraticCurveTo(x - 30, y - 86, x - 14, y - 96);
  ctx.lineTo(x + 14, y - 96);
  ctx.quadraticCurveTo(x + 30, y - 86, x + 26, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(x - 24, y - 8, 12, 10);
  ctx.fillRect(x + 12, y - 8, 12, 10);
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(x, y - 108, 15, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#d8d8d8';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 100);
  ctx.quadraticCurveTo(x, y - 84, x + 13, y - 100);
  ctx.lineTo(x + 10, y - 92);
  ctx.quadraticCurveTo(x, y - 80, x - 10, y - 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(x, y - 120 + bob * 0.3, 17, 7, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 17, y - 128 + bob * 0.3, 34, 9);
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath(); ctx.arc(x - 5, y - 110, 2, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 5, y - 110, 2, 0, 6.283); ctx.fill();
  // His fishing rod, leaning on his shoulder.
  ctx.strokeStyle = '#6a4a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 24, y - 10);
  ctx.lineTo(x + 52, y - 170);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,230,230,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 52, y - 170);
  ctx.quadraticCurveTo(x + 70, y - 120, x + 58, y - 60);
  ctx.stroke();
}

function mara(ctx, t, x, y, facing, walking) {
  const bob = walking ? Math.abs(Math.sin(t * 10)) * 4 : Math.sin(t * 1.8) * 1.5;
  const legSwing = walking ? Math.sin(t * 10) * 10 : 0;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing, 1);
  // Cloak: deep red, silhouette-readable against the night.
  ctx.fillStyle = '#a02822';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-26, -70, -12, -84);
  ctx.lineTo(12, -84);
  ctx.quadraticCurveTo(26, -70, 20, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c1d18';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-14, -40, -12, -84);
  ctx.lineTo(-4, -84);
  ctx.quadraticCurveTo(-8, -40, -10, 0);
  ctx.closePath();
  ctx.fill();
  // Boots stepping.
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(-12 + legSwing * 0.4, -12, 10, 12);
  ctx.fillRect(2 - legSwing * 0.4, -12, 10, 12);
  // Head, hair bun, face.
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(0, -96, 13, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.arc(0, -100, 13, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -112, 6, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#c23b2e';
  ctx.fillRect(-3, -112, 6, 3);
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath(); ctx.arc(5, -97, 1.8, 0, 6.283); ctx.fill();
  // Her lantern, swinging gently, warm glow.
  const lx = 26, ly = -52 + Math.sin(t * 2.4) * 3;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
  glow.addColorStop(0, 'rgba(255,214,120,0.75)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 46, ly - 46, 92, 92);
  ctx.strokeStyle = '#3a2f1c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(14, -66); ctx.lineTo(lx, ly - 12); ctx.stroke();
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(lx - 8, ly - 12, 16, 22);
  ctx.fillStyle = '#ffd678';
  ctx.fillRect(lx - 5, ly - 8, 10, 14);
  ctx.restore();
}

function hotspotGlow(ctx, t, hs, hovered, showLabels) {
  const pulse = 0.55 + 0.45 * Math.sin(t * 3 + hs.x * 0.01);
  ctx.save();
  ctx.globalAlpha = hovered ? 0.95 : 0.45 + pulse * 0.25;
  ctx.strokeStyle = hovered ? '#ffe9a8' : '#fff3c4';
  ctx.lineWidth = hovered ? 3 : 2;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -t * 24;
  ctx.beginPath();
  ctx.ellipse(hs.x, hs.y, hs.rx, hs.ry, 0, 0, 6.283);
  ctx.stroke();
  ctx.restore();
  if (hovered || showLabels) {
    ctx.save();
    ctx.font = '600 15px Georgia, serif';
    const w = ctx.measureText(hs.label).width + 18;
    const bx = Math.max(8, Math.min(VIEW_W - w - 8, hs.x - w / 2));
    const by = hs.y - hs.ry - 34;
    ctx.fillStyle = 'rgba(12,16,28,0.88)';
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hs.label, bx + w / 2, by + 14);
    ctx.restore();
  }
}

function paintShore(ctx, t, world) {
  const { flags, state } = world;
  sky(ctx, t, '#060a1e', '#12233f', '#1d3a52');
  stars(ctx, t);
  moon(ctx, 150, 90, 34);
  sea(ctx, t, 330, flags.lampLit, state.beamAngle);
  // Cliff the lighthouse stands on.
  ctx.fillStyle = '#141c28';
  ctx.beginPath();
  ctx.moveTo(520, 560);
  ctx.lineTo(520, 400);
  ctx.quadraticCurveTo(600, 360, 640, 380);
  ctx.quadraticCurveTo(700, 350, 760, 400);
  ctx.lineTo(760, 560);
  ctx.closePath();
  ctx.fill();
  lighthouse(ctx, t, 640, 400, 300, flags.lampLit, state.beamAngle);
  // The path and the ground.
  ctx.fillStyle = '#1a2432';
  ctx.fillRect(0, 452, VIEW_W, 108);
  ctx.fillStyle = '#232f40';
  ctx.beginPath();
  ctx.ellipse(640, 470, 560, 26, 0, 0, 6.283);
  ctx.fill();
  cottageExterior(ctx, t, 950, 452);
  // The gull's rock and nest.
  ctx.fillStyle = '#1c2836';
  ctx.beginPath();
  ctx.moveTo(1050, 452);
  ctx.quadraticCurveTo(1080, 250, 1120, 250);
  ctx.quadraticCurveTo(1160, 250, 1190, 452);
  ctx.closePath();
  ctx.fill();
  nest(ctx, 1120, 252);
  if (!flags.gullFed) gull(ctx, t, 1120, 228);
  // Oil can on the ground, before it is taken.
  if (!world.inventory.has('oil') && !flags.oilInLamp) {
    ctx.fillStyle = '#8a8f96';
    ctx.fillRect(458, 428, 26, 30);
    ctx.fillStyle = '#6a6f76';
    ctx.fillRect(470, 414, 16, 14);
    ctx.fillStyle = '#c9a13a';
    ctx.fillRect(458, 428, 26, 6);
  }
  // The rowboat.
  ctx.fillStyle = '#4a3423';
  ctx.beginPath();
  ctx.moveTo(20, 452);
  ctx.quadraticCurveTo(90, 482, 170, 452);
  ctx.lineTo(150, 442);
  ctx.quadraticCurveTo(90, 462, 40, 442);
  ctx.closePath();
  ctx.fill();
  tomas(ctx, t, 180, 452);
  mara(ctx, t, state.maraX, groundYFor('shore'), state.maraFacing, state.maraTargetX !== null);
}

function paintCottage(ctx, t, world) {
  const { flags, state } = world;
  // Warm wooden interior.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#3a2a1c');
  g.addColorStop(1, '#241a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#2c1f14';
  for (let x = 0; x < VIEW_W; x += 90) ctx.fillRect(x, 0, 6, 470);
  ctx.fillStyle = '#1a130c';
  ctx.fillRect(0, 470, VIEW_W, 90);
  // Window with the night outside.
  ctx.fillStyle = '#0a1424';
  ctx.fillRect(560, 90, 160, 130);
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath(); ctx.arc(600, 130, 3, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(660, 110, 2.4, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(690, 160, 2, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(700, 150, 10, 26);
  ctx.strokeStyle = '#4a3423';
  ctx.lineWidth = 8;
  ctx.strokeRect(560, 90, 160, 130);
  ctx.beginPath(); ctx.moveTo(640, 90); ctx.lineTo(640, 220); ctx.moveTo(560, 155); ctx.lineTo(720, 155); ctx.stroke();
  // Fireplace, flames dancing.
  ctx.fillStyle = '#4a4a52';
  ctx.fillRect(60, 220, 180, 250);
  ctx.fillStyle = '#1c1c22';
  ctx.fillRect(90, 300, 120, 170);
  const fl = ctx.createRadialGradient(150, 420, 10, 150, 420, 120);
  fl.addColorStop(0, 'rgba(255,170,60,0.9)');
  fl.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = fl;
  ctx.fillRect(30, 300, 240, 240);
  ctx.fillStyle = '#ff9a2e';
  for (let i = 0; i < 3; i++) {
    const fh = 60 + Math.sin(t * 6 + i * 2.4) * 14;
    ctx.beginPath();
    ctx.moveTo(120 + i * 30, 460);
    ctx.quadraticCurveTo(112 + i * 30, 460 - fh, 135 + i * 30, 460 - fh - 18);
    ctx.quadraticCurveTo(158 + i * 30, 460 - fh, 150 + i * 30, 460);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(40, 210, 220, 16);
  // Table with bread.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(330, 380, 190, 16);
  ctx.fillRect(345, 396, 14, 70);
  ctx.fillRect(490, 396, 14, 70);
  if (!world.inventory.has('bread') && !flags.gullFed) {
    ctx.fillStyle = '#c98f4a';
    ctx.beginPath(); ctx.ellipse(425, 372, 34, 14, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#a86f32';
    ctx.beginPath(); ctx.ellipse(425, 366, 30, 10, 0, 0, 6.283); ctx.fill();
  }
  // Drawer cabinet with the wick.
  ctx.fillStyle = '#6a4a2a';
  ctx.fillRect(760, 300, 150, 170);
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 3;
  ctx.strokeRect(775, 315, 120, 60);
  ctx.strokeRect(775, 390, 120, 60);
  ctx.fillStyle = '#c9a13a';
  ctx.beginPath(); ctx.arc(835, 345, 6, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(835, 420, 6, 0, 6.283); ctx.fill();
  // Shelf with matches.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(980, 240, 120, 12);
  if (!world.inventory.has('matches')) {
    ctx.fillStyle = '#a02822';
    ctx.fillRect(1010, 210, 46, 30);
    ctx.fillStyle = '#e8e2d4';
    ctx.fillRect(1010, 210, 46, 8);
  }
  // The cat by the fire.
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(640, 452, 34, 18, 0, 0, 6.283);
  ctx.fill();
  ctx.beginPath(); ctx.arc(668, 436, 13, 0, 6.283); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(660, 426); ctx.lineTo(664, 412); ctx.lineTo(668, 426);
  ctx.moveTo(672, 426); ctx.lineTo(676, 412); ctx.lineTo(680, 426);
  ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath(); ctx.arc(672, 434, 1.8, 0, 6.283); ctx.fill();
  // Rug.
  ctx.fillStyle = '#7c2e26';
  ctx.beginPath(); ctx.ellipse(640, 500, 200, 22, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#a04a34';
  ctx.beginPath(); ctx.ellipse(640, 500, 150, 15, 0, 0, 6.283); ctx.fill();
  // Door back outside.
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(1120, 300, 90, 170);
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(1196, 390, 5, 0, 6.283); ctx.fill();
  mara(ctx, t, state.maraX, groundYFor('cottage'), state.maraFacing, state.maraTargetX !== null);
}

function paintLampRoom(ctx, t, world) {
  const { flags, state } = world;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1a2233');
  g.addColorStop(1, '#0a0f1c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Round windows with the night sea.
  for (const wx of [180, 1080]) {
    ctx.fillStyle = '#0a1424';
    ctx.beginPath(); ctx.arc(wx, 150, 70, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath(); ctx.arc(wx - 20, 130, 2.5, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(wx + 24, 120, 2, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8a6a34';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(wx, 150, 70, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx - 70, 150); ctx.lineTo(wx + 70, 150); ctx.moveTo(wx, 80); ctx.lineTo(wx, 220); ctx.stroke();
  }
  ctx.fillStyle = '#141a28';
  ctx.fillRect(0, 470, VIEW_W, 90);
  // The great Fresnel lens: concentric glass rings above the lamp.
  const cx = 640, cy = 210;
  if (flags.lampLit) {
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260);
    glow.addColorStop(0, 'rgba(255,230,150,0.85)');
    glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 260, cy - 260, 520, 520);
  }
  ctx.strokeStyle = flags.lampLit ? '#ffe9a8' : '#5a6a80';
  ctx.lineWidth = 5;
  for (let r = 30; r <= 150; r += 24) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a34';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(cx, cy, 158, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 158, cy); ctx.lineTo(cx + 158, cy); ctx.stroke();
  // The lamp itself: brass base, glass, flame.
  ctx.fillStyle = '#8a6a34';
  ctx.fillRect(600, 380, 80, 24);
  ctx.fillRect(616, 340, 48, 44);
  ctx.fillStyle = flags.lampLit ? 'rgba(255,240,180,0.95)' : 'rgba(160,180,200,0.35)';
  ctx.beginPath();
  ctx.moveTo(608, 340);
  ctx.lineTo(672, 340);
  ctx.lineTo(660, 260);
  ctx.lineTo(620, 260);
  ctx.closePath();
  ctx.fill();
  if (flags.lampLit) {
    const fl = Math.sin(t * 9) * 6;
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(640, 330);
    ctx.quadraticCurveTo(624, 300 + fl, 640, 272);
    ctx.quadraticCurveTo(656, 300 + fl, 640, 330);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(640, 322);
    ctx.quadraticCurveTo(632, 302, 640, 286);
    ctx.quadraticCurveTo(648, 302, 640, 322);
    ctx.closePath();
    ctx.fill();
    // The beam out of the lens.
    ctx.save();
    ctx.globalAlpha = 0.8;
    const grad = ctx.createLinearGradient(cx, cy, cx + 640, cy);
    grad.addColorStop(0, 'rgba(255,233,168,0.85)');
    grad.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx + 150, cy - 26);
    ctx.lineTo(VIEW_W, cy - 70);
    ctx.lineTo(VIEW_W, cy + 70);
    ctx.lineTo(cx + 150, cy + 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // The crank socket on the lens housing.
  ctx.fillStyle = '#6a4a2a';
  ctx.fillRect(800, 240, 60, 20);
  if (flags.lensFocused) {
    ctx.strokeStyle = '#c9a13a';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(830, 250, 22, 0.4, 2.6); ctx.stroke();
  }
  // Cabinet with the crank handle.
  ctx.fillStyle = '#6a4a2a';
  ctx.fillRect(90, 300, 130, 170);
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 3;
  ctx.strokeRect(105, 315, 100, 70);
  ctx.strokeRect(105, 400, 100, 55);
  if (!world.inventory.has('crank') && !flags.lensFocused) {
    ctx.fillStyle = '#c9a13a';
    ctx.beginPath(); ctx.arc(155, 350, 12, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(155, 350); ctx.lineTo(185, 335); ctx.stroke();
  }
  // Spiral stair hint, down.
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(1100, 380, 120, 90);
  ctx.strokeStyle = '#4a4a52';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(1100, 400 + i * 18);
    ctx.lineTo(1220, 400 + i * 18);
    ctx.stroke();
  }
  mara(ctx, t, state.maraX, groundYFor('lamp'), state.maraFacing, state.maraTargetX !== null);
}

function paintTitle(ctx, t) {
  sky(ctx, t, '#060a1e', '#12233f', '#1d3a52');
  stars(ctx, t);
  moon(ctx, 1080, 100, 36);
  sea(ctx, t, 380, false, 0);
  lighthouse(ctx, t, 640, 470, 330, false, 0);
  ctx.fillStyle = '#141c28';
  ctx.fillRect(0, 470, VIEW_W, 90);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,10,30,0.55)';
  ctx.fillRect(0, 120, VIEW_W, 190);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('THE LAST LIGHT', 640, 190);
  ctx.fillText('OF GULL ROCK', 640, 262);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A point-and-click adventure in one stormy night', 640, 300);
  ctx.restore();
}

function paintWin(ctx, t, world) {
  // Dawn breaks: warm sky over the sea, the beam still sweeping.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#f7b267');
  g.addColorStop(0.5, '#e88ca0');
  g.addColorStop(1, '#3a4a6a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(640, 300, 46, 0, 6.283); ctx.fill();
  sea(ctx, t, 360, true, world.state.beamAngle);
  lighthouse(ctx, t, 640, 470, 330, true, world.state.beamAngle);
  ctx.fillStyle = '#141c28';
  ctx.fillRect(0, 470, VIEW_W, 90);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,16,40,0.62)';
  ctx.fillRect(0, 48, VIEW_W, 128);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '700 52px Georgia, serif';
  ctx.fillText('THE LIGHT IS HOME', 640, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('The fleet follows the beam in \u2014 every lantern answered, one by one.', 640, 152);
  ctx.restore();
}

/** Paint the current screen onto `ctx`. `hovered` is the hotspot under the cursor, or null. */
export function paintScene(ctx, t, world, hovered) {
  const { state } = world;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') { paintTitle(ctx, t); return; }
  if (state.screen === 'win') { paintWin(ctx, t, world); return; }
  if (state.scene === 'shore') paintShore(ctx, t, world);
  else if (state.scene === 'cottage') paintCottage(ctx, t, world);
  else paintLampRoom(ctx, t, world);
  // Hotspot rings and labels.
  const list = world.hotspots().filter((h) => !h.when || h.when());
  for (const hs of list) hotspotGlow(ctx, t, hs, hovered === hs, state.showLabels);
}
