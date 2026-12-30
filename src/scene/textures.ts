import * as THREE from 'three';

export interface CampusTextures {
  grass: THREE.CanvasTexture;
  redEarth: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  highway: THREE.CanvasTexture;
  paver: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  stuccoCream: THREE.CanvasTexture;
  rtcYellowFacade: THREE.CanvasTexture;
  slatePeachFacade: THREE.CanvasTexture;
  taupeFacade: THREE.CanvasTexture;
  terracottaFacade: THREE.CanvasTexture;
  pharmacyFacade: THREE.CanvasTexture;
  newtonGreyFacade: THREE.CanvasTexture;
  hostelFacade: THREE.CanvasTexture;
  stackedStone: THREE.CanvasTexture;
  standingSeamRoof: THREE.CanvasTexture;
  muralWall: THREE.CanvasTexture;
  grandHallSign: THREE.CanvasTexture;
  researchSign: THREE.CanvasTexture;
  rtcSign: THREE.CanvasTexture;
  footballPitch: THREE.CanvasTexture;
  basketballCourt: THREE.CanvasTexture;
  turfStriped: THREE.CanvasTexture;
  poolMosaic: THREE.CanvasTexture;
  cobbleOat: THREE.CanvasTexture;
  corrugatedWall: THREE.CanvasTexture;
  greenWhiteFence: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  parkingLot: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  contactAo: THREE.CanvasTexture;
  grandHallForecourt: THREE.CanvasTexture;
  badmintonMural: THREE.CanvasTexture;
  turfHeaderSign: THREE.CanvasTexture;
  turfOrangeSign: THREE.CanvasTexture;
  rcasGlassSign: THREE.CanvasTexture;
  redClayVolleyball: THREE.CanvasTexture;
  slateBlueTile: THREE.CanvasTexture;
  mainGateDirectory: THREE.CanvasTexture;
  mainGateBeamSign: THREE.CanvasTexture;
  rtcNaacSign: THREE.CanvasTexture;
  whiteGridRoof: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalize(
  canvas: HTMLCanvasElement,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
  clamp = false,
  isLinearData = false,
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = Math.min(8, aniso);
  t.colorSpace = isLinearData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createGrass(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#537c46';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(101);
  for (let i = 0; i < 6000; i++) {
    const shade = rand();
    ctx.fillStyle =
      shade < 0.36
        ? 'rgba(62,98,50,0.45)'
        : shade < 0.72
          ? 'rgba(98,136,74,0.38)'
          : 'rgba(138,142,88,0.22)';
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 1 + rand() * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalize(c, aniso, 32, 32);
}

function createRedEarth(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#a87b59';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(109);
  for (let i = 0; i < 3000; i++) {
    const v = rand();
    ctx.fillStyle = v > 0.5 ? 'rgba(142,96,64,0.35)' : 'rgba(186,142,102,0.3)';
    ctx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }
  return finalize(c, aniso, 8, 8);
}

function createAsphalt(aniso: number, isHighway: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = isHighway ? '#2f343c' : '#3a3f46';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(isHighway ? 202 : 203);
  for (let i = 0; i < 3200; i++) {
    const v = 42 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 4},0.35)`;
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  if (isHighway) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(6, 0, 4, 256);
    ctx.fillRect(246, 0, 4, 256);
    ctx.fillStyle = '#facc15';
    for (let y = 0; y < 256; y += 64) ctx.fillRect(125, y + 6, 6, 38);
  } else {
    // Signature black-and-white striped Indian campus curbs visible in aerial.webp & amphitheatre.webp!
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#f1f5f9' : '#1e293b';
      ctx.fillRect(0, y, 8, 32);
      ctx.fillRect(248, y, 8, 32);
    }
    ctx.fillStyle = 'rgba(226,232,240,0.45)';
    for (let y = 0; y < 256; y += 64) ctx.fillRect(126, y + 10, 4, 28);
  }
  return finalize(c, aniso, 1, 10);
}

function createPaver(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(303);
  for (let row = 0; row < 16; row++) {
    const off = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 10; col++) {
      const d = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${202 + d},${194 + d},${182 + d})`;
      ctx.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
    }
  }
  return finalize(c, aniso, 6, 6);
}

