// Sky Courier — the game's rules and state, with no drawing and no
// browser in it: the courier plane, three target rings in order, fuel,
// the runway landing, and the win/lose states. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens. Nothing here allocates after
// createWorld returns, and reset() rebuilds the seeded scenery.
import { FIELD, MISSION, PLANE, STEP } from './FlightConfig.js';
import { FlightPhysics } from './FlightPhysics.js';

export const EVENT_RING = 1;
export const EVENT_LANDED = 2;
export const EVENT_CRASHED = 4;
export const EVENT_OVER = 8;

const physics = new FlightPhysics();

export function createWorld(random) {
  const state = {
    x: 0, // ft across the island run (runway centre is 0)
    z: 0, // ft along the run
    altitude: PLANE.startAltitude, // ft
    speed: PLANE.startSpeed, // kts
    heading: 0, // degrees from the runway track
    bank: 0, // degrees, positive = right
    pitch: 0, // degrees, positive = nose up
    throttle: PLANE.startThrottle,
    fuel: PLANE.startFuel, // percent
    score: 0,
    ringsPassed: 0,
    ringsMissed: 0,
    elapsed: 0,
    verticalSpeed: 0, // ft/s
    stalled: false,
    landed: false,
    crashed: false,
    crashReason: '',
    message: '',
    messageTimer: 0,
    rings: [],
    islands: [],
    clouds: [],
  };

  function buildScenery() {
    state.rings = MISSION.rings.map((ring) => ({ ...ring }));
    state.islands = [];
    for (let index = 0; index < 14; index += 1) {
      state.islands.push({
        z: 600 + random() * 9500,
        x: (random() - 0.5) * 5200,
        size: 120 + random() * 320,
        green: random(),
      });
    }
    state.clouds = [];
    for (let index = 0; index < 10; index += 1) {
      state.clouds.push({
        x: random() * FIELD.width,
        y: 40 + random() * 180,
        size: 60 + random() * 110,
        drift: 2 + random() * 5,
      });
    }
  }

  function reset() {
    state.x = 0;
    state.z = 0;
    state.altitude = PLANE.startAltitude;
    state.speed = PLANE.startSpeed;
    state.heading = 0;
    state.bank = 0;
    state.pitch = 0;
    state.throttle = PLANE.startThrottle;
    state.fuel = PLANE.startFuel;
    state.score = 0;
    state.ringsPassed = 0;
    state.ringsMissed = 0;
    state.elapsed = 0;
    state.verticalSpeed = 0;
    state.stalled = false;
    state.landed = false;
    state.crashed = false;
    state.crashReason = '';
    state.message = '';
    state.messageTimer = 0;
    buildScenery();
  }

  function nextRing() {
    for (const ring of state.rings) {
      if (!ring.passed && !ring.missed) return ring;
    }
    return null;
  }

  function spawnTargetRing() {
    return nextRing();
  }

  function checkRingPassed(previousZ) {
    const ring = nextRing();
    if (!ring || previousZ >= ring.z) return 0;
    if (state.z < ring.z) return 0;
    const lateral = Math.abs(state.x - ring.x);
    const vertical = Math.abs(state.altitude - ring.alt);
    if (lateral < 200 && vertical < 260) {
      ring.passed = true;
      state.ringsPassed += 1;
      state.score += MISSION.ringPoints;
      state.message = `RING ${state.ringsPassed}/3  +${MISSION.ringPoints}`;
      state.messageTimer = 2.5;
      return EVENT_RING;
    }
    ring.missed = true;
    state.ringsMissed += 1;
    state.message = 'RING MISSED';
    state.messageTimer = 2.5;
    return 0;
  }

  /** Low speed, aligned, gentle descent onto the runway = MISSION COMPLETE. */
  function evaluateLanding() {
    const runway = MISSION.runway;
    const aligned = Math.abs(state.x - runway.x) <= 140;
    const gentle = state.verticalSpeed >= -30;
    const slow = state.speed <= 115;
    if (state.altitude <= 80 && aligned && gentle && slow) {
      state.landed = true;
      state.score += MISSION.landingPoints;
      state.message = 'MISSION COMPLETE';
      return EVENT_LANDED | EVENT_OVER;
    }
    return 0;
  }

  function checkFuelConsumption(dt) {
    if (state.fuel <= 0) {
      state.fuel = 0;
      state.throttle = 0;
      return;
    }
    state.fuel = Math.max(0, state.fuel - dt * (0.18 + state.throttle * 0.35));
    if (state.fuel <= 0) {
      state.throttle = 0;
      state.message = 'FUEL EMPTY — GLIDING';
      state.messageTimer = 3;
    }
  }

  /**
   * One fixed step. `controls` is { throttle: -1|0|1, bank: -1..1,
   * pitch: -1..1 }. With `harmless` set (the title screen's backdrop)
   * the plane flies but rings, fuel and crashes do nothing.
   */
  function step(dt, controls, harmless) {
    if (state.landed || state.crashed) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);

    state.throttle = physics.updateThrottle(state.throttle, controls.throttle, dt);
    state.speed = physics.applyDrag(state.speed, state.throttle, dt);

    const targetBank = controls.bank * PLANE.maxBank;
    const bankRate = 70 * dt;
    state.bank += Math.max(-bankRate, Math.min(bankRate, targetBank - state.bank));
    const targetPitch = controls.pitch * PLANE.maxPitch;
    const pitchRate = 40 * dt;
    state.pitch += Math.max(-pitchRate, Math.min(pitchRate, targetPitch - state.pitch));

    state.heading += state.bank * 0.32 * dt * (state.speed / 120);
    state.stalled = physics.checkStall(state.speed);
    const lift = physics.calculateLift(state.speed, state.pitch);
    state.verticalSpeed = lift;
    state.altitude += lift * dt;

    const headingRad = (state.heading * Math.PI) / 180;
    const forward = state.speed * 1.687 * dt;
    const previousZ = state.z;
    state.x += Math.sin(headingRad) * forward;
    state.z += Math.cos(headingRad) * forward;

    if (!harmless) {
      checkFuelConsumption(dt);
      events |= checkRingPassed(previousZ);
      if (state.z >= MISSION.runway.z && state.altitude <= 80) {
        const landing = evaluateLanding();
        if (landing) return events | landing;
        if (state.altitude <= 0) {
          state.crashed = true;
          state.crashReason = 'Hard landing — too fast or off the runway';
          return events | EVENT_CRASHED | EVENT_OVER;
        }
      }
      if (state.altitude <= 0) {
        state.altitude = 0;
        state.crashed = true;
        state.crashReason = 'Crashed into the sea';
        return events | EVENT_CRASHED | EVENT_OVER;
      }
      if (state.elapsed >= MISSION.timeLimit) {
        state.crashed = true;
        state.crashReason = 'Out of time — the courier run timed out';
        return events | EVENT_CRASHED | EVENT_OVER;
      }
    } else if (state.altitude < 400) {
      // Title backdrop: keep the plane in the air instead of ditching.
      state.altitude = 400;
      state.pitch = Math.max(state.pitch, 4);
    }
    return events;
  }

  /** Plain-data snapshot, for the play shot's cover search. */
  function snapshot() {
    return JSON.parse(JSON.stringify(state));
  }

  function restore(saved) {
    const copy = JSON.parse(JSON.stringify(saved));
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, copy);
  }

  reset();
  return { state, reset, step, nextRing, spawnTargetRing, evaluateLanding, checkFuelConsumption, snapshot, restore };
}

export { STEP };
