// Aurora Post — all drawing: chase-view sky, shattered isles, the lantern
// plane, the Tempest Herald, lit instruments and every screen. Canvas vector
// art written for this game; no images are loaded.

import { REALMS, STAGES, MODES } from './config.js';
import { maxFuel, maxHull } from './engine.js';

export const W = 1280, H = 720;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = 'rgba(8,18,36,0.78)') {
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, s, x, y, size, color = '#fff', align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(s, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function horizonY(run) {
  return clamp(312 - run.pitch * 42 + (run.alt - 150) * 0.10, 215, 400);
}
// Project a world point (distance ahead, lateral x, altitude) to the screen.
export function project(run, dAhead, x, alt) {
  const z = Math.max(24, dAhead);
  const f = 540 / z;
  return { x: W / 2 + (x - run.x) * f, y: horizonY(run) + (run.alt - alt) * f * 0.92, f, z };
}

function drawSky(ctx, realm, run, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, realm.sky[0]); g.addColorStop(0.55, realm.sky[1]); g.addColorStop(1, realm.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (realm.stars > 0.2) {
    for (let i = 0; i < 130; i++) {
      const sx = hash(i) * W, sy = hash(i + 500) * 330;
      ctx.globalAlpha = realm.stars * (0.35 + 0.65 * hash(i + 900));
      ctx.fillStyle = '#eaf6ff'; ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }
  if (realm.aurora) {
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 32) {
        const y = 60 + band * 44 + Math.sin(x * 0.006 + t * 0.35 + band * 1.7) * 34;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ['rgba(80,255,170,0.34)', 'rgba(90,200,255,0.26)', 'rgba(190,120,255,0.20)'][band];
      ctx.lineWidth = 30 - band * 6; ctx.stroke();
    }
  }
  const sunX = W * 0.76 - run.x * 0.35, sunY = H * realm.sunY - run.pitch * 30;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, realm.sun); glow.addColorStop(0.25, 'rgba(255,240,200,0.55)');
  glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, 7); ctx.fill();
  ctx.fillStyle = realm.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
}

function ridge(ctx, baseY, amp, color, offset, seed) {
  ctx.beginPath(); ctx.moveTo(-40, baseY + 90);
  for (let x = -40; x <= W + 40; x += 46) {
    const n = hash(Math.floor((x + offset) / 46) + seed) * amp
      + Math.sin((x + offset) * 0.008 + seed) * amp * 0.45;
    ctx.lineTo(x, baseY - Math.abs(n));
  }
  ctx.lineTo(W + 40, baseY + 90); ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
}

function drawGround(ctx, realm, run) {
  const hz = horizonY(run);
  ctx.fillStyle = realm.water; ctx.fillRect(0, hz, W, H - hz);
  // Island field patches in perspective rows, scrolling with distance.
  const seg = 300, first = Math.floor(run.distance / seg);
  for (let i = 14; i >= 0; i--) {
    const idx = first + i;
    const d0 = idx * seg - run.distance, d1 = d0 + seg;
    if (d1 < 40) continue;
    const lane = (hash(idx * 3 + 1) - 0.5) * 520;
    const half = 190 + hash(idx * 7) * 210;
    const a = project(run, Math.max(40, d0), lane - half, 0);
    const b = project(run, Math.max(40, d0), lane + half, 0);
    const c = project(run, d1, lane + half * 0.92, 0);
    const d = project(run, d1, lane - half * 0.92, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fillStyle = idx % 2 ? realm.ground : realm.groundAlt; ctx.fill();
    ctx.strokeStyle = 'rgba(255,235,190,0.20)'; ctx.lineWidth = 2; ctx.stroke();
    // Lantern village dots + trees on the isle.
    if (d0 > 120 && d0 < 2600) {
      for (let j = 0; j < 7; j++) {
        const p = project(run, d0 + hash(idx * 31 + j) * seg,
          lane + (hash(idx * 17 + j) - 0.5) * half * 1.5, 0);
        const s = clamp(p.f * 9, 1.5, 13);
        ctx.fillStyle = j % 3 ? 'rgba(20,60,40,0.85)' : realm.accent;
        ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.7, s * 0.55, 0, 7); ctx.fill();
        if (j % 3 === 0) { ctx.fillStyle = '#5a3d2b'; ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s * 0.6); }
      }
    }
  }
  // River of light down the middle distance.
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const d = 90 + i * 190;
    const p = project(run, d, Math.sin((run.distance + d) * 0.0016) * 150, 0);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = 'rgba(160,225,255,0.35)'; ctx.lineWidth = 10; ctx.stroke();
}

