import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import type { CarRig } from '../cars/carRig';
import { buildCar } from '../cars/factory';
import { createCarState, stepCarPhysics, type CarInput, type CarPhysicsState } from '../cars/physics';
import { createGoldenHourEnvMap } from '../cars/shared';
import { CAR_SPECS } from '../cars/specs';
import { buildAlgiersFrontDeMer, type BuiltCity, type CityLandmarkPin } from '../cities/algiers/algiersM1';
import type { CarId, QualityProfile } from './types';

export type CameraMode = 'chase' | 'cockpit' | 'qq-front' | 'qq-side' | 'qq-rear' | 'qq-interior';

export interface HudTelemetry {
  speedKmh: number;
  gear: number;
  rpmNorm: number;
  fps: number;
  drawCalls: number;
  x: number;
  z: number;
  heading: number;
  cameraMode: CameraMode;
  headlights: boolean;
  hazard: boolean;
  surface: string;
  landmarks: CityLandmarkPin[];
  roadLoop: [number, number][];
}

export interface DriveSceneController {
  setInput: (input: Partial<CarInput>) => void;
  setHorn: (active: boolean) => void;
  setCarColor: (hex: string) => void;
  setCameraMode: (mode: CameraMode) => void;
  toggleCamera: () => CameraMode;
  toggleHeadlights: () => boolean;
  toggleHazard: () => boolean;
  resetCar: () => void;
  setPaused: (paused: boolean) => void;
  setQuality: (profile: QualityProfile) => void;
  setTelemetryCallback: (cb: (data: HudTelemetry) => void) => void;
  dispose: () => void;
}

