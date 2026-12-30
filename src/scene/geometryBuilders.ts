import * as THREE from 'three';
import { BuildingData } from '../types/campus';
import { CampusTextures } from './textures';

export interface AnimatedCampusParts {
  poolWaterMesh?: THREE.Mesh;
  emissiveMats: THREE.MeshStandardMaterial[];
}

function setShadow(mesh: THREE.Mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function mat(params: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial(params);
}

/** Soft radial ambient-occlusion contact apron beneath every building to eliminate floating illusion. */
function addContactAo(group: THREE.Group, w: number, d: number, tex: CampusTextures) {
  const aoGeo = new THREE.PlaneGeometry(w + 7, d + 7);
  aoGeo.rotateX(-Math.PI / 2);
  const ao = new THREE.Mesh(
    aoGeo,
    new THREE.MeshBasicMaterial({
      map: tex.contactAo,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  ao.position.y = 0.05;
  group.add(ao);
}

/** Glowing selection footprint ring underneath every landmark. */
function addSelectionRing(group: THREE.Group, w: number, d: number, colorHex: string) {
  const pad = 2.8;
  const shape = new THREE.Shape();
  const hw = w / 2 + pad;
  const hd = d / 2 + pad;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const inner = new THREE.Path();
  const iw = w / 2 + 0.8;
  const id = d / 2 + 0.8;
  inner.moveTo(-iw, -id);
  inner.lineTo(-iw, id);
  inner.lineTo(iw, id);
  inner.lineTo(iw, -id);
  inner.closePath();
  shape.holes.push(inner);

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  ring.position.y = 0.28;
  ring.name = 'selectionRing';
  group.add(ring);
}

function addHitProxy(group: THREE.Group, b: BuildingData) {
  const h = Math.max(5, b.height);
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(b.width + 1.5, h + 1.5, b.depth + 1.5),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  proxy.position.y = (h + 1.5) / 2;
  proxy.userData = { buildingId: b.id, isHitProxy: true };
  group.add(proxy);
}

/** Reusable glass entrance canopy + recessed double doors mounted flush on building exterior. */
function addEntranceVestibule(
  group: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  doorMat: THREE.Material,
  frameMat: THREE.Material,
  canopyMat: THREE.Material,
  castShadows: boolean,
  width = 5.4,
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const step = new THREE.Mesh(new THREE.BoxGeometry(width + 1.8, 0.36, 2.2), frameMat);
  step.position.set(0, 0.18, 1.0);
  step.receiveShadow = true;
  g.add(step);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(width, 3.2, 0.36), frameMat);
  doorFrame.position.set(0, 1.9, 0.08);
  g.add(doorFrame);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.55, 2.85, 0.42), doorMat);
  glass.position.set(0, 1.82, 0.09);
  g.add(glass);

  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.88, 0.48), frameMat);
  mullion.position.set(0, 1.82, 0.1);
  g.add(mullion);

  const canopy = setShadow(new THREE.Mesh(new THREE.BoxGeometry(width + 2.2, 0.28, 3.0), canopyMat), castShadows, true);
  canopy.position.set(0, 3.65, 1.45);
  g.add(canopy);

  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.3, 8), frameMat);
    post.position.set(sx * (width / 2 + 0.6), 1.85, 2.55);
    g.add(post);
  }
  group.add(g);
}

/** Reusable rooftop solar array unit for campus institutional blocks. */
function addRooftopSolar(group: THREE.Group, x: number, y: number, z: number, tex: CampusTextures, cols = 3) {
  const panelMat = mat({ map: tex.solarPanel, roughness: 0.24, metalness: 0.65 });
  const legMat = mat({ color: 0x64748b, roughness: 0.45, metalness: 0.72 });
  for (let i = 0; i < cols; i++) {
    const px = x + (i - (cols - 1) / 2) * 3.8;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.6), legMat);
    leg.position.set(px, y + 0.28, z);
    group.add(leg);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 2.2), panelMat);
    panel.position.set(px, y + 0.68, z);
    panel.rotation.x = 0.24;
    group.add(panel);
  }
}

/** Reusable rooftop overhead water tank + AC unit cluster. */
function addRooftopMechanical(group: THREE.Group, x: number, y: number, z: number, steelMat: THREE.Material) {
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.6, 10), mat({ color: 0xdbeafe, roughness: 0.55 }));
  tank.position.set(x, y + 0.8, z);
  group.add(tank);
  const ac = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.1), steelMat);
  ac.position.set(x + 2.1, y + 0.45, z);
  group.add(ac);
}

/**
 * Builds an individually modeled, photo-matched composite 3D THREE.Group for
 * every Rathinam Techzone Campus landmark. Grounded flush at y = 0 with contact AO.
 */
