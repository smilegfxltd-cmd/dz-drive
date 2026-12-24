import * as THREE from 'three';
import type { AabbCollider, RoadSurface, SpeedBump, WorldQuery } from '../../cars/physics';
import {
  createAlgerianFlagTexture,
  createArcadeFacadeTexture,
  createAsphaltTexture,
  createPromenadeTileTexture,
  createShopSignTexture,
} from '../../world/textures';

export interface CityLandmarkPin {
  id: string;
  name: { ar: string; fr: string; en: string };
  x: number;
  z: number;
  color: string;
}

export interface RoadSegmentDef {
  points: [number, number][];
}

export interface BuiltCity {
  group: THREE.Group;
  spawn: { x: number; y: number; z: number; heading: number };
  worldQuery: WorldQuery;
  landmarks: CityLandmarkPin[];
  roadLoop: [number, number][];
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Builds Maqam Echahid (Martyrs' Memorial) — three giant concrete palm-leaf fins meeting at top,
 * modelled with dignity on its hilltop esplanade overlooking the Bay of Algiers.
 */
function buildMaqamEchahid(): THREE.Group {
  const group = new THREE.Group();

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xe6dccb,
    roughness: 0.72,
    metalness: 0.06,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xc8bba4,
    roughness: 0.85,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x3b352c,
    metalness: 0.75,
    roughness: 0.35,
  });

  // Grand terraced hilltop esplanade
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(52, 62, 6, 24), baseMat);
  base1.position.y = 3;
  group.add(base1);
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(36, 42, 4, 24), concreteMat);
  base2.position.y = 8;
  group.add(base2);

  // Three iconic sweeping palm-leaf fins curving inward to meet at height ~92m
  const finShape = new THREE.Shape();
  finShape.moveTo(-4, 0);
  finShape.quadraticCurveTo(18, 22, 24, 52);
  finShape.quadraticCurveTo(28, 76, 28, 92);
  finShape.lineTo(22, 92);
  finShape.quadraticCurveTo(16, 68, 7, 36);
  finShape.quadraticCurveTo(0, 14, -14, 0);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 6.5,
    bevelEnabled: true,
    bevelThickness: 0.8,
    bevelSize: 0.6,
    bevelSegments: 2,
  });
  finGeo.translate(0, 0, -3.25);

  for (let i = 0; i < 3; i++) {
    const finWrap = new THREE.Group();
    finWrap.rotation.y = (i / 3) * Math.PI * 2 + Math.PI * 0.16;
    const fin = new THREE.Mesh(finGeo, concreteMat);
    fin.position.set(-28, 10, 0);
    fin.castShadow = true;
    fin.receiveShadow = true;
    finWrap.add(fin);
    group.add(finWrap);
  }

  // Central turret / crown where the three fins meet
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 7.2, 16, 12), concreteMat);
  crown.position.y = 88;
  group.add(crown);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 10, 12), concreteMat);
  spire.position.y = 100;
  group.add(spire);

  // Eternal flame dome silhouette beneath the arch
  const flameRing = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.5, 2.2, 16), bronzeMat);
  flameRing.position.y = 11.1;
  group.add(flameRing);

  return group;
}

/**
 * Instanced Mediterranean palm trees along Front de Mer.
 */