export function createDriveScene(
  canvas: HTMLCanvasElement,
  audio: AudioManager,
  initialQuality: QualityProfile,
  initialColor: string,
  carId: CarId = 'qq2012',
  steeringSensitivity = 1.0,
  cameraFov = 62,
  initialView: CameraMode = 'chase',
): DriveSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: initialQuality.antialias,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = initialQuality.shadowsEnabled;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe6b684, 0.00112);
  const envMap = createGoldenHourEnvMap(renderer);
  scene.environment = envMap;

  const camera = new THREE.PerspectiveCamera(cameraFov, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 1800);

  // Warm Mediterranean Golden Hour lighting
  const hemiLight = new THREE.HemisphereLight(0xffe1b8, 0x3b4e63, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffcf94, 2.35);
  sunLight.position.set(-90, 58, -110);
  sunLight.castShadow = initialQuality.shadowsEnabled;
  sunLight.shadow.mapSize.set(initialQuality.shadowMapSize, initialQuality.shadowMapSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 320;
  const d = 48;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Build Algiers Front de Mer (M1)
  const city: BuiltCity = buildAlgiersFrontDeMer();
  scene.add(city.group);

  // Build selected vehicle (QQ 2012, Logan 2011, Accent 2010, or Maruti 800 2008)
  const spec = CAR_SPECS[carId];
  const carRig: CarRig = buildCar(carId, initialColor);
  scene.add(carRig.root);

  const state: CarPhysicsState = createCarState(
    city.spawn.x,
    city.spawn.y,
    city.spawn.z,
    city.spawn.heading,
  );
  carRig.root.position.set(state.x, state.y, state.z);
  carRig.root.rotation.y = state.heading;

  const input: CarInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  let cameraMode: CameraMode = initialView;
  let paused = false;
  let headlights = false;
  let hazard = false;
  let blinkTimer = 0;
  let blinkOn = false;
  let lastBlinkState = false;
  let renderScale = initialQuality.renderScale;

  // Reusable vectors (zero per-frame allocations!)
  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();
  const smoothCamPos = new THREE.Vector3(state.x, state.y + 3.2, state.z + 7.5);
  const smoothLookAt = new THREE.Vector3(state.x, state.y + 1.2, state.z - 6);
  const tmpCockpitWorld = new THREE.Vector3();
  const tmpForwardWorld = new THREE.Vector3();

  // Initialize camera immediately at spawn (looking past QQ toward Maqam Echahid!)
  camera.position.copy(smoothCamPos);
  camera.lookAt(smoothLookAt);

  function resize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr * renderScale);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  audio.startDrivingAudio(spec);

  let rafId = 0;
  let disposed = false;
  let lastTime = performance.now();
  let physAccum = 0;
  const FIXED_DT = 1 / 60;

  let fpsFrames = 0;
  let fpsAccum = 0;
  let currentFps = 0;
  let telemetryCb: ((data: HudTelemetry) => void) | null = null;
  let telemetryAccum = 0;

  function updateCamera(dt: number): void {
    const fwdX = -Math.sin(state.heading);
    const fwdZ = -Math.cos(state.heading);
    const rightX = Math.cos(state.heading);
    const rightZ = -Math.sin(state.heading);

    if (cameraMode === 'chase') {
      const dist = 5.9 + Math.min(1.6, state.speedKmh * 0.012);
      const height = 2.45 + Math.min(0.45, state.speedKmh * 0.003);
      desiredCamPos.set(
        state.x - fwdX * dist,
        state.y + height,
        state.z - fwdZ * dist,
      );
      desiredLookAt.set(
        state.x + fwdX * 14,
        state.y + 1.15,
        state.z + fwdZ * 14,
      );
      const lerp = 1 - Math.exp(-7.5 * dt);
      smoothCamPos.lerp(desiredCamPos, lerp);
      smoothLookAt.lerp(desiredLookAt, lerp);
      camera.position.copy(smoothCamPos);
      camera.lookAt(smoothLookAt);
      const targetFov = cameraFov + Math.min(9, state.speedKmh * 0.06);
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * lerp;
        camera.updateProjectionMatrix();
      }
    } else if (cameraMode === 'cockpit' || cameraMode === 'qq-interior') {
      tmpCockpitWorld.copy(carRig.cockpitAnchor);
      carRig.bodyGroup.localToWorld(tmpCockpitWorld);
      camera.position.copy(tmpCockpitWorld);
      tmpForwardWorld.set(fwdX * 18, -0.05 + state.bodyPitch * 0.4, fwdZ * 18);
      camera.lookAt(
        tmpCockpitWorld.x + tmpForwardWorld.x,
        tmpCockpitWorld.y + tmpForwardWorld.y,
        tmpCockpitWorld.z + tmpForwardWorld.z,
      );
      if (Math.abs(camera.fov - 66) > 0.2) {
        camera.fov = 66;
        camera.updateProjectionMatrix();
      }
    } else if (cameraMode === 'qq-front') {
      camera.position.set(state.x + fwdX * 4.5 + rightX * 2.4, state.y + 1.25, state.z + fwdZ * 4.5 + rightZ * 2.4);
      camera.lookAt(state.x, state.y + 0.72, state.z);
    } else if (cameraMode === 'qq-side') {
      camera.position.set(state.x - rightX * 5.2, state.y + 0.9, state.z - rightZ * 5.2);
      camera.lookAt(state.x, state.y + 0.72, state.z);
    } else if (cameraMode === 'qq-rear') {
      camera.position.set(state.x - fwdX * 4.4 - rightX * 2.2, state.y + 1.25, state.z - fwdZ * 4.4 - rightZ * 2.2);
      camera.lookAt(state.x, state.y + 0.75, state.z);
    }
  }

  function frame(now: number): void {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);

    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;

    if (!paused) {
      physAccum += dt;
      while (physAccum >= FIXED_DT) {
        stepCarPhysics(state, input, spec, city.worldQuery, FIXED_DT, steeringSensitivity);
        if (state.lastCollisionIntensity > 0) {
          audio.playCollisionThud(state.lastCollisionIntensity);
        }
        physAccum -= FIXED_DT;
      }

      if (hazard) {
        blinkTimer += dt;
        if (blinkTimer >= 0.42) {
          blinkTimer = 0;
          blinkOn = !blinkOn;
          if (blinkOn !== lastBlinkState) {
            audio.playIndicatorClick();
            lastBlinkState = blinkOn;
          }
        }
      } else {
        blinkOn = false;
      }

      carRig.root.position.set(state.x, state.y, state.z);
      carRig.root.rotation.y = state.heading;
      carRig.updateVisuals(
        state.steerAngle,
        state.wheelSpin,
        state.speedKmh,
        state.rpmNorm,
        state.gear,
        state.bodyRoll,
        state.bodyPitch,
        state.suspY,
        {
          headlights,
          braking: state.braking,
          reversing: state.reversing,
          indLeft: hazard,
          indRight: hazard,
          blinkOn,
        },
      );

      // Follow shadow camera cleanly with the car
      sunLight.position.set(state.x - 52, state.y + 42, state.z - 68);
      sunLight.target.position.set(state.x, state.y, state.z);
      city.update(now * 0.001);
    }

    audio.updateDrivingAudio(
      spec,
      state.rpmNorm,
      input.throttle,
      state.speedKmh,
      state.slipAmount,
      state.surface !== 'asphalt',
      paused,
    );

    updateCamera(dt);
    renderer.render(scene, camera);

    fpsFrames++;
    fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      currentFps = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0;
      fpsAccum = 0;
    }

    telemetryAccum += dt;
    if (telemetryCb && telemetryAccum >= 0.06) {
      telemetryAccum = 0;
      telemetryCb({
        speedKmh: state.speedKmh,
        gear: state.gear,
        rpmNorm: state.rpmNorm,
        fps: currentFps,
        drawCalls: renderer.info.render.calls,
        x: state.x,
        z: state.z,
        heading: state.heading,
        cameraMode,
        headlights,
        hazard,
        surface: state.surface,
        landmarks: city.landmarks,
        roadLoop: city.roadLoop,
      });
    }
  }

  rafId = requestAnimationFrame(frame);

  return {
    setInput(next: Partial<CarInput>): void {
      if (next.throttle !== undefined) input.throttle = next.throttle;
      if (next.brake !== undefined) input.brake = next.brake;
      if (next.steer !== undefined) input.steer = next.steer;
      if (next.handbrake !== undefined) input.handbrake = next.handbrake;
    },
    setHorn(active: boolean): void {
      audio.setHorn(active, spec.hornBaseHz, spec.hornHarmonicHz);
    },
    setCarColor(hex: string): void {
      carRig.setColor(hex);
    },
    setCameraMode(mode: CameraMode): void {
      cameraMode = mode;
      updateCamera(0.1);
    },
    toggleCamera(): CameraMode {
      cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';
      return cameraMode;
    },
    toggleHeadlights(): boolean {
      headlights = !headlights;
      return headlights;
    },
    toggleHazard(): boolean {
      hazard = !hazard;
      blinkTimer = 0;
      return hazard;
    },
    resetCar(): void {
      state.x = city.spawn.x;
      state.y = city.spawn.y;
      state.z = city.spawn.z;
      state.heading = city.spawn.heading;
      state.vx = 0;
      state.vz = 0;
      state.speedMs = 0;
      state.speedKmh = 0;
      state.steerAngle = 0;
      state.bodyRoll = 0;
      state.bodyPitch = 0;
      carRig.root.position.set(state.x, state.y, state.z);
      carRig.root.rotation.y = state.heading;
      smoothCamPos.set(state.x, state.y + 3.2, state.z + 7.5);
      smoothLookAt.set(state.x, state.y + 1.2, state.z - 6);
    },
    setPaused(value: boolean): void {
      paused = value;
      if (paused) {
        audio.setHorn(false, spec.hornBaseHz, spec.hornHarmonicHz);
      }
    },
    setQuality(profile: QualityProfile): void {
      renderScale = profile.renderScale;
      renderer.shadowMap.enabled = profile.shadowsEnabled;
      sunLight.castShadow = profile.shadowsEnabled;
      resize();
    },
    setTelemetryCallback(cb: (data: HudTelemetry) => void): void {
      telemetryCb = cb;
    },
    dispose(): void {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      audio.stopDrivingAudio();
      city.dispose();
      envMap.dispose();
      renderer.dispose();
    },
  };
}
