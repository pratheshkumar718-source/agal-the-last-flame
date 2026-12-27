import * as THREE from 'three';
import { ANIM_STATES } from '../utils/Constants.js';
import { lerpAngle } from '../utils/Helpers.js';

export class PlayerController {
  constructor(arivan, inputManager, collisionSystem, audioManager) {
    this.arivan = arivan;
    this.input = inputManager;
    this.collision = collisionSystem;
    this.audio = audioManager;

    this.position = new THREE.Vector3(0, 0, 36);
    this.facingYaw = Math.PI; // face -Z (upward into the village street)
    this.walkSpeed = 5.6;
    this.runSpeed = 8.2;
    this.protectSpeed = 3.1;
    this.radius = 0.48;
    this.locked = false;
  }

  setPosition(x, z, yaw = Math.PI) {
    this.position.set(x, 0, z);
    this.facingYaw = yaw;
    this.arivan.group.position.copy(this.position);
    this.arivan.group.rotation.y = this.facingYaw;
  }

  update(dt, currentBounds) {
    if (this.locked) return { isProtecting: false, moveRatio: 0 };

    const move = this.input.getMoveVector();
    const isProtecting = this.input.isProtecting();
    const isSprinting = this.input.isSprinting() && !isProtecting;

    let speed = 0;
    if (move.magnitude > 0.05) {
      if (isProtecting) speed = this.protectSpeed;
      else if (isSprinting) speed = this.runSpeed;
      else speed = this.walkSpeed;

      const dx = move.x * speed * move.magnitude * dt;
      const dz = move.z * speed * move.magnitude * dt;

      const resolved = this.collision.resolveMovement(
        this.position.x,
        this.position.z,
        dx,
        dz,
        this.radius,
        currentBounds
      );

      this.position.x = resolved.x;
      this.position.z = resolved.z;

      const targetYaw = Math.atan2(move.x, move.z);
      this.facingYaw = lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 12));
      this.audio.playFootstep(isSprinting);
    }

    // Smoothly elevate along Sacred Hill ramp (z < -126)
    let groundY = 0;
    if (this.position.z < -126) {
      const hillProgress = Math.min(1, (-126 - this.position.z) / 36);
      groundY = hillProgress * 4.5;
    }
    this.position.y = groundY;

    this.arivan.group.position.copy(this.position);
    this.arivan.group.rotation.y = this.facingYaw;

    // Select animation state cleanly
    if (isProtecting) {
      this.arivan.animator?.setState(ANIM_STATES.PROTECT);
    } else if (move.magnitude > 0.08) {
      this.arivan.animator?.setState(isSprinting ? ANIM_STATES.RUN : ANIM_STATES.WALK);
    } else {
      this.arivan.animator?.setState(ANIM_STATES.IDLE);
    }

    return { isProtecting, moveRatio: move.magnitude };
  }
}
