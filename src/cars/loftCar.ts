import * as THREE from 'three';
import type { CarRig, CarLightState } from './carRig';
import { createAlgerianPlateTexture, createCarWheel } from './shared';
import type { CarSpec } from './specs';

export type StationDef = [number, number, number, number, number, number]; // z, yBot, yTop, hw, tumble, shRatio

export interface GenericCarOptions {
  spec: CarSpec;
  stations: StationDef[];
  initialColor: string;
  superX: number;
  superY: number;
  blackBumpers?: boolean;
  doorRubStrips?: boolean;
  spokeCount: number;
  badgeText: string;
  plateText: string;
  wsPos: [number, number, number];
  wsSize: [number, number];
  wsPitch: number;
  rearGlassPos: [number, number, number];
  rearGlassSize: [number, number];
  rearGlassPitch: number;
  sideWindows: { pos: [number, number, number]; size: [number, number]; slope: number }[];
  bPillarZ?: number;
  headlightY: number;
  headlightZ: number;
  headlightSize: [number, number];
  headlightWrap?: number;
  tailLightY: number;
  tailLightZ: number;
  tailLightSize: [number, number];
  cockpitAnchor: [number, number, number];
  dashColor: number;
  wheelPositions: [number, number]; // frontZ, rearZ
  bootSpoiler?: boolean;
}

