// Wreckyard configuration: every tunable number in one place, so the rest of the
// game reads like a recipe instead of a pile of magic constants.
export const GRAVITY_EARTH = 1500;
export const GRAVITY_MOON = 520;
export const GRAVITY_JUPITER = 2600;
export const STEP = 1 / 60;
export const SUBSTEPS = 2;
export const CONSTRAINT_PASSES = 6;
export const AIR_DAMPING = 0.999;
export const GROUND_FRICTION = 0.35;
export const IMPACT_SOUND_AT = 180;
export const IMPACT_DUST_AT = 320;
export const IMPACT_SCORE_AT = 420;
export const BOMB_RADIUS = 230;
export const BOMB_IMPULSE = 980;
export const BOMB_BREAK_RADIUS = 150;
export const MAX_PARTICLES = 420;
export const MAX_SHAPES = 160;

export const GRAVITY_PRESETS = [
  { id: 'moon', label: 'Moon', value: GRAVITY_MOON },
  { id: 'earth', label: 'Earth', value: GRAVITY_EARTH },
  { id: 'jupiter', label: 'Jupiter', value: GRAVITY_JUPITER },
];

export const TOOLS = [
  { id: 'ball', label: 'Ball', key: '1', hint: 'Click to drop a steel ball' },
  { id: 'crate', label: 'Crate', key: '2', hint: 'Click to drop a wooden crate' },
  { id: 'plank', label: 'Plank', key: '3', hint: 'Drag from one end to the other' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'Click to drop a rolling wheel' },
  { id: 'bomb', label: 'Bomb', key: '5', hint: 'Click to plant a bomb, click it again to boom' },
  { id: 'wrecker', label: 'Wrecker', key: '6', hint: 'Click to hang a wrecking ball from the crane' },
  { id: 'grab', label: 'Grab', key: '7', hint: 'Drag any part around' },
  { id: 'erase', label: 'Eraser', key: '8', hint: 'Click a part to remove it' },
];

export const SCENES = [
  { id: 'free', label: 'Free Build', goal: 'Build anything. Chaos earns points.' },
  { id: 'tower', label: 'Tower Takedown', goal: 'Knock 80% of the tower off its platform.' },
  { id: 'bridge', label: 'Bridge the Gap', goal: 'Span the gap, then roll the test ball across.' },
  { id: 'domino', label: 'Domino Run', goal: 'Topple every domino in one chain.' },
];

export const PALETTE = {
  skyTop: '#6db9f2',
  skyBottom: '#dceffb',
  sun: '#ffd94d',
  cloud: 'rgba(255,255,255,0.92)',
  hillFar: '#9ec98f',
  hillNear: '#7fb069',
  groundTop: '#69a84f',
  groundDirt: '#8a5a33',
  groundDirtDark: '#6f4525',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  wood: '#b07a3f',
  woodDark: '#8a5c2b',
  woodLight: '#d09a5c',
  crate: '#c08a4a',
  metal: '#9aa5b1',
  metalDark: '#6b7683',
  metalLight: '#d3dae1',
  rubber: '#2b2e33',
  bomb: '#232326',
  fuse: '#e8a33d',
  plankNail: '#4a4a52',
  dust: '#cbb59a',
  smoke: '#9a9aa2',
  fire: '#ff9a3d',
  fireCore: '#ffe066',
};