function drawRunway(ctx, realm, run) {
  if (run.mode === 'endless') return;
  const rem = run.length - run.distance;
  if (rem > 1700) return;
  const zNear = Math.max(55, rem - 560), zFar = rem + 340;
  const c = (z, x) => project(run, z, x, 0);
  const pts = [c(zNear, -58), c(zNear, 58), c(zFar, 58), c(zFar, -58)];
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = '#2c3440'; ctx.fill();
  ctx.strokeStyle = '#f4f6f8'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const z = zNear + (zFar - zNear) * (i / 9);
    const a = c(z, 0), b = c(z + (zFar - zNear) / 18, 0);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = clamp(a.f * 3.2, 1, 9); ctx.stroke();
    for (const side of [-62, 62]) {
      const p = c(z, side);
      ctx.fillStyle = realm.accent;
      ctx.beginPath(); ctx.arc(p.x, p.y - clamp(p.f * 4, 1, 8), clamp(p.f * 3.4, 1.4, 8), 0, 7); ctx.fill();
    }
  }
  const label = c(zFar, 0);
  text(ctx, '✈ LANTERN FIELD — LAND HERE', label.x, label.y - 34, clamp(label.f * 26, 13, 30), '#ffe9b0');
}

function drawRing(ctx, run, ring, isNext, t) {
  const d = ring.d - run.distance;
  if (d < 30 || d > 2600) return;
  const p = project(run, d, ring.x, ring.alt);
  const r = clamp(36 * p.f, 4, 190) * (isNext ? 1 + Math.sin(t * 5) * 0.045 : 1);
  ctx.save();
  ctx.translate(p.x, p.y); ctx.scale(1, 0.94);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
  ctx.strokeStyle = ring.hit ? 'rgba(120,255,170,0.9)' : isNext ? '#ffd166' : 'rgba(110,230,220,0.85)';
  ctx.lineWidth = clamp(r * 0.13, 2, 15); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, 7);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = clamp(r * 0.045, 1, 5); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * (isNext ? 0.9 : 0.25);
    ctx.fillStyle = isNext ? '#fff0c0' : '#bffcff';
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, clamp(r * 0.07, 1.4, 7), 0, 7); ctx.fill();
  }
  ctx.restore();
  if (isNext && d > 120) text(ctx, `◎ ${Math.round(d)}m`, p.x, p.y - r - 20, 21, '#ffe9b0');
}

function drawParcel(ctx, run, parcel, t) {
  const d = parcel.d - run.distance;
  if (parcel.got || d < 30 || d > 2200) return;
  const p = project(run, d, parcel.x, parcel.alt + Math.sin(t * 2 + parcel.d) * 5);
  const s = clamp(17 * p.f, 3, 64);
  ctx.fillStyle = '#ff8fab';
  ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.15, s * 0.85, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(p.x - s * 0.8, p.y - s * 1.1); ctx.lineTo(p.x - s * 0.4, p.y - s * 0.2);
  ctx.moveTo(p.x + s * 0.8, p.y - s * 1.1); ctx.lineTo(p.x + s * 0.4, p.y - s * 0.2);
  ctx.stroke();
  ctx.fillStyle = '#c98a4b'; ctx.fillRect(p.x - s * 0.45, p.y - s * 0.25, s * 0.9, s * 0.75);
  ctx.strokeStyle = '#7a4d22'; ctx.strokeRect(p.x - s * 0.45, p.y - s * 0.25, s * 0.9, s * 0.75);
  ctx.fillStyle = '#fff3d6'; ctx.fillRect(p.x - s * 0.16, p.y - s * 0.08, s * 0.32, s * 0.3);
}

