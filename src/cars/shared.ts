import * as THREE from 'three';

/**
 * Generates an Algerian-style licence plate texture:
 * White background, black numbers, small yellow/green wilaya block on right.
 */
export function createAlgerianPlateTexture(plateText = '12345 112 16', wilayaColor = '#F2C230'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F4F4EE';
  ctx.fillRect(0, 0, 512, 112);

  // Subtle metallic frame border
  ctx.strokeStyle = '#1E2328';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 104);

  // Small wilaya accent strip on the right
  ctx.fillStyle = wilayaColor;
  ctx.fillRect(422, 10, 78, 92);
  ctx.fillStyle = '#0B6B3A';
  ctx.fillRect(422, 10, 78, 18);

  // Main digits
  ctx.fillStyle = '#111418';
  ctx.font = 'bold 64px "Liberation Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText.slice(0, 9), 218, 60);

  // Wilaya code
  ctx.fillStyle = '#111418';
  ctx.font = 'bold 46px "Liberation Sans", Arial, sans-serif';
  ctx.fillText(plateText.slice(-2), 461, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds a realistic wheel with rounded tyre sidewall, 7 split silver spokes, and brake disc hint.
 */
export function createCarWheel(radius: number, width: number, spokeCount = 7): THREE.Group {
  const group = new THREE.Group();

  // Tyre rubber
  const tyreMat = new THREE.MeshStandardMaterial({
    color: 0x191b1f,
    roughness: 0.88,
    metalness: 0.05,
  });
  const tyre = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tyreMat);
  tyre.rotation.z = Math.PI / 2;
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  group.add(tyre);

  // Slight sidewall torus rings for rounded look
  const rimR = radius * 0.63;
  const sidewallMat = new THREE.MeshStandardMaterial({ color: 0x202328, roughness: 0.8 });
  const swGeo = new THREE.TorusGeometry(radius * 0.81, width * 0.19, 8, 22);
  const swOuter = new THREE.Mesh(swGeo, sidewallMat);
  swOuter.rotation.y = Math.PI / 2;
  swOuter.position.x = width * 0.34;
  group.add(swOuter);
  const swInner = swOuter.clone();
  swInner.position.x = -width * 0.34;
  group.add(swInner);

  // Rim dish & inner brake disc hint
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0x565b61, metalness: 0.72, roughness: 0.38 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.72, width * 0.2, 16), brakeMat);
  disc.rotation.z = Math.PI / 2;
  group.add(disc);

  // Silver alloy / hubcap rim
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xd8dde3,
    metalness: 0.78,
    roughness: 0.24,
  });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(rimR, radius * 0.065, 8, 20), alloyMat);
  rimRing.rotation.y = Math.PI / 2;
  rimRing.position.x = width * 0.45;
  group.add(rimRing);

  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.3, rimR * 0.32, width * 0.14, 14), alloyMat);
  hubCap.rotation.z = Math.PI / 2;
  hubCap.position.x = width * 0.46;
  group.add(hubCap);

  // Multi-spoke pattern (7 split spokes for QQ3!)
  const spokeGeo = new THREE.BoxGeometry(0.018, rimR * 0.72, radius * 0.085);
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, alloyMat);
    spoke.position.set(
      width * 0.45,
      Math.cos(angle) * rimR * 0.56,
      Math.sin(angle) * rimR * 0.56,
    );
    spoke.rotation.x = -angle;
    group.add(spoke);
  }

  // Mirror rim details to inner face so wheel looks solid from opposite side
  const rimRingIn = rimRing.clone();
  rimRingIn.position.x = -width * 0.45;
  group.add(rimRingIn);

  return group;
}

/**
 * Generates a lightweight golden-hour sky/sea PMREM environment texture for realistic clearcoat car reflections.
 */
export function createGoldenHourEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const skyGeo = new THREE.SphereGeometry(20, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col;
        if (h > 0.0) {
          col = mix(vec3(1.0, 0.78, 0.52), vec3(0.18, 0.38, 0.62), smoothstep(0.0, 0.75, h));
        } else {
          col = mix(vec3(0.75, 0.58, 0.42), vec3(0.09, 0.14, 0.2), smoothstep(0.0, -0.5, h));
        }
        float sun = max(dot(vDir, normalize(vec3(-0.6, 0.22, -0.75))), 0.0);
        col += vec3(1.0, 0.86, 0.6) * pow(sun, 18.0) * 1.6;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  const envTex = pmrem.fromScene(envScene, 0.04).texture;
  skyGeo.dispose();
  skyMat.dispose();
  pmrem.dispose();
  return envTex;
}
