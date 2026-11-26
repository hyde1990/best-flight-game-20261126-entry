// Sky Courier — the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh world, steered by
// a deterministic autopilot that flies like a good player (steer for the
// next ring, then glide down the runway slope), so every frame is what
// real play looks like and the same seed always gives the same frame.
import { MISSION, PLANE, STEP } from './FlightConfig.js';
import { EVENT_LANDED, EVENT_OVER } from './FlightWorld.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './FlightRenderer.js';

const START_SECONDS = 2;
const PLAY_LIMIT_SECONDS = 120;
const END_LIMIT_SECONDS = 300;

/** Steer the plane at the next ring, then down the runway glide slope. */
export function autopilot(state) {
  const ring = state.rings.find((r) => !r.passed && !r.missed);
  const runway = MISSION.runway;
  let targetX;
  let targetAlt;
  let targetSpeed;
  if (ring) {
    targetX = ring.x;
    targetAlt = ring.alt;
    targetSpeed = 115;
  } else {
    const remaining = Math.max(0, runway.z - state.z);
    targetX = 0;
    targetAlt = remaining > 2500 ? 750 : remaining * 0.2;
    targetSpeed = remaining < 1500 ? 88 : 105;
  }
  const remaining = ring ? Math.max(1, ring.z - state.z) : Math.max(1, runway.z - state.z);
  const desiredHeading = Math.max(-30, Math.min(30, (Math.atan2(targetX - state.x, remaining) * 180) / Math.PI));
  // Wings level on the final few hundred feet, so the landing reads clean.
  let bank = Math.max(-1, Math.min(1, (desiredHeading - state.heading) / 18));
  if (!ring && remaining < 600) bank = Math.max(-1, Math.min(1, (0 - state.bank) / 18));
  const pitch = Math.max(-1, Math.min(1, (targetAlt - state.altitude) / 160));
  let throttle = 0;
  if (state.speed < targetSpeed - 6) throttle = 1;
  else if (state.speed > targetSpeed + 6) throttle = -1;
  if (state.speed < PLANE.stallSpeed + 8) throttle = 1;
  return { throttle, bank, pitch };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { throttle: 0, bank: 0, pitch: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(state), false);
      if (events & EVENT_OVER) break;
    }
    if (state.landed) return { screen: SCREEN_COMPLETE, best: state.score };
    return { screen: SCREEN_OVER, best: state.score };
  }
  // Play: fly until the cover is complete — at least one ring passed,
  // the next ring ahead and the runway both in view, HUD legible.
  let bestSnapshot = null;
  let bestScore = -1;
  for (let index = 0; index < PLAY_LIMIT_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, autopilot(state), false);
    if (events & EVENT_OVER) break;
    const ring = state.rings.find((r) => !r.passed && !r.missed);
    const runwayDepth = MISSION.runway.z - state.z;
    if (state.ringsPassed >= 1 && ring) {
      const ringDepth = ring.z - state.z;
      if (ringDepth > 600 && ringDepth < 2600 && runwayDepth > 1200 && runwayDepth < 5200) {
        // Best cover: the next ring at a readable size (ideal ~1400 ft
        // ahead) and the runway already in view (ideal ~3000 ft ahead).
        const coverScore =
          state.ringsPassed * 100 - Math.abs(ringDepth - 1400) / 10 - Math.abs(runwayDepth - 3000) / 20;
        if (coverScore > bestScore) {
          bestScore = coverScore;
          bestSnapshot = world.snapshot();
        }
      }
    }
  }
  if (bestSnapshot) world.restore(bestSnapshot);
  return { screen: SCREEN_PLAY, best: state.score };
}