function createConcrete(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#cfd1d4';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(404);
  for (let i = 0; i < 2000; i++) {
    const v = 192 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${v},${v},${v - 2},0.22)`;
    ctx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }
  return finalize(c, aniso, 2, 2);
}

function createStucco(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e8dfd0';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(411);
  for (let i = 0; i < 2400; i++) {
    const v = 216 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${v},${v - 6},${v - 16},0.18)`;
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  return finalize(c, aniso, 2, 2);
}

/** Real RTC Main Block (aerial drone photo): pale yellow/taupe center, burnt-orange left end wing, 15 bays of white triple casement windows */
function createRTCYellowFacade(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  // Warm butter-yellow / cream-ochre wall base
  ctx.fillStyle = '#c8b67b';
  ctx.fillRect(0, 0, 1024, 512);
  // Burnt-orange/terracotta left wing accent (~16% of width matching drone photo)
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 158, 512);
  // Subtle sage-yellow right end corner accent
  ctx.fillStyle = '#aeb38c';
  ctx.fillRect(928, 0, 96, 512);
  // Crisp thin white top cornice eaves trim
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 1024, 18);

  const cols = 15;
  const rows = 4;
  const cw = 1024 / cols;
  const ch = (512 - 26) / rows;

  // Subtle vertical pilasters separating bays
  for (let col = 0; col <= cols; col++) {
    const px = col * cw;
    ctx.fillStyle = col <= 2 ? 'rgba(90,52,28,0.4)' : 'rgba(130,112,72,0.32)';
    ctx.fillRect(px - 3, 18, 6, 494);
  }

  for (let r = 0; r < rows; r++) {
    const y = 26 + r * ch;
    // subtle horizontal floor band shadow
    ctx.fillStyle = 'rgba(72, 62, 42, 0.22)';
    ctx.fillRect(0, y + ch - 6, 1024, 6);
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + 10;
      const wy = y + 18;
      const ww = cw - 20;
      const wh = ch - 42;
      // Crisp white window outer frame
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      // Dark interior glazing with 3 vertical panes matching drone photo
      ctx.fillStyle = '#334657';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx + ww / 3 - 1.2, wy, 2.4, wh);
      ctx.fillRect(wx + (2 * ww) / 3 - 1.2, wy, 2.4, wh);
      ctx.fillRect(wx, wy + wh * 0.48, ww, 2.4);
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

/** RCAS Wing A / Long Corridor Block (real_corridor_wing.jpg + real_rcas_courtyard.jpg):
 *  slate-blue paneled top fascia, crisp white cornice trim, taupe spandrels, terracotta vertical pilasters, sky-blue 3x2 windows */
function createSlatePeachFacade(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#aa938b'; // cool taupe-greige stucco base
  ctx.fillRect(0, 0, 1024, 512);
  // Slate-blue/charcoal paneled top fascia with vertical seam lines
  ctx.fillStyle = '#4e5d6b';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = 'rgba(20,28,38,0.32)';
  for (let x = 0; x < 1024; x += 48) ctx.fillRect(x, 0, 2, 128);
  // Crisp thin white horizontal cornice trim dividing top floor from lower 3 floors
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 126, 1024, 8);

  const cols = 12;
  const cw = 1024 / cols;

  // Top floor square white-framed sky-blue reflective windows
  for (let col = 0; col < cols; col++) {
    const wx = col * cw + 18;
    const ww = cw - 36;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(wx - 4, 34, ww + 8, 62);
    ctx.fillStyle = '#4f8bb0';
    ctx.fillRect(wx, 38, ww, 54);
    ctx.fillStyle = 'rgba(224,242,254,0.35)';
    ctx.fillRect(wx, 38, ww, 18);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(wx + ww / 2 - 1.5, 38, 3, 54);
  }
  // Slender terracotta/rust-brown vertical pilaster strips framing bays
  for (let col = 0; col <= cols; col++) {
    ctx.fillStyle = '#8b5d49';
    ctx.fillRect(col * cw - 5, 134, 10, 378);
  }
  // Lower 3 floors continuous vertical glass shaft bays separated by piers
  const awningRand = mulberry32(419);
  for (let col = 0; col < cols; col++) {
    const bx = col * cw + 16;
    const bw = cw - 32;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx - 3, 144, bw + 6, 352);
    ctx.fillStyle = '#33658a';
    ctx.fillRect(bx, 148, bw, 344);
    ctx.fillStyle = 'rgba(186,230,253,0.28)';
    ctx.fillRect(bx, 148, bw, 120);
    // Scattered bright sky-blue tilted-open awning glass panes matching real_rcas_courtyard.jpg
    for (let fl = 0; fl < 3; fl++) {
      for (let sub = 0; sub < 2; sub++) {
        if (awningRand() > 0.6) {
          const ax = bx + sub * (bw / 2) + 2;
          const ay = 152 + fl * 114 + Math.floor(awningRand() * 2) * 38;
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ax, ay, bw / 2 - 4, 34);
          ctx.fillStyle = 'rgba(224,242,254,0.48)';
          ctx.fillRect(ax, ay, bw / 2 - 4, 10);
        }
      }
    }
    // White grid mullions across 3 floors
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(bx + bw / 2 - 1.5, 148, 3, 344);
    for (let i = 1; i <= 8; i++) {
      ctx.fillRect(bx, 148 + i * (344 / 9), bw, 3);
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

/** Foreground-Left L-Wing in aerial.webp: taupe stucco upper, crisp white lower plinth, recessed white windows */
function createTaupeFacade(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#ab9685';
  ctx.fillRect(0, 0, 512, 512);
  // Crisp white painted ground level
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 390, 512, 122);
  // Dark charcoal roof cornice
  ctx.fillStyle = '#363940';
  ctx.fillRect(0, 0, 512, 48);

  const cols = 6;
  const rows = 3;
  const cw = 512 / cols;
  const ch = 104;
  for (let r = 0; r < rows; r++) {
    const y = 66 + r * ch;
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + 14;
      const ww = cw - 28;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 3, y, ww + 6, 68);
      ctx.fillStyle = '#24313d';
      ctx.fillRect(wx, y + 3, ww, 62);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx + ww / 2 - 1, y + 3, 2, 62);
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