function drawHazard(ctx, run, h, t) {
  const d = h.d - run.distance;
  if (h.hit || d < 26 || d > 2400) return;
  if (h.kind === 'spire') {
    const base = project(run, d, h.x, 0), top = project(run, d, h.x, h.height);
    const wdt = clamp(30 * base.f, 3, 90);
    ctx.beginPath();
    ctx.moveTo(base.x - wdt, base.y); ctx.lineTo(top.x, top.y); ctx.lineTo(base.x + wdt, base.y);
    ctx.closePath();
    ctx.fillStyle = '#4c3a4a'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,180,140,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(top.x, top.y, clamp(4 * top.f, 1.5, 7), 0, 7); ctx.fill();
  } else if (h.kind === 'bird') {
    const p = project(run, d, h.x + Math.sin(t * 1.7 + h.phase) * 22, h.alt + Math.sin(t * 3 + h.phase) * 7);
    const s = clamp(15 * p.f, 2.5, 52), flap = Math.sin(t * 11 + h.phase) * s * 0.55;
    ctx.strokeStyle = '#22314a'; ctx.lineWidth = clamp(s * 0.16, 1.4, 6); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x - s * 0.35, p.y + s * 0.25, p.x, p.y);
    ctx.quadraticCurveTo(p.x + s * 0.35, p.y + s * 0.25, p.x + s, p.y - flap);
    ctx.stroke();
    ctx.fillStyle = '#f2f5f8'; ctx.beginPath(); ctx.ellipse(p.x, p.y, s * 0.34, s * 0.2, 0, 0, 7); ctx.fill();
  } else {
    const p = project(run, d, h.x, h.alt);
    const s = clamp(17 * p.f, 3, 58) * (1 + Math.sin(t * 9 + h.phase) * 0.14);
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, s * 2.1);
    glow.addColorStop(0, 'rgba(255,255,190,0.95)'); glow.addColorStop(0.4, 'rgba(150,120,255,0.55)');
    glow.addColorStop(1, 'rgba(120,90,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, s * 2.1, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff7ae'; ctx.lineWidth = clamp(s * 0.14, 1.4, 5);
    ctx.beginPath();
    ctx.moveTo(p.x + s * 0.25, p.y - s); ctx.lineTo(p.x - s * 0.3, p.y + s * 0.1);
    ctx.lineTo(p.x + s * 0.12, p.y + s * 0.1); ctx.lineTo(p.x - s * 0.25, p.y + s);
    ctx.stroke();
  }
}

