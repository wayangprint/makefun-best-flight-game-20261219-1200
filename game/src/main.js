// Aurora Post — game flow: title → sortie → relic draft → workshop → next.
// Also stages deterministic screenshots via ?shot=cover|title|boss|win.

import { STAGES, MODES, UPGRADES } from './config.js';
import { createSortie, step, sortieResult, draftRelics } from './engine.js';
import { drawScene, drawTitle, drawDraft, drawShop, drawEnd, W, H } from './render.js';
import { FlightInput } from './input.js';
import { SkyAudio } from './audio.js';

const canvas = document.getElementById('sky');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const input = new FlightInput(canvas);
const audio = new SkyAudio();

const save = (() => {
  try { return JSON.parse(localStorage.getItem('aurora-post') || '{}'); } catch { return {}; }
})();
const ui = {
  screen: 'title', modeIndex: 0, stageIndex: Math.min(save.stage || 0, STAGES.length - 1),
  coins: save.coins || 0, relics: save.relics || [],
  upgrades: save.upgrades || { engine: 0, armor: 0, tank: 0, flares: 0 },
  stars: save.stars || {}, bestEndless: save.bestEndless || 0,
  run: null, result: null, draft: [], paused: false, seed: 7,
};
function persist() {
  try {
    localStorage.setItem('aurora-post', JSON.stringify({
      stage: ui.stageIndex, coins: ui.coins, relics: ui.relics,
      upgrades: ui.upgrades, stars: ui.stars, bestEndless: ui.bestEndless,
    }));
  } catch { /* private mode: fly without a logbook */ }
}

function startSortie() {
  const mode = MODES[ui.modeIndex].id;
  ui.run = createSortie({
    stageIndex: mode === 'campaign' ? ui.stageIndex : (mode === 'endless' ? 5 : 0),
    mode, seed: ui.seed++, relics: ui.relics, upgrades: ui.upgrades,
  });
  if (mode === 'endless') ui.run.stage = { ...STAGES[5], goal: 'endless', par: 999 };
  if (mode === 'free') ui.run.stage = { ...STAGES[0], goal: 'free', par: 999 };
  ui.screen = 'flying'; ui.paused = false;
  audio.ensure(); audio.click();
}

function finishSortie() {
  ui.result = sortieResult(ui.run);
  ui.coins += ui.result.coins;
  if (ui.run.mode === 'endless') ui.bestEndless = Math.max(ui.bestEndless, ui.run.distance);
  if (ui.result.won && ui.run.mode === 'campaign') {
    ui.stars[ui.stageIndex] = Math.max(ui.stars[ui.stageIndex] || 0, ui.result.stars);
  }
  ui.screen = 'end';
  audio.setEngine(0, false);
  if (ui.result.won) audio.win(); else audio.lose();
  persist();
}

