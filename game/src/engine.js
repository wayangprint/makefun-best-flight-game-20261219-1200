// Aurora Post — flight engine. Pure logic, no DOM: the same step() the browser
// runs is driven headlessly by the test autopilot, so balance is measured.

import { STAGES, RELICS, TUNING } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function hasRelic(run, id) { return run.relics.includes(id); }

export function maxHull(run) {
  return TUNING.baseHull + run.upgrades.armor * 25 + (hasRelic(run, 'plating') ? 40 : 0);
}
export function maxFuel(run) {
  return TUNING.baseFuel * (1 + run.upgrades.tank * 0.22) * (hasRelic(run, 'tank') ? 1.35 : 1);
}
export function stallSpeed(run) {
  return hasRelic(run, 'glider') ? TUNING.stallSpeed - 14 : TUNING.stallSpeed;
}

// Build one sortie: rings, parcels and hazards strung along the course.
export function createSortie({ stageIndex = 0, mode = 'campaign', seed = 1,
  relics = [], upgrades = { engine: 0, armor: 0, tank: 0, flares: 0 } } = {}) {
  const stage = STAGES[clamp(stageIndex, 0, STAGES.length - 1)];
  const rng = makeRng(seed * 7919 + stageIndex * 131 + (mode === 'endless' ? 17 : 0));
  const endless = mode === 'endless';
  const length = endless ? Infinity : stage.length;
  const run = {
    mode, stage, stageIndex, seed, relics: [...relics], upgrades: { ...upgrades },
    time: 0, distance: 0, length,
    x: 0, alt: TUNING.startAlt, heading: 0, speed: TUNING.cruise,
    throttle: 0.62, pitch: 0, roll: 0, vSpeed: 0,
    hull: 0, fuel: 0, stalled: false, featherUsed: false,
    rings: [], parcels: [], hazards: [], flares: [], particles: [],
    ringsHit: 0, parcelsGot: 0, coins: 0, score: 0, shotsFired: 0,
    flareTimer: 0, hurtTimer: 0, gustPhase: rng() * 6.28,
    boss: null, bossDown: false,
    status: 'flying', // flying | landed | crashed | bossfight
    message: '', messageTimer: 0, landingGrade: '',
  };
  run.hull = maxHull(run);
  run.fuel = maxFuel(run);

  const ringCount = endless ? 40 : stage.rings;
  let px = 0, palt = TUNING.startAlt;
  for (let i = 0; i < ringCount; i++) {
    const d = 420 + i * ((endless ? 520 : (stage.length - 900) / Math.max(1, ringCount)));
    px = clamp(px + (rng() - 0.5) * 150, -150, 150);
    palt = clamp(palt + (rng() - 0.5) * 150, 70, 320);
    run.rings.push({ d, x: px, alt: palt, hit: false, missed: false, id: i });
  }
  const parcelCount = endless ? 30 : stage.parcels;
  let qx = 0, qalt = TUNING.startAlt;
  for (let i = 0; i < parcelCount; i++) {
    const d = 700 + i * ((endless ? 15000 : stage.length - 1600) / Math.max(1, parcelCount));
    qx = clamp(qx + (rng() - 0.5) * 160, -165, 165);
    qalt = clamp(qalt + (rng() - 0.5) * 150, 60, 325);
    run.parcels.push({ d, x: qx, alt: qalt, got: false });
  }
  const hazardCount = endless ? 60 : stage.birds + stage.spires + stage.orbs;
  for (let i = 0; i < hazardCount; i++) {
    const kind = endless
      ? ['bird', 'spire', 'orb'][Math.floor(rng() * 3)]
      : (i < stage.birds ? 'bird' : i < stage.birds + stage.spires ? 'spire' : 'orb');
    run.hazards.push({
      kind, d: 500 + rng() * (endless ? 20000 : stage.length - 800),
      x: (rng() - 0.5) * 340,
      alt: kind === 'spire' ? 0 : 60 + rng() * 260,
      height: kind === 'spire' ? 90 + rng() * 150 : 0,
      phase: rng() * 6.28, hit: false,
    });
  }
  if (stage.goal === 'boss' && mode === 'campaign') {
    run.boss = { hull: TUNING.bossHull, maxHull: TUNING.bossHull, phase: 1,
      x: 0, alt: 230, d: stage.length - 1150, orbTimer: 2.2, alive: true };
  }
  return run;
}

function say(run, text) { run.message = text; run.messageTimer = 2.6; }

function damage(run, amount, why) {
  if (run.hurtTimer > 0 || run.mode === 'free') return;
  run.hull -= hasRelic(run, 'plating') ? amount * 0.7 : amount;
  run.hurtTimer = 0.7;
  say(run, why);
  if (run.hull <= 0) {
    if (hasRelic(run, 'feather') && !run.featherUsed) {
      run.featherUsed = true; run.hull = 35; run.alt = Math.max(run.alt, 130);
      say(run, 'The Phoenix Feather burns — you fly on!');
    } else {
      run.hull = 0; run.status = 'crashed'; say(run, 'Hull gone. The mail goes down with you.');
    }
  }
}