function drawBoss(ctx, run, t) {
  const b = run.boss;
  if (!b?.alive) return;
  const d = b.d - run.distance;
  if (d < 40 || d > 3200) return;
  const p = project(run, d, b.x, b.alt);
  const s = clamp(150 * p.f, 26, 430);
  ctx.save(); ctx.translate(p.x, p.y + Math.sin(t * 1.3) * s * 0.03);
  // Envelope with storm stripes
  const g = ctx.createLinearGradient(0, -s * 0.52, 0, s * 0.52);
  g.addColorStop(0, '#5b4a8a'); g.addColorStop(0.5, '#372b5e'); g.addColorStop(1, '#1d1838');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(190,170,255,0.7)'; ctx.lineWidth = Math.max(2, s * 0.018); ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(i * s * 0.24, 0, s * 0.13, s * 0.5 * Math.sqrt(1 - (i * 0.24) ** 2), 0, 0, 7);
    ctx.strokeStyle = i % 2 ? 'rgba(255,209,102,0.55)' : 'rgba(140,220,255,0.4)';
    ctx.lineWidth = Math.max(1.5, s * 0.014); ctx.stroke();
  }
  // Fins, gondola, lanterns, propellers
  ctx.fillStyle = '#8a3b5e';
  ctx.beginPath(); ctx.moveTo(-s * 0.92, 0); ctx.lineTo(-s * 1.22, -s * 0.42); ctx.lineTo(-s * 1.05, s * 0.05); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s * 0.92, 0); ctx.lineTo(-s * 1.22, s * 0.42); ctx.lineTo(-s * 1.05, -s * 0.05); ctx.closePath(); ctx.fill();
  rr(ctx, -s * 0.42, s * 0.42, s * 0.84, s * 0.3, s * 0.08);
  ctx.fillStyle = '#241d42'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = Math.max(1.5, s * 0.014); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath(); ctx.arc(-s * 0.32 + i * s * 0.13, s * 0.57, Math.max(2, s * 0.035), 0, 7); ctx.fill();
  }
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * s * 0.58, s * 0.52); ctx.rotate(t * 22 * side);
    ctx.strokeStyle = 'rgba(230,240,255,0.75)'; ctx.lineWidth = Math.max(2, s * 0.02);
    ctx.beginPath(); ctx.moveTo(-s * 0.17, 0); ctx.lineTo(s * 0.17, 0);
    ctx.moveTo(0, -s * 0.17); ctx.lineTo(0, s * 0.17); ctx.stroke(); ctx.restore();
  }
  text(ctx, '⚡ THE TEMPEST HERALD ⚡', 0, -s * 0.68, clamp(s * 0.13, 14, 34), '#e6dcff');
  // Hull bar
  const bw = s * 1.5;
  rr(ctx, -bw / 2, -s * 0.60, bw, Math.max(7, s * 0.055), 6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  rr(ctx, -bw / 2, -s * 0.60, bw * clamp(b.hull / b.maxHull, 0, 1), Math.max(7, s * 0.055), 6);
  ctx.fillStyle = b.phase === 3 ? '#ff5e6c' : '#b388ff'; ctx.fill();
  if (b.phase >= 2) {
    ctx.strokeStyle = 'rgba(255,247,174,0.85)'; ctx.lineWidth = Math.max(1.5, s * 0.012);
    for (let i = 0; i < b.phase; i++) {
      const lx = (hash(Math.floor(t * 3) + i * 9) - 0.5) * s * 1.7;
      ctx.beginPath(); ctx.moveTo(lx, s * 0.45);
      ctx.lineTo(lx - s * 0.08, s * 0.85); ctx.lineTo(lx + s * 0.05, s * 0.85);
      ctx.lineTo(lx - s * 0.04, s * 1.2); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawClouds(ctx, realm, run, t, foreground) {
  for (let i = 0; i < (foreground ? 5 : 11); i++) {
    const speed = foreground ? 260 : 60;
    const span = 2600;
    const d = ((i * 613 + (foreground ? 300 : 0) - run.distance * (foreground ? 1.6 : 0.55)) % span + span) % span;
    const cx = ((hash(i * 13 + (foreground ? 40 : 0)) * 1.5 - 0.25) * W) - run.x * (foreground ? 1.5 : 0.4);
    const cy = 90 + hash(i * 29) * (foreground ? 520 : 300) - run.pitch * 24;
    const s = (foreground ? 150 : 70) + hash(i * 7) * 90 - d * 0.018;
    if (s < 18) continue;
    ctx.fillStyle = realm.cloud;
    ctx.globalAlpha = foreground ? 0.20 : 0.75;
    for (const [ox, oy, r] of [[0, 0, 1], [-0.75, 0.16, 0.68], [0.78, 0.14, 0.72], [0.1, -0.3, 0.62]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * s, cy + oy * s * 0.5, s * r, s * r * 0.42, 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// The courier plane from behind: long lantern wings, twin props, mail sacks.
export function drawPlane(ctx, run, t) {
  const cx = W / 2 + run.roll * 44;
  const cy = 512 - run.pitch * 30 + Math.sin(t * 2.2) * 4;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(run.roll * 0.52);
  const hurt = run.hurtTimer > 0.35;
  // Wings
  for (const side of [-1, 1]) {
    const g = ctx.createLinearGradient(0, 0, side * 300, 0);
    g.addColorStop(0, '#b8433a'); g.addColorStop(1, '#e07a4a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(side * 26, -6);
    ctx.quadraticCurveTo(side * 190, -34, side * 308, -18);
    ctx.quadraticCurveTo(side * 322, 2, side * 300, 16);
    ctx.quadraticCurveTo(side * 170, 30, side * 30, 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e2a24'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,210,0.65)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 60, 2); ctx.quadraticCurveTo(side * 190, -12, side * 292, -6); ctx.stroke();
    // Wing roundel + lantern tip
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(side * 215, -2, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e6f8e'; ctx.beginPath(); ctx.arc(side * 215, -2, 10, 0, 7); ctx.fill();
    const lamp = ctx.createRadialGradient(side * 306, -8, 1, side * 306, -8, 34);
    lamp.addColorStop(0, side < 0 ? 'rgba(255,90,90,0.95)' : 'rgba(110,255,170,0.95)');
    lamp.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(side * 306, -8, 34, 0, 7); ctx.fill();
    // Twin propeller discs
    ctx.save(); ctx.translate(side * 128, -14);
    ctx.fillStyle = 'rgba(240,248,255,0.20)';
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 52, 0, 0, 7); ctx.fill();
    ctx.rotate(t * 34 * side);
    ctx.strokeStyle = 'rgba(60,40,30,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(0, 50); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#3a2c28'; ctx.beginPath(); ctx.arc(side * 128, -14, 9, 0, 7); ctx.fill();
  }
  // Fuselage (tapered, seen from behind-above)
  const fg = ctx.createLinearGradient(-46, 0, 46, 0);
  fg.addColorStop(0, '#8a4a34'); fg.addColorStop(0.5, '#d98d5a'); fg.addColorStop(1, '#8a4a34');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, -92);
  ctx.quadraticCurveTo(40, -60, 44, 6);
  ctx.quadraticCurveTo(40, 74, 16, 108);
  ctx.lineTo(-16, 108);
  ctx.quadraticCurveTo(-40, 74, -44, 6);
  ctx.quadraticCurveTo(-40, -60, 0, -92);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5e3222'; ctx.lineWidth = 3; ctx.stroke();
  // Lit cockpit canopy
  const cg = ctx.createRadialGradient(0, -44, 4, 0, -40, 42);
  cg.addColorStop(0, '#fff6cf'); cg.addColorStop(0.55, '#8fd8e8'); cg.addColorStop(1, '#2e6f8e');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.ellipse(0, -40, 25, 40, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3428'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-8, -56, 7, 15, -0.35, 0, 7); ctx.fill();
  // Mail sacks + stripe
  ctx.fillStyle = '#2e6f8e'; ctx.fillRect(-42, 22, 84, 13);
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#c98a4b';
    rr(ctx, side * 30 - 15, 44, 30, 34, 8); ctx.fill();
    ctx.strokeStyle = '#7a4d22'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '✉', side * 30, 62, 19, '#fff3d6');
  }
  // Tail fin + stabilisers
  ctx.fillStyle = '#b8433a';
  ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(7, 128); ctx.lineTo(-7, 128); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-96, 104); ctx.quadraticCurveTo(0, 88, 96, 104);
  ctx.quadraticCurveTo(0, 122, -96, 104); ctx.closePath();
  ctx.fillStyle = '#e07a4a'; ctx.fill();
  ctx.strokeStyle = '#6e2a24'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '✦', 0, 104, 24, '#ffe9b0');
  if (hurt) { ctx.fillStyle = 'rgba(255,70,70,0.28)'; ctx.beginPath(); ctx.ellipse(0, 0, 320, 120, 0, 0, 7); ctx.fill(); }
  if (run.hull < maxHull(run) * 0.35 && run.status !== 'crashed') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(70,70,80,${0.30 - i * 0.06})`;
      ctx.beginPath(); ctx.arc(18 + Math.sin(t * 6 + i) * 9, 70 + i * 26, 13 + i * 7, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function gauge(ctx, x, y, r, frac, label, value, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
  ctx.fillStyle = 'rgba(10,20,38,0.88)'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#fff' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill();
  text(ctx, label, 0, r * 0.42, 15, '#bfe3ff');
  text(ctx, value, 0, r * 0.68, 21, '#fff');
  ctx.restore();
}

function bar(ctx, x, y, w, frac, color, label) {
  rr(ctx, x, y, w, 17, 8); ctx.fillStyle = 'rgba(8,18,36,0.8)'; ctx.fill();
  rr(ctx, x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), 13, 6);
  ctx.fillStyle = color; ctx.fill();
  text(ctx, label, x + w / 2, y + 9, 14, '#10203a');
}

export function drawHud(ctx, run, t) {
  const realm = REALMS[run.stage.realm];
  // Objective panel
  panel(ctx, 18, 16, 356, 104);
  text(ctx, `✈ ${run.mode === 'endless' ? 'ENDLESS STORM RUN' : run.mode === 'free' ? 'FREE FLIGHT' : `STAGE ${run.stage.id} · ${run.stage.name.toUpperCase()}`}`,
    196, 40, 20, '#ffe9b0');
  text(ctx, `${realm.name} — ${realm.tagline}`, 196, 66, 16, '#bfe3ff');
  const goal = run.boss?.alive && run.status === 'bossfight'
    ? '⚡ Shoot the Herald — Space / click!'
    : run.mode === 'endless' ? `Rings ${run.ringsHit} · Parcels ${run.parcelsGot} · ${(run.distance / 1000).toFixed(1)} km`
    : `◎ Rings ${run.ringsHit}/${run.rings.length}   ✉ Parcels ${run.parcelsGot}/${run.parcels.length}`
      + (run.boss?.alive ? '   ⚡ Herald ahead' : `   🛬 ${Math.max(0, Math.round(run.length - run.distance))}m`);
  text(ctx, goal, 196, 94, 18, '#fff');
  // Compass tape (heading)
  panel(ctx, 452, 16, 376, 58);
  ctx.save(); ctx.beginPath(); ctx.rect(456, 18, 368, 54); ctx.clip();
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let i = -4; i <= 4; i++) {
    const deg = ((Math.round(run.heading / 15) + i) * 15 % 360 + 360) % 360;
    const x = 640 + i * 42 - ((run.heading % 15) / 15) * 42;
    const label = deg % 45 === 0 ? dirs[deg / 45] : `${deg}°`;
    text(ctx, label, x, 38, deg % 45 === 0 ? 21 : 14, deg % 45 === 0 ? '#ffe9b0' : '#9fc6e8');
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - 1, 56, 2, 10);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(640, 66); ctx.lineTo(632, 52); ctx.lineTo(648, 52); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(Math.round(run.heading)).padStart(3, '0')}°`, 640, 90, 17, '#fff');
  // Score panel
  panel(ctx, 906, 16, 356, 104);
  text(ctx, `SCORE ${Math.round(run.score)}`, 1084, 42, 25, '#ffe9b0');
  text(ctx, `◉ ${run.coins} coins    ⏱ ${run.time.toFixed(0)}s / par ${run.stage.par}s`, 1084, 72, 18, '#bfe3ff');
  text(ctx, run.relics.length ? `Relics: ${run.relics.length} carried` : 'No relics yet — clear a stage!',
    1084, 97, 16, '#fff');
  // Lit instruments
  gauge(ctx, 108, 612, 82, run.speed / 180, 'AIRSPEED', `${Math.round(run.speed)} kt`,
    run.stalled ? '#ff5e6c' : '#7dffcb');
  gauge(ctx, 1172, 612, 82, run.alt / 420, 'ALTITUDE', `${Math.round(run.alt * 10)} ft`, '#ffd166');
  // Artificial horizon
  ctx.save(); ctx.translate(640, 648);
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.clip();
  ctx.rotate(-run.roll * 0.55);
  ctx.fillStyle = '#3d7ab8'; ctx.fillRect(-60, -60 + run.pitch * 26, 120, 60);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-60, run.pitch * 26, 120, 60);
  ctx.restore();
  ctx.beginPath(); ctx.arc(640, 648, 46, 0, 7);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(606, 648); ctx.lineTo(628, 648); ctx.moveTo(652, 648); ctx.lineTo(674, 648); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(640, 648, 5, 0, 7); ctx.fill();
  // Throttle / fuel / hull
  bar(ctx, 452, 588, 150, run.throttle, '#ffb347', `THR ${Math.round(run.throttle * 100)}%`);
  bar(ctx, 678, 588, 150, run.fuel / maxFuel(run), run.fuel < 22 ? '#ff5e6c' : '#7dffcb',
    run.mode === 'free' ? 'FUEL ∞' : `FUEL ${Math.round(run.fuel)}`);
  bar(ctx, 452, 614, 150, run.hull / maxHull(run), run.hull < 35 ? '#ff5e6c' : '#6ec6ff',
    `HULL ${Math.ceil(run.hull)}`);
  bar(ctx, 678, 614, 150, 1 - run.flareTimer / 0.55, '#e6dcff',
    run.flareTimer <= 0 ? 'FLARE READY' : 'FLARE …');
  if (run.stalled && run.status !== 'landed') {
    if (Math.floor(t * 3) % 2 === 0) text(ctx, '⚠ STALL — nose down, add throttle! ⚠', 640, 150, 30, '#ff8f9a');
  }
  if (run.messageTimer > 0 && run.message) {
    panel(ctx, 340, 112, 600, 46, 'rgba(8,18,36,0.66)');
    text(ctx, run.message, 640, 136, 22, '#ffe9b0');
  }
  text(ctx, 'W/S pitch · A/D bank · Shift/Ctrl throttle · Space flare · mouse steers · P pause · M mute',
    640, 704, 15, 'rgba(255,255,255,0.85)');
}

export function drawScene(ctx, run, t) {
  const realm = REALMS[run.stage.realm];
  drawSky(ctx, realm, run, t);
  const hz = horizonY(run);
  ridge(ctx, hz - 6, 92, realm.far, run.x * 0.6 + run.distance * 0.012, 31);
  ridge(ctx, hz + 8, 58, realm.near, run.x * 1.1 + run.distance * 0.03, 77);
  drawGround(ctx, realm, run);
  drawRunway(ctx, realm, run);
  drawClouds(ctx, realm, run, t, false);
  // Guide line to the next ring
  const next = run.rings.filter((r) => !r.hit && !r.missed && r.d > run.distance)
    .sort((a, b) => a.d - b.d)[0];
  if (next) {
    const p = project(run, next.d - run.distance, next.x, next.alt);
    ctx.save(); ctx.setLineDash([7, 11]);
    ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(640, 470); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.restore();
  }
  const far = (a, b) => (b.d - run.distance) - (a.d - run.distance);
  [...run.hazards].sort(far).forEach((h) => drawHazard(ctx, run, h, t));
  [...run.parcels].sort(far).forEach((p) => drawParcel(ctx, run, p, t));
  [...run.rings].sort(far).forEach((r) => drawRing(ctx, run, r, r === next, t));
  drawBoss(ctx, run, t);
  for (const f of run.flares) {
    const p = project(run, f.d - run.distance, f.x, f.alt);
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 30);
    glow.addColorStop(0, 'rgba(255,246,200,1)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, 7); ctx.fill();
  }
  drawPlane(ctx, run, t);
  drawClouds(ctx, realm, run, t, true);
  // Vignette
  const v = ctx.createRadialGradient(640, 360, 330, 640, 360, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,8,20,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  drawHud(ctx, run, t);
}

export function drawTitle(ctx, ui, t) {
  const realm = REALMS[2];
  drawSky(ctx, realm, { x: Math.sin(t * 0.2) * 30, pitch: 0.08 }, t);
  ridge(ctx, 470, 120, realm.far, t * 4, 31);
  ridge(ctx, 512, 76, realm.near, t * 9, 77);
  ctx.fillStyle = realm.water; ctx.fillRect(0, 512, W, 208);
  for (let i = 0; i < 26; i++) {
    const x = hash(i * 3) * W, y = 530 + hash(i * 11) * 170;
    ctx.fillStyle = i % 4 ? 'rgba(125,255,203,0.5)' : 'rgba(255,209,102,0.8)';
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  }
  text(ctx, '✦ AURORA POST ✦', 640, 92, 76, '#ffe9b0');
  text(ctx, 'Sky Courier of the Shattered Isles', 640, 148, 31, '#bfe3ff');
  text(ctx, 'Thread the rings · carry the mail · outfly the Tempest Herald', 640, 188, 20, '#fff');
  // Mode cards
  MODES.forEach((m, i) => {
    const x = 150 + i * 345, y = 228;
    panel(ctx, x, y, 320, 118, ui.modeIndex === i ? 'rgba(70,44,10,0.88)' : 'rgba(8,18,36,0.78)');
    if (ui.modeIndex === i) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; rr(ctx, x, y, 320, 118, 14); ctx.stroke(); }
    text(ctx, `${i + 1}. ${m.name}`, x + 160, y + 36, 24, ui.modeIndex === i ? '#ffe9b0' : '#fff');
    text(ctx, m.desc, x + 160, y + 74, 16.5, '#bfe3ff');
  });
  // Campaign map: 6 stages, 3 realms
  panel(ctx, 150, 372, 980, 182);
  text(ctx, 'THE MAIL ROUTE — 6 SORTIES · 3 REALMS', 640, 398, 21, '#ffe9b0');
  STAGES.forEach((s, i) => {
    const x = 245 + i * 158, y = 456 + Math.sin(i * 1.25) * 15;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([6, 7]);
      ctx.beginPath(); ctx.moveTo(x - 158, 456 + Math.sin((i - 1) * 1.25) * 15); ctx.lineTo(x, y); ctx.stroke();
      ctx.setLineDash([]);
    }
    const stars = ui.stars[i] || 0;
    ctx.beginPath(); ctx.arc(x, y, 27, 0, 7);
    ctx.fillStyle = s.goal === 'boss' ? '#5b2a6e' : REALMS[s.realm].ground; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, s.goal === 'boss' ? '⚡' : `${s.id}`, x, y + 1, 24, '#fff');
    text(ctx, REALMS[s.realm].name, x, y + 48, 15, '#bfe3ff');
    if (stars) text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), x, y - 44, 16, '#ffd166');
  });
  text(ctx, `◉ ${ui.coins} coins · Relics ${ui.relics.length}/9 · Best endless ${(ui.bestEndless / 1000).toFixed(1)} km`,
    640, 534, 18, '#fff');
  text(ctx, 'ENTER / click — take off      1·2·3 — choose mode      W/S pitch · A/D bank · Shift throttle · Space flare',
    640, 578, 20, '#ffe9b0');
  text(ctx, 'Land slow on the runway to finish a sortie. Stall below 52 kt. Fuel is a decision.',
    640, 612, 18, '#bfe3ff');
}

