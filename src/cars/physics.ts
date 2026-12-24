import type { CarSpec } from './specs';

export interface CarInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. +1 (right)
  handbrake: boolean;
}

export interface AabbCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SpeedBump {
  x: number;
  z: number;
  radius: number;
  height: number;
}

export type RoadSurface = 'asphalt' | 'pavement' | 'sand';

export interface CarPhysicsState {
  x: number;
  y: number;
  z: number;
  heading: number; // rad, 0 faces -Z, positive turns LEFT (CCW around +Y)
  vx: number;
  vz: number;
  speedMs: number;
  speedKmh: number;
  forwardSpeed: number;
  lateralSpeed: number;
  steerAngle: number;
  wheelSpin: number;
  gear: number; // -1 reverse, 0 neutral, 1..N
  rpmNorm: number; // 0..1
  bodyRoll: number;
  bodyPitch: number;
  suspY: number;
  suspVel: number;
  slipAmount: number;
  braking: boolean;
  reversing: boolean;
  surface: RoadSurface;
  lastCollisionIntensity: number;
}

export function createCarState(x: number, y: number, z: number, heading: number): CarPhysicsState {
  return {
    x,
    y,
    z,
    heading,
    vx: 0,
    vz: 0,
    speedMs: 0,
    speedKmh: 0,
    forwardSpeed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    gear: 1,
    rpmNorm: 0.14,
    bodyRoll: 0,
    bodyPitch: 0,
    suspY: 0,
    suspVel: 0,
    slipAmount: 0,
    braking: false,
    reversing: false,
    surface: 'asphalt',
    lastCollisionIntensity: 0,
  };
}

export interface WorldQuery {
  getGroundHeight: (x: number, z: number) => number;
  getSurface: (x: number, z: number) => RoadSurface;
  colliders: AabbCollider[];
  speedBumps: SpeedBump[];
}

