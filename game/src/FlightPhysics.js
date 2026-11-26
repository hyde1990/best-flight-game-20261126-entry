// Sky Courier — flight physics, no drawing and no browser in it.
// Throttle controls acceleration, not instant speed; lift depends on
// speed, so below the stall speed the plane sinks fast. Bank turns the
// plane; pitch climbs and descends. Pure functions over a plain state.
import { PLANE } from './FlightConfig.js';

export class FlightPhysics {
  /** Lift in ft/s of climb at the given speed and pitch (degrees). */
  calculateLift(speed, pitchDeg) {
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const climb = speed * 1.687 * Math.sin(pitchRad);
    if (speed >= PLANE.stallSpeed) return climb + (speed - PLANE.stallSpeed) * 0.05;
    return climb - (PLANE.stallSpeed - speed) * 1.4;
  }

  /** Drag pulls the speed toward its throttle target speed, per second. */
  applyDrag(speed, throttle, dt) {
    const target = PLANE.minSpeed + throttle * (PLANE.maxSpeed - PLANE.minSpeed);
    return speed + (target - speed) * 0.4 * dt;
  }

  /** Throttle moves at 0.5 per second toward the held input (-1, 0, 1). */
  updateThrottle(throttle, throttleInput, dt) {
    return Math.min(1, Math.max(0, throttle + throttleInput * 0.5 * dt));
  }

  /** True when the wing has stalled at the current speed. */
  checkStall(speed) {
    return speed < PLANE.stallSpeed;
  }
}
