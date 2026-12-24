import * as THREE from 'three';
import type { CarRig, CarLightState } from './carRig';
import { createAlgerianPlateTexture, createCarWheel } from './shared';
import { CAR_SPECS } from './specs';

/**
 * Generates Chery QQ3 2012 style sculpted lofted body shell along Z:
 * Forward = -Z, Rear = +Z, Height = Y, Width = X.
 * Matches exact dimensions: 3550 x 1495 x 1485 mm, wheelbase 2340 mm.
 */
function createQQBodyShell(): THREE.BufferGeometry {
  // Stations: [z, bottomY, topY, halfWidthMid, roofTumblehome, shoulderYRatio]
  const stations: [number, number, number, number, number, number][] = [
    [-1.775, 0.22, 0.56, 0.54, 0.88, 0.52], // front bumper nose
    [-1.68, 0.17, 0.72, 0.67, 0.90, 0.54],  // front bumper face / grille
    [-1.46, 0.155, 0.81, 0.735, 0.88, 0.56],// headlights / front fender
    [-1.16, 0.152, 0.87, 0.748, 0.88, 0.58],// front axle (bonnet mid)
    [-0.90, 0.152, 0.92, 0.748, 0.87, 0.58],// windscreen base
    [-0.60, 0.152, 1.20, 0.748, 0.82, 0.55],// mid windscreen slope
    [-0.28, 0.152, 1.46, 0.748, 0.77, 0.52],// top of windscreen
    [0.14, 0.152, 1.485, 0.748, 0.77, 0.52],// peak roof
    [0.72, 0.152, 1.48, 0.748, 0.77, 0.52], // rear passenger roof
    [1.18, 0.155, 1.45, 0.742, 0.78, 0.52], // roof trailing edge
    [1.46, 0.16, 1.38, 0.728, 0.79, 0.54],  // near-vertical upper hatch
    [1.64, 0.17, 0.96, 0.715, 0.86, 0.56],  // rear hatch glass base
    [1.73, 0.19, 0.74, 0.68, 0.90, 0.54],   // rear bumper face
    [1.775, 0.24, 0.54, 0.58, 0.88, 0.52],  // rear bumper lower edge
  ];

  const ringSegs = 32;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const [z, yBot, yTop, hw, tumble, shRatio] = stations[s];
    const cy = (yBot + yTop) * 0.5;
    const hh = Math.max(0.06, (yTop - yBot) * 0.5);
    const vCoord = s / (stations.length - 1);

    for (let i = 0; i <= ringSegs; i++) {
      const a = (i / ringSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      // Crisp automotive rounded-box cross-section (flat roof, solid shoulders, subtle rounded corners)
      const rx = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.34);
      const ry = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.38);
      const y = cy + ry * hh;
      const normY = (y - yBot) / Math.max(0.01, yTop - yBot);
      const widthScale = normY > shRatio
        ? 1.0 - (1.0 - tumble) * Math.pow((normY - shRatio) / (1 - shRatio), 1.25)
        : 0.95 + 0.05 * Math.sin((normY / shRatio) * Math.PI * 0.5);
      const x = rx * hw * widthScale;

      positions.push(x, y, z);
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
      // Outward-facing CCW winding
      indices.push(a, b, c, b, d, c);
    }
  }

  // Cap front (-Z) & rear (+Z) ends with outward-facing CCW winding
  const frontCenterIdx = positions.length / 3;
  positions.push(0, 0.40, -1.775);
  uvs.push(0.5, 0);
  for (let i = 0; i < ringSegs; i++) {
    indices.push(frontCenterIdx, i + 1, i);
  }
  const rearOffset = (stations.length - 1) * stride;
  const rearCenterIdx = positions.length / 3;
  positions.push(0, 0.41, 1.775);
  uvs.push(0.5, 1);
  for (let i = 0; i < ringSegs; i++) {
    indices.push(rearCenterIdx, rearOffset + i, rearOffset + i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates lower greenhouse band (windows dark tinted glass with seals).
 */
function createHoneycombTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#111316';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#252930';
  ctx.lineWidth = 2;
  for (let y = 0; y < 64; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  for (let x = 0; x < 128; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createQQBadgeTexture(text = 'QQ'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = '#E8EDF2';
  ctx.font = 'bold 46px "Liberation Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheryLogoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 76;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 76);
  ctx.strokeStyle = '#ECEFF4';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(64, 38, 52, 27, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(28, 56);
  ctx.lineTo(64, 14);
  ctx.lineTo(100, 56);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildQQ2012(initialColor = '#C8102E'): CarRig {
  const spec = CAR_SPECS.qq2012;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialColor),
    metalness: 0.22,
    roughness: 0.26,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });

  const trimBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c20,
    roughness: 0.72,
    metalness: 0.12,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe5e9ee,
    metalness: 0.9,
    roughness: 0.18,
  });

  const dashLightGrey = new THREE.MeshStandardMaterial({
    color: 0x9aa0a6,
    roughness: 0.82,
    metalness: 0.05,
  });

  const dashDarkGrey = new THREE.MeshStandardMaterial({
    color: 0x3b4046,
    roughness: 0.86,
    metalness: 0.05,
  });

  const seatFabric = new THREE.MeshStandardMaterial({
    color: 0x7b8086,
    roughness: 0.95,
    metalness: 0.0,
  });

  // Main tall-egg body shell
  const shell = new THREE.Mesh(createQQBodyShell(), paintMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  bodyGroup.add(shell);

  // Dark underbody shadow pan
  const underPan = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 3.05), trimBlackMat);
  underPan.position.set(0, 0.19, 0);
  bodyGroup.add(underPan);

  // Recessed dark wheel-well backing discs tucked INSIDE the wheel arches (never covering the wheel face!)
  const fZ = -1.16;
  const rZ = 1.18;
  const wellGeo = new THREE.CylinderGeometry(spec.wheelRadius + 0.045, spec.wheelRadius + 0.045, 0.16, 18);
  for (const [ax, az] of [
    [-spec.frontTrack * 0.5, fZ],
    [spec.frontTrack * 0.5, fZ],
    [-spec.rearTrack * 0.5, rZ],
    [spec.rearTrack * 0.5, rZ],
  ]) {
    const well = new THREE.Mesh(wellGeo, trimBlackMat);
    well.rotation.z = Math.PI / 2;
    well.position.set(ax * 0.78, spec.wheelRadius + 0.02, az);
    bodyGroup.add(well);
  }

  // Glossy dark windshield from outside (FrontSide); completely clear from inside cockpit!
  const wsPitch = 0.84;
  const wsGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162430,
    metalness: 0.45,
    roughness: 0.08,
    clearcoat: 1.0,
    side: THREE.FrontSide,
  });
  const windscreen = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.70), wsGlassMat);
  windscreen.position.set(0, 1.195, -0.608);
  windscreen.rotation.x = wsPitch;
  // Plane normal points +Z; rotate Y PI so front face faces forward/outward (-Z/+Y)
  windscreen.rotation.y = Math.PI;
  bodyGroup.add(windscreen);
  // Sleek A-pillars flush along left/right edges of windscreen
  for (const side of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.74, 0.055), trimBlackMat);
    aPillar.position.set(side * 0.58, 1.195, -0.59);
    aPillar.rotation.x = wsPitch;
    aPillar.rotation.z = side * 0.08;
    bodyGroup.add(aPillar);
  }
  const wsTopSeal = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.035, 0.045), trimBlackMat);
  wsTopSeal.position.set(0, 1.44, -0.33);
  bodyGroup.add(wsTopSeal);

  const extGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162430,
    metalness: 0.42,
    roughness: 0.08,
    clearcoat: 1.0,
    side: THREE.FrontSide,
  });
  // Rear near-vertical hatch window sloping FORWARD (+Y tilts toward -Z => rotation.x = -0.38)
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.36), extGlassMat);
  rearGlass.position.set(0, 1.15, 1.592);
  rearGlass.rotation.x = -0.38;
  bodyGroup.add(rearGlass);

  // Side windows (front door + smaller rear door with upswept lower edge) flush on door greenhouse
  const sideGlassGeoF = new THREE.PlaneGeometry(0.76, 0.39);
  const sideGlassGeoR = new THREE.PlaneGeometry(0.66, 0.36);
  for (const side of [-1, 1]) {
    // Front door window (normal faces outward ±X)
    const wgF = new THREE.Mesh(sideGlassGeoF, extGlassMat);
    wgF.position.set(side * 0.702, 1.15, -0.10);
    wgF.rotation.order = 'YXZ';
    wgF.rotation.y = side * Math.PI * 0.5;
    wgF.rotation.x = -0.18;
    bodyGroup.add(wgF);

    // Rear door window (slightly higher lower edge)
    const wgR = new THREE.Mesh(sideGlassGeoR, extGlassMat);
    wgR.position.set(side * 0.698, 1.17, 0.72);
    wgR.rotation.order = 'YXZ';
    wgR.rotation.y = side * Math.PI * 0.5;
    wgR.rotation.x = -0.18;
    bodyGroup.add(wgR);

    // Black B-pillar divider flush on side
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.095), trimBlackMat);
    bPillar.position.set(side * 0.705, 1.16, 0.31);
    bPillar.rotation.z = side * 0.18;
    bodyGroup.add(bPillar);

    // Subtle door shut lines (vertical dark seam hairlines)
    for (const lz of [-0.62, 0.31, 1.05]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.52, 0.012), trimBlackMat);
      seam.position.set(side * 0.742, 0.64, lz);
      bodyGroup.add(seam);
    }

    // Body-colour pull door handles (front & rear)
    for (const hz of [0.14, 0.88]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.12), paintMat);
      handle.position.set(side * 0.752, 0.84, hz);
      bodyGroup.add(handle);
    }

    // Small amber side indicator repeater on front fender
    const rep = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.025, 0.055),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x552200, roughness: 0.3 }),
    );
    rep.position.set(side * 0.742, 0.66, -0.92);
    bodyGroup.add(rep);

    // Body-colour side mirror on black base at A-pillar corner
    const mBase = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.1), trimBlackMat);
    mBase.position.set(side * 0.69, 0.96, -0.60);
    bodyGroup.add(mBase);
    const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.09), paintMat);
    mCap.position.set(side * 0.77, 0.97, -0.58);
    bodyGroup.add(mCap);
    const mGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.075),
      new THREE.MeshStandardMaterial({ color: 0x7da2bd, metalness: 0.9, roughness: 0.1 }),
    );
    mGlass.position.set(side * 0.77, 0.97, -0.532);
    bodyGroup.add(mGlass);

    // Black sill shadow under doors
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 1.72), trimBlackMat);
    sill.position.set(side * 0.675, 0.21, 0.01);
    bodyGroup.add(sill);
  }

  // Fuel flap circle on right rear fender
  const flap = new THREE.Mesh(
    new THREE.RingGeometry(0.068, 0.075, 20),
    trimBlackMat,
  );
  flap.rotation.y = Math.PI / 2;
  flap.position.set(0.743, 0.77, 1.18);
  bodyGroup.add(flap);

  // ====== ICONIC QQ3 "FRIENDLY EYES" HEADLIGHTS ======
  const hlLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.62,
  });
  const hlBowlMat = new THREE.MeshStandardMaterial({
    color: 0xeef3f8,
    metalness: 0.92,
    roughness: 0.15,
    emissive: 0xfff1c9,
    emissiveIntensity: 0.42,
  });
  const hlBulbs: THREE.MeshStandardMaterial[] = [];

  for (const side of [-1, 1]) {
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.46, 0.67, -1.615);
    hlGroup.rotation.y = side * -0.32;
    hlGroup.rotation.x = 0.22;

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.12, 20), hlBowlMat);
    bowl.rotation.x = Math.PI / 2;
    bowl.scale.set(1.18, 0.94, 0.85);
    hlGroup.add(bowl);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe8a3,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    hlBulbs.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), bulbMat);
    bulb.position.z = -0.04;
    hlGroup.add(bulb);

    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 12), hlLensMat);
    lens.scale.set(1.14, 0.92, 0.52);
    lens.position.z = -0.04;
    hlGroup.add(lens);

    bodyGroup.add(hlGroup);
  }

  // Thin smiling upper grille slit + chrome bar + Chery badge
  const upperGrille = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.056, 0.06), trimBlackMat);
  upperGrille.position.set(0, 0.59, -1.738);
  bodyGroup.add(upperGrille);
  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.015, 0.065), chromeMat);
  grilleBar.position.set(0, 0.595, -1.746);
  bodyGroup.add(grilleBar);

  const cheryTex = createCheryLogoTexture();
  const badgeMat = new THREE.MeshBasicMaterial({ map: cheryTex, transparent: true });
  const frontBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.065), badgeMat);
  frontBadge.position.set(0, 0.67, -1.718);
  frontBadge.rotation.x = 0.48;
  frontBadge.rotation.y = Math.PI;
  bodyGroup.add(frontBadge);

  // Wide black honeycomb lower bumper intake + round corner fog lamps
  const honeycombMat = new THREE.MeshStandardMaterial({
    map: createHoneycombTexture(),
    roughness: 0.85,
  });
  const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.07), honeycombMat);
  lowerIntake.position.set(0, 0.32, -1.762);
  bodyGroup.add(lowerIntake);

  for (const side of [-1, 1]) {
    const fogHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 0.06, 16), trimBlackMat);
    fogHousing.rotation.x = Math.PI / 2;
    fogHousing.position.set(side * 0.50, 0.32, -1.71);
    fogHousing.rotation.z = side * 0.24;
    bodyGroup.add(fogHousing);
    const fogLens = new THREE.Mesh(new THREE.CircleGeometry(0.04, 14), hlBowlMat);
    fogLens.position.set(side * 0.508, 0.32, -1.742);
    fogLens.rotation.y = Math.PI + side * 0.22;
    bodyGroup.add(fogLens);
  }

  // Front & rear Algerian licence plates
  const plateMat = new THREE.MeshBasicMaterial({ map: createAlgerianPlateTexture('12345 112 16') });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.10), plateMat);
  frontPlate.position.set(0, 0.45, -1.786);
  frontPlate.rotation.y = Math.PI;
  bodyGroup.add(frontPlate);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.10), plateMat);
  rearPlate.position.set(0, 0.42, 1.786);
  bodyGroup.add(rearPlate);

  // ====== REAR VERTICAL OVAL TAIL-LIGHTS ======
  const brakeMats: THREE.MeshStandardMaterial[] = [];
  const amberMats: THREE.MeshStandardMaterial[] = [];
  const revMats: THREE.MeshStandardMaterial[] = [];

  for (const side of [-1, 1]) {
    const tlGroup = new THREE.Group();
    tlGroup.position.set(side * 0.58, 0.96, 1.56);
    tlGroup.rotation.y = side * 0.34;
    tlGroup.rotation.x = -0.26;

    const tlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.07, 16), trimBlackMat);
    tlHousing.rotation.x = Math.PI / 2;
    tlHousing.scale.set(0.88, 1.0, 2.05);
    tlGroup.add(tlHousing);

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xcc1122,
      emissive: 0x550008,
      emissiveIntensity: 0.45,
      roughness: 0.22,
    });
    brakeMats.push(redMat);
    const redSeg = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), redMat);
    redSeg.scale.set(0.9, 1.25, 0.45);
    redSeg.position.set(0, 0.07, 0.032);
    tlGroup.add(redSeg);

    const ambMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x804000,
      emissiveIntensity: 0.08,
      roughness: 0.25,
    });
    amberMats.push(ambMat);
    const ambSeg = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), ambMat);
    ambSeg.scale.set(0.92, 0.72, 0.45);
    ambSeg.position.set(0, -0.04, 0.032);
    tlGroup.add(ambSeg);

    const rMat = new THREE.MeshStandardMaterial({
      color: 0xeef2f7,
      emissive: 0xffffff,
      emissiveIntensity: 0.0,
      roughness: 0.2,
    });
    revMats.push(rMat);
    const revSeg = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), rMat);
    revSeg.scale.set(0.9, 0.55, 0.42);
    revSeg.position.set(0, -0.105, 0.03);
    tlGroup.add(revSeg);

    bodyGroup.add(tlGroup);

    // Round red rear bumper reflector
    const refl = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 12),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.3 }),
    );
    refl.position.set(side * 0.52, 0.33, 1.745);
    bodyGroup.add(refl);
  }

  // Rear black lower bumper insert & small right-side exhaust pipe
  const rearInsert = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.10, 0.06), trimBlackMat);
  rearInsert.position.set(0, 0.27, 1.75);
  bodyGroup.add(rearInsert);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.18, 12), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.42, 0.21, 1.74);
  bodyGroup.add(exhaust);

  // Rear Chery badge + 'QQ' badge + high brake light + rear wiper + roof antenna
  const rearBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.065), badgeMat);
  rearBadge.position.set(0, 0.85, 1.675);
  rearBadge.rotation.x = 0.22;
  bodyGroup.add(rearBadge);

  const qqBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.07),
    new THREE.MeshBasicMaterial({ map: createQQBadgeTexture('QQ'), transparent: true }),
  );
  qqBadge.position.set(-0.36, 0.77, 1.685);
  bodyGroup.add(qqBadge);

  const highBrake = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.026, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xcc1122, emissive: 0x440000, emissiveIntensity: 0.3 }),
  );
  highBrake.position.set(0, 1.38, 1.44);
  bodyGroup.add(highBrake);

  // Wipers front & rear
  for (const wx of [-0.22, 0.18]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.016, 0.02), trimBlackMat);
    wiper.position.set(wx, 0.90, -0.87);
    wiper.rotation.z = 0.08;
    bodyGroup.add(wiper);
  }
  const rearWiper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.018), trimBlackMat);
  rearWiper.position.set(0.08, 1.00, 1.63);
  rearWiper.rotation.z = -0.05;
  bodyGroup.add(rearWiper);

  // Small black roof antenna at rear of roof
  const antBase = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.06), trimBlackMat);
  antBase.position.set(0, 1.485, 0.88);
  bodyGroup.add(antBase);
  const antMast = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.008, 0.28, 6), trimBlackMat);
  antMast.position.set(0, 1.60, 0.94);
  antMast.rotation.x = 0.42;
  bodyGroup.add(antMast);

  // ====== INTERIOR (Chapter 5.3 & Visual target 4) ======
  const interior = new THREE.Group();
  bodyGroup.add(interior);

  // Rounded light-grey plastic dashboard
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.26, 0.42), dashLightGrey);
  dash.position.set(0, 0.86, -0.60);
  interior.add(dash);

  // Silver-grey centre stack with twin round air vents, radio, 3 climate knobs
  const cStack = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.34, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xb7bdc4, roughness: 0.45, metalness: 0.25 }),
  );
  cStack.position.set(0, 0.77, -0.42);
  interior.add(cStack);

  const ventGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.025, 14);
  for (const vx of [-0.07, 0.07, -0.48, 0.48]) {
    const vent = new THREE.Mesh(ventGeo, dashDarkGrey);
    vent.rotation.x = Math.PI / 2;
    vent.position.set(vx, 0.89, vx === -0.48 || vx === 0.48 ? -0.40 : -0.355);
    interior.add(vent);
  }

  // Simple radio & 3 climate knobs
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.065, 0.02), trimBlackMat);
  radio.position.set(0, 0.77, -0.355);
  interior.add(radio);
  for (const kx of [-0.068, 0, 0.068]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.025, 10), trimBlackMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.68, -0.355);
    interior.add(knob);
  }

  // Instrument cluster canvas with live speedo/tachometer needles
  const gaugeCanvas = document.createElement('canvas');
  gaugeCanvas.width = 256;
  gaugeCanvas.height = 128;
  const gCtx = gaugeCanvas.getContext('2d')!;
  const gaugeTex = new THREE.CanvasTexture(gaugeCanvas);
  gaugeTex.colorSpace = THREE.SRGBColorSpace;
  const cluster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.12),
    new THREE.MeshBasicMaterial({ map: gaugeTex }),
  );
  cluster.position.set(-0.34, 0.90, -0.388);
  interior.add(cluster);

  function redrawCluster(speedKmh: number, rpmNorm: number, backlight: boolean): void {
    gCtx.fillStyle = backlight ? '#272c33' : '#d8dee6';
    gCtx.fillRect(0, 0, 256, 128);
    // Speedo left/center
    const drawDial = (cx: number, cy: number, r: number, val01: number, label: string) => {
      gCtx.beginPath();
      gCtx.arc(cx, cy, r, 0, Math.PI * 2);
      gCtx.fillStyle = backlight ? '#14181e' : '#f4f6f9';
      gCtx.fill();
      gCtx.strokeStyle = backlight ? '#f59e0b' : '#262b33';
      gCtx.lineWidth = 3;
      gCtx.stroke();
      gCtx.fillStyle = backlight ? '#fde68a' : '#222';
      gCtx.font = 'bold 12px sans-serif';
      gCtx.textAlign = 'center';
      gCtx.fillText(label, cx, cy + r * 0.56);
      const ang = Math.PI * 0.75 + val01 * Math.PI * 1.5;
      gCtx.beginPath();
      gCtx.moveTo(cx, cy);
      gCtx.lineTo(cx + Math.cos(ang) * (r - 8), cy + Math.sin(ang) * (r - 8));
      gCtx.strokeStyle = '#ef4444';
      gCtx.lineWidth = 4;
      gCtx.stroke();
    };
    drawDial(84, 66, 46, Math.min(1, speedKmh / 160), 'km/h');
    drawDial(184, 66, 38, Math.min(1, rpmNorm), 'RPM');
    gaugeTex.needsUpdate = true;
  }
  redrawCluster(0, 0.14, false);

  // 4-spoke black steering wheel with Chery badge centre (rotates with steerAngle!)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(-0.34, 0.85, -0.27);
  wheelPivot.rotation.x = 0.34;
  interior.add(wheelPivot);

  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.019, 10, 28), trimBlackMat);
  wheelPivot.add(swRim);
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), trimBlackMat);
  swHub.rotation.x = Math.PI / 2;
  wheelPivot.add(swHub);
  for (const ang of [0, Math.PI * 0.8, Math.PI * 1.2, Math.PI]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.15, 0.02), trimBlackMat);
    sp.position.set(Math.sin(ang) * 0.085, Math.cos(ang) * 0.085, 0);
    sp.rotation.z = -ang;
    wheelPivot.add(sp);
  }

  // Raised centre console + gear lever + handbrake lever
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.86), dashDarkGrey);
  consoleBase.position.set(0, 0.34, 0.0);
  interior.add(consoleBase);
  const gearLever = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.22, 8), trimBlackMat);
  gearLever.position.set(0, 0.54, -0.14);
  const gearKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), trimBlackMat);
  gearKnob.position.set(0, 0.11, 0);
  gearLever.add(gearKnob);
  interior.add(gearLever);

  const hbLever = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.22), trimBlackMat);
  hbLever.position.set(0, 0.49, 0.16);
  hbLever.rotation.x = -0.35;
  interior.add(hbLever);

  // Rear-view mirror inside top of windscreen
  const rvMirror = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.058, 0.025), trimBlackMat);
  rvMirror.position.set(0, 1.32, -0.36);
  interior.add(rvMirror);

  // Light grey fabric seats (front pair + rear bench)
  for (const sx of [-0.33, 0.33]) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.44), seatFabric);
    cushion.position.set(sx, 0.44, 0.08);
    interior.add(cushion);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.56, 0.10), seatFabric);
    back.position.set(sx, 0.72, 0.28);
    back.rotation.x = -0.18;
    interior.add(back);
  }
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.46, 0.14), seatFabric);
  rearBench.position.set(0, 0.70, 1.02);
  rearBench.rotation.x = -0.15;
  interior.add(rearBench);

  // Headlight beams (low beam spot cones for night/dusk ambiance)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 12, 12, 1, true), beamMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(side * 0.49, 0.48, -7.8);
    bodyGroup.add(cone);
  }

  // ====== 4x SMALL 13-INCH WHEELS (155/65 R13 — exact true scale!) ======
  const wheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Group[] = [];
  const wheelCoords: [number, number, boolean][] = [
    [-(spec.frontTrack * 0.5 + 0.045), fZ, true],
    [spec.frontTrack * 0.5 + 0.045, fZ, true],
    [-(spec.rearTrack * 0.5 + 0.045), rZ, false],
    [spec.rearTrack * 0.5 + 0.045, rZ, false],
  ];
  for (const [wx, wz] of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, spec.wheelRadius, wz);
    const wMesh = createCarWheel(spec.wheelRadius, spec.wheelWidth, 7);
    if (wx < 0) wMesh.rotation.y = Math.PI; // Flip rim outward on left side
    pivot.add(wMesh);
    root.add(pivot);
    wheelPivots.push(pivot);
    wheelMeshes.push(wMesh);
  }

  // Throttle gauge redraw to avoid per-frame canvas upload cost
  let lastGaugeSpeed = -1;
  let lastGaugeRpm = -1;
  let lastHeadlights = false;

  return {
    root,
    bodyGroup,
    cockpitAnchor: new THREE.Vector3(-0.34, 1.13, 0.18),
    setColor(hex: string): void {
      paintMat.color.set(hex);
    },
    updateVisuals(
      steerAngle: number,
      wheelSpin: number,
      speedKmh: number,
      rpmNorm: number,
      gear: number,
      bodyRoll: number,
      bodyPitch: number,
      suspY: number,
      lights: CarLightState,
    ): void {
      bodyGroup.position.y = suspY;
      bodyGroup.rotation.z = bodyRoll;
      bodyGroup.rotation.x = bodyPitch;

      // Steering front wheels + spinning all 4
      wheelPivots[0].rotation.y = steerAngle;
      wheelPivots[1].rotation.y = steerAngle;
      wheelMeshes[0].rotation.x = wheelSpin;
      wheelMeshes[1].rotation.x = wheelSpin;
      wheelMeshes[2].rotation.x = -wheelSpin;
      wheelMeshes[3].rotation.x = -wheelSpin;

      // Steering wheel turns ~540° lock-to-lock visual
      wheelPivot.rotation.z = steerAngle * 4.2;

      // Manual gear lever shifts slightly with gear
      gearLever.rotation.x = gear === -1 ? 0.18 : gear % 2 === 1 ? -0.14 : 0.14;
      gearLever.rotation.z = gear <= 2 ? 0.08 : gear >= 5 ? -0.08 : 0;

      // Headlights, brake, reverse, indicators
      const hlIntensity = lights.headlights ? 1.8 : 0.25;
      hlBulbs.forEach((m) => { m.emissiveIntensity = hlIntensity; });
      beamMat.opacity = lights.headlights ? 0.09 : 0.0;

      const brakeInt = lights.braking ? 1.85 : lights.headlights ? 0.65 : 0.2;
      brakeMats.forEach((m) => { m.emissiveIntensity = brakeInt; });

      const revInt = lights.reversing ? 1.6 : 0.0;
      revMats.forEach((m) => { m.emissiveIntensity = revInt; });

      amberMats[0].emissiveIntensity = lights.indLeft && lights.blinkOn ? 1.7 : 0.05;
      amberMats[1].emissiveIntensity = lights.indRight && lights.blinkOn ? 1.7 : 0.05;

      // Update dashboard dials when meaningfully changed
      if (
        Math.abs(speedKmh - lastGaugeSpeed) > 1.2 ||
        Math.abs(rpmNorm - lastGaugeRpm) > 0.03 ||
        lights.headlights !== lastHeadlights
      ) {
        redrawCluster(speedKmh, rpmNorm, lights.headlights);
        lastGaugeSpeed = speedKmh;
        lastGaugeRpm = rpmNorm;
        lastHeadlights = lights.headlights;
      }
    },
  };
}
