// Sky Courier — constants, mission, palette. One job: the numbers every
// other module agrees on. The field is the 1280x720 canvas the screenshots
// are taken from.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'sky-courier-best';

export const PLANE = {
  stallSpeed: 72, // kts: below this the wing stops lifting and the plane sinks
  minSpeed: 45, // kts at idle throttle
  maxSpeed: 180, // kts at full throttle
  maxBank: 38, // degrees
  maxPitch: 18, // degrees
  startAltitude: 1000, // ft
  startSpeed: 110, // kts
  startThrottle: 0.65,
  startFuel: 100, // percent
};

export const MISSION = {
  // Three target rings in order, then the runway. All positions are in
  // feet: z is distance along the island run, x is across it, alt is height.
  rings: [
    { z: 2200, x: -160, alt: 1150, radius: 130, passed: false, missed: false },
    { z: 4400, x: 170, alt: 950, radius: 130, passed: false, missed: false },
    { z: 6600, x: -40, alt: 750, radius: 130, passed: false, missed: false },
  ],
  runway: { z: 8800, length: 1600, width: 320, x: 0 },
  ringPoints: 100,
  landingPoints: 250,
  timeLimit: 300, // seconds
};

export const PALETTE = {
  skyTop: '#1c4d8f',
  skyMid: '#7db8e8',
  skyLow: '#cfe8f7',
  sea: '#1e6f9e',
  seaDeep: '#14557c',
  island: '#3f8f4f',
  islandSand: '#e8d9a0',
  mountain: '#5a6b8a',
  mountainFar: '#8aa0c2',
  runway: '#4a4a52',
  runwayLine: '#f5f5f5',
  ring: '#ff8c1a',
  ringGlow: '#ffb347',
  hudCyan: '#4dffd2',
  hudGreen: '#7CFC9A',
  hudAmber: '#ffd23f',
  hudRed: '#ff5a5a',
  panel: 'rgba(6, 24, 40, 0.72)',
  planeWhite: '#f2f5f7',
  planeRed: '#d63a2f',
  planeBlue: '#2456a6',
};
