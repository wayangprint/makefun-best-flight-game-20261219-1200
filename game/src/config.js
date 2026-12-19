// Aurora Post — static data: realms, campaign stages, relics, upgrades.
// One job: every number and name the rest of the game reads, nothing that moves.

export const REALMS = [
  {
    id: 'dawn', name: 'Dawn Coast', tagline: 'Lantern harbours and green isles',
    sky: ['#2b4a7a', '#7fb2d9', '#ffd9a0'], sun: '#fff3c4', sunY: 0.34,
    far: '#4a6b8a', near: '#33506b', ground: '#3f7a4e', groundAlt: '#35704a',
    water: '#2e6f8e', accent: '#ffb347', cloud: 'rgba(255,244,224,0.85)',
    aurora: false, stars: 0.15,
  },
  {
    id: 'ember', name: 'Ember Canyon', tagline: 'Red rock, hot wind, narrow gates',
    sky: ['#3a2350', '#b0526b', '#ff9e5e'], sun: '#ffe0b3', sunY: 0.42,
    far: '#7a4453', near: '#5c3247', ground: '#9c5a3c', groundAlt: '#8a4f35',
    water: '#4a7a8a', accent: '#ffd166', cloud: 'rgba(255,214,190,0.8)',
    aurora: false, stars: 0.25,
  },
  {
    id: 'aurora', name: 'Aurora Peaks', tagline: 'Night mail under green fire',
    sky: ['#060d2b', '#12305e', '#1d5c6e'], sun: '#e8f4ff', sunY: 0.22,
    far: '#1c3555', near: '#12263f', ground: '#274b5e', groundAlt: '#1f4254',
    water: '#14384e', accent: '#7dffcb', cloud: 'rgba(200,230,255,0.55)',
    aurora: true, stars: 1,
  },
];

// Six sorties, two per realm. goal: what the judge of the sky asks of you.
export const STAGES = [
  { id: 1, realm: 0, name: 'First Light Delivery', goal: 'rings', rings: 6, parcels: 3,
    length: 9200, birds: 4, spires: 3, orbs: 0, wind: 0.10, par: 44,
    brief: 'Thread 6 sky-rings, gather the mail, land at Lantern Field.' },
  { id: 2, realm: 0, name: 'Harbour Crosswind', goal: 'parcels', rings: 5, parcels: 6,
    length: 10400, birds: 7, spires: 5, orbs: 0, wind: 0.28, par: 50,
    brief: 'Six parcels drift over the harbour. The crosswind has opinions.' },
  { id: 3, realm: 1, name: 'Canyon Thread', goal: 'rings', rings: 8, parcels: 3,
    length: 11800, birds: 6, spires: 10, orbs: 2, wind: 0.22, par: 57,
    brief: 'Eight rings through red rock. Mind the spires, courier.' },
  { id: 4, realm: 1, name: 'Ember Updraft', goal: 'time', rings: 7, parcels: 4,
    length: 12600, birds: 9, spires: 8, orbs: 4, wind: 0.36, par: 52,
    brief: 'Beat the par time. Hot air lifts you — and throws you.' },
  { id: 5, realm: 2, name: 'Aurora Night Mail', goal: 'parcels', rings: 7, parcels: 7,
    length: 13400, birds: 8, spires: 7, orbs: 6, wind: 0.30, par: 64,
    brief: 'Night parcels under the aurora. Your lanterns are the runway lights.' },
  { id: 6, realm: 2, name: 'The Tempest Herald', goal: 'boss', rings: 5, parcels: 2,
    length: 15000, birds: 5, spires: 6, orbs: 8, wind: 0.45, par: 98,
    brief: 'The storm airship blocks the last route. Bring it down with flares, then land.' },
];

export const RELICS = [
  { id: 'tailwind', name: 'Tailwind Ribbon', icon: '≋', desc: '+12% cruise speed, same fuel' },
  { id: 'tank', name: 'Brass Reserve Tank', icon: '⛽', desc: '+35% fuel on every sortie' },
  { id: 'plating', name: 'Riveted Plating', icon: '▣', desc: '+40 hull, crashes hurt less' },
  { id: 'magnet', name: 'Parcel Magnet', icon: '◎', desc: 'Parcels drift toward you' },
  { id: 'feather', name: 'Phoenix Feather', icon: '✦', desc: 'Survive one fatal crash per sortie' },
  { id: 'compass', name: 'Golden Compass', icon: '✧', desc: 'Ring guide line + wider ring catch' },
  { id: 'lantern', name: 'Storm Lantern', icon: '☀', desc: 'Flares recharge twice as fast' },
  { id: 'glider', name: 'Long Glider Wings', icon: '⌒', desc: 'Stall speed much lower, gentler sink' },
  { id: 'purse', name: 'Courier Purse', icon: '◉', desc: '+50% coins from every delivery' },
];

export const UPGRADES = [
  { id: 'engine', name: 'Engine', max: 3, cost: [40, 90, 160], desc: 'Faster climb & top speed' },
  { id: 'armor', name: 'Hull', max: 3, cost: [35, 80, 150], desc: 'More hull per sortie' },
  { id: 'tank', name: 'Fuel Tank', max: 3, cost: [30, 70, 140], desc: 'Longer sorties' },
  { id: 'flares', name: 'Flare Rack', max: 3, cost: [30, 75, 145], desc: 'Flares hit harder' },
];

export const MODES = [
  { id: 'campaign', name: 'CAMPAIGN', desc: '6 sorties · 3 realms · boss finale' },
  { id: 'endless', name: 'ENDLESS STORM RUN', desc: 'Rings forever, storm rising' },
  { id: 'free', name: 'FREE FLIGHT', desc: 'No fuel, no failing. Just the Shattered Isles.' },
];

export const TUNING = {
  minSpeed: 38, maxSpeed: 168, stallSpeed: 52, cruise: 104,
  minAlt: 0, maxAlt: 420, startAlt: 150,
  ringRadius: 34, parcelRadius: 30,
  baseHull: 100, baseFuel: 100,
  flareCooldown: 0.55, flareDamage: 9, bossHull: 220,
};
