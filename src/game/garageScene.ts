import * as THREE from 'three';
import type { CarRig } from '../cars/carRig';
import { buildCar } from '../cars/factory';
import { createGoldenHourEnvMap } from '../cars/shared';
import type { CarId } from './types';

export interface GarageSceneController {
  setCar: (carId: CarId, colorHex: string) => void;
  setColor: (colorHex: string) => void;
  dispose: () => void;
}

/**
 * Dark premium showroom matching Visual Target 2:
 * turntable floor, subtle ring glow, overhead spotlights, drag-to-orbit camera.
 */
export function createGarageScene(
  canvas: HTMLCanvasElement,
  initialCar: CarId,
  initialColor: string,
): GarageSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c131c);
  scene.fog = new THREE.FogExp2(0x0c131c, 0.042);

  const envMap = createGoldenHourEnvMap(renderer);
  scene.environment = envMap;

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);

  // Studio lighting
  scene.add(new THREE.HemisphereLight(0xd8e8ff, 0x16202a, 0.75));
  const keyLight = new THREE.SpotLight(0xfff1dc, 55, 28, Math.PI * 0.28, 0.55, 1.2);
  keyLight.position.set(4.5, 7.2, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x88bfff, 1.4);
  rimLight.position.set(-5, 3.5, -5);
  scene.add(rimLight);

  // Sleek dark showroom floor (subtle spotlight pool, never washed out)
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(18, 48),
    new THREE.MeshStandardMaterial({ color: 0x0d131a, roughness: 0.62, metalness: 0.18 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle green-lit turntable plinth ring
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 2.98, 0.08, 48),
    new THREE.MeshStandardMaterial({ color: 0x161d26, roughness: 0.48, metalness: 0.35 }),
  );
  plinth.position.y = 0.04;
  plinth.receiveShadow = true;
  scene.add(plinth);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.74, 2.86, 48),
    new THREE.MeshBasicMaterial({ color: 0x12b76a, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.083;
  scene.add(ring);

  let carRig: CarRig = buildCar(initialCar, initialColor);
  carRig.root.position.y = 0.08;
  scene.add(carRig.root);

  // Hero front 3/4 angle (since cars face -Z)
  let orbitYaw = Math.PI - 0.68;
  let dragging = false;
  let lastX = 0;

  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    orbitYaw -= dx * 0.008;
  };
  const onUp = () => { dragging = false; };

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  function resize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let rafId = 0;
  let disposed = false;
  let lastTime = performance.now();

  function frame(now: number): void {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;
    if (!dragging) orbitYaw += dt * 0.28;

    const r = 5.4;
    camera.position.set(Math.sin(orbitYaw) * r, 1.85, Math.cos(orbitYaw) * r);
    camera.lookAt(0, 0.78, 0);
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(frame);

  return {
    setCar(carId: CarId, colorHex: string): void {
      scene.remove(carRig.root);
      carRig = buildCar(carId, colorHex);
      carRig.root.position.y = 0.08;
      scene.add(carRig.root);
    },
    setColor(colorHex: string): void {
      carRig.setColor(colorHex);
    },
    dispose(): void {
      disposed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', resize);
      envMap.dispose();
      renderer.dispose();
    },
  };
}
