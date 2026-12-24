import * as THREE from 'three';
import type { QualityProfile } from '../game/types';

export interface ShellSceneController {
  setQuality: (profile: QualityProfile) => void;
  setFpsCallback: (cb: (fps: number) => void) => void;
  dispose: () => void;
}

export function createShellScene(
  canvas: HTMLCanvasElement,
  initialQuality: QualityProfile,
): ShellSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: initialQuality.antialias,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe6b482, 0.00115);

  const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.5, 2200);
  camera.position.set(0, 18, 95);

  // Golden-hour sky dome shader
  const skyGeo = new THREE.SphereGeometry(1600, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.52, 0.16, -0.84).normalize() },
      uTopColor: { value: new THREE.Color('#27547d') },
      uMidColor: { value: new THREE.Color('#d98d59') },
      uHorizonColor: { value: new THREE.Color('#ffd39b') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorldPos = normalize(world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.2, 0.92, h));
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += vec3(1.0, 0.72, 0.35) * pow(sunAmt, 14.0) * 0.55;
        col += vec3(1.0, 0.93, 0.78) * smoothstep(0.9965, 0.9992, sunAmt) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Animated Mediterranean bay sea surface
  const seaGeo = new THREE.PlaneGeometry(2400, 2400, 64, 64);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.52, 0.16, -0.84).normalize() },
      uDeepColor: { value: new THREE.Color('#0f3852') },
      uShallowColor: { value: new THREE.Color('#1f697d') },
      uFogColor: { value: new THREE.Color('#e6b482') },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vPos;
      varying vec3 vNormalW;
      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 0.03 + uTime * 0.9) * 0.45;
        float w2 = cos(p.z * 0.045 - uTime * 0.75) * 0.32;
        p.y += w1 + w2;
        vPos = (modelMatrix * vec4(p, 1.0)).xyz;
        float dx = cos(p.x * 0.03 + uTime * 0.9) * 0.0135;
        float dz = -sin(p.z * 0.045 - uTime * 0.75) * 0.0144;
        vNormalW = normalize(vec3(-dx, 1.0, -dz));
        gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      varying vec3 vPos;
      varying vec3 vNormalW;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vPos);
        vec3 n = normalize(vNormalW);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
        vec3 water = mix(uDeepColor, uShallowColor, 0.3 + fresnel * 0.45);
        vec3 skyRefl = vec3(1.0, 0.74, 0.46);
        water = mix(water, skyRefl, fresnel * 0.55);
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 96.0);
        water += vec3(1.0, 0.86, 0.62) * spec * 1.4;
        float dist = length(cameraPosition - vPos);
        float fogF = 1.0 - exp(-pow(dist * 0.00115, 2.0));
        water = mix(water, uFogColor, clamp(fogF, 0.0, 1.0));
        gl_FragColor = vec4(water, 1.0);
      }
    `,
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  scene.add(sea);

  // Subtle distant Algiers bay headland silhouette (pure atmospheric horizon, not grey boxes)
  const ridgeShape = new THREE.Shape();
  ridgeShape.moveTo(-700, 0);
  ridgeShape.lineTo(-700, 18);
  ridgeShape.quadraticCurveTo(-520, 48, -320, 34);
  ridgeShape.quadraticCurveTo(-150, 56, 40, 42);
  ridgeShape.quadraticCurveTo(220, 74, 380, 58);
  ridgeShape.quadraticCurveTo(540, 36, 700, 22);
  ridgeShape.lineTo(700, 0);
  ridgeShape.closePath();

  const ridgeGeo = new THREE.ExtrudeGeometry(ridgeShape, { depth: 40, bevelEnabled: false });
  const ridgeMat = new THREE.MeshBasicMaterial({
    color: 0x3b4150,
    transparent: true,
    opacity: 0.72,
  });
  const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridge.position.set(140, -1, -680);
  scene.add(ridge);

  // Subtle far headland light shimmer for warmth
  const sunLight = new THREE.DirectionalLight(0xffcf94, 2.2);
  sunLight.position.set(-200, 80, -320);
  scene.add(sunLight);
  scene.add(new THREE.HemisphereLight(0xffe1b8, 0x26445e, 0.9));

  let renderScale = initialQuality.renderScale;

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

  let rafId = 0;
  let lastTime = performance.now();
  let fpsFrames = 0;
  let fpsAccum = 0;
  let fpsCb: ((fps: number) => void) | null = null;
  let disposed = false;

  const lookTarget = new THREE.Vector3(-45, 16, -260);

  function frame(now: number): void {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);

    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;
    const tSec = now * 0.001;

    seaMat.uniforms.uTime.value = tSec;

    // Gentle golden-hour camera drift across the bay
    camera.position.x = Math.sin(tSec * 0.14) * 26;
    camera.position.y = 17 + Math.sin(tSec * 0.22) * 1.6;
    camera.position.z = 92 + Math.cos(tSec * 0.1) * 10;
    camera.lookAt(lookTarget);

    renderer.render(scene, camera);

    fpsFrames++;
    fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      if (fpsCb) {
        fpsCb(Math.round(fpsFrames / fpsAccum));
      }
      fpsFrames = 0;
      fpsAccum = 0;
    }
  }

  rafId = requestAnimationFrame(frame);

  return {
    setQuality(profile: QualityProfile): void {
      renderScale = profile.renderScale;
      resize();
    },
    setFpsCallback(cb: (fps: number) => void): void {
      fpsCb = cb;
    },
    dispose(): void {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      skyGeo.dispose();
      skyMat.dispose();
      seaGeo.dispose();
      seaMat.dispose();
      ridgeGeo.dispose();
      ridgeMat.dispose();
      renderer.dispose();
    },
  };
}