// input: { pitch:-1..1 (up+), roll:-1..1, throttleDelta, fire:bool }
export function step(run, input, dt) {
  if (run.status !== 'flying' && run.status !== 'bossfight') return run;
  dt = Math.min(dt, 0.05);
  run.time += dt;
  run.messageTimer = Math.max(0, run.messageTimer - dt);
  run.hurtTimer = Math.max(0, run.hurtTimer - dt);
  run.flareTimer = Math.max(0, run.flareTimer - dt);

  const engineBonus = 1 + run.upgrades.engine * 0.09;
  run.throttle = clamp(run.throttle + (input.throttleDelta || 0) * dt, 0, 1);
  const targetSpeed = (TUNING.minSpeed + run.throttle * (TUNING.maxSpeed - TUNING.minSpeed))
    * engineBonus * (hasRelic(run, 'tailwind') ? 1.12 : 1);
  // Climbing bleeds speed, diving gains it: throttle discipline is the game.
  run.speed += ((targetSpeed - run.speed) * 0.55 - run.pitch * 26) * dt;
  run.speed = clamp(run.speed, 24, TUNING.maxSpeed * 1.25);
  run.stalled = run.speed < stallSpeed(run);

  run.pitch += ((input.pitch || 0) - run.pitch) * Math.min(1, dt * 5);
  run.roll += ((input.roll || 0) - run.roll) * Math.min(1, dt * 5);
  const lift = run.stalled ? -46 : run.pitch * (34 + run.speed * 0.32);
  run.vSpeed += (lift - run.vSpeed) * Math.min(1, dt * 3.2);
  run.alt += run.vSpeed * dt;
  const wind = Math.sin(run.time * 0.35 + run.gustPhase) * run.stage.wind * 26;
  run.x += (run.roll * (46 + run.speed * 0.42) + wind) * dt;
  run.x = clamp(run.x, -230, 230);
  run.heading = (run.heading + run.roll * 14 * dt + 360) % 360;

  if (run.alt >= TUNING.maxAlt) { run.alt = TUNING.maxAlt; run.vSpeed = Math.min(run.vSpeed, 0); }
  if (run.alt <= 0) {
    run.alt = 0;
    const nearRunway = run.mode !== 'endless' && run.distance > run.length - 520;
    if (nearRunway && run.speed < 122 && Math.abs(run.x) < 95 && !run.boss?.alive) {
      run.status = 'landed';
      run.landingGrade = run.speed < 82 && Math.abs(run.x) < 40 ? 'Greaser landing'
        : run.speed < 104 ? 'Firm landing' : 'Hot landing — brakes smoking';
      say(run, run.landingGrade);
    } else if (run.mode === 'free') {
      run.alt = 26; run.vSpeed = 18; say(run, 'The isles bounce you back up (free flight).');
    } else {
      damage(run, 34, run.stalled ? 'Stalled into the ground!' : 'Too fast / off the runway!');
      run.alt = 42; run.vSpeed = 26; run.speed = Math.max(run.speed, 74);
      if (run.status === 'flying') say(run, 'Scraped the ground — climb, courier!');
    }
  }

  // Fuel: full throttle drinks, gliding sips. Free flight never runs dry.
  if (run.mode !== 'free') {
    run.fuel -= dt * (0.7 + run.throttle * run.throttle * 2.6);
    if (run.fuel <= 0) {
      run.fuel = 0; run.throttle = Math.min(run.throttle, 0.12);
      if (run.alt < 30 && run.speed < stallSpeed(run) + 6) {
        run.status = 'crashed'; say(run, 'Out of fuel, out of sky.');
      } else if (run.messageTimer <= 0) say(run, 'TANK EMPTY — glide for the runway!');
    }
  }

  const advance = run.speed * 2.35 * dt;
  const prev = run.distance;
  run.distance += advance;

  for (const ring of run.rings) {
    if (ring.hit || ring.missed) continue;
    if (prev < ring.d && run.distance >= ring.d) {
      const radius = TUNING.ringRadius + (hasRelic(run, 'compass') ? 14 : 0);
      const off = Math.hypot(run.x - ring.x, run.alt - ring.alt);
      if (off <= radius) {
        ring.hit = true; run.ringsHit++;
        run.fuel = Math.min(maxFuel(run), run.fuel + 3); // sky-rings carry lantern oil
        run.score += 120; run.coins += hasRelic(run, 'purse') ? 9 : 6;
        say(run, `Ring threaded! ${run.ringsHit}/${run.rings.length}`);
      } else { ring.missed = true; say(run, 'Ring missed — the wind laughs.'); }
    }
  }
  for (const p of run.parcels) {
    if (p.got) continue;
    const magnet = hasRelic(run, 'magnet') ? 95 : 0;
    if (Math.abs(run.distance - p.d) < 46 + magnet
        && Math.hypot(run.x - p.x, run.alt - p.alt) < TUNING.parcelRadius + magnet) {
      p.got = true; run.parcelsGot++;
      run.fuel = Math.min(maxFuel(run), run.fuel + 4);
      run.score += 90; run.coins += hasRelic(run, 'purse') ? 15 : 10;
      say(run, `Parcel aboard! ${run.parcelsGot} carried`);
    }
  }
  for (const h of run.hazards) {
    if (h.hit || Math.abs(run.distance - h.d) > 26) continue;
    const hit = h.kind === 'spire'
      ? Math.abs(run.x - h.x) < 26 && run.alt < h.height
      : Math.hypot(run.x - h.x, run.alt - h.alt) < 27;
    if (hit) {
      h.hit = true;
      damage(run, h.kind === 'orb' ? 20 : h.kind === 'spire' ? 26 : 13,
        h.kind === 'orb' ? 'Lightning orb! Hull scorched.'
          : h.kind === 'spire' ? 'Rock spire! Wings screaming.' : 'Bird strike!');
      run.speed = Math.max(56, run.speed - 14);
    }
  }

  // Boss: the Tempest Herald holds station ahead, throwing lightning orbs.
  if (run.boss?.alive) {
    const b = run.boss;
    if (run.distance > b.d - 700) run.status = 'bossfight';
    b.x = Math.sin(run.time * 0.45) * 120;
    b.alt = 225 + Math.sin(run.time * 0.7) * 42;
    b.phase = b.hull > b.maxHull * 0.66 ? 1 : b.hull > b.maxHull * 0.33 ? 2 : 3;
    b.orbTimer -= dt;
    if (run.status === 'bossfight' && b.orbTimer <= 0) {
      b.orbTimer = b.phase === 3 ? 1.15 : b.phase === 2 ? 1.6 : 2.2;
      run.hazards.push({ kind: 'orb', d: run.distance + 330, x: b.x + (run.x - b.x) * 0.55,
        alt: b.alt + (run.alt - b.alt) * 0.55, height: 0, phase: run.time, hit: false });
    }
    // Keep the fight in front of the pilot until the Herald falls.
    if (run.distance > b.d - 240) run.distance = b.d - 240;
  }

  if (input.fire && run.flareTimer <= 0) {
    run.flareTimer = TUNING.flareCooldown * (hasRelic(run, 'lantern') ? 0.5 : 1);
    run.shotsFired++;
    run.flares.push({ d: run.distance + 30, x: run.x, alt: run.alt, life: 1.4 });
  }
  for (const f of run.flares) {
    f.d += 560 * dt; f.life -= dt;
    if (run.boss?.alive && f.life > 0 && f.d >= run.boss.d - 60) {
      const off = Math.hypot(f.x - run.boss.x, f.alt - run.boss.alt);
      f.life = 0;
      if (off < 95) {
        run.boss.hull -= TUNING.flareDamage + run.upgrades.flares * 4;
        run.score += 40;
        say(run, `Flare hits the Herald! Hull ${Math.max(0, Math.ceil(run.boss.hull))}`);
        if (run.boss.hull <= 0) {
          run.boss.alive = false; run.bossDown = true; run.status = 'flying';
          run.score += 600; run.coins += 80;
          say(run, 'THE TEMPEST HERALD FALLS! Now land her, courier.');
        }
      } else say(run, 'Flare wide of the Herald.');
    }
  }
  run.flares = run.flares.filter((f) => f.life > 0);

  if (run.mode === 'endless') {
    run.score += dt * 6;
    // Recycle the course forever, storm (wind) rising with distance.
    for (const ring of run.rings) {
      if (ring.d < run.distance - 200) {
        ring.d += 40 * 520; ring.hit = false; ring.missed = false;
        ring.x = clamp(ring.x + Math.sin(ring.d) * 90, -150, 150);
        ring.alt = clamp(180 + Math.sin(ring.d * 0.01) * 110, 70, 320);
      }
    }
  }
  return run;
}

