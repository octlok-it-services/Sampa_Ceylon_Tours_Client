import * as THREE from 'three';

const hasDOM = typeof document !== 'undefined';

function makeCanvas(w, h) {
  if (!hasDOM) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(canvas, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures() {
  if (!hasDOM) {
    return {
      sigiriyaRock: null,
      cliffStrata: null,
      skyscraperGlass: null,
      skyscraperEmissive: null,
      terracottaRoof: null,
      sriLankaFlag: null,
      teaBump: null,
      cloudSoft: null,
      reefSDF: null,
    };
  }

  // 1. Sigiriya vertically striated warm reddish-ochre monolith rock (bright so it doesn't double-darken vertex colors)
  const sigC = makeCanvas(256, 256);
  {
    const ctx = sigC.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f7e5cf');
    grad.addColorStop(0.45, '#e8cba8');
    grad.addColorStop(0.8, '#d4af86');
    grad.addColorStop(1, '#bd936a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Vertical weathering rain streaks (iconic Sigiriya look)
    for (let i = 0; i < 150; i++) {
      const x = (i * 19.7) % 256;
      const w = 1.5 + (i % 5) * 1.1;
      const dark = i % 3 === 0;
      ctx.fillStyle = dark ? 'rgba(92,56,32,0.28)' : 'rgba(255,232,196,0.24)';
      ctx.fillRect(x, 0, w, 256);
    }
    // Subtle horizontal granite fractures
    for (let y = 14; y < 256; y += 22) {
      ctx.strokeStyle = 'rgba(84,48,26,0.20)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.08 + y) * 3.5);
      }
      ctx.stroke();
    }
  }

  // 2. Floating island cliff horizontal sedimentary strata (high-key multiplicative grain map)
  const clC = makeCanvas(256, 256);
  {
    const ctx = clC.getContext('2d');
    const bands = [
      [0.0, '#e8d0b5'],
      [0.14, '#f5dec4'],
      [0.28, '#c9a684'],
      [0.44, '#fae3c8'],
      [0.58, '#bd9670'],
      [0.72, '#e3c4a2'],
      [0.86, '#ad8662'],
      [1.0, '#967252'],
    ];
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    bands.forEach(([stop, col]) => g.addColorStop(stop, col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Craggy rock fracture contrast
    for (let i = 0; i < 240; i++) {
      const x = (i * 47.3) % 256;
      const y = (i * 83.1) % 256;
      const rw = 8 + (i % 24);
      const rh = 3 + (i % 8);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(72,40,18,0.26)' : 'rgba(255,228,192,0.24)';
      ctx.fillRect(x, y, rw, rh);
    }
  }

  // 3. Modern Colombo skyscraper glass window grid + warm night emissive
  const skyC = makeCanvas(128, 256);
  const skyE = makeCanvas(128, 256);
  {
    const ctx = skyC.getContext('2d');
    const ectx = skyE.getContext('2d');
    ctx.fillStyle = '#c8d2dc';
    ctx.fillRect(0, 0, 128, 256);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 128, 256);

    const cols = 8;
    const rows = 20;
    const cw = 128 / cols;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
        const frac = hash - Math.floor(hash);
        const shade = Math.floor(72 + frac * 55);
        ctx.fillStyle = `rgb(${shade}, ${shade + 22}, ${shade + 38})`;
        ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
        if (frac > 0.56) {
          const warm = frac > 0.8 ? '#ffe7a8' : '#ffd07a';
          ectx.fillStyle = warm;
          ectx.fillRect(c * cw + 2.5, r * rh + 2.5, cw - 5, rh - 5);
        }
      }
    }
  }

  // 4. Terracotta Kandyan & Dutch Colonial ribbed roof tiles
  const roofC = makeCanvas(128, 128);
  {
    const ctx = roofC.getContext('2d');
    ctx.fillStyle = '#a8492c';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(60,20,10,0.22)' : 'rgba(235,140,88,0.14)';
      ctx.fillRect(0, y, 128, 3);
    }
    for (let x = 0; x < 128; x += 8) {
      ctx.fillStyle = 'rgba(55,18,10,0.18)';
      ctx.fillRect(x, 0, 2, 128);
    }
  }

  // 5. Authentic Sri Lanka Lion Flag texture
  const flagC = makeCanvas(256, 128);
  {
    const ctx = flagC.getContext('2d');
    // Gold border background
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(0, 0, 256, 128);
    // Green vertical stripe (left)
    ctx.fillStyle = '#00534e';
    ctx.fillRect(10, 10, 32, 108);
    // Saffron/orange vertical stripe
    ctx.fillStyle = '#eb7400';
    ctx.fillRect(42, 10, 32, 108);
    // Maroon main field (right)
    ctx.fillStyle = '#8d153a';
    ctx.fillRect(84, 10, 162, 108);
    // 4 Golden Bo leaves in corners
    ctx.fillStyle = '#f2b705';
    const corners = [
      [96, 22], [234, 22], [96, 106], [234, 106],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stylized Golden Lion silhouette holding sword
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(142, 56, 52, 22); // torso
    ctx.beginPath();
    ctx.arc(138, 54, 14, 0, Math.PI * 2); // head & mane
    ctx.fill();
    // Legs
    ctx.fillRect(140, 76, 9, 20);
    ctx.fillRect(156, 76, 8, 18);
    ctx.fillRect(178, 76, 9, 20);
    ctx.fillRect(190, 74, 8, 22);
    // Raised tail
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(194, 60);
    ctx.bezierCurveTo(216, 46, 212, 30, 198, 34);
    ctx.stroke();
    // Sword raised in right paw
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(126, 56);
    ctx.lineTo(118, 28);
    ctx.stroke();
  }

  // 6. Multi-lobe painterly billowy cumulus cloud sprite texture (soft feathered edges)
  const cloudC = makeCanvas(256, 256);
  {
    const ctx = cloudC.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    const lobes = [
      [128, 138, 92, 0.36, '#e2e7ee'],
      [88, 132, 68, 0.50, '#f4f2ee'],
      [168, 130, 72, 0.52, '#fff7ec'],
      [126, 108, 76, 0.65, '#fffcf7'],
      [104, 118, 56, 0.55, '#ffffff'],
      [152, 114, 60, 0.58, '#fffaf0'],
      [130, 128, 86, 0.42, '#f9f5ef'],
    ];
    for (const [cx, cy, r, a, hex] of lobes) {
      const g = ctx.createRadialGradient(cx, cy - r * 0.12, r * 0.08, cx, cy, r);
      g.addColorStop(0, hex);
      g.addColorStop(0.52, hex + 'aa');
      g.addColorStop(0.82, hex + '26');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = a;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return {
    sigiriyaRock: finalizeTex(sigC, { repeatX: 2, repeatY: 1 }),
    cliffStrata: finalizeTex(clC, { repeatX: 4, repeatY: 1 }),
    skyscraperGlass: finalizeTex(skyC, { repeatX: 1, repeatY: 1 }),
    skyscraperEmissive: finalizeTex(skyE, { repeatX: 1, repeatY: 1 }),
    terracottaRoof: finalizeTex(roofC, { repeatX: 2, repeatY: 2 }),
    sriLankaFlag: finalizeTex(flagC, { clamp: true }),
    cloudSoft: finalizeTex(cloudC, { clamp: true }),
  };
}