function buildPalmGrove(positions: [number, number, number][]): THREE.Group {
  const group = new THREE.Group();
  const count = positions.length;
  if (count === 0) return group;

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 10.5, 7);
  trunkGeo.translate(0, 5.25, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f533a, roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  trunks.castShadow = true;

  const frondGeo = new THREE.ConeGeometry(0.92, 5.2, 5);
  frondGeo.scale(1, 1, 0.14);
  frondGeo.translate(0, 2.55, 0);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x2c6330, roughness: 0.78, side: THREE.DoubleSide });
  const frondsPerTree = 12;
  const fronds = new THREE.InstancedMesh(frondGeo, frondMat, count * frondsPerTree);

  const dummy = new THREE.Object3D();
  let fi = 0;

  for (let i = 0; i < count; i++) {
    const [x, y, z] = positions[i];
    const hScale = 0.85 + ((i * 37) % 10) * 0.04;
    const tilt = ((i % 5) - 2) * 0.02;

    dummy.position.set(x, y, z);
    dummy.rotation.set(tilt, i * 1.1, tilt * 0.5);
    dummy.scale.set(1, hScale, 1);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const topX = x + Math.sin(tilt * 0.5) * 0.4;
    const topY = y + 10.2 * hScale;
    for (let f = 0; f < frondsPerTree; f++) {
      const tier = f < 6 ? 0 : 1;
      const ang = (f / 6) * Math.PI * 2 + tier * 0.52 + i * 0.45;
      dummy.position.set(topX, topY + (tier === 0 ? 0.25 : -0.05), z);
      dummy.rotation.set(0, ang, 0);
      dummy.rotateX(tier === 0 ? 1.38 : 1.72);
      dummy.scale.set(tier === 0 ? 0.95 : 1.08, tier === 0 ? 0.85 : 1.02, 1);
      dummy.updateMatrix();
      fronds.setMatrixAt(fi++, dummy.matrix);
    }
  }
  trunks.instanceMatrix.needsUpdate = true;
  fronds.instanceMatrix.needsUpdate = true;
  group.add(trunks, fronds);
  return group;
}