/** East Terracotta Brick Wing in aerial.webp far right */
function createTerracottaFacade(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#8e4f39';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#363940';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 34, 512, 6);
  const cols = 10;
  const cw = 512 / cols;
  for (let r = 0; r < 2; r++) {
    const y = 58 + r * 88;
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + 10;
      const ww = cw - 20;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 3, y, ww + 6, 54);
      ctx.fillStyle = '#273545';
      ctx.fillRect(wx, y + 3, ww, 48);
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

/** Rathinam College of Pharmacy: cream + golden ochre + brown vertical accent pilasters + white window boxes */
function createPharmacyFacade(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#c8aa4f';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#6c4d3a';
  ctx.fillRect(0, 0, 512, 36);
  const cols = 6;
  const rows = 4;
  const cw = 512 / cols;
  const ch = (512 - 40) / rows;
  for (let col = 0; col < cols; col++) {
    if (col % 2 === 1) {
      ctx.fillStyle = '#e5dcc0';
      ctx.fillRect(col * cw, 36, cw, 476);
    }
    ctx.fillStyle = '#6c4d3a';
    ctx.fillRect(col * cw - 4, 36, 8, 476);
  }
  for (let r = 0; r < rows; r++) {
    const y = 52 + r * ch;
    for (let col = 0; col < cols; col++) {
      const wx = col * cw + 16;
      const ww = cw - 32;
      const wh = ch - 36;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 5, y - 4, ww + 10, wh + 8);
      ctx.fillStyle = '#334857';
      ctx.fillRect(wx, y, ww, wh);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx + ww / 2 - 1.5, y, 3, wh);
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

/** Modern 5-Storey Light-Grey Academic Tower (visible left horizon of aerial.webp & football.webp) */
function createNewtonGreyFacade(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#d3d8e0';
  ctx.fillRect(0, 0, 1024, 512);
  // Subtle colorful Rathinam accent band below parapet
  const colors = ['#16a34a', '#0284c7', '#f59e0b', '#e11d48'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colors[i];
    ctx.fillRect(i * 256, 36, 256, 10);
  }
  ctx.fillStyle = '#5a616d';
  ctx.fillRect(0, 0, 48, 512);
  ctx.fillRect(976, 0, 48, 512);

  const cols = 12;
  const rows = 5;
  const cw = (1024 - 112) / cols;
  const ch = (512 - 64) / rows;
  for (let r = 0; r < rows; r++) {
    const y = 60 + r * ch;
    for (let col = 0; col < cols; col++) {
      const wx = 56 + col * cw + 14;
      const ww = cw - 28;
      const wh = ch - 30;
      ctx.fillStyle = '#364152';
      ctx.fillRect(wx, y, ww, wh);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, y, ww, wh);
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

function createHostelFacade(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#ebe3d5';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 512, 34);
  for (let r = 0; r < 4; r++) {
    const y = 52 + r * 112;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, y - 10, 512, 10);
    for (let col = 0; col < 6; col++) {
      const x = col * (512 / 6) + 12;
      ctx.fillStyle = '#2c3d4e';
      ctx.fillRect(x, y, 56, 68);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 56, 68);
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

/** Dark charcoal stacked ledger stone wall matching research_hub.webp */
function createStackedStone(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#2f343a';
  ctx.fillRect(0, 0, 512, 256);
  const rand = mulberry32(707);
  for (let y = 0; y < 256; y += 10) {
    let x = 0;
    while (x < 512) {
      const w = 22 + Math.floor(rand() * 38);
      const shade = 52 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      ctx.fillRect(x + 1, y + 1, w - 2, 8);
      x += w;
    }
  }
  return finalize(c, aniso, 2, 1);
}

/** Warm burgundy-brown standing seam metal roof matching grand_hall.webp */
function createStandingSeamRoof(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#5c3c3c';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 2, 0, 2, 256);
  }
  return finalize(c, aniso, 6, 3);
}

/** Colorful cultural mural lobby panels matching grand_hall.webp */
function createMuralWall(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#e8dfc5';
  ctx.fillRect(0, 0, 512, 128);
  const palette = ['#dc2626', '#2563eb', '#f59e0b', '#16a34a', '#9333ea', '#0ea5e9', '#ec4899'];
  const rand = mulberry32(812);
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.72;
    const x = rand() * 512;
    const y = rand() * 128;
    const r = 10 + rand() * 34;
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(x - r / 2, y - r / 2, r, r * 1.1);
    }
  }
  ctx.globalAlpha = 1;
  return finalize(c, aniso, 1, 1, true);
}

/** Real open natural-grass Football Ground matching football.webp */
function createFootballPitch(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#538a42';
  ctx.fillRect(0, 0, 1024, 512);
  const rand = mulberry32(911);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(66,112,52,0.3)' : 'rgba(116,158,76,0.22)';
    ctx.beginPath();
    ctx.arc(rand() * 1024, rand() * 512, 2 + rand() * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 5;
  ctx.strokeRect(48, 36, 928, 440);
  ctx.beginPath();
  ctx.moveTo(512, 36);
  ctx.lineTo(512, 476);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 256, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(48, 128, 132, 256);
  ctx.strokeRect(48, 186, 52, 140);
  ctx.strokeRect(844, 128, 132, 256);
  ctx.strokeRect(924, 186, 52, 140);
  return finalize(c, aniso, 1, 1, true);
}

/** Real Basketball Court palette matching basketball.webp: terracotta apron, slate-blue court, golden-ochre keys & center circle */
function createBasketballCourt(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#b57b50'; // terracotta apron
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#6c86a3'; // slate-blue surface
  ctx.fillRect(28, 22, 456, 212);
  ctx.fillStyle = '#d4a962'; // golden-ochre keys & circle
  ctx.fillRect(28, 86, 92, 84);
  ctx.fillRect(392, 86, 92, 84);
  ctx.beginPath();
  ctx.arc(256, 128, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 22, 456, 212);
  ctx.beginPath();
  ctx.moveTo(256, 22);
  ctx.lineTo(256, 234);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 128, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(28, 86, 92, 84);
  ctx.strokeRect(392, 86, 92, 84);
  ctx.beginPath();
  ctx.arc(68, 128, 72, -1.2, 1.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(444, 128, 72, Math.PI - 1.2, Math.PI + 1.2);
  ctx.stroke();
  return finalize(c, aniso, 1, 1, true);
}

/** Striped dark-green box turf matching turf.webp */
function createTurfStriped(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1b5e35' : '#257042';
    ctx.fillRect(i * 51.2, 0, 51.2, 256);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 220);
  ctx.beginPath();
  ctx.moveTo(256, 18);
  ctx.lineTo(256, 238);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 128, 34, 0, Math.PI * 2);
  ctx.stroke();
  return finalize(c, aniso, 1, 1, true);
}

/** Cobalt-blue mosaic pool tiles with submerged glowing white floor LED lights matching real_pool.jpg */
function createPoolMosaic(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const rand = mulberry32(616);
  ctx.fillStyle = '#0e69b5';
  ctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      const b = 152 + Math.floor(rand() * 48);
      const g = 90 + Math.floor(rand() * 40);
      ctx.fillStyle = `rgb(14, ${g}, ${b})`;
      ctx.fillRect(x + 0.5, y + 0.5, 7, 7);
    }
  }
  // 2 rows of crisp white underwater recessed pool lamps seen in real_pool.jpg
  for (const ly of [72, 184]) {
    for (let lx = 64; lx <= 448; lx += 96) {
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 16);
      glow.addColorStop(0, 'rgba(255,255,255,0.95)');
      glow.addColorStop(0.35, 'rgba(224,242,254,0.55)');
      glow.addColorStop(1, 'rgba(14,105,181,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalize(c, aniso, 1, 1, true);
}

/** Circular cobblestone amphitheatre stage with 3 concentric white rings matching amphitheatre.webp */
function createCobbleOat(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#6c7278';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(991);
  for (let i = 0; i < 4200; i++) {
    const v = 90 + Math.floor(rand() * 40);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctx.fillRect(rand() * 512, rand() * 512, 4, 4);
  }
  // 3 signature concentric crisp white stone rings
  ctx.strokeStyle = '#e5e7eb';
  for (const r of [90, 160, 232]) {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.arc(256, 256, 18, 0, Math.PI * 2);
  ctx.fill();
  return finalize(c, aniso, 1, 1, true);
}

function createCorrugatedWall(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#7e8690';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + 6, 0, 3, 256);
  }
  return finalize(c, aniso, 3, 1);
}

/** Green/white vertical striped perimeter fence visible in football.webp */
function createGreenWhiteFence(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#0d7a5f' : '#e2e8f0';
    ctx.fillRect(x, 0, 16, 64);
  }
  return finalize(c, aniso, 8, 1);
}

/** Deep sapphire photovoltaic solar panel cells with crisp silver busbars. */
function createSolarPanel(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0f2544';
  ctx.fillRect(0, 0, 256, 256);
  const cols = 4;
  const rows = 8;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const shade = (r + col) % 2 === 0 ? '#14335e' : '#102b50';
      ctx.fillStyle = shade;
      ctx.fillRect(col * cw + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  for (let col = 0; col <= cols; col++) {
    ctx.beginPath();
    ctx.moveTo(col * cw, 0);
    ctx.lineTo(col * cw, 256);
    ctx.stroke();
  }
  ctx.lineWidth = 1.2;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * ch);
    ctx.lineTo(256, r * ch);
    ctx.stroke();
  }
  return finalize(c, aniso, 4, 2);
}