export function objectivesMet(run) {
  const s = run.stage;
  if (run.mode !== 'campaign') return true;
  if (s.goal === 'rings') return run.ringsHit >= Math.ceil(s.rings * 0.66);
  if (s.goal === 'parcels') return run.parcelsGot >= Math.ceil(s.parcels * 0.66);
  if (s.goal === 'time') return run.time <= s.par * 1.35 && run.ringsHit >= 4;
  if (s.goal === 'boss') return run.bossDown;
  return true;
}

export function sortieResult(run) {
  const won = run.status === 'landed' && objectivesMet(run);
  const ringFrac = run.rings.length ? run.ringsHit / run.rings.length : 0;
  const parcelFrac = run.parcels.length ? run.parcelsGot / run.parcels.length : 0;
  let stars = 0;
  if (won) stars = 1 + (ringFrac + parcelFrac >= 1.25 ? 1 : 0)
    + (run.hull > maxHull(run) * 0.55 && run.time <= run.stage.par * 1.2 ? 1 : 0);
  return {
    won, stars,
    coins: run.coins + (won ? 30 + stars * 15 : 0),
    score: Math.round(run.score + run.hull * 2 + (won ? 300 : 0)),
    ringsHit: run.ringsHit, parcelsGot: run.parcelsGot,
    time: run.time, landingGrade: run.landingGrade,
  };
}

export function draftRelics(owned, seed) {
  const rng = makeRng(seed);
  const pool = RELICS.filter((r) => !owned.includes(r.id));
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}