export function drawDraft(ctx, draft, ui) {
  ctx.fillStyle = 'rgba(5,10,24,0.72)'; ctx.fillRect(0, 0, W, H);
  text(ctx, '✦ CHOOSE A RELIC ✦', 640, 130, 44, '#ffe9b0');
  text(ctx, 'The isles reward their courier. Pick one — it flies with you from now on.', 640, 182, 20, '#bfe3ff');
  draft.forEach((r, i) => {
    const x = 190 + i * 320, y = 240;
    panel(ctx, x, y, 290, 250, 'rgba(16,26,52,0.94)');
    text(ctx, r.icon, x + 145, y + 62, 58, '#ffd166');
    text(ctx, r.name, x + 145, y + 128, 23, '#fff');
    text(ctx, r.desc, x + 145, y + 172, 17, '#bfe3ff');
    text(ctx, `press ${i + 1}`, x + 145, y + 216, 17, '#ffe9b0');
  });
  text(ctx, `Relics carried: ${ui.relics.length} · Coins ◉ ${ui.coins}`, 640, 560, 19, '#fff');
}

export function drawShop(ctx, upgrades, ui) {
  ctx.fillStyle = 'rgba(5,10,24,0.72)'; ctx.fillRect(0, 0, W, H);
  text(ctx, '🔧 LANTERN FIELD WORKSHOP', 640, 118, 42, '#ffe9b0');
  text(ctx, `Spend coins on your plane — ◉ ${ui.coins} in the purse`, 640, 168, 20, '#bfe3ff');
  upgrades.forEach((u, i) => {
    const x = 130 + i * 262, y = 224, lvl = ui.upgrades[u.id];
    panel(ctx, x, y, 240, 236, 'rgba(16,26,52,0.94)');
    text(ctx, u.name.toUpperCase(), x + 120, y + 40, 24, '#fff');
    text(ctx, '●'.repeat(lvl) + '○'.repeat(u.max - lvl), x + 120, y + 82, 26, '#ffd166');
    text(ctx, u.desc, x + 120, y + 126, 16.5, '#bfe3ff');
    text(ctx, lvl >= u.max ? 'MAXED' : `press ${i + 1} · ◉ ${u.cost[lvl]}`, x + 120, y + 182, 19,
      lvl >= u.max ? '#7dffcb' : '#ffe9b0');
  });
  text(ctx, 'ENTER — next sortie', 640, 540, 24, '#ffe9b0');
}

