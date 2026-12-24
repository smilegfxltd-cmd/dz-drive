import * as THREE from 'three';

export function createAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#33363b';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aggregate grain + worn patches
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 32);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = `rgba(32,34,38,${0.18 + Math.random() * 0.2})`;
    ctx.fillRect(Math.random() * 440, Math.random() * 440, 48 + Math.random() * 55, 64 + Math.random() * 70);
  }

  // Edge kerbs red/white hint
  ctx.fillStyle = '#c9ccd1';
  ctx.fillRect(10, 0, 8, 512);
  ctx.fillRect(494, 0, 8, 512);

  // Double faded centre line
  ctx.fillStyle = 'rgba(232,226,210,0.72)';
  ctx.fillRect(249, 0, 5, 512);
  ctx.fillRect(258, 0, 5, 512);

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(232,226,210,0.58)';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(128, y, 6, 48);
    ctx.fillRect(378, y, 6, 48);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createArcadeFacadeTexture(warmTint = '#f1e7d5'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = warmTint;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plaster grain
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = `rgba(120,100,75,${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
  }

  // Cornices between floors
  ctx.fillStyle = '#dfd0b8';
  for (const fy of [118, 224, 330, 420]) {
    ctx.fillRect(0, fy, 512, 12);
    ctx.fillStyle = 'rgba(70,56,40,0.22)';
    ctx.fillRect(0, fy + 12, 512, 4);
    ctx.fillStyle = '#dfd0b8';
  }

  // Ground floor grand arches (Front de Mer signature arcades!)
  const archCount = 4;
  const aw = 512 / archCount;
  for (let i = 0; i < archCount; i++) {
    const cx = i * aw + aw * 0.5;
    // Deep warm interior shadow behind arcade
    ctx.fillStyle = '#2d2621';
    ctx.beginPath();
    ctx.moveTo(cx - 40, 512);
    ctx.lineTo(cx - 40, 456);
    ctx.arc(cx, 456, 40, Math.PI, 0, false);
    ctx.lineTo(cx + 40, 512);
    ctx.closePath();
    ctx.fill();

    // Soft warm café glow inside arcade
    const grad = ctx.createRadialGradient(cx, 476, 6, cx, 476, 38);
    grad.addColorStop(0, 'rgba(255,214,145,0.45)');
    grad.addColorStop(1, 'rgba(45,38,33,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 38, 425, 76, 87);

    // Arch stone rim
    ctx.strokeStyle = '#efe6d6';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, 456, 42, Math.PI, 0, false);
    ctx.stroke();

    // Upper floor French windows with wooden shutters + balconies
    for (const wy of [40, 146, 252, 348]) {
      // Shuttered window dark interior
      ctx.fillStyle = '#273038';
      ctx.fillRect(cx - 22, wy, 44, 62);
      // Warm evening curtain hint on a few windows
      if ((i + wy) % 3 === 0) {
        ctx.fillStyle = 'rgba(255,220,160,0.22)';
        ctx.fillRect(cx - 18, wy + 8, 36, 46);
      }
      // Louvered shutters
      ctx.fillStyle = '#5c7369';
      ctx.fillRect(cx - 36, wy, 13, 62);
      ctx.fillRect(cx + 23, wy, 13, 62);
      // Iron balcony railing
      ctx.fillStyle = '#2b2d30';
      ctx.fillRect(cx - 34, wy + 44, 68, 4);
      for (let bx = cx - 32; bx <= cx + 32; bx += 8) {
        ctx.fillRect(bx, wy + 44, 2, 18);
      }
      ctx.fillRect(cx - 36, wy + 60, 72, 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createPromenadeTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4c8b4';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(105,92,76,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 20);
  return tex;
}

export function createAlgerianFlagTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 170;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#006233';
  ctx.fillRect(0, 0, 128, 170);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(128, 0, 128, 170);
  // Respectful crescent and 5-pointed star centered
  ctx.fillStyle = '#D21034';
  ctx.beginPath();
  ctx.arc(128, 85, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#006233';
  ctx.beginPath();
  ctx.arc(140, 85, 34, Math.PI * 0.5, Math.PI * 1.5, false);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(140, 85, 34, Math.PI * 1.5, Math.PI * 0.5, false);
  ctx.fill();
  // Star
  ctx.fillStyle = '#D21034';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 17 : 7;
    const a = (i * Math.PI) / 5 - Math.PI / 2 + 0.3;
    const x = 148 + Math.cos(a) * r;
    const y = 85 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createShopSignTexture(title: string, sub: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 72);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 64);
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px "Liberation Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 28);
  ctx.font = 'bold 18px "Liberation Sans", Arial, sans-serif';
  ctx.fillText(sub, 128, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