// --- deterministic screenshot staging (real game code, posed state) ---
function stageShot(name) {
  if (name === 'title') { ui.screen = 'title'; ui.coins = 240; ui.relics = ['tailwind', 'compass']; return; }
  if (name === 'boss') {
    ui.modeIndex = 0; ui.stageIndex = 5; ui.relics = ['lantern', 'plating', 'compass'];
    ui.run = createSortie({ stageIndex: 5, seed: 11, relics: ui.relics, upgrades: ui.upgrades });
    const r = ui.run;
    r.distance = r.boss.d - 430; r.status = 'bossfight';
    r.boss.hull = 118; r.alt = 205; r.x = -30; r.speed = 126; r.throttle = 0.8;
    r.heading = 348; r.ringsHit = 4; r.parcelsGot = 2; r.score = 1840; r.coins = 96; r.time = 88;
    r.rings.forEach((ring, i) => { if (i < 4) ring.hit = true; });
    r.flares.push({ d: r.distance + 150, x: -18, alt: 212, life: 1 });
    ui.screen = 'flying';
    return;
  }
  if (name === 'win') {
    ui.modeIndex = 0; ui.stageIndex = 5; ui.relics = ['tailwind', 'feather', 'compass', 'purse'];
    ui.run = createSortie({ stageIndex: 5, seed: 11, relics: ui.relics, upgrades: ui.upgrades });
    const r = ui.run;
    r.distance = r.length - 240; r.alt = 46; r.x = 8; r.speed = 78; r.throttle = 0.3;
    r.heading = 12; r.ringsHit = 5; r.parcelsGot = 2; r.score = 2650; r.coins = 170; r.time = 132;
    r.boss.alive = false; r.bossDown = true; r.status = 'landed';
    r.landingGrade = 'Greaser landing — the Herald smoulders behind you';
    r.rings.forEach((ring) => { ring.hit = true; });
    ui.result = { won: true, stars: 3, coins: 215, score: 3240, ringsHit: 5, parcelsGot: 2, time: 132, landingGrade: r.landingGrade };
    ui.coins = 455; ui.screen = 'end';
    return;
  }
  // cover: dawn coast, ring ahead, runway beyond, instruments lit
  ui.modeIndex = 0; ui.stageIndex = 1; ui.relics = ['compass', 'magnet'];
  ui.run = createSortie({ stageIndex: 1, seed: 5, relics: ui.relics, upgrades: ui.upgrades });
  const r = ui.run;
  const next = r.rings[2];
  r.distance = next.d - 310; r.x = next.x - 20; r.alt = next.alt + 10;
  r.speed = 118; r.throttle = 0.74; r.heading = 42; r.roll = 0.34; r.pitch = 0.16;
  r.ringsHit = 2; r.parcelsGot = 3; r.score = 960; r.coins = 74; r.time = 47;
  r.rings[0].hit = true; r.rings[1].hit = true;
  r.message = 'Ring threaded! 2/5 — next ring dead ahead, courier'; r.messageTimer = 9;
  ui.screen = 'flying';
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

let last = performance.now(), t = shot ? 12.5 : 0, prev = {};
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) t += dt;

  if (input.wasPressed('KeyM')) audio.toggleMute();
  if (ui.screen === 'title') {
    for (let i = 0; i < 3; i++) if (input.wasPressed(`Digit${i + 1}`)) ui.modeIndex = i;
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('Mouse')) startSortie();
    drawTitle(ctx, ui, t);
  } else if (ui.screen === 'flying') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) ui.paused = !ui.paused;
    if (!ui.paused && !shot) {
      const before = { rings: ui.run.ringsHit, parcels: ui.run.parcelsGot,
        hull: ui.run.hull, shots: ui.run.shotsFired, boss: ui.run.boss?.hull };
      step(ui.run, input.flight(), dt);
      if (ui.run.ringsHit > before.rings) audio.ring();
      if (ui.run.parcelsGot > before.parcels) audio.parcel();
      if (ui.run.hull < before.hull) audio.hurt();
      if (ui.run.shotsFired > before.shots) audio.flare();
      if (before.boss !== undefined && ui.run.boss && ui.run.boss.hull < before.boss) audio.thunder();
      if (ui.run.stalled && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) audio.stall();
      audio.setEngine(ui.run.throttle, true);
      if (ui.run.status === 'landed' || ui.run.status === 'crashed') finishSortie();
    }
    drawScene(ctx, ui.run, t);
    if (ui.paused) {
      ctx.fillStyle = 'rgba(5,10,24,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.font = '700 52px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9b0';
      ctx.fillText('⏸ PAUSED — P to fly on', 640, 360);
    }
  } else if (ui.screen === 'end') {
    drawEnd(ctx, ui.run, ui.result, ui, t);
    if (!shot && (input.wasPressed('Enter') || input.wasPressed('Mouse'))) {
      if (ui.result.won && ui.run.mode === 'campaign') {
        ui.draft = draftRelics(ui.relics, ui.seed * 31 + ui.stageIndex);
        ui.screen = ui.draft.length ? 'draft' : 'shop';
      } else if (ui.result.won) { ui.screen = 'title'; }
      else startSortie();
    }
    if (input.wasPressed('Escape')) ui.screen = 'title';
  } else if (ui.screen === 'draft') {
    drawScene(ctx, ui.run, t);
    drawDraft(ctx, ui.draft, ui);
    for (let i = 0; i < ui.draft.length; i++) {
      if (input.wasPressed(`Digit${i + 1}`)) {
        ui.relics.push(ui.draft[i].id); audio.parcel(); persist();
        ui.screen = 'shop';
      }
    }
  } else if (ui.screen === 'shop') {
    drawScene(ctx, ui.run, t);
    drawShop(ctx, UPGRADES, ui);
    UPGRADES.forEach((u, i) => {
      const lvl = ui.upgrades[u.id];
      if (input.wasPressed(`Digit${i + 1}`) && lvl < u.max && ui.coins >= u.cost[lvl]) {
        ui.coins -= u.cost[lvl]; ui.upgrades[u.id]++; audio.ring(); persist();
      }
    });
    if (input.wasPressed('Enter') || input.wasPressed('Mouse')) {
      ui.stageIndex = Math.min(ui.stageIndex + 1, STAGES.length - 1);
      if (ui.stageIndex === STAGES.length - 1 && ui.stars[STAGES.length - 1]) ui.stageIndex = 0;
      persist(); startSortie();
    }
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