export function buildLoftedBody(stations: StationDef[], superX: number, superY: number): THREE.BufferGeometry {
  const ringSegs = 32;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const [z, yBot, yTop, hw, tumble, shRatio] = stations[s];
    const cy = (yBot + yTop) * 0.5;
    const hh = Math.max(0.05, (yTop - yBot) * 0.5);
    const vCoord = s / (stations.length - 1);

    for (let i = 0; i <= ringSegs; i++) {
      const a = (i / ringSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const rx = Math.sign(cosA) * Math.pow(Math.abs(cosA), superX);
      const ry = Math.sign(sinA) * Math.pow(Math.abs(sinA), superY);
      const y = cy + ry * hh;
      const normY = (y - yBot) / Math.max(0.01, yTop - yBot);
      const widthScale = normY > shRatio
        ? 1.0 - (1.0 - tumble) * Math.pow((normY - shRatio) / (1 - shRatio), 1.2)
        : 0.96 + 0.04 * Math.sin((normY / shRatio) * Math.PI * 0.5);
      positions.push(rx * hw * widthScale, y, z);
      uvs.push(i / ringSegs, vCoord);
    }
  }

  const stride = ringSegs + 1;
  for (let s = 0; s < stations.length - 1; s++) {
    for (let i = 0; i < ringSegs; i++) {
      const a = s * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const first = stations[0];
  const last = stations[stations.length - 1];
  const fIdx = positions.length / 3;
  positions.push(0, (first[1] + first[2]) * 0.5, first[0]);
  uvs.push(0.5, 0);
  for (let i = 0; i < ringSegs; i++) indices.push(fIdx, i + 1, i);

  const rOff = (stations.length - 1) * stride;
  const rIdx = positions.length / 3;
  positions.push(0, (last[1] + last[2]) * 0.5, last[0]);
  uvs.push(0.5, 1);
  for (let i = 0; i < ringSegs; i++) indices.push(rIdx, rOff + i, rOff + i + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildGenericCar(opts: GenericCarOptions): CarRig {
  const { spec } = opts;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(opts.initialColor),
    metalness: 0.22,
    roughness: 0.28,
    clearcoat: 0.88,
    clearcoatRoughness: 0.15,
  });
  const trimBlack = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.78, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe5e9ee, metalness: 0.88, roughness: 0.2 });
  const wsMat = new THREE.MeshPhysicalMaterial({
    color: 0x162430,
    metalness: 0.45,
    roughness: 0.08,
    clearcoat: 1.0,
    side: THREE.FrontSide,
  });

  // Main lofted body shell
  const shell = new THREE.Mesh(buildLoftedBody(opts.stations, opts.superX, opts.superY), paintMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  bodyGroup.add(shell);

  // Underbody pan
  const underPan = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.82, 0.08, spec.length * 0.86),
    trimBlack,
  );
  underPan.position.set(0, spec.groundClearance + 0.04, 0);
  bodyGroup.add(underPan);

  const [fZ, rZ] = opts.wheelPositions;
  const wellGeo = new THREE.CylinderGeometry(spec.wheelRadius + 0.04, spec.wheelRadius + 0.04, 0.16, 16);
  for (const [ax, az] of [
    [-spec.frontTrack * 0.5, fZ],
    [spec.frontTrack * 0.5, fZ],
    [-spec.rearTrack * 0.5, rZ],
    [spec.rearTrack * 0.5, rZ],
  ]) {
    const well = new THREE.Mesh(wellGeo, trimBlack);
    well.rotation.z = Math.PI / 2;
    well.position.set(ax * 0.78, spec.wheelRadius + 0.02, az);
    bodyGroup.add(well);
  }

  // Optional iconic black plastic bumpers (Suzuki Maruti 800!)
  if (opts.blackBumpers) {
    const fb = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.98, 0.18, 0.22), trimBlack);
    fb.position.set(0, spec.groundClearance + 0.15, -spec.length * 0.5 + 0.05);
    bodyGroup.add(fb);
    const rb = fb.clone();
    rb.position.set(0, spec.groundClearance + 0.15, spec.length * 0.5 - 0.05);
    bodyGroup.add(rb);
  }

  // Windscreen (FrontSide so cockpit stays 100% unobstructed!)
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(opts.wsSize[0], opts.wsSize[1]), wsMat);
  ws.position.set(opts.wsPos[0], opts.wsPos[1], opts.wsPos[2]);
  ws.rotation.x = opts.wsPitch;
  ws.rotation.y = Math.PI;
  bodyGroup.add(ws);

  for (const side of [-1, 1]) {
    const ap = new THREE.Mesh(new THREE.BoxGeometry(0.055, opts.wsSize[1] + 0.04, 0.055), trimBlack);
    ap.position.set(side * (opts.wsSize[0] * 0.5 + 0.02), opts.wsPos[1], opts.wsPos[2] + 0.015);
    ap.rotation.x = opts.wsPitch;
    ap.rotation.z = side * 0.08;
    bodyGroup.add(ap);
  }

  // Rear window
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(opts.rearGlassSize[0], opts.rearGlassSize[1]), wsMat);
  rg.position.set(opts.rearGlassPos[0], opts.rearGlassPos[1], opts.rearGlassPos[2]);
  rg.rotation.x = opts.rearGlassPitch;
  bodyGroup.add(rg);

  // Side windows + mirrors + handles + optional rubbing strips
  for (const side of [-1, 1]) {
    for (const sw of opts.sideWindows) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sw.size[0], sw.size[1]), wsMat);
      m.position.set(side * sw.pos[0], sw.pos[1], sw.pos[2]);
      m.rotation.order = 'YXZ';
      m.rotation.y = side * Math.PI * 0.5;
      m.rotation.x = -sw.slope;
      bodyGroup.add(m);
    }
    if (opts.bPillarZ !== undefined) {
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.38, 0.09), trimBlack);
      bp.position.set(side * (spec.width * 0.465), opts.sideWindows[0].pos[1], opts.bPillarZ);
      bp.rotation.z = side * 0.14;
      bodyGroup.add(bp);
    }
    for (const hz of [0.02, 0.78]) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.12), opts.blackBumpers ? trimBlack : paintMat);
      h.position.set(side * (spec.width * 0.502), spec.height * 0.58, hz);
      bodyGroup.add(h);
    }
    if (opts.doorRubStrips) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, spec.wheelbase * 0.78), trimBlack);
      strip.position.set(side * (spec.width * 0.502), spec.groundClearance + 0.32, 0.04);
      bodyGroup.add(strip);
    }
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.09), opts.blackBumpers ? trimBlack : paintMat);
    mirror.position.set(side * (spec.width * 0.52), opts.wsPos[1] - 0.18, opts.wsPos[2] - 0.1);
    bodyGroup.add(mirror);
  }

  // Headlights + grille + plate
  const hlMats: THREE.MeshStandardMaterial[] = [];
  for (const side of [-1, 1]) {
    const hMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      emissive: 0xffe8a3,
      emissiveIntensity: 0.32,
      roughness: 0.16,
      metalness: 0.4,
    });
    hlMats.push(hMat);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(opts.headlightSize[0], opts.headlightSize[1], 0.08), hMat);
    hl.position.set(side * (spec.width * 0.34), opts.headlightY, opts.headlightZ);
    hl.rotation.y = side * -(opts.headlightWrap ?? 0.12);
    bodyGroup.add(hl);
  }

  const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.46, 0.09, 0.05), trimBlack);
  grille.position.set(0, opts.headlightY - 0.01, opts.headlightZ - 0.04);
  bodyGroup.add(grille);
  const gBar = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.42, 0.018, 0.055), chromeMat);
  gBar.position.set(0, opts.headlightY + 0.01, opts.headlightZ - 0.045);
  bodyGroup.add(gBar);

  // Lower intake
  const lIntake = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.56, 0.11, 0.05), trimBlack);
  lIntake.position.set(0, spec.groundClearance + 0.13, -spec.length * 0.5 + 0.02);
  bodyGroup.add(lIntake);

  // Tail lights (red + amber + reverse)
  const brakeMats: THREE.MeshStandardMaterial[] = [];
  const revMats: THREE.MeshStandardMaterial[] = [];
  for (const side of [-1, 1]) {
    const rMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, emissive: 0x550008, emissiveIntensity: 0.4, roughness: 0.2 });
    brakeMats.push(rMat);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(opts.tailLightSize[0], opts.tailLightSize[1], 0.06), rMat);
    tl.position.set(side * (spec.width * 0.36), opts.tailLightY, opts.tailLightZ);
    bodyGroup.add(tl);

    const rvMat = new THREE.MeshStandardMaterial({ color: 0xeef2f7, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.2 });
    revMats.push(rvMat);
    const rv = new THREE.Mesh(new THREE.BoxGeometry(opts.tailLightSize[0] * 0.42, 0.05, 0.065), rvMat);
    rv.position.set(side * (spec.width * 0.36), opts.tailLightY - opts.tailLightSize[1] * 0.32, opts.tailLightZ + 0.005);
    bodyGroup.add(rv);
  }

  // Algerian plates front & rear
  const plateMat = new THREE.MeshBasicMaterial({ map: createAlgerianPlateTexture(opts.plateText) });
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.10), plateMat);
  fp.position.set(0, spec.groundClearance + 0.23, -spec.length * 0.5 - 0.01);
  fp.rotation.y = Math.PI;
  bodyGroup.add(fp);
  const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.10), plateMat);
  rp.position.set(0, spec.groundClearance + 0.26, spec.length * 0.5 + 0.01);
  bodyGroup.add(rp);

  // Exhaust tip
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.18, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(spec.width * 0.28, spec.groundClearance + 0.05, spec.length * 0.5 - 0.03);
  bodyGroup.add(exhaust);

  // Basic crisp cockpit interior (dash, steering wheel, seats, rear-view mirror)
  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.84, 0.25, 0.38),
    new THREE.MeshStandardMaterial({ color: opts.dashColor, roughness: 0.86 }),
  );
  dash.position.set(0, spec.height * 0.58, opts.wsPos[2] - 0.04);
  bodyGroup.add(dash);

  const swPivot = new THREE.Group();
  swPivot.position.set(-spec.width * 0.22, spec.height * 0.59, opts.wsPos[2] + 0.24);
  swPivot.rotation.x = 0.34;
  bodyGroup.add(swPivot);
  swPivot.add(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 8, 22), trimBlack));
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.02), trimBlack);
  swPivot.add(spoke);

  // Wheels flush with fenders
  const wheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Group[] = [];
  for (const [wx, wz] of [
    [-(spec.frontTrack * 0.5 + 0.04), fZ],
    [spec.frontTrack * 0.5 + 0.04, fZ],
    [-(spec.rearTrack * 0.5 + 0.04), rZ],
    [spec.rearTrack * 0.5 + 0.04, rZ],
  ]) {
    const p = new THREE.Group();
    p.position.set(wx, spec.wheelRadius, wz);
    const w = createCarWheel(spec.wheelRadius, spec.wheelWidth, opts.spokeCount);
    if (wx < 0) w.rotation.y = Math.PI;
    p.add(w);
    root.add(p);
    wheelPivots.push(p);
    wheelMeshes.push(w);
  }

  return {
    root,
    bodyGroup,
    cockpitAnchor: new THREE.Vector3(opts.cockpitAnchor[0], opts.cockpitAnchor[1], opts.cockpitAnchor[2]),
    setColor(hex: string): void {
      paintMat.color.set(hex);
    },
    updateVisuals(
      steerAngle: number,
      wheelSpin: number,
      _speedKmh: number,
      _rpmNorm: number,
      _gear: number,
      bodyRoll: number,
      bodyPitch: number,
      suspY: number,
      lights: CarLightState,
    ): void {
      bodyGroup.position.y = suspY;
      bodyGroup.rotation.z = bodyRoll;
      bodyGroup.rotation.x = bodyPitch;
      wheelPivots[0].rotation.y = steerAngle;
      wheelPivots[1].rotation.y = steerAngle;
      wheelMeshes[0].rotation.x = wheelSpin;
      wheelMeshes[1].rotation.x = wheelSpin;
      wheelMeshes[2].rotation.x = -wheelSpin;
      wheelMeshes[3].rotation.x = -wheelSpin;
      swPivot.rotation.z = steerAngle * 4.0;
      hlMats.forEach((m) => { m.emissiveIntensity = lights.headlights ? 1.8 : 0.3; });
      brakeMats.forEach((m) => { m.emissiveIntensity = lights.braking ? 1.8 : lights.headlights ? 0.65 : 0.2; });
      revMats.forEach((m) => { m.emissiveIntensity = lights.reversing ? 1.6 : 0; });
    },
  };
}