export function buildCampusBuilding(
  b: BuildingData,
  tex: CampusTextures,
  anim: AnimatedCampusParts,
  castShadows: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);
  if (b.rotationY) group.rotation.y = b.rotationY;
  group.name = `building_${b.id}`;
  group.userData = { buildingId: b.id };

  const darkRoofMat = mat({ color: 0x34383f, roughness: 0.76, metalness: 0.14 });
  const charcoalMat = mat({ color: 0x2c3138, roughness: 0.7, metalness: 0.22 });
  const concreteMat = mat({ map: tex.concrete, bumpMap: tex.stuccoBump, bumpScale: 0.08, roughness: 0.88, metalness: 0.04 });
  const creamMat = mat({ map: tex.stuccoCream, bumpMap: tex.stuccoBump, bumpScale: 0.05, roughness: 0.82, metalness: 0.02 });
  const whiteMat = mat({ color: 0xf1f5f9, roughness: 0.62, metalness: 0.05 });
  const steelMat = mat({ color: 0x94a3b8, roughness: 0.32, metalness: 0.78 });
  const plinthMat = mat({ color: 0x5c636c, roughness: 0.88, metalness: 0.05 });
  const blueGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d68a8,
    roughness: 0.12,
    metalness: 0.58,
    clearcoat: 0.92,
  });
  const darkGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x122236,
    roughness: 0.1,
    metalness: 0.65,
    clearcoat: 1,
  });

  // Add soft grounded contact shadow beneath buildings (skip open sports/gate/solar)
  if (!['football_ground', 'basketball_courts', 'main_gate', 'solar_parking'].includes(b.style)) {
    addContactAo(group, b.width, b.depth, tex);
  }

  switch (b.style) {
    case 'rtc_yellow_block': {
      // EXACT MATCH to attached aerial drone photo: U-quad back bar (pale yellow + burnt-orange left end) + bright silver-white grid solar roof + 6-col portico + sandy-ochre central courtyard!
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.8, 0.75, b.depth + 0.8), plinthMat);
      plinth.position.y = 0.375;
      plinth.receiveShadow = true;
      group.add(plinth);

      const wallMat = mat({ map: tex.rtcYellowFacade, bumpMap: tex.stuccoBump, bumpScale: 0.05, roughness: 0.68, metalness: 0.05 });
      anim.emissiveMats.push(wallMat);
      const body = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, 15.2, b.depth), wallMat), castShadows, true);
      body.position.y = 0.75 + 7.6;
      group.add(body);

      const slateFasciaMat = mat({ color: 0x3b4450, roughness: 0.56, metalness: 0.28 });
      const parapet = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.8, 1.35, b.depth + 0.8), slateFasciaMat), castShadows, true);
      parapet.position.y = 16.55;
      group.add(parapet);

      // Full bright silver-white grid solar canopy roof matching aerial drone photo
      const whiteRoofMat = mat({ map: tex.whiteGridRoof, roughness: 0.34, metalness: 0.24 });
      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width - 0.6, 0.55, b.depth - 0.6), whiteRoofMat), castShadows, true);
      roof.position.y = 17.15;
      group.add(roof);

      // Subtle corner stair tower elevations (burnt-orange left, muted sage-yellow right)
      const leftTower = setShadow(new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.9, b.depth - 1.2), mat({ color: 0x8b5e3c, roughness: 0.72 })), castShadows, true);
      leftTower.position.set(-(b.width / 2 - 3.6), 17.9, 0);
      group.add(leftTower);
      const rightTower = setShadow(new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.9, b.depth - 1.2), mat({ color: 0xaeb38c, roughness: 0.72 })), castShadows, true);
      rightTower.position.set(b.width / 2 - 3.6, 17.9, 0);
      group.add(rightTower);
      for (const sx of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.4, b.depth - 0.6), slateFasciaMat);
        cap.position.set(sx * (b.width / 2 - 3.6), 19.0, 0);
        group.add(cap);
      }

      // Centered white 6-column ground-floor entrance colonnade portico matching attached drone photo
      const porticoRoof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.55, 5.4), mat({ color: 0x9ca3af, roughness: 0.62 })), castShadows, true);
      porticoRoof.position.set(2.5, 4.45, b.depth / 2 + 2.5);
      group.add(porticoRoof);
      for (let i = 0; i < 6; i++) {
        const cx = -4.8 + i * 2.92;
        const col = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.45), whiteMat), castShadows, true);
        col.position.set(cx, 2.2, b.depth / 2 + 4.75);
        group.add(col);
      }
      const entryStep = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.28, 5.6), concreteMat);
      entryStep.position.set(2.5, 0.14, b.depth / 2 + 2.6);
      entryStep.receiveShadow = true;
      group.add(entryStep);

      // Flush dark RATHINaM entrance sign positioned just LEFT of the 6-column portico (exact match to drone photo)
      const signMat = mat({ map: tex.mainGateBeamSign, roughness: 0.35, emissive: 0x1e293b, emissiveIntensity: 0.16 });
      anim.emissiveMats.push(signMat);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.55), signMat);
      sign.position.set(-10.5, 5.4, b.depth / 2 + 0.14);
      group.add(sign);

      // Seamless sandy-ochre central courtyard floor extending forward between left & right L-wings (+Z = local depth into quad)
      const ochreMat = mat({ color: 0xd9a468, bumpMap: tex.asphaltBump, bumpScale: 0.03, roughness: 0.94 });
      const quadFloor = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.14, 38.0), ochreMat);
      quadFloor.position.set(-0.6, 0.07, b.depth / 2 + 19.0);
      quadFloor.receiveShadow = true;
      group.add(quadFloor);

      // Subtle painted concrete entry walkway apron at the front opening between the facing L-wings
      const walkApron = new THREE.Mesh(new THREE.BoxGeometry(32.0, 0.16, 12.0), concreteMat);
      walkApron.position.set(-0.6, 0.08, b.depth / 2 + 43.0);
      walkApron.receiveShadow = true;
      group.add(walkApron);
      // Black-and-white striped edge curb along walkway matching drone photo
      for (let sx = -14; sx <= 12; sx += 2.2) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.22, 0.45),
          (Math.round((sx + 14) / 2.2) % 2 === 0 ? whiteMat : charcoalMat),
        );
        stripe.position.set(sx, 0.15, b.depth / 2 + 37.2);
        group.add(stripe);
      }

      // Subtle curved dark-blue reflecting water rim in bottom entry plaza matching drone photo
      const poolArc = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 7.2, 0.18, 24, 1, false, -0.5, 1.4),
        mat({ color: 0x0e5b96, roughness: 0.12, metalness: 0.35 }),
      );
      poolArc.position.set(-14.0, 0.09, b.depth / 2 + 52.0);
      group.add(poolArc);

      // Two lush fan palm trees standing beside front corner of left L-wing (signature detail in drone photo!)
      const trunkMat = mat({ color: 0x6b5340, roughness: 0.92 });
      const palmMat = mat({ color: 0x2f7d32, roughness: 0.85, side: THREE.DoubleSide });
      for (const [px, pz, ph] of [[-18.0, b.depth / 2 + 42.5, 5.2], [-10.5, b.depth / 2 + 41.2, 4.4]]) {
        const trunk = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, ph, 7), trunkMat), castShadows, true);
        trunk.position.set(px, ph / 2, pz);
        group.add(trunk);
        for (let fi = 0; fi < 7; fi++) {
          const ang = (fi * Math.PI * 2) / 7;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 5), palmMat);
          frond.position.set(px + Math.cos(ang) * 1.4, ph + 0.1, pz + Math.sin(ang) * 1.4);
          frond.rotation.z = Math.cos(ang) * 1.15;
          frond.rotation.x = Math.sin(ang) * 1.15;
          group.add(frond);
        }
      }
      break;
    }

    case 'slate_peach_wing': {
      // RIGHT L-SHAPED WING enclosing the U-shaped Rathinam Quad (exact match to attached aerial drone photo!)
      const slateFasciaMat = mat({ color: 0x3b4450, roughness: 0.56, metalness: 0.28 });
      const taupeMidMat = mat({ color: 0xb09892, roughness: 0.8 });
      const whiteRoofMat = mat({ map: tex.whiteGridRoof, roughness: 0.34, metalness: 0.24 });
      const spMat = mat({ map: tex.slatePeachFacade, bumpMap: tex.stuccoBump, bumpScale: 0.04, roughness: 0.62, metalness: 0.12 });
      anim.emissiveMats.push(spMat);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.65, b.depth + 0.6), plinthMat);
      plinth.position.y = 0.325;
      plinth.receiveShadow = true;
      group.add(plinth);

      // Main long north-south bar along outer east road edge (+X)
      const mainMats = [spMat, taupeMidMat, darkRoofMat, darkRoofMat, taupeMidMat, taupeMidMat];
      const main = setShadow(new THREE.Mesh(new THREE.BoxGeometry(13.5, 15.8, b.depth), mainMats), castShadows, true);
      main.position.set(3.25, 0.65 + 7.9, 0);
      group.add(main);

      // Inner L-wing spur extending slightly west into courtyard at rear north edge
      const spur = setShadow(new THREE.Mesh(new THREE.BoxGeometry(10.0, 15.8, 12.5), taupeMidMat), castShadows, true);
      spur.position.set(-5.0, 0.65 + 7.9, -b.depth / 2 + 6.25);
      group.add(spur);
      for (const [sy, sx] of [[4.2, -10.06], [8.8, -10.06], [12.8, -10.06]]) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.72), blueGlassMat);
        slit.position.set(sx, sy, -b.depth / 2 + 4.5 + (sy === 8.8 ? 3.2 : 0));
        group.add(slit);
      }

      // Blank banded front end wall (+Z) facing camera: dark slate top fascia, taupe mid, crisp bright white lower base!
      const endTop = new THREE.Mesh(new THREE.BoxGeometry(13.7, 3.0, 0.35), slateFasciaMat);
      endTop.position.set(3.25, 15.4, b.depth / 2 + 0.08);
      group.add(endTop);
      const endBase = new THREE.Mesh(new THREE.BoxGeometry(13.7, 5.2, 0.35), whiteMat);
      endBase.position.set(3.25, 2.6, b.depth / 2 + 0.08);
      group.add(endBase);
      // Dark charcoal vertical corner cladding fins
      for (const sx of [-3.5, 10.0]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 16.4, 1.1), slateFasciaMat);
        fin.position.set(sx, 8.6, b.depth / 2 + 0.08);
        group.add(fin);
      }

      // Full bright silver-white grid solar roof wrapped in crisp charcoal-slate perimeter fascia
      const roofCap = setShadow(new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.75, b.depth + 0.8), slateFasciaMat), castShadows, true);
      roofCap.position.set(3.25, 16.65, 0);
      group.add(roofCap);
      const roofGrid = setShadow(new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.45, b.depth - 0.3), whiteRoofMat), castShadows, true);
      roofGrid.position.set(3.25, 17.08, 0);
      group.add(roofGrid);
      const spurCap = setShadow(new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.75, 13.1), slateFasciaMat), castShadows, true);
      spurCap.position.set(-5.0, 16.65, -b.depth / 2 + 6.25);
      group.add(spurCap);
      const spurGrid = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.45, 12.2), whiteRoofMat);
      spurGrid.position.set(-5.0, 17.08, -b.depth / 2 + 6.25);
      group.add(spurGrid);

      // Ground-floor AC condenser units tucked along roadside east face (+X)
      for (let z = -12; z <= 12; z += 6) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 1.2), whiteMat);
        ac.position.set(10.35, 1.1, z);
        group.add(ac);
      }
      break;
    }

    case 'taupe_l_wing': {
      // LEFT L-SHAPED WING mirroring Wing A across the sandy-ochre central courtyard (exact match to attached aerial drone photo!)
      const slateFasciaMat = mat({ color: 0x3b4450, roughness: 0.56, metalness: 0.28 });
      const taupeMidMat = mat({ color: 0xb09892, roughness: 0.8 });
      const whiteRoofMat = mat({ map: tex.whiteGridRoof, roughness: 0.34, metalness: 0.24 });
      const tMat = mat({ map: tex.taupeFacade, bumpMap: tex.stuccoBump, bumpScale: 0.05, roughness: 0.72 });
      anim.emissiveMats.push(tMat);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.65, b.depth + 0.6), plinthMat);
      plinth.position.y = 0.325;
      plinth.receiveShadow = true;
      group.add(plinth);

      // Main long north-south bar along outer west edge (-X)
      const mainMats = [taupeMidMat, tMat, darkRoofMat, darkRoofMat, taupeMidMat, taupeMidMat];
      const main = setShadow(new THREE.Mesh(new THREE.BoxGeometry(13.5, 15.8, b.depth), mainMats), castShadows, true);
      main.position.set(-3.25, 0.65 + 7.9, 0);
      group.add(main);

      // Inner L-wing spur extending east into courtyard at rear north edge
      const spur = setShadow(new THREE.Mesh(new THREE.BoxGeometry(10.0, 15.8, 12.5), taupeMidMat), castShadows, true);
      spur.position.set(5.0, 0.65 + 7.9, -b.depth / 2 + 6.25);
      group.add(spur);
      for (const [sy, sz] of [[4.2, -b.depth / 2 + 4.2], [8.8, -b.depth / 2 + 7.8], [12.8, -b.depth / 2 + 4.2]]) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.72), blueGlassMat);
        slit.position.set(10.06, sy, sz);
        group.add(slit);
      }

      // Blank banded front end wall (+Z) facing camera: slate top fascia, taupe mid, crisp bright white ground base + RCAS plaque!
      const endTop = new THREE.Mesh(new THREE.BoxGeometry(13.7, 3.0, 0.35), slateFasciaMat);
      endTop.position.set(-3.25, 15.4, b.depth / 2 + 0.08);
      group.add(endTop);
      const endBase = new THREE.Mesh(new THREE.BoxGeometry(13.7, 5.2, 0.35), whiteMat);
      endBase.position.set(-3.25, 2.6, b.depth / 2 + 0.08);
      group.add(endBase);
      for (const sx of [-10.0, 3.5]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 16.4, 1.1), slateFasciaMat);
        fin.position.set(sx, 8.6, b.depth / 2 + 0.08);
        group.add(fin);
      }
      // Subtle dark blue RCAS plaque matching bottom-left end wall in drone photo
      const rcasPlaque = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 0.16), mat({ color: 0x1e3a5f, roughness: 0.42 }));
      rcasPlaque.position.set(-7.6, 2.8, b.depth / 2 + 0.28);
      group.add(rcasPlaque);

      // Full bright silver-white grid solar roof wrapped in crisp charcoal-slate perimeter fascia
      const roofCap = setShadow(new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.75, b.depth + 0.8), slateFasciaMat), castShadows, true);
      roofCap.position.set(-3.25, 16.65, 0);
      group.add(roofCap);
      const roofGrid = setShadow(new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.45, b.depth - 0.3), whiteRoofMat), castShadows, true);
      roofGrid.position.set(-3.25, 17.08, 0);
      group.add(roofGrid);
      const spurCap = setShadow(new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.75, 13.1), slateFasciaMat), castShadows, true);
      spurCap.position.set(5.0, 16.65, -b.depth / 2 + 6.25);
      group.add(spurCap);
      const spurGrid = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.45, 12.2), whiteRoofMat);
      spurGrid.position.set(5.0, 17.08, -b.depth / 2 + 6.25);
      group.add(spurGrid);

      // Signature RATHINaM TECHNICAL CAMPUS / A+ NAAC rooftop board mounted right on inner notch fascia (exact drone photo placement!)
      const naacMat = mat({
        map: tex.rtcNaacSign,
        emissiveMap: tex.rtcNaacSign,
        emissive: 0xffffff,
        emissiveIntensity: 0.24,
        roughness: 0.3,
      });
      anim.emissiveMats.push(naacMat);
      const naacBoard = setShadow(new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.35, 0.36), naacMat), castShadows, true);
      naacBoard.position.set(5.0, 16.0, -b.depth / 2 + 12.85);
      group.add(naacBoard);
      break;
    }

    case 'terracotta_east_wing': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.6, b.depth + 0.6), plinthMat);
      plinth.position.y = 0.3;
      plinth.receiveShadow = true;
      group.add(plinth);

      const tcMat = mat({ map: tex.terracottaFacade, bumpMap: tex.stuccoBump, bumpScale: 0.06, roughness: 0.78 });
      const body = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, 11.8, b.depth), tcMat), castShadows, true);
      body.position.y = 0.6 + 5.9;
      group.add(body);
      const fascia = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.9, 0.7, b.depth + 0.9), whiteMat), castShadows, true);
      fascia.position.y = 12.6;
      group.add(fascia);
      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.3, 1.0, b.depth + 1.3), darkRoofMat), castShadows, true);
      roof.position.y = 13.4;
      group.add(roof);
      addEntranceVestibule(group, b.width / 2 + 0.05, 0, Math.PI / 2, darkGlassMat, whiteMat, darkRoofMat, castShadows, 4.8);
      addRooftopMechanical(group, 0, 13.9, -10, steelMat);
      break;
    }

    case 'pharmacy_block': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.65, b.depth + 0.6), plinthMat);
      plinth.position.y = 0.325;
      plinth.receiveShadow = true;
      group.add(plinth);

      const pMat = mat({ map: tex.pharmacyFacade, bumpMap: tex.stuccoBump, bumpScale: 0.04, roughness: 0.68 });
      const brownMat = mat({ color: 0x6b4b38, roughness: 0.74 });
      const yellowMat = mat({ color: 0xc8aa4f, roughness: 0.72 });

      // Main 4-storey wing kept flush within footprint b.width
      const wing = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width - 2, 14.8, b.depth - 0.8), pMat), castShadows, true);
      wing.position.set(1, 0.65 + 7.4, 0);
      group.add(wing);

      // Bold chocolate-brown L-frame corner portal with 4 deeply recessed square corridor openings (matches real_pharmacy.jpg)
      const frameV = setShadow(new THREE.Mesh(new THREE.BoxGeometry(3.4, 16.0, b.depth + 0.2), brownMat), castShadows, true);
      frameV.position.set(-2.5, 8.0, 0);
      group.add(frameV);
      for (let fl = 0; fl < 4; fl++) {
        const corridorVoid = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.85, 0.36), charcoalMat);
        corridorVoid.position.set(-2.5, 2.8 + fl * 3.55, b.depth / 2 + 0.04);
        group.add(corridorVoid);
      }
      const frameH = setShadow(new THREE.Mesh(new THREE.BoxGeometry(15.5, 1.8, b.depth + 0.2), brownMat), castShadows, true);
      frameH.position.set(-9, 15.6, 0);
      group.add(frameH);

      // Cream middle bay with paired narrow blue-tinted vertical slit windows
      const creamBay = setShadow(new THREE.Mesh(new THREE.BoxGeometry(10.2, 14.6, b.depth - 0.2), creamMat), castShadows, true);
      creamBay.position.set(-9.2, 7.3, 0);
      group.add(creamBay);
      for (let fl = 1; fl <= 3; fl++) {
        for (const ox of [-1.2, 1.2]) {
          const slitGlass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.45, 0.22), blueGlassMat);
          slitGlass.position.set(-7.6 + ox, fl * 3.55 + 0.7, b.depth / 2 - 0.04);
          group.add(slitGlass);
        }
      }

      // Projecting mustard-gold upper box kept strictly inside b.width (-19.6..-9.6)
      const box = setShadow(new THREE.Mesh(new THREE.BoxGeometry(10.0, 8.0, b.depth + 0.8), yellowMat), castShadows, true);
      box.position.set(-14.6, 10.6, 0.2);
      group.add(box);
      // 4 narrow vertical dark slit windows on left side
      for (let i = 0; i < 4; i++) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.3, 0.22), charcoalMat);
        slit.position.set(-18.6 + i * 1.05, 11.4, b.depth / 2 + 0.62);
        group.add(slit);
      }
      // 2 square dark louver windows in upper center
      for (const lx of [-13.4, -12.05]) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.22), charcoalMat);
        louver.position.set(lx, 12.6, b.depth / 2 + 0.62);
        group.add(louver);
      }
      // 2 stacked white casement windows on right side of mustard bay
      for (const wy of [9.6, 12.35]) {
        const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.75, 0.24), whiteMat);
        wFrame.position.set(-10.65, wy, b.depth / 2 + 0.61);
        group.add(wFrame);
        const wGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.42, 0.28), darkGlassMat);
        wGlass.position.set(-10.65, wy, b.depth / 2 + 0.62);
        group.add(wGlass);
      }

      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.65, b.depth), darkRoofMat), castShadows, true);
      roof.position.y = 15.8;
      group.add(roof);
      addEntranceVestibule(group, -9.2, b.depth / 2 - 0.08, 0, darkGlassMat, whiteMat, brownMat, castShadows, 5.2);
      addRooftopMechanical(group, 10, 16.1, -2, steelMat);
      break;
    }

    case 'newton_grey_tower': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.7, b.depth + 0.6), plinthMat);
      plinth.position.y = 0.35;
      plinth.receiveShadow = true;
      group.add(plinth);

      const nMat = mat({ map: tex.newtonGreyFacade, bumpMap: tex.stuccoBump, bumpScale: 0.04, roughness: 0.6 });
      anim.emissiveMats.push(nMat);
      const body = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, 19.0, b.depth), nMat), castShadows, true);
      body.position.y = 0.7 + 9.5;
      group.add(body);

      for (const sx of [-1, 1]) {
        const fin = setShadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 20.0, b.depth + 0.6), mat({ color: 0x565c66, roughness: 0.68 })), castShadows, true);
        fin.position.set(sx * (b.width / 2 - 1.1), 10.0, 0);
        group.add(fin);
      }
      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.4, 0.75, b.depth + 0.4), darkRoofMat), castShadows, true);
      roof.position.y = 20.0;
      group.add(roof);
      const mech = setShadow(new THREE.Mesh(new THREE.BoxGeometry(8, 2.6, 7), mat({ color: 0x94a3b8, roughness: 0.7 })), castShadows, true);
      mech.position.set(14, 21.65, -2);
      group.add(mech);
      addRooftopSolar(group, -10, 20.38, -2, tex, 4);
      addEntranceVestibule(group, 0, b.depth / 2 + 0.05, 0, darkGlassMat, whiteMat, charcoalMat, castShadows, 6.2);
      break;
    }

    case 'research_hub': {
      // EXACT MATCH to real_research_hub.jpg with tactile stackedStone bumpMap
      const apron = new THREE.Mesh(new THREE.BoxGeometry(b.width + 4.5, 0.16, b.depth + 6.5), concreteMat);
      apron.position.set(0, 0.08, 1.4);
      apron.receiveShadow = true;
      group.add(apron);

      const stoneMat = mat({
        map: tex.stackedStone,
        bumpMap: tex.stoneBump,
        bumpScale: 0.18,
        roughness: 0.88,
        metalness: 0.08,
      });
      const ground = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width - 2, 4.4, b.depth - 2), creamMat), castShadows, true);
      ground.position.y = 2.2;
      group.add(ground);

      // Asymmetric L-shaped dark charcoal stacked-stone parapet wall wrapping front/right corner
      const stoneFront = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.72, 5.4, 1.4), stoneMat), castShadows, true);
      stoneFront.position.set(3.2, 2.7, b.depth / 2 - 1.0);
      group.add(stoneFront);
      const stoneRightParapet = setShadow(new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.6, b.depth), stoneMat), castShadows, true);
      stoneRightParapet.position.set(b.width / 2 - 0.7, 4.8, 0);
      group.add(stoneRightParapet);
      const stoneCornerCap = setShadow(new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.5, 1.55), stoneMat), castShadows, true);
      stoneCornerCap.position.set(b.width / 2 - 3.6, 8.85, b.depth / 2 - 1.0);
      group.add(stoneCornerCap);

      // Crisp bright white front-right frame punched with 5 tall recessed vertical openings
      const frameBack = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.9, 0.6), whiteMat);
      frameBack.position.set(5.4, 2.05, b.depth / 2 - 0.15);
      group.add(frameBack);
      for (let i = 0; i < 5; i++) {
        const opening = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.95, 0.74), darkGlassMat);
        opening.position.set(1.3 + i * 2.05, 1.92, b.depth / 2 - 0.1);
        group.add(opening);
      }

      // Recessed double entrance doors + sloped concrete accessibility ramp & black handrail (front-left)
      const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.9, 0.4), darkGlassMat);
      leftDoor.position.set(-7.2, 1.65, b.depth / 2 - 0.92);
      group.add(leftDoor);
      const ramp = setShadow(new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.35, 2.1), concreteMat), castShadows, true);
      ramp.position.set(-7.2, 0.28, b.depth / 2 + 0.55);
      ramp.rotation.z = -0.07;
      group.add(ramp);
      const rampRail = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.08, 0.08), charcoalMat);
      rampRail.position.set(-7.2, 1.15, b.depth / 2 + 1.45);
      rampRail.rotation.z = -0.07;
      group.add(rampRail);
      for (const rx of [-9.4, -7.2, -5.0]) {
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), charcoalMat);
        rp.position.set(rx, 0.68, b.depth / 2 + 1.45);
        group.add(rp);
      }

      const upper = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width - 3, 3.4, b.depth - 3), darkGlassMat), castShadows, true);
      upper.position.set(0, 6.1, -0.5);
      group.add(upper);
      const canopy = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.4, 1.15, b.depth + 1.6), charcoalMat), castShadows, true);
      canopy.position.set(0, 8.2, 0.2);
      group.add(canopy);

      // Recessed square balcony alcove with cream columns & stainless-steel tube rail
      const balcSlab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.35, 3.0), whiteMat);
      balcSlab.position.set(-4, 4.5, b.depth / 2 - 0.5);
      group.add(balcSlab);
      for (const cx of [-9.4, 1.4]) {
        const bCol = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.3, 0.55), creamMat), castShadows, true);
        bCol.position.set(cx, 6.15, b.depth / 2 + 0.72);
        group.add(bCol);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.12, 0.12), steelMat);
      rail.position.set(-4, 5.45, b.depth / 2 + 0.85);
      group.add(rail);
      for (let px = -8.5; px <= 0.5; px += 2.25) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), steelMat);
        p.position.set(px, 5.0, b.depth / 2 + 0.85);
        group.add(p);
      }

      const signBoard = setShadow(new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.2, 0.6), charcoalMat), castShadows, true);
      signBoard.position.set(3.5, 9.7, b.depth / 2 - 1.2);
      group.add(signBoard);
      const signMat = mat({ map: tex.researchSign, emissive: 0x332208, emissiveIntensity: 0.22, roughness: 0.3 });
      anim.emissiveMats.push(signMat);
      const signFace = new THREE.Mesh(new THREE.PlaneGeometry(10.1, 2.0), signMat);
      signFace.position.set(3.5, 9.7, b.depth / 2 - 0.88);
      group.add(signFace);

      // Colorful 3D RATHINAM lawn letter accent blocks on low white base outside entrance
      const letterBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 0.9), whiteMat);
      letterBase.position.set(-4.75, 0.22, b.depth / 2 + 2.4);
      group.add(letterBase);
      const letterColors = [0x0284c7, 0xdc2626, 0x16a34a, 0xf59e0b, 0x9333ea, 0x0ea5e9, 0xea580c];
      letterColors.forEach((hex, idx) => {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, 0.42), mat({ color: hex, roughness: 0.42 }));
        blk.position.set(-8.2 + idx * 1.15, 0.98, b.depth / 2 + 2.4);
        group.add(blk);
      });

      // Circular Indian road sign ("SPEED LIMIT 20") beside lawn letters matching real_research_hub.jpg
      const speedPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 8), steelMat);
      speedPole.position.set(1.8, 1.2, b.depth / 2 + 2.6);
      group.add(speedPole);
      const speedRing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 24), mat({ color: 0xdc2626, roughness: 0.45 }));
      speedRing.rotation.x = Math.PI / 2;
      speedRing.position.set(1.8, 2.35, b.depth / 2 + 2.6);
      group.add(speedRing);
      const speedInner = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 24), whiteMat);
      speedInner.rotation.x = Math.PI / 2;
      speedInner.position.set(1.8, 2.35, b.depth / 2 + 2.6);
      group.add(speedInner);
      break;
    }

    case 'amphitheatre': {
      // EXACT MATCH to real_amphitheatre.jpg: circular cobble stage + 3 concentric white rings + terraced stone/grass seating + bollard lights
      const apron = new THREE.Mesh(new THREE.CylinderGeometry(14.0, 14.3, 0.16, 40), concreteMat);
      apron.position.y = 0.08;
      apron.receiveShadow = true;
      group.add(apron);

      const stage = new THREE.Mesh(
        new THREE.CircleGeometry(8.2, 40),
        mat({ map: tex.cobbleOat, roughness: 0.85 }),
      );
      stage.rotation.x = -Math.PI / 2;
      stage.position.y = 0.2;
      stage.receiveShadow = true;
      group.add(stage);

      const grassStepMat = mat({ color: 0x3b8a3e, roughness: 0.94 });
      for (let tier = 0; tier < 5; tier++) {
        const rIn = 8.5 + tier * 1.05;
        const rOut = rIn + 0.65;
        const grassOut = rIn + 1.05;
        const h = 0.42 + tier * 0.48;

        for (const [startA, lenA] of [
          [Math.PI * 0.18, Math.PI * 0.72],
          [Math.PI * 1.12, Math.PI * 0.72],
        ]) {
          const stepShape = new THREE.Shape();
          stepShape.absarc(0, 0, rOut, startA, startA + lenA, false);
          stepShape.absarc(0, 0, rIn, startA + lenA, startA, true);
          stepShape.closePath();
          const stepGeo = new THREE.ExtrudeGeometry(stepShape, { depth: h, bevelEnabled: false, curveSegments: 22 });
          stepGeo.rotateX(-Math.PI / 2);
          const step = setShadow(new THREE.Mesh(stepGeo, creamMat), castShadows, true);
          step.position.y = 0.16;
          group.add(step);

          const turfShape = new THREE.Shape();
          turfShape.absarc(0, 0, grassOut, startA, startA + lenA, false);
          turfShape.absarc(0, 0, rOut, startA + lenA, startA, true);
          turfShape.closePath();
          const turfGeo = new THREE.ExtrudeGeometry(turfShape, { depth: Math.max(0.18, h - 0.12), bevelEnabled: false, curveSegments: 22 });
          turfGeo.rotateX(-Math.PI / 2);
          const turf = new THREE.Mesh(turfGeo, grassStepMat);
          turf.position.y = 0.16;
          turf.receiveShadow = true;
          group.add(turf);
        }
      }

      // Tall crisp blank white retaining wall along left arc edge matching real_amphitheatre.jpg
      const wallShape = new THREE.Shape();
      wallShape.absarc(0, 0, 14.3, Math.PI * 0.92, Math.PI * 1.66, false);
      wallShape.absarc(0, 0, 13.8, Math.PI * 1.66, Math.PI * 0.92, true);
      wallShape.closePath();
      const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth: 4.1, bevelEnabled: false, curveSegments: 24 });
      wallGeo.rotateX(-Math.PI / 2);
      const wall = setShadow(new THREE.Mesh(wallGeo, whiteMat), castShadows, true);
      wall.position.y = 0.16;
      group.add(wall);

      // Short stepped cream border wall along road edge
      const roadWallShape = new THREE.Shape();
      roadWallShape.absarc(0, 0, 14.3, Math.PI * 0.12, Math.PI * 0.72, false);
      roadWallShape.absarc(0, 0, 13.9, Math.PI * 0.72, Math.PI * 0.12, true);
      roadWallShape.closePath();
      const roadWallGeo = new THREE.ExtrudeGeometry(roadWallShape, { depth: 1.45, bevelEnabled: false, curveSegments: 20 });
      roadWallGeo.rotateX(-Math.PI / 2);
      const roadWall = setShadow(new THREE.Mesh(roadWallGeo, creamMat), castShadows, true);
      roadWall.position.y = 0.16;
      group.add(roadWall);

      const bollardMat = mat({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.4 });
      anim.emissiveMats.push(bollardMat);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI * 2) / 6;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.0, 8), charcoalMat);
        post.position.set(Math.cos(ang) * 13.2, 0.65, Math.sin(ang) * 13.2);
        group.add(post);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 8), bollardMat);
        cap.position.set(Math.cos(ang) * 13.2, 1.25, Math.sin(ang) * 13.2);
        group.add(cap);
      }
      break;
    }

    case 'grand_hall': {
      // EXACT MATCH to real_grand_hall.jpg: wave-motif forecourt + red/blue/green cols 1-3 + fluted gold center pilasters + soffit LED strip
      const forecourt = new THREE.Mesh(
        new THREE.BoxGeometry(b.width + 10, 0.24, b.depth + 20),
        mat({ map: tex.grandHallForecourt, roughness: 0.86 }),
      );
      forecourt.position.set(0, 0.12, 7.5);
      forecourt.receiveShadow = true;
      group.add(forecourt);

      const hall = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width - 4, 9.2, b.depth - 10), creamMat), castShadows, true);
      hall.position.set(0, 4.72, -3.5);
      group.add(hall);

      // Left & right colorful cultural mural wings behind colonnade
      const mural = new THREE.Mesh(new THREE.PlaneGeometry(b.width - 6, 8.2), mat({ map: tex.muralWall, roughness: 0.72 }));
      mural.position.set(0, 4.45, b.depth / 2 - 8.42);
      group.add(mural);

      // Center cream-yellow bay with 6 tall vertical fluted white lit pilaster strips glowing warm gold
      const centerBay = new THREE.Mesh(new THREE.BoxGeometry(17.6, 8.2, 0.45), creamMat);
      centerBay.position.set(0, 4.35, b.depth / 2 - 8.32);
      group.add(centerBay);
      const fluteGlowMat = mat({ color: 0xfef9c3, emissive: 0xfbbf24, emissiveIntensity: 0.52, roughness: 0.32 });
      anim.emissiveMats.push(fluteGlowMat);
      for (let i = 0; i < 6; i++) {
        const px = -7.0 + i * 2.8;
        const flute = new THREE.Mesh(new THREE.BoxGeometry(0.42, 7.6, 0.22), fluteGlowMat);
        flute.position.set(px, 4.35, b.depth / 2 - 8.0);
        group.add(flute);
      }
      // Recessed double entrance doors centered below warm lit pilasters
      for (const dx of [-3.2, 0, 3.2]) {
        const dFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.2, 0.26), charcoalMat);
        dFrame.position.set(dx, 1.85, b.depth / 2 - 7.95);
        group.add(dFrame);
      }

      // Gently sloped burgundy-brown standing-seam roof resting cleanly ABOVE the columns/fascia
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-b.depth / 2 - 2.0, 0);
      roofShape.lineTo(b.depth / 2 + 2.0, 0);
      roofShape.lineTo(b.depth / 2 + 2.0, 1.15);
      roofShape.lineTo(0, 3.6);
      roofShape.lineTo(-b.depth / 2 - 2.0, 0.95);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: b.width + 4, bevelEnabled: false });
      roofGeo.translate(0, 0, -(b.width + 4) / 2);
      roofGeo.rotateY(Math.PI / 2);
      const roof = setShadow(new THREE.Mesh(roofGeo, mat({ map: tex.standingSeamRoof, roughness: 0.56, metalness: 0.38 })), castShadows, true);
      roof.position.set(0, 9.65, 0);
      group.add(roof);

      // Teal-blue front fascia band connecting colonnade cleanly beneath roof eaves
      const fasciaMat = mat({ color: 0x3b6778, roughness: 0.5 });
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(b.width + 4.4, 1.05, 0.85), fasciaMat);
      fascia.position.set(0, 9.45, b.depth / 2 + 1.85);
      group.add(fascia);

      // Subtle slightly flared lower left wing with teal-blue fascia band matching real_grand_hall.jpg
      const leftWingFascia = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.72, 1.2), fasciaMat);
      leftWingFascia.position.set(-b.width / 2 - 1.2, 8.75, b.depth / 2 + 2.05);
      leftWingFascia.rotation.z = 0.08;
      group.add(leftWingFascia);

      // Photo-matched column colors: index 1=RED, 2=BLUE, 3=GREEN, rest white
      const accentCols: Record<number, number> = { 1: 0xdc2626, 2: 0x2563eb, 3: 0x16a34a };
      const numCols = 14;
      for (let i = 0; i < numCols; i++) {
        const cx = -b.width / 2 + 2 + (i * (b.width - 4)) / (numCols - 1);
        const colColor = accentCols[i] ?? 0xf1f5f9;
        const col = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 9.0, 10), mat({ color: colColor, roughness: 0.46 })), castShadows, true);
        col.position.set(cx, 4.74, b.depth / 2 + 1.5);
        group.add(col);
      }

      // Bright white LED RATHINam GRAND HALL sign on right eaves fascia + continuous warm-gold soffit light strip
      const signMat = mat({
        map: tex.grandHallSign,
        emissiveMap: tex.grandHallSign,
        emissive: 0xffffff,
        emissiveIntensity: 0.42,
        roughness: 0.25,
      });
      anim.emissiveMats.push(signMat);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(24, 2.05, 0.45), signMat);
      sign.position.set(14, 11.35, b.depth / 2 + 1.8);
      group.add(sign);
      for (const sx of [4, 14, 24]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.35, 0.26), steelMat);
        leg.position.set(sx, 10.18, b.depth / 2 + 1.78);
        group.add(leg);
      }
      const soffitLed = new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, 0.26), fluteGlowMat);
      soffitLed.position.set(14, 9.02, b.depth / 2 + 2.24);
      group.add(soffitLed);
      break;
    }

    case 'solar_parking': {
      // Dedicated Solar Parking Plaza with PV carport canopies, stall lines, EV bollards & parked cars
      const lot = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, 0.16, b.depth),
        mat({ map: tex.parkingLot, bumpMap: tex.asphaltBump, bumpScale: 0.04, roughness: 0.88 }),
      );
      lot.position.y = 0.08;
      lot.receiveShadow = true;
      group.add(lot);

      const panelMat = mat({ map: tex.solarPanel, roughness: 0.24, metalness: 0.62 });
      const canopyFrame = mat({ color: 0x475569, roughness: 0.45, metalness: 0.7 });

      // 2 long angled solar PV carport rows spanning top & bottom parking bays
      for (const rz of [-b.depth * 0.3, b.depth * 0.3]) {
        for (const cx of [-16, -5.5, 5.5, 16]) {
          const col = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 0.45), canopyFrame), castShadows, true);
          col.position.set(cx, 2.2, rz);
          group.add(col);
          // V-brace diagonal arms
          for (const sz of [-1, 1]) {
            const brace = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.22), canopyFrame);
            brace.position.set(cx, 3.85, rz + sz * 1.1);
            brace.rotation.x = sz * 0.68;
            group.add(brace);
          }
        }
        const canopy = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width - 4, 0.2, 7.6), panelMat), castShadows, true);
        canopy.position.set(0, 4.65, rz);
        canopy.rotation.x = rz < 0 ? 0.14 : -0.14;
        group.add(canopy);
      }

      // EV charging bollards
      const evMat = mat({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.45 });
      anim.emissiveMats.push(evMat);
      for (const cx of [-12, 0, 12]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.35), whiteMat);
        post.position.set(cx, 0.75, -b.depth * 0.46);
        group.add(post);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.38), evMat);
        led.position.set(cx, 1.25, -b.depth * 0.46);
        group.add(led);
      }

      // Stylized parked cars under the solar bays
      const parkColors = [0xe2e8f0, 0x334155, 0x0284c7, 0xdc2626, 0x475569, 0xf8fafc, 0x0d9488];
      const spots: Array<[number, number]> = [
        [-18, -7.8], [-12, -7.8], [-6, -7.8], [6, -7.8], [18, -7.8],
        [-12, 7.8], [0, 7.8], [12, 7.8],
      ];
      spots.forEach(([sx, sz], i) => {
        const car = new THREE.Group();
        car.position.set(sx, 0.16, sz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 3.9), mat({ color: parkColors[i % parkColors.length], roughness: 0.36, metalness: 0.48 }));
        body.position.y = 0.55;
        car.add(body);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.58, 2.0), darkGlassMat);
        cab.position.set(0, 1.15, -0.1);
        car.add(cab);
        group.add(car);
      });
      break;
    }

    case 'it_park_glass': {
      // EXACT MATCH to real_rcas_glass.jpg (user-supplied photo): slanted mirror-glass curtain wall leaning toward Basketball Court,
      // wide overhanging white/silver roof slab, paired V-shaped white steel mega-columns, RATHINam signage, and stepped right wing!
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 2, 0.7, b.depth + 2), plinthMat);
      plinth.position.y = 0.35;
      plinth.receiveShadow = true;
      group.add(plinth);

      const silverMat = mat({ color: 0xd5dce4, roughness: 0.38, metalness: 0.35 });
      const darkFasciaMat = mat({ color: 0x2c292b, roughness: 0.65 });
      const mirrorGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0x1e5c78,
        roughness: 0.08,
        metalness: 0.78,
        clearcoat: 1,
      });
      const awningBlueMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        roughness: 0.1,
        metalness: 0.55,
        clearcoat: 0.95,
      });

      // Right-hand (west/-X when viewed from Basketball Court looking south) perpendicular stepped white & dark-glass wing
      const rightWing = setShadow(new THREE.Mesh(new THREE.BoxGeometry(17.5, 13.8, b.depth - 2), silverMat), castShadows, true);
      rightWing.position.set(-16.8, 0.7 + 6.9, 1.0);
      group.add(rightWing);
      const rightGlassBand = new THREE.Mesh(new THREE.BoxGeometry(16.6, 8.2, 0.55), mirrorGlassMat);
      rightGlassBand.position.set(-16.8, 7.6, -(b.depth - 2) / 2 + 0.9);
      group.add(rightGlassBand);
      // Cream penthouse top floor with square blue windows
      const penthouse = setShadow(new THREE.Mesh(new THREE.BoxGeometry(14.5, 3.6, b.depth - 5), creamMat), castShadows, true);
      penthouse.position.set(-16.8, 16.3, 2.5);
      group.add(penthouse);
      for (const px of [-21, -16.8, -12.6]) {
        const pw = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.6, 0.3), darkGlassMat);
        pw.position.set(px, 16.4, -(b.depth - 5) / 2 + 2.4);
        group.add(pw);
      }
      // White ground colonnade pillars beneath right wing
      for (const cx of [-23, -19, -15, -11]) {
        const cp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.4, 0.65), whiteMat);
        cp.position.set(cx, 2.4, -(b.depth - 2) / 2 + 0.85);
        group.add(cp);
      }

      // Left/center core behind slanted mirror-glass curtain wall (east/+X side when viewed from north)
      const backCore = setShadow(new THREE.Mesh(new THREE.BoxGeometry(33.5, 14.2, b.depth - 6), mat({ color: 0x646b75, roughness: 0.72 })), castShadows, true);
      backCore.position.set(8.8, 0.7 + 7.1, 3.0);
      group.add(backCore);
      // Low-sloped corrugated light-grey metal roof behind canopy + rotary turbo-vents
      const rearRoof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.8, 14.0), mat({ map: tex.corrugatedWall, color: 0xe2e8f0, roughness: 0.45, metalness: 0.42 })), castShadows, true);
      rearRoof.position.set(7.5, 15.6, 4.5);
      rearRoof.rotation.x = 0.08;
      group.add(rearRoof);
      for (let vi = 0; vi < 5; vi++) {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.65, 10), whiteMat);
        vent.position.set(-2.5 + vi * 5.2, 16.3, 4.5);
        group.add(vent);
      }
      // Tall white rooftop stair bulkhead on far east edge (+X)
      const stairBox = setShadow(new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.6, 6.2), whiteMat), castShadows, true);
      stairBox.position.set(22.2, 17.5, 4.0);
      group.add(stairBox);

      // Slanted outward-leaning mirror-glass curtain wall leaning TOWARD Basketball Court (-Z) — flush at base y = 0.7!
      const slantShape = new THREE.Shape();
      slantShape.moveTo(-6.2, 0);
      slantShape.lineTo(6.0, 0);
      slantShape.lineTo(6.0, 14.6);
      slantShape.lineTo(-9.6, 14.6);
      slantShape.closePath();
      const slantGeo = new THREE.ExtrudeGeometry(slantShape, { depth: 23.0, bevelEnabled: false });
      slantGeo.translate(0, 0, -11.5);
      slantGeo.rotateY(-Math.PI / 2); // maps shape x -> local z so front top (-9.6) leans OUTWARD toward north (-Z)!
      const slantGlass = setShadow(new THREE.Mesh(slantGeo, mirrorGlassMat), castShadows, true);
      slantGlass.position.set(4.5, 0.7, -1.8);
      group.add(slantGlass);

      // Mullion grid lines + scattered bright sky-blue tilted-open pop-out awning windows seated flush on slope
      const slope = -3.4 / 14.6;
      for (let fl = 0; fl < 3; fl++) {
        const y = 3.6 + fl * 3.8;
        const zLean = -8.0 + (y - 0.7) * slope;
        const zBand = -8.0 + (y + 1.65 - 0.7) * slope;
        const band = new THREE.Mesh(new THREE.BoxGeometry(23.1, 0.16, 0.25), charcoalMat);
        band.position.set(4.5, y + 1.65, zBand - 0.08);
        group.add(band);
        for (let col = 0; col < 7; col++) {
          const wx = -5.2 + col * 3.2;
          if ((fl * 7 + col) % 3 === 0 || (fl === 1 && col === 4) || (fl === 2 && col === 2)) {
            const pop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.35, 0.22), awningBlueMat);
            pop.position.set(wx, y, zLean - 0.36);
            pop.rotation.x = 0.58; // tilted sharply outward reflecting bright blue sky!
            group.add(pop);
          }
        }
      }

      // Dramatic overhanging flat white/silver roof slab spanning full front facade (left atrium + slanted mirror-glass wing)
      const canopySlab = setShadow(new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.9, 13.0), whiteMat), castShadows, true);
      canopySlab.position.set(8.2, 15.65, -7.2);
      group.add(canopySlab);

      // Dark fascia RATHINam / COLLEGE OF ARTS & SCIENCE sign facing north (-Z) toward Basketball Court behind left V-columns
      const signBand = setShadow(new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.3, 0.65), darkFasciaMat), castShadows, true);
      signBand.position.set(20.0, 13.5, -11.4);
      group.add(signBand);
      const signFaceMat = mat({ map: tex.rcasGlassSign, roughness: 0.35 });
      const signFace = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 2.95), signFaceMat);
      signFace.position.set(20.0, 13.5, -11.75);
      signFace.rotation.y = Math.PI;
      group.add(signFace);

      // Iconic paired white V-shaped angled steel mega-columns anchored at shared base pedestals
      const vPairs: Array<[number, number]> = [
        [23.2, -12.2],
        [16.2, -12.2],
        [-7.2, -12.2],
      ];
      const strutLen = 15.1;
      const strutHalf = strutLen / 2;
      const vAng = 0.14;
      for (const [vx, vz] of vPairs) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.95), plinthMat);
        base.position.set(vx, 0.95, vz);
        group.add(base);
        for (const side of [-1, 1]) {
          const strut = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, strutLen, 10), whiteMat), castShadows, true);
          strut.position.set(vx + side * strutHalf * Math.sin(vAng), 0.95 + strutHalf * Math.cos(vAng), vz);
          strut.rotation.z = -side * vAng;
          group.add(strut);
        }
      }

      // Open atrium ground entrance beneath the RATHINam fascia
      addEntranceVestibule(group, 20.0, -7.8, Math.PI, darkGlassMat, whiteMat, darkFasciaMat, castShadows, 6.2);
      break;
    }

    case 'basketball_courts': {
      // Wide warm terracotta / red-clay plaza matching real_rcas_glass.jpg (stays strictly inside x:83.5..152.5, z:126..174.5 roads!)
      const clayApron = new THREE.Mesh(
        new THREE.BoxGeometry(58, 0.18, 30),
        mat({ color: 0xcd774b, roughness: 0.94 }),
      );
      clayApron.position.set(9, 0.09, 0);
      clayApron.receiveShadow = true;
      group.add(clayApron);

      // Slate-blue & sand-ochre Basketball Court shifted slightly west inside plaza
      const court = new THREE.Mesh(
        new THREE.PlaneGeometry(b.width, b.depth),
        mat({ map: tex.basketballCourt, roughness: 0.72 }),
      );
      court.rotation.x = -Math.PI / 2;
      court.position.set(-2, 0.22, 0);
      court.receiveShadow = true;
      group.add(court);

      // Adjacent Red-Clay Volleyball Court with white painted lines, white poles & fine net matching real_rcas_glass.jpg
      const vbCourt = new THREE.Mesh(
        new THREE.PlaneGeometry(20, 11),
        mat({ map: tex.redClayVolleyball, roughness: 0.9 }),
      );
      vbCourt.rotation.x = -Math.PI / 2;
      vbCourt.position.set(27, 0.22, -2);
      vbCourt.receiveShadow = true;
      group.add(vbCourt);
      for (const pz of [-8.2, 4.2]) {
        const vbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.55, 8), whiteMat);
        vbPole.position.set(27, 1.35, pz);
        group.add(vbPole);
      }
      const vbNet = new THREE.Mesh(
        new THREE.PlaneGeometry(12.2, 1.05),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      );
      vbNet.rotation.y = Math.PI / 2;
      vbNet.position.set(27, 2.0, -2);
      group.add(vbNet);

      // Orange-red cantilevered stanchions with transparent glass backboards
      const orangeMat = mat({ color: 0xdc5e3a, roughness: 0.42, metalness: 0.35 });
      for (const sx of [-1, 1]) {
        const pole = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.6, 0.42), orangeMat), castShadows, true);
        pole.position.set(-2 + sx * (b.width / 2 - 1.8), 1.8, 0);
        group.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 0.32), orangeMat);
        arm.position.set(-2 + sx * (b.width / 2 - 2.6), 3.45, 0);
        group.add(arm);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 2.2), mat({ color: 0xe2e8f0, transparent: true, opacity: 0.58, roughness: 0.1 }));
        board.position.set(-2 + sx * (b.width / 2 - 3.6), 3.35, 0);
        group.add(board);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 6, 12), orangeMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(-2 + sx * (b.width / 2 - 4.05), 3.05, 0);
        group.add(rim);
      }

      // Low perimeter steel chain-link fence around entire red-clay sports plaza
      const fencePostMat = mat({ color: 0x334155, roughness: 0.5, metalness: 0.65 });
      const fenceMat = new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
      for (const sz of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(58, 3.2), fenceMat);
        w.position.set(9, 1.65, sz * 15.0);
        group.add(w);
        for (let px = -20; px <= 38; px += 9.5) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.4, 6), fencePostMat);
          post.position.set(px, 1.7, sz * 15.0);
          group.add(post);
        }
      }
      for (const sx of [-20, 38]) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.2), fenceMat);
        w.rotation.y = Math.PI / 2;
        w.position.set(sx, 1.65, 0);
        group.add(w);
      }

      const bench = setShadow(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.72, b.depth), concreteMat), castShadows, true);
      bench.position.set(-2 - b.width / 2 - 0.95, 0.36, 0);
      group.add(bench);
      break;
    }

    case 'football_ground': {
      const pitch = new THREE.Mesh(
        new THREE.PlaneGeometry(b.width, b.depth),
        mat({ map: tex.footballPitch, roughness: 0.92 }),
      );
      pitch.rotation.x = -Math.PI / 2;
      pitch.position.y = 0.08;
      pitch.receiveShadow = true;
      group.add(pitch);

      const postMat = whiteMat;
      const netMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.25, wireframe: true });
      for (const sx of [-1, 1]) {
        const gx = sx * (b.width * 0.45);
        for (const gz of [-3.9, 3.9]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 8), postMat);
          p.position.set(gx, 1.4, gz);
          group.add(p);
        }
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.9, 8), postMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.set(gx, 2.8, 0);
        group.add(bar);
        const net = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 7.8), netMat);
        net.position.set(gx + sx * 1.1, 1.4, 0);
        group.add(net);
      }

      // Corner flags
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), whiteMat);
          flagPole.position.set(sx * b.width * 0.455, 0.8, sz * b.depth * 0.43);
          group.add(flagPole);
          const flag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.04), mat({ color: 0xf59e0b }));
          flag.position.set(sx * b.width * 0.455 + 0.22, 1.45, sz * b.depth * 0.43);
          group.add(flag);
        }
      }

      // Signature green-and-white vertical striped boundary fence on west edge
      const fence = setShadow(new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 3.3, b.depth * 0.82),
        mat({ map: tex.greenWhiteFence, roughness: 0.65 }),
      ), castShadows, true);
      fence.position.set(-b.width / 2 - 1.0, 1.65, 0);
      group.add(fence);
      break;
    }

    case 'turf_arena': {
      const earth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 6, 0.18, b.depth + 6), mat({ map: tex.redEarth, roughness: 0.98 }));
      earth.position.y = 0.09;
      earth.receiveShadow = true;
      group.add(earth);

      const turf = new THREE.Mesh(new THREE.PlaneGeometry(28, 18), mat({ map: tex.turfStriped, roughness: 0.82 }));
      turf.rotation.x = -Math.PI / 2;
      turf.position.set(9, 0.22, 6);
      turf.receiveShadow = true;
      group.add(turf);

      const cageMat = mat({ color: 0x0d5c3a, roughness: 0.55, metalness: 0.5 });
      const meshWallMat = new THREE.MeshBasicMaterial({ color: 0x166534, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(18, 8.2), meshWallMat);
        w.rotation.y = Math.PI / 2;
        w.position.set(9 + sx * 14.2, 4.2, 6);
        group.add(w);
      }
      for (const sz of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(28.4, 8.2), meshWallMat);
        w.position.set(9, 4.2, 6 + sz * 9.2);
        group.add(w);
      }
      // Low concrete curb border (0.35m) around turf cage perimeter matching real_turf.jpg
      for (const sz of [-1, 1]) {
        const curbZ = new THREE.Mesh(new THREE.BoxGeometry(28.8, 0.35, 0.42), concreteMat);
        curbZ.position.set(9, 0.35, 6 + sz * 9.2);
        group.add(curbZ);
      }
      for (const sx of [-1, 1]) {
        const curbX = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 18.8), concreteMat);
        curbX.position.set(9 + sx * 14.2, 0.35, 6);
        group.add(curbX);
      }

      // Top cross-beams + double-rail ladder-style emerald-green bracing posts + inward-angled LED floodlights
      for (const px of [-5, 2, 9, 16, 23]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 18.6), cageMat);
        beam.position.set(px, 8.5, 6);
        group.add(beam);
        for (const pz of [-3.2, 15.2]) {
          // Double-rail ladder post
          for (const ox of [-0.18, 0.18]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 8.5, 0.14), cageMat);
            post.position.set(px + ox, 4.35, pz);
            group.add(post);
          }
          for (let ry = 1.6; ry <= 7.8; ry += 1.55) {
            const rung = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.1), cageMat);
            rung.position.set(px, ry, pz);
            group.add(rung);
          }
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.34), mat({ color: 0xf8fafc, emissive: 0xfef9c3, emissiveIntensity: 0.4 }));
          anim.emissiveMats.push(lamp.material as THREE.MeshStandardMaterial);
          lamp.position.set(px, 8.85, pz);
          lamp.rotation.x = pz < 6 ? 0.45 : -0.45;
          group.add(lamp);
        }
      }

      // Adjacent corrugated-grey Indoor Badminton Hall with athlete silhouette mural facing the turf
      const hallMats = [
        mat({ map: tex.badmintonMural, roughness: 0.54, metalness: 0.38 }), // +X faces turf
        mat({ map: tex.corrugatedWall, roughness: 0.52, metalness: 0.48 }),
        darkRoofMat,
        darkRoofMat,
        mat({ map: tex.corrugatedWall, roughness: 0.52, metalness: 0.48 }),
        mat({ map: tex.corrugatedWall, roughness: 0.52, metalness: 0.48 }),
      ];
      const hall = setShadow(new THREE.Mesh(new THREE.BoxGeometry(20, 9.2, 28), hallMats), castShadows, true);
      hall.position.set(-15.5, 4.6, -2);
      group.add(hall);
      const hallRoof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(21.4, 1.0, 29.2), darkRoofMat), castShadows, true);
      hallRoof.position.set(-15.5, 9.6, -2);
      group.add(hallRoof);
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 0.35), steelMat);
      shutter.position.set(-15.5, 2.1, 12.05);
      group.add(shutter);

      // Mounted FOOTBALL & CRICKET TURF header sign & orange FUTSAL TURF corner board
      const headerSign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.5, 0.22), mat({ map: tex.turfHeaderSign, roughness: 0.45 }));
      headerSign.position.set(2.0, 7.6, 15.35);
      group.add(headerSign);
      const infoBoard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 2.2), mat({ map: tex.turfOrangeSign, roughness: 0.45 }));
      infoBoard.position.set(-5.35, 1.85, 14.5);
      group.add(infoBoard);
      break;
    }

    case 'swimming_pool_covered': {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.36, b.depth), mat({ color: 0x9b704e, roughness: 0.72 }));
      slab.position.y = 0.18;
      slab.receiveShadow = true;
      group.add(slab);

      const basin = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.46, 11.4), concreteMat);
      basin.position.set(0, 0.25, 0);
      group.add(basin);

      // Rich warm wood-tile deck plank strip along right side matching real_pool.jpg
      const woodDeck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, b.depth - 0.6), mat({ color: 0x7c4d2e, roughness: 0.68 }));
      woodDeck.position.set(b.width / 2 - 2.1, 0.44, 0);
      woodDeck.receiveShadow = true;
      group.add(woodDeck);

      const waterMat = new THREE.MeshPhysicalMaterial({
        map: tex.poolMosaic,
        emissiveMap: tex.poolMosaic,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.22,
        clearcoat: 1,
      });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(21.2, 10.2), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.5, 0);
      anim.poolWaterMesh = water;
      anim.emissiveMats.push(waterMat);
      group.add(water);

      // Subtle floating lane ropes across pool length
      for (const lz of [-2.4, 0, 2.4]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 20.6, 6), mat({ color: lz === 0 ? 0xf59e0b : 0xf8fafc }));
        rope.rotation.z = Math.PI / 2;
        rope.position.set(0, 0.54, lz);
        group.add(rope);
      }

      for (const sx of [-12, -6, 0, 6, 12]) {
        for (const sz of [-7.8, 7.8]) {
          const col = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.2, 0.85), whiteMat), castShadows, true);
          col.position.set(sx, 3.1, sz);
          group.add(col);
        }
      }
      const claddingMat = mat({ map: tex.corrugatedWall, color: 0xe2e8f0, transparent: true, opacity: 0.62, roughness: 0.35, side: THREE.DoubleSide });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 5.4), claddingMat);
      backWall.position.set(0, 3.0, -7.8);
      group.add(backWall);

      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 1, 0.65, b.depth + 1), whiteMat), castShadows, true);
      roof.position.y = 6.4;
      group.add(roof);

      // 2 curved stainless entry ladders anchored cleanly into deck matching real_pool.jpg
      for (const lx of [5.5, 9.8]) {
        for (const oz of [-0.52, 0.52]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8), steelMat);
          leg.position.set(lx, 0.9, 5.5 + oz);
          group.add(leg);
        }
        const topRail = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 6, 12, Math.PI), steelMat);
        topRail.rotation.y = Math.PI / 2;
        topRail.position.set(lx, 1.5, 5.5);
        group.add(topRail);
      }
      break;
    }

    case 'science_lab': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.6, b.depth + 0.6), plinthMat);
      plinth.position.y = 0.3;
      plinth.receiveShadow = true;
      group.add(plinth);

      const body = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, 12.2, b.depth), mat({ map: tex.newtonGreyFacade, bumpMap: tex.stuccoBump, bumpScale: 0.04, roughness: 0.64 })), castShadows, true);
      body.position.y = 0.6 + 6.1;
      group.add(body);
      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.8, 0.85, b.depth + 0.8), darkRoofMat), castShadows, true);
      roof.position.y = 13.1;
      group.add(roof);
      const band = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.35, 0.6, b.depth + 0.35), mat({ color: 0x6366f1, roughness: 0.45 }));
      band.position.y = 12.4;
      group.add(band);
      addEntranceVestibule(group, 0, b.depth / 2 + 0.05, 0, darkGlassMat, whiteMat, charcoalMat, castShadows, 5.4);
      addRooftopMechanical(group, -6, 13.5, -4, steelMat);
      addRooftopSolar(group, 5, 13.5, 4, tex, 3);
      break;
    }

    case 'kpm_school': {
      const wall = mat({ map: tex.taupeFacade, bumpMap: tex.stuccoBump, bumpScale: 0.04, roughness: 0.72 });
      const rTile = mat({ color: 0xa25236, roughness: 0.78 });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.16, b.depth), concreteMat);
      pad.position.y = 0.08;
      pad.receiveShadow = true;
      group.add(pad);

      const w1 = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, 8.6, 13), wall), castShadows, true);
      w1.position.set(0, 4.3, -11.5);
      group.add(w1);
      const r1 = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.2, 1.2, 14.2), rTile), castShadows, true);
      r1.position.set(0, 9.2, -11.5);
      group.add(r1);
      for (const sx of [-15.5, 15.5]) {
        const w = setShadow(new THREE.Mesh(new THREE.BoxGeometry(13, 8.2, 22), wall), castShadows, true);
        w.position.set(sx, 4.1, 6.5);
        group.add(w);
        const r = setShadow(new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.1, 23.2), rTile), castShadows, true);
        r.position.set(sx, 8.7, 6.5);
        group.add(r);
      }
      addEntranceVestibule(group, 0, -5.0, 0, darkGlassMat, whiteMat, rTile, castShadows, 5.2);
      break;
    }

    case 'boys_hostel':
    case 'girls_hostel': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.6, 0.6, b.depth + 0.6), plinthMat);
      plinth.position.y = 0.3;
      plinth.receiveShadow = true;
      group.add(plinth);

      const hMat = mat({ map: tex.hostelFacade, bumpMap: tex.stuccoBump, bumpScale: 0.04, roughness: 0.72 });
      const body = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height - 1.8, b.depth), hMat), castShadows, true);
      body.position.y = 0.6 + (b.height - 1.8) / 2;
      group.add(body);
      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 1.0, 0.95, b.depth + 1.0), darkRoofMat), castShadows, true);
      roof.position.y = b.height - 0.8;
      group.add(roof);

      // Projecting residential floor balcony ledges along front face
      for (let fl = 1; fl <= 3; fl++) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.4, 0.25, 1.1), whiteMat);
        balc.position.set(0, fl * 3.8 + 0.6, b.depth / 2 + 0.45);
        group.add(balc);
      }
      addEntranceVestibule(group, 0, b.depth / 2 + 0.05, 0, darkGlassMat, whiteMat, darkRoofMat, castShadows, 5.0);

      // Rooftop solar water heater tanks
      for (const sz of [-8, 0, 8]) {
        if (Math.abs(sz) > b.depth / 2 - 4) continue;
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 3.6, 10), steelMat);
        tank.rotation.z = Math.PI / 2;
        tank.position.set(0, b.height + 0.35, sz);
        group.add(tank);
      }
      break;
    }

    case 'food_court': {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(b.width + 4, 0.16, b.depth + 6), mat({ map: tex.paver, roughness: 0.84 }));
      deck.position.set(0, 0.08, 1.8);
      deck.receiveShadow = true;
      group.add(deck);

      const base = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width, 5.2, b.depth), creamMat), castShadows, true);
      base.position.y = 2.7;
      group.add(base);
      const roof = setShadow(new THREE.Mesh(new THREE.BoxGeometry(b.width + 2.8, 0.72, b.depth + 2.8), charcoalMat), castShadows, true);
      roof.position.y = 5.65;
      group.add(roof);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(b.width + 3.0, 0.52, b.depth + 3.0), mat({ color: 0xea580c, roughness: 0.4 }));
      stripe.position.y = 5.3;
      group.add(stripe);

      // Outdoor cafe umbrellas & tables on front paved terrace
      const umbColors = [0xea580c, 0x0d9488, 0xf59e0b];
      for (let i = 0; i < 3; i++) {
        const ux = -7 + i * 7;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), steelMat);
        pole.position.set(ux, 1.5, -b.depth / 2 - 2.0);
        group.add(pole);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.65, 8), mat({ color: umbColors[i], roughness: 0.7 }));
        cap.position.set(ux, 3.05, -b.depth / 2 - 2.0);
        group.add(cap);
      }
      addEntranceVestibule(group, 0, -b.depth / 2 - 0.05, Math.PI, darkGlassMat, whiteMat, charcoalMat, castShadows, 4.8);
      break;
    }

    case 'main_gate': {
      // EXACT MATCH to real_main_gate.jpg: slate-blue tiled monument wall + 7-line institutional directory +
      // triple colored cylindrical pillars (orange/blue/green) + cantilevered white louvered canopy + RATHINaM overhead beam!
      const slateTileMat = mat({ map: tex.slateBlueTile, roughness: 0.56, metalness: 0.22 });
      const canopyMat = mat({ color: 0xe6e4de, roughness: 0.62 });
      const curbMat = mat({ color: 0x9ca3af, roughness: 0.85 });

      // Left monument monolith wall (+Z side when looking west from Pollachi Salai into campus)
      const wallH = 10.6;
      const wallW = 10.4;
      const wallBody = setShadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, wallH, wallW), slateTileMat), castShadows, true);
      wallBody.position.set(0, wallH / 2, 11.4);
      group.add(wallBody);
      // Slight stepped accent slab extending behind upper left of monument wall
      const wallStep = setShadow(new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 2.6), mat({ color: 0x7a8a99, roughness: 0.68 })), castShadows, true);
      wallStep.position.set(-0.6, 5.2, 17.0);
      group.add(wallStep);

      // 3-ring logo & 7-institution directory panel facing east (+X) toward Pollachi Salai highway
      const dirMat = mat({ map: tex.mainGateDirectory, roughness: 0.42 });
      const dirFace = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), dirMat);
      dirFace.position.set(1.33, 5.6, 11.4);
      dirFace.rotation.y = Math.PI / 2;
      group.add(dirFace);

      // Dark stone waterfall fountain feature embedded along lower-right edge of monument wall
      const fountain = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 3.2), mat({ color: 0x26292e, roughness: 0.45, metalness: 0.3 }));
      fountain.position.set(1.45, 2.0, 8.2);
      group.add(fountain);
      const waterBasin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 3.8), mat({ color: 0x0284c7, roughness: 0.16, metalness: 0.4 }));
      waterBasin.position.set(1.85, 0.48, 8.2);
      group.add(waterBasin);

      // Signature TRIPLE-COLORED cylindrical gate pillars (terracotta-orange, sky-blue, lime-green)
      const pillarSpecs: Array<[number, number]> = [
        [5.7, 0xc9835b], // terracotta-orange
        [4.55, 0x0284c7], // bright sky-blue
        [3.4, 0x5ea832], // vibrant lime-green
      ];
      for (const [pz, hex] of pillarSpecs) {
        const cyl = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 9.8, 16), mat({ color: hex, roughness: 0.38, metalness: 0.18 })), castShadows, true);
        cyl.position.set(0.35, 4.9, pz);
        group.add(cyl);
        // Short steel collar cap joining pillar to overhead louvered canopy
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 10), steelMat);
        neck.position.set(0.35, 10.1, pz);
        group.add(neck);
      }

      // Matching right slate-blue tiled stone pier (-Z north side across vehicular opening)
      const rightPier = setShadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, 9.8, 3.2), slateTileMat), castShadows, true);
      rightPier.position.set(0, 4.9, -10.8);
      group.add(rightPier);

      // Overhead dark slate-blue bridge beam bearing RATHINaM + tri-color bar (both highway & campus sides)
      const beamSpan = 16.4;
      const beam = setShadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.05, beamSpan), slateTileMat), castShadows, true);
      beam.position.set(0, 9.0, -2.5);
      group.add(beam);
      const beamSignMat = mat({
        map: tex.mainGateBeamSign,
        emissiveMap: tex.mainGateBeamSign,
        emissive: 0xffffff,
        emissiveIntensity: 0.25,
        roughness: 0.32,
      });
      anim.emissiveMats.push(beamSignMat);
      for (const dir of [-1, 1]) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 1.9), beamSignMat);
        sign.position.set(dir * 1.23, 9.0, -2.5);
        sign.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        group.add(sign);
      }

      // Cantilevered wide white LOUVERED pergola canopy spanning above triple columns & entire gate opening
      const canopyLen = 22.8;
      const canopyDepth = 5.4;
      const canopyY = 10.65;
      // Front & rear white fascia perimeter beams
      for (const ox of [-canopyDepth / 2 + 0.3, canopyDepth / 2 - 0.3]) {
        const sideBeam = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.72, canopyLen), canopyMat), castShadows, true);
        sideBeam.position.set(ox, canopyY, -0.4);
        group.add(sideBeam);
      }
      // Open individual white structural cross-ribs/louvers showing sky underneath
      for (let lz = -11.4; lz <= 10.6; lz += 1.05) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(canopyDepth - 0.4, 0.42, 0.22), canopyMat);
        rib.position.set(0, canopyY, lz);
        group.add(rib);
      }

      // Low curved/angled grey concrete planter wall wrapping monument base + lush ornamental shrubs
      const planter = setShadow(new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 13.4), curbMat), castShadows, true);
      planter.position.set(1.55, 0.525, 10.0);
      group.add(planter);
      const bushMat = mat({ color: 0x2e6f32, roughness: 0.9 });
      for (const [bx, bz, br] of [
        [2.2, 13.6, 0.95], [2.2, 11.2, 0.85], [2.1, 6.2, 0.78], [2.1, 4.0, 0.72],
        [1.9, -10.8, 0.85],
      ]) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), bushMat);
        bush.position.set(bx, 1.35, bz);
        bush.scale.set(1, 0.72, 1);
        group.add(bush);
      }

      // Crisp white zebra crosswalk stripes across clear vehicular drive opening (-9.0..+2.6)
      for (let cz = -8.2; cz <= 2.2; cz += 1.65) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.72), whiteMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(2.4, 0.14, cz);
        group.add(stripe);
      }

      // Guardhouse booth tucked neatly inside gate behind right pier
      const booth = setShadow(new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 3.4), creamMat), castShadows, true);
      booth.position.set(-3.8, 1.5, -10.4);
      group.add(booth);
      break;
    }
  }

  addSelectionRing(group, b.width, b.depth, b.mapColor);
  addHitProxy(group, b);
  return group;
}
