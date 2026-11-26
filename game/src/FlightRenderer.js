// Sky Courier — everything drawn, in Canvas 2D. Pseudo-3D chase view:
// world points project through a focal length to a vanishing point that
// slides with heading and bank; below the horizon is sea with islands,
// above it sky, clouds and mountains. The aircraft is procedural, the
// instruments are lit dials, and the HUD tapes show ALT, SPD and HDG.
import { FIELD, MISSION, PALETTE, PLANE } from './FlightConfig.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_COMPLETE = 4;

const FOCAL = 1400;
const FONT = 'bold 20px monospace';
const FONT_SMALL = 'bold 15px monospace';
const FONT_BIG = 'bold 44px monospace';
const FONT_TITLE = 'bold 84px monospace';

export class FlightRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = FIELD.width;
    this.canvas.height = FIELD.height;
    this.ctx = canvas.getContext('2d');
  }

  /** Project a world point (x, z, alt) to screen space, or null behind. */
  project3D(state, x, z, alt) {
    const depth = z - state.z;
    if (depth < 30) return null;
    const vpx = FIELD.width / 2 - state.heading * 9 - state.bank * 1.2;
    const horizonY = 380 - state.pitch * 4;
    const screenX = vpx + ((x - state.x) * FOCAL) / depth;
    const screenY = horizonY - ((alt - state.altitude) * FOCAL) / depth;
    return { x: screenX, y: screenY, depth, scale: FOCAL / depth };
  }

  drawSkyTerrain(state) {
    const ctx = this.ctx;
    const horizonY = 380 - state.pitch * 4;
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.6, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, horizonY + 1);
    // Sun.
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(1080, 90, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 176, 0.25)';
    ctx.beginPath();
    ctx.arc(1080, 90, 70, 0, Math.PI * 2);
    ctx.fill();
    // Clouds, drifting slowly with elapsed time (deterministic per state).
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (const cloud of state.clouds) {
      const cx = ((cloud.x + state.elapsed * cloud.drift) % (FIELD.width + 200)) - 100;
      const size = cloud.size * 0.55;
      ctx.beginPath();
      ctx.ellipse(cx, cloud.y, size, size * 0.36, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + size * 0.55, cloud.y + 8, size * 0.6, size * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant mountains along the horizon.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, horizonY - 34 - 26 * Math.sin((x / 80) * 1.7 + 1.3));
    }
    ctx.lineTo(FIELD.width, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.mountain;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= FIELD.width; x += 64) {
      ctx.lineTo(x, horizonY - 14 - 18 * Math.sin((x / 64) * 2.3 + 0.4));
    }
    ctx.lineTo(FIELD.width, horizonY);
    ctx.closePath();
    ctx.fill();
    // Sea below the horizon.
    const sea = ctx.createLinearGradient(0, horizonY, 0, FIELD.height);
    sea.addColorStop(0, PALETTE.sea);
    sea.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizonY, FIELD.width, FIELD.height - horizonY);
    // Islands: green ellipses with a sand rim, projected from the world.
    for (const island of state.islands) {
      const p = this.project3D(state, island.x, island.z, 0);
      if (!p || p.y < horizonY - 4) continue;
      const rx = Math.max(4, (island.size * p.scale) / 2);
      const ry = Math.max(2, rx * 0.32);
      ctx.fillStyle = PALETTE.islandSand;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx * 1.12, ry * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = island.green > 0.5 ? PALETTE.island : '#2f7d3f';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - ry * 0.15, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRunway(state) {
    const ctx = this.ctx;
    const runway = MISSION.runway;
    const hw = runway.width / 2;
    const near = this.project3D(state, -hw, runway.z, 0);
    const nearR = this.project3D(state, hw, runway.z, 0);
    const far = this.project3D(state, -hw, runway.z + runway.length, 0);
    const farR = this.project3D(state, hw, runway.z + runway.length, 0);
    if (!near || !far) return;
    ctx.fillStyle = PALETTE.runway;
    ctx.beginPath();
    ctx.moveTo(near.x, near.y);
    ctx.lineTo(nearR.x, nearR.y);
    ctx.lineTo(farR.x, farR.y);
    ctx.lineTo(far.x, far.y);
    ctx.closePath();
    ctx.fill();
    // Centre dashes, in perspective.
    ctx.fillStyle = PALETTE.runwayLine;
    for (let z = runway.z + 60; z < runway.z + runway.length; z += 140) {
      const a = this.project3D(state, 0, z, 0);
      const b = this.project3D(state, 0, z + 70, 0);
      if (!a || !b) continue;
      const w = Math.max(1.5, 5 * a.scale);
      ctx.fillRect(a.x - w / 2, b.y, w, a.y - b.y);
    }
    // Threshold bars at the near end.
    ctx.fillStyle = PALETTE.runwayLine;
    for (let offset = -50; offset <= 50; offset += 25) {
      const a = this.project3D(state, offset, runway.z + 20, 0);
      if (!a) continue;
      ctx.fillRect(a.x - 6 * a.scale, a.y - 3, 12 * a.scale, 6);
    }
    const label = this.project3D(state, 0, runway.z + runway.length / 2, 0);
    if (label && label.depth < 6000) {
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT_SMALL;
      ctx.textAlign = 'center';
      ctx.fillText('RUNWAY 27', label.x, label.y - 14);
    }
  }

  drawTargetRing(state) {
    const ctx = this.ctx;
    const ring = state.rings.find((r) => !r.passed && !r.missed);
    if (!ring) return;
    const p = this.project3D(state, ring.x, ring.z, ring.alt);
    if (!p) return;
    const radius = Math.max(6, ring.radius * p.scale);
    ctx.save();
    ctx.shadowColor = PALETTE.ringGlow;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = Math.max(3, radius * 0.09);
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'center';
    // Label below the ring when its top would collide with the HUD.
    const labelY = p.y - radius - 10 < 100 ? p.y + radius + 20 : p.y - radius - 10;
    ctx.fillText(`RING ${state.ringsPassed + 1}/3`, p.x, labelY);
  }

  drawAircraft(state) {
    const ctx = this.ctx;
    const cx = FIELD.width / 2;
    const cy = 478;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-state.bank * Math.PI) / 180);
    // Tail.
    ctx.fillStyle = PALETTE.planeRed;
    ctx.beginPath();
    ctx.moveTo(-14, -58);
    ctx.lineTo(14, -58);
    ctx.lineTo(8, -78);
    ctx.lineTo(-8, -78);
    ctx.closePath();
    ctx.fill();
    // Wings.
    ctx.fillStyle = PALETTE.planeWhite;
    ctx.beginPath();
    ctx.moveTo(-150, 6);
    ctx.lineTo(150, 6);
    ctx.lineTo(128, -14);
    ctx.lineTo(-128, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.planeRed;
    ctx.fillRect(-150, 2, 300, 5);
    // Fuselage.
    const body = ctx.createLinearGradient(0, -80, 0, 20);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(1, '#c8d4de');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -30, 26, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.planeBlue;
    ctx.fillRect(-26, -46, 52, 10);
    // Cockpit glass, lit.
    ctx.fillStyle = '#9fe8ff';
    ctx.beginPath();
    ctx.ellipse(0, -52, 13, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(-4, -58, 4, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Propeller, spinning with elapsed time.
    const spin = state.elapsed * 22;
    ctx.strokeStyle = 'rgba(40,40,50,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -92 - 26 * Math.cos(spin));
    ctx.lineTo(0, -92 + 26 * Math.cos(spin));
    ctx.stroke();
    ctx.fillStyle = '#d63a2f';
    ctx.beginPath();
    ctx.arc(0, -92, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(77, 255, 210, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  drawAltitudeTape(state) {
    const ctx = this.ctx;
    this.panel(ctx, 16, 16, 190, 92);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'left';
    ctx.fillText('ALTITUDE', 28, 38);
    ctx.font = FONT_BIG;
    ctx.fillText(`${Math.round(state.altitude)}`, 28, 78);
    ctx.font = FONT_SMALL;
    ctx.fillText('FT', 168, 78);
    ctx.fillStyle = state.stalled ? PALETTE.hudRed : PALETTE.hudGreen;
    ctx.font = FONT_SMALL;
    ctx.fillText(state.verticalSpeed >= 0 ? `+${Math.round(state.verticalSpeed)} FPM` : `${Math.round(state.verticalSpeed)} FPM`, 28, 100);
  }

  drawSpeedIndicator(state) {
    const ctx = this.ctx;
    this.panel(ctx, FIELD.width - 206, 16, 190, 92);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'left';
    ctx.fillText('SPEED', FIELD.width - 194, 38);
    ctx.font = FONT_BIG;
    ctx.fillText(`${Math.round(state.speed)}`, FIELD.width - 194, 78);
    ctx.font = FONT_SMALL;
    ctx.fillText('KTS', FIELD.width - 66, 78);
    ctx.fillStyle = state.stalled ? PALETTE.hudRed : PALETTE.hudGreen;
    ctx.fillText(state.stalled ? 'STALL!' : `THR ${Math.round(state.throttle * 100)}%`, FIELD.width - 194, 100);
  }

  drawHeadingCompass(state) {
    const ctx = this.ctx;
    const cx = FIELD.width / 2;
    this.panel(ctx, cx - 190, 16, 380, 56);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'center';
    ctx.fillText('HEADING', cx, 36);
    ctx.font = FONT;
    const hdg = ((Math.round(state.heading) % 360) + 360) % 360;
    ctx.fillText(`HDG ${String(hdg).padStart(3, '0')}°`, cx, 62);
  }

  drawInstruments(state) {
    // Lit dials in a cluster under the heading compass, clear of the
    // runway trapezoid that fills the bottom centre of the frame.
    const ctx = this.ctx;
    const cy = 116;
    const dials = [
      { x: 540, label: 'ALT', value: state.altitude, max: 2000, unit: 'ft' },
      { x: 640, label: 'SPD', value: state.speed, max: 200, unit: 'kt' },
      { x: 740, label: 'FUEL', value: state.fuel, max: 100, unit: '%' },
    ];
    for (const dial of dials) {
      ctx.save();
      ctx.shadowColor = PALETTE.hudCyan;
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#0a2030';
      ctx.beginPath();
      ctx.arc(dial.x, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = PALETTE.hudCyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dial.x, cy, 34, 0, Math.PI * 2);
      ctx.stroke();
      const angle = -Math.PI * 0.75 + (Math.min(dial.value, dial.max) / dial.max) * Math.PI * 1.5;
      ctx.strokeStyle = dial.label === 'FUEL' && dial.value < 25 ? PALETTE.hudRed : PALETTE.hudGreen;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dial.x, cy);
      ctx.lineTo(dial.x + 26 * Math.cos(angle), cy + 26 * Math.sin(angle));
      ctx.stroke();
      ctx.fillStyle = PALETTE.hudCyan;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(dial.label, dial.x, cy + 48);
    }
  }

  drawHud(state, best) {
    const ctx = this.ctx;
    this.drawAltitudeTape(state);
    this.drawSpeedIndicator(state);
    this.drawHeadingCompass(state);
    // Mission panel: rings, score, fuel, throttle.
    this.panel(ctx, 16, FIELD.height - 132, 240, 116);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'left';
    ctx.fillText(`RINGS  ${state.ringsPassed}/3`, 28, FIELD.height - 106);
    ctx.fillText(`SCORE  ${state.score}`, 28, FIELD.height - 80);
    ctx.fillText(`BEST   ${best}`, 28, FIELD.height - 54);
    ctx.fillText(`FUEL ${Math.round(state.fuel)}%`, 28, FIELD.height - 32);
    ctx.fillStyle = state.fuel < 25 ? PALETTE.hudRed : PALETTE.hudGreen;
    ctx.fillRect(28, FIELD.height - 26, 216 * (state.fuel / 100), 10);
    ctx.strokeStyle = PALETTE.hudCyan;
    ctx.strokeRect(28, FIELD.height - 26, 216, 10);
    // Throttle bar, right side.
    this.panel(ctx, FIELD.width - 256, FIELD.height - 118, 240, 102);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.fillText('THROTTLE', FIELD.width - 244, FIELD.height - 92);
    ctx.fillStyle = PALETTE.hudGreen;
    ctx.fillRect(FIELD.width - 244, FIELD.height - 82, 216 * state.throttle, 14);
    ctx.strokeStyle = PALETTE.hudCyan;
    ctx.strokeRect(FIELD.width - 244, FIELD.height - 82, 216, 14);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.fillText(`VERT ${state.verticalSpeed >= 0 ? '+' : ''}${Math.round(state.verticalSpeed)} FT/S`, FIELD.width - 244, FIELD.height - 44);
    ctx.fillText(`DIST ${Math.max(0, Math.round(MISSION.runway.z - state.z))} FT TO RWY`, FIELD.width - 244, FIELD.height - 22);
    this.drawInstruments(state);
    // Warnings and messages.
    if (state.stalled) {
      ctx.fillStyle = PALETTE.hudRed;
      ctx.font = FONT;
      ctx.textAlign = 'center';
      ctx.fillText('!! STALL — ADD THROTTLE !!', FIELD.width / 2, 140);
    } else if (state.fuel > 0 && state.fuel < 25) {
      ctx.fillStyle = PALETTE.hudAmber;
      ctx.font = FONT;
      ctx.textAlign = 'center';
      ctx.fillText('LOW FUEL', FIELD.width / 2, 140);
    }
    if (state.messageTimer > 0 && state.message) {
      ctx.fillStyle = PALETTE.hudAmber;
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 190);
    }
  }

  drawTitle(state, best) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4, 16, 30, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT_TITLE;
    ctx.textAlign = 'center';
    ctx.fillText('SKY COURIER', FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.font = 'bold 26px monospace';
    ctx.fillText('FLY THE ISLAND RUN  •  3 RINGS, THEN LAND ON RUNWAY 27', FIELD.width / 2, 256);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT;
    ctx.fillText('W / S  throttle      A / D  bank and turn      I / K  climb and descend', FIELD.width / 2, 330);
    ctx.fillText('SPACE or CLICK  start      P  pause      R  restart', FIELD.width / 2, 364);
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.font = FONT_SMALL;
    ctx.fillText('Watch your speed: below 72 kts the wing stalls and the plane sinks.', FIELD.width / 2, 410);
    ctx.fillText('Fuel runs out — glide carefully. Land slow, aligned and gentle.', FIELD.width / 2, 434);
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.font = FONT;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY', FIELD.width / 2, 600);
    if (best > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT_SMALL;
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 636);
    }
  }

  drawOver(state, best, complete) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4, 16, 30, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (complete) {
      ctx.fillStyle = PALETTE.hudGreen;
      ctx.font = 'bold 64px monospace';
      ctx.fillText('MISSION COMPLETE', FIELD.width / 2, 250);
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT;
      ctx.fillText('The courier landed on Runway 27. The island run is done.', FIELD.width / 2, 300);
    } else {
      ctx.fillStyle = PALETTE.hudRed;
      ctx.font = 'bold 64px monospace';
      ctx.fillText('CRASHED', FIELD.width / 2, 250);
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT;
      ctx.fillText(state.crashReason || 'The plane went down.', FIELD.width / 2, 300);
    }
    ctx.fillStyle = PALETTE.hudCyan;
    ctx.font = FONT;
    ctx.fillText(`RINGS  ${state.ringsPassed}/3      SCORE  ${state.score}      BEST  ${Math.max(best, state.score)}`, FIELD.width / 2, 360);
    ctx.fillText(`FUEL LEFT  ${Math.round(state.fuel)}%      LANDING SPEED  ${Math.round(state.speed)} KTS      TIME  ${Math.round(state.elapsed)} S`, FIELD.width / 2, 396);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT_SMALL;
    ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN  •  R TO RESTART', FIELD.width / 2, 460);
  }

  draw(state, screen, best) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    this.drawSkyTerrain(state);
    this.drawRunway(state);
    this.drawTargetRing(state);
    if (screen !== SCREEN_TITLE) this.drawAircraft(state);
    else this.drawAircraft(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      this.drawHud(state, best);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(4, 16, 30, 0.55)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 56px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', FIELD.width / 2, 360);
        ctx.font = FONT;
        ctx.fillText('P or SPACE to resume', FIELD.width / 2, 404);
      }
    } else if (screen === SCREEN_TITLE) {
      this.drawHud(state, best);
      this.drawTitle(state, best);
    } else if (screen === SCREEN_COMPLETE) {
      this.drawHud(state, best);
      this.drawOver(state, best, true);
    } else if (screen === SCREEN_OVER) {
      this.drawHud(state, best);
      this.drawOver(state, best, false);
    }
  }
}