export function buildAlgiersFrontDeMer(): BuiltCity {
  const group = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const speedBumps: SpeedBump[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Boulevard layout: straight iconic Front de Mer promenade running North (-Z) toward Maqam Echahid,
  // looping around the bay plaza and returning along the upper avenue.
  // Driving straight on the main seafront: x in [-10, +10], z from +180 to -380!
  const asphaltTex = createAsphaltTexture();
  asphaltTex.repeat.set(1, 28);
  const promenadeTex = createPromenadeTileTexture();
  const facadeWarmTex = createArcadeFacadeTexture('#f2e7d3');
  const facadeCreamTex = createArcadeFacadeTexture('#eae0cc');
  const facadeWhiteTex = createArcadeFacadeTexture('#f4efe6');
  const flagTex = createAlgerianFlagTexture();

  disposables.push(asphaltTex, promenadeTex, facadeWarmTex, facadeCreamTex, facadeWhiteTex, flagTex);

  // Main seafront boulevard asphalt (X: -10..+10, Z: -420..+240)
  const mainRoadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.82,
    metalness: 0.04,
  });
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(20, 660), mainRoadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.02, -90);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  // Upper return boulevard loop (parallel east avenue at X=+76, connected by wide north & south plazas)
  const upperAsphalt = asphaltTex.clone();
  upperAsphalt.needsUpdate = true;
  upperAsphalt.repeat.set(1, 28);
  const upperRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 660),
    new THREE.MeshStandardMaterial({ map: upperAsphalt, roughness: 0.82 }),
  );
  upperRoad.rotation.x = -Math.PI / 2;
  upperRoad.position.set(76, 0.02, -90);
  upperRoad.receiveShadow = true;
  group.add(upperRoad);

  // North & South connecting boulevards closing the drivable loop cleanly
  const crossAsphalt = asphaltTex.clone();
  crossAsphalt.needsUpdate = true;
  crossAsphalt.repeat.set(1, 4.5);
  const crossMat = new THREE.MeshStandardMaterial({ map: crossAsphalt, roughness: 0.82 });
  for (const cz of [-410, 230]) {
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(20, 96), crossMat);
    cross.rotation.x = -Math.PI / 2;
    cross.rotation.z = Math.PI / 2;
    cross.position.set(38, 0.025, cz);
    cross.receiveShadow = true;
    group.add(cross);
  }

  // Wide tiled seafront promenade sidewalk on the bay side (LEFT, X: -22..-10)
  const promMat = new THREE.MeshStandardMaterial({ map: promenadeTex, roughness: 0.86 });
  const seaProm = new THREE.Mesh(new THREE.BoxGeometry(12, 0.24, 680), promMat);
  seaProm.position.set(-16, 0.12, -90);
  seaProm.receiveShadow = true;
  group.add(seaProm);

  // City-side arcade sidewalk (RIGHT, X: +10..+20)
  const cityWalk = new THREE.Mesh(new THREE.BoxGeometry(10, 0.24, 660), promMat);
  cityWalk.position.set(15, 0.12, -90);
  cityWalk.receiveShadow = true;
  group.add(cityWalk);

  // Solid base ground under the city district (so no falling through void!)
  const cityBase = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 900),
    new THREE.MeshStandardMaterial({ color: 0xc2b69f, roughness: 0.95 }),
  );
  cityBase.rotation.x = -Math.PI / 2;
  cityBase.position.set(190, -0.02, -90);
  cityBase.receiveShadow = true;
  group.add(cityBase);

  // Quay wall dropping into the Mediterranean Sea on the left (X = -22)
  const quayMat = new THREE.MeshStandardMaterial({ color: 0x9d907b, roughness: 0.9 });
  const quay = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.2, 760), quayMat);
  quay.position.set(-22.4, -2.4, -90);
  group.add(quay);

  // Sea wall wrought-iron corniche railing + collider so car stays safe on the boulevard
  const railMat = new THREE.MeshStandardMaterial({ color: 0x24282e, metalness: 0.72, roughness: 0.42 });
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 680), railMat);
  railTop.position.set(-21.5, 1.15, -90);
  group.add(railTop);
  const postGeo = new THREE.BoxGeometry(0.16, 1.0, 0.16);
  const postCount = 68;
  const posts = new THREE.InstancedMesh(postGeo, railMat, postCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < postCount; i++) {
    dummy.position.set(-21.5, 0.7, -420 + i * 10);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }
  posts.instanceMatrix.needsUpdate = true;
  group.add(posts);
  // Colliders for sea wall & outer loop bounds
  colliders.push({ minX: -24, maxX: -20.8, minZ: -460, maxZ: 270 });
  colliders.push({ minX: -24, maxX: 96, minZ: -426, maxZ: -421 });
  colliders.push({ minX: -24, maxX: 96, minZ: 241, maxZ: 246 });
  colliders.push({ minX: 86, maxX: 92, minZ: -425, maxZ: 245 });

  // Speed bumps (dos-d'âne) painted yellow/black along Front de Mer
  const bumpMat = new THREE.MeshStandardMaterial({ color: 0xe6b422, roughness: 0.7 });
  for (const bz of [70, -60, -210]) {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.08, 1.2), bumpMat);
    bump.position.set(0, 0.03, bz);
    group.add(bump);
    speedBumps.push({ x: 0, z: bz, radius: 9.8, height: 0.09 });
  }

  // ====== ICONIC FRONT DE MER WHITE ARCADED BUILDINGS (RIGHT SIDE, X: 20..62) ======
  const facadeMats = [
    new THREE.MeshStandardMaterial({ map: facadeWarmTex, roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ map: facadeCreamTex, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ map: facadeWhiteTex, roughness: 0.76 }),
  ];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xbfb29b, roughness: 0.9 });
  const signDefs: [string, string, string, string][] = [
    ['CAFE DU PORT', 'مقهى الميناء', '#0B6B3A', '#FFFFFF'],
    ['BOULANGERIE', 'مخبزة', '#8B4513', '#FFF5E0'],
    ['PHARMACIE', 'صيدلية', '#FFFFFF', '#0B8A4A'],
    ['RESTAURANT', 'مطعم', '#1C3B57', '#F6D365'],
  ];

  let bIdx = 0;
  for (let z = 190; z >= -365; z -= 44) {
    const w = 32;
    const d = 38;
    const h = 21 + ((bIdx * 7) % 9);
    const fMat = facadeMats[bIdx % facadeMats.length];
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
      fMat, fMat, roofMat, roofMat, fMat, fMat,
    ]);
    bldg.position.set(38, h * 0.5, z);
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    group.add(bldg);

    // Parapet trim along roof edge
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.2, d + 0.6), roofMat);
    parapet.position.set(38, h + 0.6, z);
    group.add(parapet);

    // Ground-floor Arabic/French shop sign facing the boulevard
    const [sTitle, sSub, sBg, sFg] = signDefs[bIdx % signDefs.length];
    const signTex = createShopSignTexture(sTitle, sSub, sBg, sFg);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.9),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    sign.position.set(21.85, 5.4, z);
    sign.rotation.y = -Math.PI / 2;
    group.add(sign);

    // Subtle Algerian flag mounted respectfully on every 3rd civic building facade
    if (bIdx % 3 === 0) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.8, 6), railMat);
      pole.position.set(21.5, 11.2, z + 11);
      pole.rotation.z = 0.38;
      group.add(pole);
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 1.7),
        new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 }),
      );
      flag.position.set(20.1, 12.1, z + 11);
      group.add(flag);
    }

    // Building block collider (leaves smooth driving room on both main & upper avenues!)
    colliders.push({ minX: 21.6, maxX: 54.4, minZ: z - d * 0.5, maxZ: z + d * 0.5 });
    bIdx++;
  }

  // ====== ALGIERS HILLSIDE + CASBAH WHITE CUBIC HOUSES + MAQAM ECHAHID ======
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x5c7247, roughness: 0.96 });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(280, 28, 16), hillMat);
  hill.scale.set(1.3, 0.28, 1.85);
  hill.position.set(150, -8, -560);
  group.add(hill);

  // Instanced white Casbah/Algiers hillside houses tumbling down the slope!
  const houseGeo = new THREE.BoxGeometry(10, 9, 10);
  const houseMat = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.85 });
  const houseCount = 130;
  const houses = new THREE.InstancedMesh(houseGeo, houseMat, houseCount);
  for (let i = 0; i < houseCount; i++) {
    const row = Math.floor(i / 13);
    const col = i % 13;
    const hx = 10 + col * 19 + ((i * 13) % 7) - 3;
    const hz = -435 - row * 22 + ((i * 19) % 10) - 5;
    const hy = 4 + row * 4.6 + Math.sin(col * 0.45) * 3.5;
    dummy.position.set(hx, hy, hz);
    dummy.rotation.set(0, ((i * 23) % 10) * 0.08, 0);
    dummy.scale.set(0.8 + (i % 4) * 0.25, 0.8 + ((i * 3) % 4) * 0.28, 0.8 + (i % 3) * 0.3);
    dummy.updateMatrix();
    houses.setMatrixAt(i, dummy.matrix);
  }
  houses.instanceMatrix.needsUpdate = true;
  group.add(houses);

  // Hero Landmark: Maqam Echahid crowning the hilltop directly ahead from spawn!
  const maqam = buildMaqamEchahid();
  maqam.position.set(32, 46, -545);
  maqam.rotation.y = 0.25;
  group.add(maqam);

  // ====== MEDITERRANEAN SEA SHADER (LEFT, X < -22) ======
  const seaGeo = new THREE.PlaneGeometry(1600, 1800, 48, 48);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.62, 0.17, -0.76).normalize() },
      uDeepColor: { value: new THREE.Color('#0f3854') },
      uShallowColor: { value: new THREE.Color('#1f6e82') },
      uFogColor: { value: new THREE.Color('#e6b684') },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vPos;
      varying vec3 vNormalW;
      void main() {
        vec3 p = position;
        p.y += sin(p.x * 0.035 + uTime * 1.1) * 0.35 + cos(p.z * 0.05 - uTime * 0.85) * 0.28;
        vPos = (modelMatrix * vec4(p, 1.0)).xyz;
        float dx = cos(p.x * 0.035 + uTime * 1.1) * 0.012;
        float dz = -sin(p.z * 0.05 - uTime * 0.85) * 0.014;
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
        vec3 water = mix(uDeepColor, uShallowColor, 0.28 + fresnel * 0.42);
        water = mix(water, vec3(1.0, 0.74, 0.44), fresnel * 0.52);
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 86.0);
        water += vec3(1.0, 0.86, 0.62) * spec * 1.5;
        // Soft coastal foam near quay wall (x ≈ -23)
        float foam = smoothstep(-32.0, -23.0, vPos.x);
        water = mix(water, vec3(0.95, 0.91, 0.84), foam * 0.38);
        float dist = length(cameraPosition - vPos);
        float fogF = 1.0 - exp(-pow(dist * 0.0011, 2.0));
        water = mix(water, uFogColor, clamp(fogF, 0.0, 1.0));
        gl_FragColor = vec4(water, 1.0);
      }
    `,
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.set(-822, -3.2, -90);
  group.add(sea);

  // Port of Algiers breakwater & cranes silhouette on the far left horizon
  const portMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.9 });
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xc8643a, roughness: 0.7, metalness: 0.3 });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(110, 4.5, 22), portMat);
  pier.position.set(-90, -1.6, -240);
  group.add(pier);
  for (let i = 0; i < 4; i++) {
    const cx = -132 + i * 26;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 34, 3.2), craneMat);
    tower.position.set(cx, 17, -240);
    group.add(tower);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, 2.2), craneMat);
    boom.position.set(cx - 10, 31, -240);
    boom.rotation.z = 0.24;
    group.add(boom);
  }

  // Tall instanced palm trees lining the seafront & city sidewalk
  const palmPositions: [number, number, number][] = [];
  for (let z = 200; z >= -390; z -= 26) {
    palmPositions.push([-14.8, 0.2, z]);
    palmPositions.push([11.8, 0.2, z - 12]);
  }
  group.add(buildPalmGrove(palmPositions));

  // Warm street lamps along the seafront promenade (instanced poles + glowing globes)
  const lampPoleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.6, 8);
  lampPoleGeo.translate(0, 3.8, 0);
  const lampGlobeGeo = new THREE.SphereGeometry(0.36, 10, 8);
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xffeec2,
    emissive: 0xffc966,
    emissiveIntensity: 0.85,
  });
  const lampCount = 26;
  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, railMat, lampCount);
  const lampGlobes = new THREE.InstancedMesh(lampGlobeGeo, lampGlobeMat, lampCount);
  for (let i = 0; i < lampCount; i++) {
    const lz = 210 - i * 24;
    dummy.position.set(-19.5, 0.22, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(-19.5, 7.9, lz);
    dummy.updateMatrix();
    lampGlobes.setMatrixAt(i, dummy.matrix);
  }
  lampPoles.instanceMatrix.needsUpdate = true;
  lampGlobes.instanceMatrix.needsUpdate = true;
  group.add(lampPoles, lampGlobes);

  // Golden hour sky dome
  const skyGeo = new THREE.SphereGeometry(1500, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.62, 0.17, -0.76).normalize() },
      uTopColor: { value: new THREE.Color('#275b89') },
      uMidColor: { value: new THREE.Color('#df965c') },
      uHorizonColor: { value: new THREE.Color('#ffd6a1') },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.9, h));
        float sunAmt = max(dot(vDir, uSunDir), 0.0);
        col += vec3(1.0, 0.72, 0.36) * pow(sunAmt, 12.0) * 0.6;
        col += vec3(1.0, 0.94, 0.8) * smoothstep(0.996, 0.9992, sunAmt) * 1.3;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  const worldQuery: WorldQuery = {
    getGroundHeight(_x: number, _z: number): number {
      return 0;
    },
    getSurface(x: number, z: number): RoadSurface {
      const onMain = x >= -10 && x <= 10 && z >= -420 && z <= 240;
      const onUpper = x >= 67 && x <= 85 && z >= -420 && z <= 240;
      const onNorth = z >= -420 && z <= -400 && x >= -10 && x <= 85;
      const onSouth = z >= 220 && z <= 240 && x >= -10 && x <= 85;
      if (onMain || onUpper || onNorth || onSouth) return 'asphalt';
      return 'pavement';
    },
    colliders,
    speedBumps,
  };

  const landmarks: CityLandmarkPin[] = [
    {
      id: 'maqam',
      name: { ar: 'مقام الشهيد', fr: 'Maqam Echahid', en: 'Maqam Echahid' },
      x: 32,
      z: -545,
      color: '#F2C230',
    },
    {
      id: 'port',
      name: { ar: 'ميناء الجزائر', fr: "Port d'Alger", en: 'Port of Algiers' },
      x: -90,
      z: -240,
      color: '#5B9BD5',
    },
  ];

  const roadLoop: [number, number][] = [
    [0, 230],
    [0, -410],
    [76, -410],
    [76, 230],
    [0, 230],
  ];

  return {
    group,
    spawn: { x: -3.5, y: 0, z: 120, heading: 0 }, // Faces north straight toward Maqam Echahid!
    worldQuery,
    landmarks,
    roadLoop,
    update(timeSec: number): void {
      seaMat.uniforms.uTime.value = timeSec;
    },
    dispose(): void {
      disposables.forEach((d) => d.dispose());
    },
  };
}
