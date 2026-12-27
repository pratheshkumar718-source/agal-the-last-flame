import { FLAME_CONFIG } from '../utils/Constants.js';
import { clamp } from '../utils/Helpers.js';

/**
 * Pure gameplay calculation + state controller for Arivan's flame stability (0-100).
 */
export function calculateFlameDelta({
  dt,
  windIntensity,
  isProtecting,
  isSheltered,
  nearLitLamp
}) {
  let delta = 0;

  if (isSheltered) {
    // Shelters shield from wind and slowly steady the flame
    delta += FLAME_CONFIG.SHELTER_REGEN_RATE * dt;
  } else {
    let drainRate = 0;
    if (windIntensity >= 0.75) {
      drainRate = FLAME_CONFIG.HEAVY_STORM_DRRAIN ?? FLAME_CONFIG.HEAVY_STORM_DRAIN;
    } else if (windIntensity >= 0.4) {
      drainRate = FLAME_CONFIG.STRONG_WIND_DRAIN;
    } else if (windIntensity >= 0.15) {
      drainRate = FLAME_CONFIG.LIGHT_WIND_DRAIN;
    }
    // Scale drain smoothly within bands
    drainRate *= 0.65 + windIntensity * 0.65;

    if (isProtecting) {
      drainRate *= FLAME_CONFIG.PROTECT_DRAIN_MULTIPLIER;
    }
    delta -= drainRate * dt;
  }

  if (nearLitLamp) {
    delta += FLAME_CONFIG.LIT_LAMP_WARMTH_RATE * dt;
  }

  return delta;
}

export class FlameController {
  constructor(gameState, eventBus) {
    this.state = gameState;
    this.eventBus = eventBus;
    this.wasCritical = false;
  }

  update(dt, { windIntensity, isProtecting, isSheltered, nearLitLamp }) {
    if (this.state.mode !== 'playing') return;

    this.state.isProtecting = isProtecting;
    this.state.isSheltered = isSheltered;

    const delta = calculateFlameDelta({
      dt,
      windIntensity,
      isProtecting,
      isSheltered,
      nearLitLamp
    });

    this.state.flameStability = clamp(
      this.state.flameStability + delta,
      FLAME_CONFIG.MIN_STABILITY,
      FLAME_CONFIG.MAX_STABILITY
    );

    const critical = this.state.flameStability <= FLAME_CONFIG.CRITICAL_THRESHOLD && this.state.flameStability > 0;
    if (critical !== this.wasCritical) {
      this.wasCritical = critical;
      this.eventBus.emit('flame:critical', critical);
    }

    if (this.state.flameStability <= 0) {
      this.state.mode = 'extinguished';
      this.eventBus.emit('flame:extinguished');
    }
  }

  boost(amount = FLAME_CONFIG.LAMP_IGNITION_BOOST) {
    this.state.flameStability = clamp(
      this.state.flameStability + amount,
      FLAME_CONFIG.MIN_STABILITY,
      FLAME_CONFIG.MAX_STABILITY
    );
  }

  restoreFull() {
    this.state.flameStability = FLAME_CONFIG.MAX_STABILITY;
    this.wasCritical = false;
    this.eventBus.emit('flame:critical', false);
  }
}