/** Paved parking lot asphalt with crisp painted parking stall markings. */
function createParkingLot(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#3b4149';
  ctx.fillRect(0, 0, 512, 256);
  const rand = mulberry32(822);
  for (let i = 0; i < 4200; i++) {
    const v = 50 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.3)`;
    ctx.fillRect(rand() * 512, rand() * 256, 2, 2);
  }
  ctx.fillStyle = 'rgba(241,245,249,0.82)';
  // Top and bottom parking stalls flanking central driving lane
  const bays = 8;
  const bw = 512 / bays;
  for (let i = 0; i <= bays; i++) {
    ctx.fillRect(i * bw - 2, 12, 4, 68);
    ctx.fillRect(i * bw - 2, 176, 4, 68);
  }
  ctx.fillRect(0, 12, 512, 4);
  ctx.fillRect(0, 240, 512, 4);
  // Subtle dashed center lane line
  for (let x = 16; x < 512; x += 48) {
    ctx.fillStyle = 'rgba(250,204,21,0.55)';
    ctx.fillRect(x, 126, 24, 4);
  }
  return finalize(c, aniso, 1, 1, true);
}

function createNoiseBump(aniso: number, seed: number, rx: number, ry: number, coarseness = 2): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(seed);
  for (let i = 0; i < 4500; i++) {
    const v = 96 + Math.floor(rand() * 64);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * 256, rand() * 256, coarseness, coarseness);
  }
  return finalize(c, aniso, rx, ry, false, true);
}

function createStoneBump(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#505050';
  ctx.fillRect(0, 0, 256, 128);
  const rand = mulberry32(711);
  for (let y = 0; y < 128; y += 8) {
    let x = 0;
    while (x < 256) {
      const w = 16 + Math.floor(rand() * 28);
      const v = 135 + Math.floor(rand() * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x + 1, y + 1, w - 2, 6);
      x += w;
    }
  }
  return finalize(c, aniso, 2, 1, false, true);
}

/** Soft rounded-rect ambient occlusion grounding shadow map placed right under each building. */
function createContactAo(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 24, 64, 64, 63);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.7, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalize(c, aniso, 1, 1, true);
}

/** Cream-tan concrete forecourt with white circular/wave motifs matching real_grand_hall.jpg */
function createGrandHallForecourt(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#cbbda3';
  ctx.fillRect(0, 0, 512, 256);
  const rand = mulberry32(525);
  for (let i = 0; i < 2400; i++) {
    const v = 182 + Math.floor(rand() * 26);
    ctx.fillStyle = `rgba(${v},${v - 12},${v - 28},0.18)`;
    ctx.fillRect(rand() * 512, rand() * 256, 3, 3);
  }
  ctx.strokeStyle = 'rgba(248,250,252,0.75)';
  ctx.lineWidth = 4;
  for (const [cx, cy, r] of [
    [95, 165, 58],
    [135, 120, 42],
    [256, 155, 72],
    [295, 125, 38],
    [412, 160, 54],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -0.4, Math.PI * 1.15);
    ctx.stroke();
  }
  return finalize(c, aniso, 1, 1, true);
}

/** Corrugated grey Indoor Badminton Hall facade with stylized sports silhouette mural matching real_turf.jpg */
function createBadmintonMural(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#8b939d';
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 14) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(x + 7, 0, 3, 256);
  }
  // Stylized athletic silhouettes across side wall (badminton smash, basketball dunk, runner)
  ctx.fillStyle = 'rgba(30,41,59,0.72)';
  for (const px of [96, 212, 336, 434]) {
    ctx.beginPath();
    ctx.arc(px, 92, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - 10, 108);
    ctx.lineTo(px + 12, 112);
    ctx.lineTo(px + 26, 178);
    ctx.lineTo(px + 10, 184);
    ctx.lineTo(px, 146);
    ctx.lineTo(px - 22, 188);
    ctx.lineTo(px - 34, 180);
    ctx.closePath();
    ctx.fill();
    // Raised racket / arm arc
    ctx.strokeStyle = 'rgba(30,41,59,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(px + 8, 116);
    ctx.lineTo(px + 38, 72);
    ctx.stroke();
  }
  return finalize(c, aniso, 1, 1, true);
}

/** Crisp RATHINam wordmark sign with colorful iconic orange/blue/green "a" */
function createRathinamSign(
  aniso: number,
  bg: string,
  suffix: string,
  withLogo: boolean,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 192);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 192);
  if (withLogo) {
    // Stylized tri-gear Rathinam circle emblem on left
    const rings: Array<[number, number, string]> = [
      [118, 74, '#f59e0b'],
      [96, 114, '#0ea5e9'],
      [140, 114, '#22c55e'],
    ];
    for (const [rx, ry, col] of rings) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(rx, ry, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const startX = withLogo ? 560 : 512;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 84px Outfit, system-ui, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(suffix ? 'RATHINam' : 'RATHINam GRAND HALL', startX, suffix ? 74 : 96);
  // Subtle colorful dot/accent bar underneath wordmark
  if (suffix) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(startX - 180, 118, 120, 6);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(startX - 60, 118, 120, 6);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(startX + 60, 118, 120, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 38px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(suffix, startX, 154);
  }
  return finalize(c, aniso, 1, 1, true);
}

function createTurfBoard(aniso: number, bg: string, line1: string, line2: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 30px Outfit, system-ui, sans-serif';
  ctx.fillText(line1, 128, 72);
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(line2, 128, 118);
  return finalize(c, aniso, 1, 1, true);
}

/** Dark fascia banner matching real_rcas_glass.jpg: RATHINaM / COLLEGE OF ARTS & SCIENCE */
function createRcasGlassSign(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = '#2c292b';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '700 108px Outfit, system-ui, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('RATHIN', 404, 102);
  // Stylized red/green/orange "a" accent matching photo
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(628, 108, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(628, 108, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('M', 722, 102);

  ctx.font = '600 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('COLLEGE OF ARTS & SCIENCE', 512, 194);
  return finalize(c, aniso, 1, 1, true);
}

/** Warm terracotta/red-clay volleyball court markings beside Basketball Court (real_rcas_glass.jpg) */
function createRedClayVolleyball(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#cf7446';
  ctx.fillRect(0, 0, 512, 256);
  const rand = mulberry32(728);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(220,136,88,0.28)' : 'rgba(164,84,48,0.24)';
    ctx.fillRect(rand() * 512, rand() * 256, 3, 3);
  }
  ctx.strokeStyle = 'rgba(248,250,252,0.85)';
  ctx.lineWidth = 4;
  // Outer court box + center net line + 3m attack lines
  ctx.strokeRect(44, 34, 424, 188);
  ctx.beginPath();
  ctx.moveTo(256, 26);
  ctx.lineTo(256, 230);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(186, 34);
  ctx.lineTo(186, 222);
  ctx.moveTo(326, 34);
  ctx.lineTo(326, 222);
  ctx.stroke();
  return finalize(c, aniso, 1, 1, true);
}

/** Dark slate-blue tiled grid granite texture matching real_main_gate.jpg */
function createSlateBlueTile(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#364d63';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(842);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const d = Math.floor((rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${54 + d},${77 + d},${98 + d})`;
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  ctx.strokeStyle = 'rgba(186,214,235,0.22)';
  ctx.lineWidth = 1;
  for (let p = 0; p <= 256; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  return finalize(c, aniso, 2, 2);
}

/** Real Main Gate left monument directory wall matching real_main_gate.jpg */
function createMainGateDirectory(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#354b60';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(845);
  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 512; x += 32) {
      const d = Math.floor((rand() - 0.5) * 12);
      ctx.fillStyle = `rgb(${52 + d},${75 + d},${96 + d})`;
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  // Iconic 3-ring Rathinam logo (orange top, sky-blue left, mint-teal right)
  const rings: Array<[number, number, string]> = [
    [212, 92, '#d97f54'],
    [176, 146, '#239ed6'],
    [248, 146, '#71b88a'],
  ];
  for (const [rx, ry, col] of rings) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(rx, ry, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 42px Outfit, system-ui, sans-serif';
  ctx.fillText('RATHINaM', 212, 212);

  // 7 official campus institutional lines
  ctx.textAlign = 'left';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const lines = [
    'INSTITUTE OF TECHNOLOGY',
    'INSTITUTE OF MANAGEMENT',
    'SCHOOL OF ARCHITECTURE',
    'COLLEGE OF ARTS & SCIENCE',
    'INTERNATIONAL SCHOOL',
    'ATAL INCUBATION CENTRE',
    'IT PARKS & SEZ',
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(line, 44, 268 + i * 32);
  });
  return finalize(c, aniso, 1, 1, true);
}

/** Real Main Gate overhead beam lettering matching real_main_gate.jpg: RATHINaM + orange/blue/green bar */
function createMainGateBeamSign(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 192);
  ctx.fillStyle = '#33485c';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 108px Outfit, system-ui, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('RATHIN', 402, 88);
  ctx.fillStyle = '#d97f54';
  ctx.beginPath();
  ctx.arc(624, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33485c';
  ctx.beginPath();
  ctx.arc(624, 92, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('M', 722, 88);
  // Continuous tri-color bar underneath wordmark
  ctx.fillStyle = '#d97f54';
  ctx.fillRect(212, 142, 200, 14);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(412, 142, 200, 14);
  ctx.fillStyle = '#5ea832';
  ctx.fillRect(612, 142, 200, 14);
  return finalize(c, aniso, 1, 1, true);
}

/** Real RTC Rooftop illuminated sign matching real_rtc_naac.jpg: RATHINaM TECHNICAL CAMPUS + pink A+ NAAC hexagon */
function createRtcNaacSign(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = '#2563a8';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 96px Outfit, system-ui, sans-serif';
  ctx.fillText('RATHIN', 56, 86);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(466, 90, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('M', 520, 86);

  // Subtle accent strip + subtitle
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(56, 134, 540, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('TECHNICAL CAMPUS', 56, 178);
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('(ENGINEERING COLLEGE)', 56, 222);

  // Bold magenta/pink hexagonal A+ NAAC badge on right
  ctx.fillStyle = '#e11d74';
  ctx.beginPath();
  ctx.moveTo(816, 28);
  ctx.lineTo(944, 28);
  ctx.lineTo(990, 128);
  ctx.lineTo(944, 228);
  ctx.lineTo(816, 228);
  ctx.lineTo(770, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 76px Outfit, system-ui, sans-serif';
  ctx.fillText('A+', 880, 108);
  ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('NAAC', 880, 174);
  return finalize(c, aniso, 1, 1, true);
}

/** Bright silver-white reflective grid sheet/solar canopy roof matching ALL 3 U-quad buildings in attached drone photo */
function createWhiteGridRoof(aniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#dce3ec';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(955);
  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 512; x += 64) {
      const v = 212 + Math.floor((rand() - 0.5) * 16);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      ctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  ctx.strokeStyle = 'rgba(130,154,180,0.52)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  return finalize(c, aniso, 2, 2);
}

export function createCampusTextures(maxAnisotropy: number): CampusTextures {
  const t: CampusTextures = {
    grass: createGrass(maxAnisotropy),
    redEarth: createRedEarth(maxAnisotropy),
    asphalt: createAsphalt(maxAnisotropy, false),
    highway: createAsphalt(maxAnisotropy, true),
    paver: createPaver(maxAnisotropy),
    concrete: createConcrete(maxAnisotropy),
    stuccoCream: createStucco(maxAnisotropy),
    rtcYellowFacade: createRTCYellowFacade(maxAnisotropy),
    slatePeachFacade: createSlatePeachFacade(maxAnisotropy),
    taupeFacade: createTaupeFacade(maxAnisotropy),
    terracottaFacade: createTerracottaFacade(maxAnisotropy),
    pharmacyFacade: createPharmacyFacade(maxAnisotropy),
    newtonGreyFacade: createNewtonGreyFacade(maxAnisotropy),
    hostelFacade: createHostelFacade(maxAnisotropy),
    stackedStone: createStackedStone(maxAnisotropy),
    standingSeamRoof: createStandingSeamRoof(maxAnisotropy),
    muralWall: createMuralWall(maxAnisotropy),
    grandHallSign: createRathinamSign(maxAnisotropy, '#3a2b2b', '', false),
    researchSign: createRathinamSign(maxAnisotropy, '#232830', 'RESEARCH HUB', true),
    rtcSign: createRathinamSign(maxAnisotropy, '#8b4d22', 'TECHNICAL CAMPUS', true),
    footballPitch: createFootballPitch(maxAnisotropy),
    basketballCourt: createBasketballCourt(maxAnisotropy),
    turfStriped: createTurfStriped(maxAnisotropy),
    poolMosaic: createPoolMosaic(maxAnisotropy),
    cobbleOat: createCobbleOat(maxAnisotropy),
    corrugatedWall: createCorrugatedWall(maxAnisotropy),
    greenWhiteFence: createGreenWhiteFence(maxAnisotropy),
    solarPanel: createSolarPanel(maxAnisotropy),
    parkingLot: createParkingLot(maxAnisotropy),
    stoneBump: createStoneBump(maxAnisotropy),
    asphaltBump: createNoiseBump(maxAnisotropy, 901, 4, 4, 2),
    stuccoBump: createNoiseBump(maxAnisotropy, 902, 2, 2, 2),
    contactAo: createContactAo(maxAnisotropy),
    grandHallForecourt: createGrandHallForecourt(maxAnisotropy),
    badmintonMural: createBadmintonMural(maxAnisotropy),
    turfHeaderSign: createTurfBoard(maxAnisotropy, '#1e293b', 'FOOTBALL &', 'CRICKET TURF'),
    turfOrangeSign: createTurfBoard(maxAnisotropy, '#ea580c', 'FUTSAL TURF', 'RULES & TIMINGS'),
    rcasGlassSign: createRcasGlassSign(maxAnisotropy),
    redClayVolleyball: createRedClayVolleyball(maxAnisotropy),
    slateBlueTile: createSlateBlueTile(maxAnisotropy),
    mainGateDirectory: createMainGateDirectory(maxAnisotropy),
    mainGateBeamSign: createMainGateBeamSign(maxAnisotropy),
    rtcNaacSign: createRtcNaacSign(maxAnisotropy),
    whiteGridRoof: createWhiteGridRoof(maxAnisotropy),
    dispose: () => {
      Object.values(t).forEach((v) => {
        if (v instanceof THREE.Texture) v.dispose();
      });
    },
  };
  return t;
}
