import * as THREE from 'three';
import { ANIM_STATES } from '../utils/Constants.js';

/**
 * Manages skeletal AnimationMixer playback for Arivan with smooth crossFadeTo transitions,
 * plus full procedural fallback animations if skeletal clips are missing or fallback mesh is active.
 */
export class PlayerAnimation {
  constructor(root, clips = [], isFallback = false, fallbackRig = null) {
    this.root = root;
    this.isFallback = isFallback;
    this.fallbackRig = fallbackRig;
    this.mixer = !isFallback && clips.length > 0 ? new THREE.AnimationMixer(root) : null;
    this.actions = new Map();
    this.currentState = ANIM_STATES.IDLE;
    this.currentAction = null;
    this.oneShotTimer = 0;
    this.proceduralTime = 0;

    if (this.mixer) {
      for (const clip of clips) {
        const action = this.mixer.clipAction(clip);
        if (clip.name === ANIM_STATES.LIGHT_LAMP) {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
        } else {
          action.setLoop(THREE.LoopRepeat, Infinity);
        }
        this.actions.set(clip.name, action);
      }

      const idle = this.actions.get(ANIM_STATES.IDLE);
      if (idle) {
        idle.play();
        this.currentAction = idle;
      }
    }
  }

  setState(nextState, force = false) {
    if (!force && this.oneShotTimer > 0 && nextState !== ANIM_STATES.VICTORY) {
      return;
    }
    if (this.currentState === nextState && !force) return;

    this.currentState = nextState;

    if (nextState === ANIM_STATES.LIGHT_LAMP) {
      this.oneShotTimer = 0.85;
    }

    if (this.mixer && this.actions.has(nextState)) {
      const nextAction = this.actions.get(nextState);
      if (nextAction === this.currentAction) {
        if (nextState === ANIM_STATES.LIGHT_LAMP) {
          nextAction.reset().play();
        }
        return;
      }
      nextAction.reset();
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);
      nextAction.play();

      if (this.currentAction) {
        this.currentAction.crossFadeTo(nextAction, 0.22, true);
      }
      this.currentAction = nextAction;
    }
  }

  triggerLightLamp() {
    this.setState(ANIM_STATES.LIGHT_LAMP, true);
  }

  update(dt, moveSpeedRatio = 0) {
    this.proceduralTime += dt;
    if (this.oneShotTimer > 0) {
      this.oneShotTimer -= dt;
      if (this.oneShotTimer <= 0) {
        this.oneShotTimer = 0;
        if (this.currentState === ANIM_STATES.LIGHT_LAMP) {
          this.setState(ANIM_STATES.IDLE, true);
        }
      }
    }

    if (this.mixer) {
      if (this.currentState === ANIM_STATES.WALK && this.currentAction) {
        this.currentAction.setEffectiveTimeScale(0.75 + moveSpeedRatio * 0.55);
      } else if (this.currentState === ANIM_STATES.RUN && this.currentAction) {
        this.currentAction.setEffectiveTimeScale(0.9 + moveSpeedRatio * 0.35);
      }
      this.mixer.update(dt);
      return;
    }

    // Fallback procedural keyframe-like animation when GLB skeletal clips are unavailable
    if (this.fallbackRig) {
      this._updateFallbackProcedural(dt);
    }
  }

  _updateFallbackProcedural() {
    const t = this.proceduralTime;
    const r = this.fallbackRig;
    const lerpRate = 0.22;

    let torsoRotX = 0;
    let bodyY = 0;
    let lLegX = 0;
    let rLegX = 0;
    let lArmX = 0;
    let lArmZ = 0.14;
    let rArmX = -0.55;
    let rArmZ = -0.12;

    switch (this.currentState) {
      case ANIM_STATES.WALK: {
        const s = Math.sin(t * 7.5);
        bodyY = Math.abs(Math.cos(t * 7.5)) * 0.035;
        torsoRotX = 0.06;
        lLegX = s * 0.45;
        rLegX = -s * 0.45;
        lArmX = -s * 0.35;
        rArmX = -0.65 + s * 0.06;
        break;
      }
      case ANIM_STATES.RUN: {
        const s = Math.sin(t * 11.5);
        bodyY = Math.abs(Math.cos(t * 11.5)) * 0.055;
        torsoRotX = 0.16;
        lLegX = s * 0.72;
        rLegX = -s * 0.72;
        lArmX = -s * 0.65;
        rArmX = -0.75 + s * 0.08;
        break;
      }
      case ANIM_STATES.PROTECT: {
        bodyY = -0.06;
        torsoRotX = 0.28;
        lArmX = -0.95;
        lArmZ = -0.35;
        rArmX = -0.85;
        rArmZ = 0.22;
        break;
      }
      case ANIM_STATES.LIGHT_LAMP: {
        bodyY = -0.08;
        torsoRotX = 0.35;
        rArmX = -1.15;
        lArmX = 0.25;
        break;
      }
      case ANIM_STATES.VICTORY: {
        bodyY = Math.abs(Math.sin(t * 4)) * 0.04;
        torsoRotX = -0.1;
        rArmX = -2.35 + Math.sin(t * 5) * 0.12;
        lArmX = -0.7;
        lArmZ = 0.45;
        break;
      }
      case ANIM_STATES.IDLE:
      default: {
        bodyY = Math.sin(t * 2.2) * 0.015;
        rArmX = -0.55 + Math.sin(t * 2.2) * 0.04;
        lArmX = Math.sin(t * 2.2) * 0.04;
        break;
      }
    }

    r.bodyGroup.position.y = THREE.MathUtils.lerp(r.bodyGroup.position.y, bodyY, lerpRate);
    r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, torsoRotX, lerpRate);
    r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, lLegX, lerpRate);
    r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, rLegX, lerpRate);
    r.leftArm.rotation.x = THREE.MathUtils.lerp(r.leftArm.rotation.x, lArmX, lerpRate);
    r.leftArm.rotation.z = THREE.MathUtils.lerp(r.leftArm.rotation.z, lArmZ, lerpRate);
    r.rightArm.rotation.x = THREE.MathUtils.lerp(r.rightArm.rotation.x, rArmX, lerpRate);
    r.rightArm.rotation.z = THREE.MathUtils.lerp(r.rightArm.rotation.z, rArmZ, lerpRate);
  }
}
