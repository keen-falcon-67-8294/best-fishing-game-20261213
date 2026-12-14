// Stillwater Ledger — the lake's constants: geometry, the ten species that
// live in it, and the dock shop's upgrades. Everything here is original:
// names, colours and prices were invented for this game.

export const W = 1280;
export const H = 720;
export const WATER_Y = 452;          // the surface line
export const DOCK_X = 118;           // left edge of the dock
export const DOCK_END = 392;         // where the planks stop
export const DOCK_Y = 442;           // top of the planks
export const ANGLER_X = 330;         // where the angler stands
export const ROD_TIP = { x: 452, y: 300 }; // rod tip at rest, before bend
export const DAY_SECONDS = 210;      // one fishing day, dawn to dusk
export const CAST_MIN_X = 500;       // nearest a bobber can land
export const CAST_MAX_X = 1215;      // farthest a full-power cast reaches

// rarity: 1 common … 5 legendary. zone: 0 near reeds, 1 open water, 2 the deep far side.
// value: coins per kilogram at the dock shop. fight: how hard it pulls (0..1).
export const SPECIES = [
  { id: 'minnow', name: 'Pebble Minnow', rarity: 1, zone: 0, minKg: 0.05, maxKg: 0.3, value: 6, fight: 0.08,
    body: '#9db8a4', belly: '#e8f0e2', fin: '#6f8f78', pattern: 'speckle',
    note: 'All courage, no size. The herons respect it.' },
  { id: 'perch', name: 'Sun Perch', rarity: 1, zone: 0, minKg: 0.2, maxKg: 0.9, value: 11, fight: 0.18,
    body: '#e8a33d', belly: '#fbe3ae', fin: '#c46a1e', pattern: 'bars',
    note: 'Wears the sunrise even at noon.' },
  { id: 'dace', name: 'Reed Dace', rarity: 1, zone: 0, minKg: 0.15, maxKg: 0.7, value: 10, fight: 0.22,
    body: '#7fa6b8', belly: '#e6f2f4', fin: '#4d7285', pattern: 'stripe',
    note: 'Lives in the reeds and gossips about everyone.' },
  { id: 'bream', name: 'Copper Bream', rarity: 2, zone: 1, minKg: 0.6, maxKg: 2.4, value: 16, fight: 0.34,
    body: '#b87333', belly: '#eec39a', fin: '#8a5220', pattern: 'scales',
    note: 'A slow, round coin of a fish.' },
  { id: 'trout', name: 'Mist Trout', rarity: 2, zone: 1, minKg: 0.5, maxKg: 2.8, value: 22, fight: 0.48,
    body: '#8d9db6', belly: '#f2e9e4', fin: '#5d6f8a', pattern: 'spots',
    note: 'Only fully visible on foggy mornings.' },
  { id: 'catfish', name: 'Velvet Catfish', rarity: 2, zone: 1, minKg: 1.2, maxKg: 5.5, value: 19, fight: 0.55,
    body: '#4a4a63', belly: '#9a97ad', fin: '#33334a', pattern: 'whiskers',
    note: 'Sleeps all day in the dock shadow. Snores bubbles.' },
  { id: 'koi', name: 'Moon Koi', rarity: 3, zone: 2, minKg: 1.0, maxKg: 4.2, value: 46, fight: 0.5,
    body: '#f4ead8', belly: '#ffffff', fin: '#d8b25c', pattern: 'moon',
    note: 'A pale coin the lake flips at dusk.' },
  { id: 'pike', name: 'Ember Pike', rarity: 3, zone: 2, minKg: 1.5, maxKg: 6.5, value: 40, fight: 0.72,
    body: '#5f7a3a', belly: '#d9e2b8', fin: '#c2541e', pattern: 'flames',
    note: 'Teeth like a struck match. Handle with respect.' },
  { id: 'eel', name: 'Glass Eel', rarity: 4, zone: 2, minKg: 0.4, maxKg: 1.6, value: 85, fight: 0.62,
    body: '#bfe3e0', belly: '#eefcf8', fin: '#7fb8b2', pattern: 'glass',
    note: 'You see the lake through it, briefly.' },
  { id: 'lantern', name: 'Old Lantern Carp', rarity: 5, zone: 2, minKg: 4.0, maxKg: 11.0, value: 130, fight: 0.9,
    body: '#d98e2b', belly: '#f7d774', fin: '#a85f14', pattern: 'lantern',
    note: 'The dock keeper swears it glows. The ledger believes her.' },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Very rare', 'Legendary'];
export const RARITY_COLOURS = ['', '#b9c4b4', '#8fd0a8', '#7fb8e8', '#c49ae8', '#f2c14e'];

// Each upgrade has three levels; prices[i] buys level i+1.
export const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', prices: [40, 110, 260],
    blurb: ['A forgiving bend: wider safe tension, longer bite window.',
            'Wider still, and the line holds longer at full strain.',
            'Nearly unbreakable. The fish file a complaint.'] },
  { id: 'bait', name: 'Honey Bait', prices: [35, 95, 220],
    blurb: ['Sweeter bait: rarer fish come to look.',
            'The deep water notices you now.',
            'Legendary noses turn your way.'] },
  { id: 'creel', name: 'Woven Creel', prices: [30, 80, 180],
    blurb: ['Carry 8 fish before you must sell.',
            'Carry 12 fish. A serious basket.',
            'Carry 18 fish. The dock creaks.'] },
  { id: 'lantern', name: 'Dock Lantern', prices: [45, 120, 280],
    blurb: ['Longer days: +40 seconds of light.',
            '+80 seconds, and dusk fish bite sooner.',
            '+120 seconds. Night is just a rumour.'] },
];

export const CREEL_CAPACITY = [5, 8, 12, 18];
export const DAY_BONUS = [0, 40, 80, 120];

// Derived stats from upgrade levels (0..3 each).
export function statsFor(up) {
  return {
    biteWindow: 0.95 + up.rod * 0.18,          // seconds to strike
    safeTension: 62 + up.rod * 8,              // tension % where strain starts
    strainGrace: 0.55 + up.rod * 0.3,          // seconds over the line before it snaps
    rarityBoost: 1 + up.bait * 0.85,           // multiplier on rare weights
    creelCapacity: CREEL_CAPACITY[up.creel],
    daySeconds: DAY_SECONDS + DAY_BONUS[up.lantern],
    biteSpeed: 1 + up.lantern * 0.18,          // how soon fish commit
  };
}

// Which stretch of water a landing x belongs to: 0 reeds, 1 open, 2 deep.
export function zoneAt(x) {
  if (x < 760) return 0;
  if (x < 1010) return 1;
  return 2;
}
export const ZONE_NAMES = ['the reeds', 'open water', 'the deep far side'];