export function drawEnd(ctx, run, result, ui, t) {
  drawScene(ctx, run, t);
  ctx.fillStyle = 'rgba(5,10,24,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 120, 620, 440, 'rgba(10,20,42,0.94)');
  const won = result.won;
  text(ctx, won ? (run.stage.goal === 'boss' ? '✦ THE ROUTE IS OPEN ✦' : '✦ DELIVERY COMPLETE ✦')
    : run.status === 'crashed' ? 'THE LANTERNS GO DARK' : 'SORTIE INCOMPLETE',
    640, 180, 40, won ? '#ffe9b0' : '#ff9aa5');
  text(ctx, won ? '★★★'.slice(0, result.stars) + '☆☆☆'.slice(0, 3 - result.stars) : '☆☆☆', 640, 238, 46, '#ffd166');
  text(ctx, run.landingGrade || (run.status === 'crashed' ? 'The isles keep the mail this time.' : 'Objectives unmet — fly it again.'),
    640, 290, 21, '#bfe3ff');
  text(ctx, `◎ Rings ${result.ringsHit}/${run.rings.length}    ✉ Parcels ${result.parcelsGot}/${run.parcels.length}    ⏱ ${result.time.toFixed(0)}s`,
    640, 342, 23, '#fff');
  text(ctx, `Hull ${Math.ceil(run.hull)} · Fuel ${Math.round(run.fuel)} · Score ${result.score}`, 640, 384, 21, '#fff');
  text(ctx, `◉ +${result.coins} coins earned (purse ${ui.coins})`, 640, 426, 21, '#ffe9b0');
  text(ctx, won ? 'ENTER — relic draft & workshop' : 'ENTER — retry sortie · ESC — title', 640, 496, 22, '#7dffcb');
}