export function stepCarPhysics(
  state: CarPhysicsState,
  input: CarInput,
  spec: CarSpec,
  world: WorldQuery,
  dt: number,
  sensitivity = 1.0,
): void {
  state.lastCollisionIntensity = 0;

  // Forward unit vector in world XZ (heading=0 => (0, -1))
  const fwdX = -Math.sin(state.heading);
  const fwdZ = -Math.cos(state.heading);
  const rightX = Math.cos(state.heading);
  const rightZ = -Math.sin(state.heading);

  const vFwd = state.vx * fwdX + state.vz * fwdZ;
  const vLat = state.vx * rightX + state.vz * rightZ;
  const absSpeedKmh = Math.abs(vFwd) * 3.6;

  // Smooth speed-sensitive steering
  const speedSteerScale = 1 / (1 + absSpeedKmh * 0.015);
  const targetSteer = -input.steer * spec.steerMaxRad * Math.max(0.32, speedSteerScale) * sensitivity;
  const steerDelta = targetSteer - state.steerAngle;
  state.steerAngle += Math.sign(steerDelta) * Math.min(Math.abs(steerDelta), spec.steerRate * dt);

  // Surface grip modifier
  const surface = world.getSurface(state.x, state.z);
  state.surface = surface;
  const surfaceGrip = surface === 'asphalt' ? 1.0 : surface === 'pavement' ? 0.88 : 0.62;
  const surfaceDrag = surface === 'asphalt' ? 1.0 : surface === 'pavement' ? 1.25 : 2.1;

  // Slope effect from ground height ahead vs behind
  const hAhead = world.getGroundHeight(state.x + fwdX * 1.6, state.z + fwdZ * 1.6);
  const hBehind = world.getGroundHeight(state.x - fwdX * 1.6, state.z - fwdZ * 1.6);
  const slopeSin = Math.max(-0.35, Math.min(0.35, (hAhead - hBehind) / 3.2));
  const gravitySlope = -9.81 * slopeSin * 1.15;

  // Drive / Brake / Reverse
  let driveAccel = 0;
  state.braking = false;
  state.reversing = false;

  const topSpeedMs = spec.topSpeedKmh / 3.6;
  const maxReverseMs = 7.5;

  if (input.throttle > 0.02) {
    if (vFwd < -0.5) {
      driveAccel = spec.brakeForce * input.throttle;
      state.braking = true;
    } else {
      // Lively 1st/2nd gear, breathless above 100 km/h (especially QQ & Maruti)
      const speedRatio = Math.max(0, vFwd / topSpeedMs);
      const powerCurve = Math.max(0.08, 1 - Math.pow(speedRatio, 1.55));
      driveAccel = spec.accelForce * powerCurve * input.throttle;
    }
  }

  if (input.brake > 0.02) {
    if (vFwd > 0.5) {
      driveAccel = -spec.brakeForce * input.brake;
      state.braking = true;
    } else {
      const revRatio = Math.max(0, -vFwd / maxReverseMs);
      driveAccel = -spec.accelForce * 0.55 * (1 - revRatio) * input.brake;
      state.reversing = true;
    }
  }

  if (input.handbrake) {
    driveAccel -= Math.sign(vFwd) * Math.min(Math.abs(vFwd) * 8, 9.0);
    state.braking = true;
  }

  // Aerodynamic drag + rolling resistance
  const dragAccel = -vFwd * Math.abs(vFwd) * spec.dragCoeff * 22 * surfaceDrag - vFwd * 0.19 * surfaceDrag;

  let newVFwd = vFwd + (driveAccel + dragAccel + gravitySlope) * dt;
  // Cap forward/reverse speeds
  if (newVFwd > topSpeedMs) newVFwd = topSpeedMs;
  if (newVFwd < -maxReverseMs) newVFwd = -maxReverseMs;
  // Deadzone creep stop
  if (Math.abs(newVFwd) < 0.06 && input.throttle < 0.02 && input.brake < 0.02 && Math.abs(slopeSin) < 0.02) {
    newVFwd = 0;
  }

  // Bicycle steering yaw rate
  const yawRate = (newVFwd / spec.wheelbase) * Math.tan(state.steerAngle) * (input.handbrake ? 1.38 : 1.0);
  state.heading += yawRate * dt;

  // Lateral grip & drift
  const latGrip = (input.handbrake ? spec.handbrakeGrip : spec.gripLateral) * surfaceGrip;
  const latDecay = Math.exp(-latGrip * dt);
  const newVLat = vLat * latDecay;

  const nFwdX = -Math.sin(state.heading);
  const nFwdZ = -Math.cos(state.heading);
  const nRightX = Math.cos(state.heading);
  const nRightZ = -Math.sin(state.heading);

  state.vx = nFwdX * newVFwd + nRightX * newVLat;
  state.vz = nFwdZ * newVFwd + nRightZ * newVLat;

  // Integrate XZ
  state.x += state.vx * dt;
  state.z += state.vz * dt;

  // Collision push-out (capsule approximated with car half-width circle around center)
  const carRadius = spec.width * 0.52 + 0.16;
  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    const cx = Math.max(c.minX, Math.min(state.x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(state.z, c.maxZ));
    const dx = state.x - cx;
    const dz = state.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < carRadius * carRadius) {
      let nx = 0;
      let nz = 1;
      let pen = carRadius;
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        nz = dz / dist;
        pen = carRadius - dist;
      }
      state.x += nx * pen;
      state.z += nz * pen;
      const vn = state.vx * nx + state.vz * nz;
      if (vn < 0) {
        const impact = Math.abs(vn);
        state.vx -= (1.18 * vn) * nx;
        state.vz -= (1.18 * vn) * nz;
        state.vx *= 0.82;
        state.vz *= 0.82;
        if (impact > 1.8) {
          state.lastCollisionIntensity = Math.min(1, impact / 14);
        }
      }
    }
  }

  // Speed bump impulse
  let bumpHeight = 0;
  for (let i = 0; i < world.speedBumps.length; i++) {
    const b = world.speedBumps[i];
    const dx = state.x - b.x;
    const dz = state.z - b.z;
    if (dx * dx + dz * dz < b.radius * b.radius) {
      const t = 1 - Math.sqrt(dx * dx + dz * dz) / b.radius;
      bumpHeight = Math.max(bumpHeight, b.height * t);
    }
  }

  // Ground height + suspension spring-damper
  const targetY = world.getGroundHeight(state.x, state.z) + bumpHeight;
  state.y = targetY;

  const targetSusp = bumpHeight > 0.01 ? 0.04 : 0;
  const suspForce = (targetSusp - state.suspY) * spec.suspensionStiffness - state.suspVel * spec.suspensionDamping;
  state.suspVel += suspForce * dt;
  state.suspY += state.suspVel * dt;

  // Body roll (from cornering lateral accel) & pitch (from accel/braking)
  const latAccel = yawRate * newVFwd;
  const targetRoll = Math.max(-0.085, Math.min(0.085, latAccel * spec.bodyRollGain));
  const targetPitch = Math.max(-0.055, Math.min(0.055, -driveAccel * spec.pitchGain));
  state.bodyRoll += (targetRoll - state.bodyRoll) * Math.min(1, dt * 8);
  state.bodyPitch += (targetPitch - state.bodyPitch) * Math.min(1, dt * 9);

  // Wheel spin
  state.forwardSpeed = newVFwd;
  state.lateralSpeed = newVLat;
  state.speedMs = Math.hypot(state.vx, state.vz);
  state.speedKmh = Math.abs(newVFwd) * 3.6;
  state.wheelSpin += (newVFwd / spec.wheelRadius) * dt;

  // Automatic shifting with manual feel
  if (state.reversing && newVFwd < -0.25) {
    state.gear = -1;
    state.rpmNorm = Math.min(1, 0.22 + (Math.abs(newVFwd) / maxReverseMs) * 0.72);
  } else if (state.speedKmh < 1.2 && input.throttle < 0.05) {
    state.gear = 1;
    state.rpmNorm = 0.14;
  } else {
    let g = 1;
    for (let i = 0; i < spec.gearRatios.length; i++) {
      if (state.speedKmh > spec.gearRatios[i] * 0.92 && i < spec.gearRatios.length - 1) {
        g = i + 2;
      }
    }
    state.gear = g;
    const minKmh = g === 1 ? 0 : spec.gearRatios[g - 2] * 0.62;
    const maxKmh = spec.gearRatios[g - 1];
    state.rpmNorm = Math.max(0.18, Math.min(0.99, (state.speedKmh - minKmh) / Math.max(10, maxKmh - minKmh)));
  }

  // Slip amount for tyre screech audio
  const latSlip = Math.max(0, Math.abs(newVLat) - 1.4) / 5.5;
  const hbSlip = input.handbrake && state.speedKmh > 14 ? 0.85 : 0;
  state.slipAmount = Math.min(1, Math.max(latSlip, hbSlip));
}
