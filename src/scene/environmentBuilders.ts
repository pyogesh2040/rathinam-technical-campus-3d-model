import * as THREE from 'three';
import { BUILDINGS, ROAD_POLYLINES, TREE_CLUSTERS } from '../data/campusData';
import { RoadPolyline } from '../types/campus';
import { CampusTextures } from './textures';

export interface AnimatedCar {
  mesh: THREE.Group;
  t: number;
  speed: number;
  laneOffset: number;
  dir: 1 | -1;
}

export interface RailwaySystem {
  curve: THREE.CatmullRomCurve3;
  trainGroup: THREE.Group;
  coaches: THREE.Group[];
  length: number;
}

export interface EnvironmentAssets {
  root: THREE.Group;
  highwayCurve: THREE.CatmullRomCurve3 | null;
  cars: AnimatedCar[];
  railway: RailwaySystem | null;
  lampBulbsMat: THREE.MeshStandardMaterial;
  dispose: () => void;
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

/** Build a smooth ground-hugging ribbon geometry along a CatmullRomCurve3 with clean UVs. */
function buildCurveRibbon(
  curve: THREE.CatmullRomCurve3,
  width: number,
  y: number,
  segments: number,
  uvLengthScale: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();

  let accumDist = 0;
  const prev = curve.getPointAt(0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tangent);
    tangent.y = 0;
    if (tangent.lengthSq() < 1e-6) tangent.set(0, 0, 1);
    tangent.normalize();
    right.crossVectors(up, tangent).normalize();

    if (i > 0) {
      accumDist += pt.distanceTo(prev);
      prev.copy(pt);
    }

    const hw = width * 0.5;
    // Left vertex
    positions.push(pt.x - right.x * hw, y, pt.z - right.z * hw);
    // Right vertex
    positions.push(pt.x + right.x * hw, y, pt.z + right.z * hw);

    const v = accumDist / uvLengthScale;
    uvs.push(0, v);
    uvs.push(1, v);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a raised thin rail strip offset sideways from a curve. */
function buildOffsetStrip(
  curve: THREE.CatmullRomCurve3,
  offsetX: number,
  stripWidth: number,
  yBottom: number,
  yTop: number,
  segments: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const hw = stripWidth * 0.5;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tangent);
    tangent.y = 0;
    tangent.normalize();
    right.crossVectors(up, tangent).normalize();

    const cx = pt.x + right.x * offsetX;
    const cz = pt.z + right.z * offsetX;
    positions.push(cx - right.x * hw, yTop, cz - right.z * hw);
    positions.push(cx + right.x * hw, yTop, cz + right.z * hw);

    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Suppress unused param warning while keeping signature expressive
  void yBottom;
  return geo;
}

function makeCurve(poly: RoadPolyline): THREE.CatmullRomCurve3 {
  const pts = poly.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', poly.kind === 'walkway' ? 0.15 : 0.45);
}

/** Distance from point (x,z) to line segment (ax,az)-(bx,bz). */
function distToSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(wx, wz);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

function isInsideBuilding(x: number, z: number, margin: number): boolean {
  for (const b of BUILDINGS) {
    const dx = x - b.x;
    const dz = z - b.z;
    // Exact inverse of Three.js +Y rotation: world (x',z') = (lx*c + lz*s, -lx*s + lz*c)
    const rot = -(b.rotationY ?? 0);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const lx = dx * cos + dz * sin;
    const lz = -dx * sin + dz * cos;
    if (Math.abs(lx) < b.width * 0.5 + margin && Math.abs(lz) < b.depth * 0.5 + margin) {
      return true;
    }
  }
  return false;
}

function isOnRoadOrRail(x: number, z: number, margin: number): boolean {
  for (const poly of ROAD_POLYLINES) {
    const half = poly.width * 0.5 + margin;
    for (let i = 1; i < poly.points.length; i++) {
      const [ax, az] = poly.points[i - 1];
      const [bx, bz] = poly.points[i];
      if (distToSeg(x, z, ax, az, bx, bz) < half) return true;
    }
  }
  return false;
}

function createLowPolyCar(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.45 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.6 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.1), bodyMat);
  chassis.position.y = 0.62;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 2.2), cabinMat);
  cabin.position.set(0, 1.24, -0.15);
  g.add(cabin);

  for (const sx of [-0.92, 0.92]) {
    for (const sz of [-1.25, 1.25]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 8), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, 0.32, sz);
      g.add(w);
    }
  }
  return g;
}

function createIndianTrain(): { trainGroup: THREE.Group; coaches: THREE.Group[]; windowMat: THREE.MeshStandardMaterial } {
  const trainGroup = new THREE.Group();
  const coaches: THREE.Group[] = [];
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    emissive: 0xfde68a,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });

  // 1 locomotive + 5 coaches
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    const isLoco = i === 0;
    const bodyColor = isLoco ? 0x1d4ed8 : 0x3b6ea5;
    const stripeColor = isLoco ? 0xf59e0b : 0xe2e8f0;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, isLoco ? 3.2 : 2.9, isLoco ? 13.5 : 15.0),
      new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.45, metalness: 0.25 }),
    );
    body.position.y = isLoco ? 2.2 : 2.05;
    c.add(body);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.66, 0.42, isLoco ? 13.5 : 15.0),
      new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.4 }),
    );
    stripe.position.y = 1.65;
    c.add(stripe);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.35, isLoco ? 13.2 : 14.8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 }),
    );
    roof.position.y = isLoco ? 3.92 : 3.62;
    c.add(roof);

    if (!isLoco) {
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.72, 12.6), windowMat);
      winBand.position.y = 2.45;
      c.add(winBand);
    } else {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.25), windowMat);
      cab.position.set(0, 2.8, 6.76);
      c.add(cab);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
      );
      lamp.position.set(0, 2.0, 6.8);
      c.add(lamp);
    }

    coaches.push(c);
    trainGroup.add(c);
  }
  return { trainGroup, coaches, windowMat };
}

/**
 * Builds the real-world surrounding context for Rathinam Techzone Campus:
 * Pollachi Salai (NH-83), Cochin–Salem Dual-Track Railway, Rathinam College Road,
 * Western Ghats horizon hills, Coimbatore neighborhood houses, instanced trees,
 * streetlamps, moving highway cars, and railway train.
 */
export function buildCampusEnvironment(
  tex: CampusTextures,
  castShadows: boolean,
): EnvironmentAssets {
  const root = new THREE.Group();
  root.name = 'campus_environment';

  const rand = mulberry32(202604);
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  // 1. Extended Coimbatore Ground Terrain (1600×1600)
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex.grass,
      color: 0xd9e0cf,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1600, 1600)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Subtle darker red-earth outer surroundings beyond campus
  const campusPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex.grass,
      color: 0xbad0a4,
      roughness: 0.95,
    }),
  );
  const campusPadShape = new THREE.Shape();
  campusPadShape.moveTo(-210, -145);
  campusPadShape.lineTo(255, -165);
  campusPadShape.lineTo(260, 250);
  campusPadShape.lineTo(-220, 240);
  campusPadShape.closePath();
  const campusPadGeo = trackGeo(new THREE.ShapeGeometry(campusPadShape));
  campusPadGeo.rotateX(-Math.PI / 2);
  const campusPad = new THREE.Mesh(campusPadGeo, campusPadMat);
  campusPad.position.y = 0.02;
  campusPad.receiveShadow = true;
  root.add(campusPad);

  // 2. Curved Roads, Highway, Walkways & Cochin–Salem Dual-Track Railway
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex.asphalt,
      bumpMap: tex.asphaltBump,
      bumpScale: 0.05,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const highwayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex.highway,
      bumpMap: tex.asphaltBump,
      bumpScale: 0.06,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const walkwayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex.paver,
      roughness: 0.84,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  // Fix texture repeat for ribbon UVs (repeat=1 because UVs themselves are scaled!)
  const hwTexClone = tex.highway.clone();
  hwTexClone.needsUpdate = true;
  hwTexClone.repeat.set(1, 1);
  highwayMat.map = hwTexClone;

  const rdTexClone = tex.asphalt.clone();
  rdTexClone.needsUpdate = true;
  rdTexClone.repeat.set(1, 1);
  roadMat.map = rdTexClone;

  const wkTexClone = tex.paver.clone();
  wkTexClone.needsUpdate = true;
  wkTexClone.repeat.set(1, 1);
  walkwayMat.map = wkTexClone;

  let highwayCurve: THREE.CatmullRomCurve3 | null = null;
  let railway: RailwaySystem | null = null;
  const lampBulbsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.05,
      roughness: 0.3,
    }),
  );

  const lampPositions: Array<{ x: number; z: number; rotY: number }> = [];

  for (const poly of ROAD_POLYLINES) {
    const curve = makeCurve(poly);
    const len = curve.getLength();

    if (poly.kind === 'highway') {
      highwayCurve = curve;
      const geo = trackGeo(buildCurveRibbon(curve, poly.width, 0.14, 96, 18));
      const mesh = new THREE.Mesh(geo, highwayMat);
      mesh.receiveShadow = true;
      root.add(mesh);

      // Solid 3D center median divider along Pollachi Salai
      const medMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }));
      const medGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.34, 4.6));
      const medCount = 92;
      const medInst = new THREE.InstancedMesh(medGeo, medMat, medCount);
      const md = new THREE.Object3D();
      const mp = new THREE.Vector3();
      const mt = new THREE.Vector3();
      for (let i = 0; i < medCount; i++) {
        const t = (i + 0.5) / medCount;
        curve.getPointAt(t, mp);
        curve.getTangentAt(t, mt);
        mt.y = 0;
        mt.normalize();
        md.position.set(mp.x, 0.24, mp.z);
        md.rotation.set(0, Math.atan2(mt.x, mt.z), 0);
        md.updateMatrix();
        medInst.setMatrixAt(i, md.matrix);
      }
      medInst.instanceMatrix.needsUpdate = true;
      medInst.computeBoundingSphere();
      root.add(medInst);
    } else if (poly.kind === 'road') {
      const segs = Math.max(24, Math.round(len / 4));
      const geo = trackGeo(buildCurveRibbon(curve, poly.width, 0.11, segs, 14));
      const mesh = new THREE.Mesh(geo, roadMat);
      mesh.receiveShadow = true;
      root.add(mesh);

      // Place campus streetlamps evenly along Rathinam College Road & main spines
      if (len > 90) {
        const count = Math.floor(len / 34);
        const up = new THREE.Vector3(0, 1, 0);
        const tan = new THREE.Vector3();
        const right = new THREE.Vector3();
        const pt = new THREE.Vector3();
        for (let i = 1; i < count; i++) {
          const t = i / count;
          curve.getPointAt(t, pt);
          curve.getTangentAt(t, tan);
          tan.y = 0;
          tan.normalize();
          right.crossVectors(up, tan).normalize();
          const side = i % 2 === 0 ? 1 : -1;
          const lx = pt.x + right.x * side * (poly.width * 0.5 + 1.3);
          const lz = pt.z + right.z * side * (poly.width * 0.5 + 1.3);
          if (!isInsideBuilding(lx, lz, 2)) {
            lampPositions.push({ x: lx, z: lz, rotY: Math.atan2(tan.x, tan.z) });
          }
        }
      }
    } else if (poly.kind === 'walkway') {
      const segs = Math.max(12, Math.round(len / 5));
      const geo = trackGeo(buildCurveRibbon(curve, poly.width, 0.09, segs, 6));
      const mesh = new THREE.Mesh(geo, walkwayMat);
      mesh.receiveShadow = true;
      root.add(mesh);
    } else if (poly.kind === 'railway') {
      // Ballast gravel bed
      const ballastMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x6b6761, roughness: 0.96, metalness: 0.02 }),
      );
      const ballastGeo = trackGeo(buildCurveRibbon(curve, poly.width + 5, 0.22, 110, 10));
      const ballast = new THREE.Mesh(ballastGeo, ballastMat);
      ballast.receiveShadow = true;
      root.add(ballast);

      // Shoulder darker gravel lip
      const baseGeo = trackGeo(buildCurveRibbon(curve, poly.width + 8.5, 0.08, 110, 10));
      const baseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.98 }));
      root.add(new THREE.Mesh(baseGeo, baseMat));

      // Dual steel tracks (4 continuous rails)
      const railMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.85 }),
      );
      for (const trackOffset of [-1.9, 1.9]) {
        for (const railSide of [-0.62, 0.62]) {
          const rGeo = trackGeo(buildOffsetStrip(curve, trackOffset + railSide, 0.14, 0.22, 0.38, 110));
          root.add(new THREE.Mesh(rGeo, railMat));
        }
      }

      // Instanced concrete sleepers across both tracks
      const sleeperCount = Math.floor(len / 2.1);
      const sleeperGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.34));
      const sleeperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a857e, roughness: 0.92 }));
      const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount * 2);
      const dummy = new THREE.Object3D();
      const up = new THREE.Vector3(0, 1, 0);
      const tan = new THREE.Vector3();
      const right = new THREE.Vector3();
      const pt = new THREE.Vector3();

      let sIdx = 0;
      for (let i = 0; i < sleeperCount; i++) {
        const t = (i + 0.5) / sleeperCount;
        curve.getPointAt(t, pt);
        curve.getTangentAt(t, tan);
        tan.y = 0;
        tan.normalize();
        right.crossVectors(up, tan).normalize();
        const yaw = Math.atan2(tan.x, tan.z);

        for (const trackOffset of [-1.9, 1.9]) {
          dummy.position.set(pt.x + right.x * trackOffset, 0.28, pt.z + right.z * trackOffset);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          sleepers.setMatrixAt(sIdx++, dummy.matrix);
        }
      }
      sleepers.instanceMatrix.needsUpdate = true;
      sleepers.computeBoundingSphere();
      root.add(sleepers);

      // Overhead steel catenary masts every ~44m
      const mastMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55, metalness: 0.65 }));
      const mastGeo = trackGeo(new THREE.BoxGeometry(0.26, 7.6, 0.26));
      const armGeo = trackGeo(new THREE.BoxGeometry(10.8, 0.22, 0.22));
      const mastCount = Math.floor(len / 44);
      for (let i = 1; i < mastCount; i++) {
        const t = i / mastCount;
        curve.getPointAt(t, pt);
        curve.getTangentAt(t, tan);
        tan.y = 0;
        tan.normalize();
        right.crossVectors(up, tan).normalize();
        const yaw = Math.atan2(tan.x, tan.z);

        const portal = new THREE.Group();
        portal.position.set(pt.x, 0, pt.z);
        portal.rotation.y = yaw;
        const leftM = new THREE.Mesh(mastGeo, mastMat);
        leftM.position.set(-5.2, 3.8, 0);
        portal.add(leftM);
        const rightM = new THREE.Mesh(mastGeo, mastMat);
        rightM.position.set(5.2, 3.8, 0);
        portal.add(rightM);
        const beam = new THREE.Mesh(armGeo, mastMat);
        beam.position.set(0, 7.4, 0);
        portal.add(beam);
        root.add(portal);
      }

      // Overhead catenary contact wires running smoothly along both tracks
      const wireMat = new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.6 });
      ownedMaterials.push(wireMat);
      for (const trackOffset of [-1.9, 1.9]) {
        const wPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          curve.getPointAt(t, pt);
          curve.getTangentAt(t, tan);
          tan.y = 0;
          tan.normalize();
          right.crossVectors(up, tan).normalize();
          wPts.push(new THREE.Vector3(pt.x + right.x * trackOffset, 7.25, pt.z + right.z * trackOffset));
        }
        const wGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(wPts));
        root.add(new THREE.Line(wGeo, wireMat));
      }

      // Express Train cruising along the railway line
      const { trainGroup, coaches } = createIndianTrain();
      root.add(trainGroup);
      railway = { curve, trainGroup, coaches, length: len };
    }
  }

  // 3. Instanced Streetlamps
  if (lampPositions.length > 0) {
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 6.4, 6));
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 }));
    const bulbGeo = trackGeo(new THREE.BoxGeometry(0.6, 0.18, 0.28));

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, lampBulbsMat, lampPositions.length);
    const dummy = new THREE.Object3D();

    lampPositions.forEach((lp, i) => {
      dummy.position.set(lp.x, 3.2, lp.z);
      dummy.rotation.set(0, lp.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lp.x, 6.45, lp.z);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    bulbs.instanceMatrix.needsUpdate = true;
    bulbs.computeBoundingSphere();
    root.add(poles, bulbs);
  }

  // 4. Moving Traffic on Pollachi Salai (NH-83)
  const cars: AnimatedCar[] = [];
  if (highwayCurve) {
    const carColors = [0xf8fafc, 0xdc2626, 0x334155, 0xeab308, 0x0284c7, 0xd1d5db, 0x16a34a, 0xea580c];
    for (let i = 0; i < 8; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const mesh = createLowPolyCar(carColors[i % carColors.length]);
      root.add(mesh);
      cars.push({
        mesh,
        t: (i / 8 + rand() * 0.06) % 1,
        speed: 0.032 + rand() * 0.018,
        laneOffset: dir === 1 ? 3.8 : -3.8,
        dir,
      });
    }
  }

  // 5. Lush Instanced Campus Trees (Rain Trees, Coconut Palms & Courtyard Shrubs)
  const raintreeTrunks: Array<{ x: number; z: number; s: number }> = [];
  const palmSpots: Array<{ x: number; z: number; s: number; rot: number }> = [];
  const shrubSpots: Array<{ x: number; z: number; s: number }> = [];

  for (const cl of TREE_CLUSTERS) {
    for (let i = 0; i < cl.count * 2; i++) {
      if (cl.species === 'raintree' && raintreeTrunks.filter((p) => Math.hypot(p.x - cl.x, p.z - cl.z) <= cl.radius).length >= cl.count) break;
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * cl.radius;
      const x = cl.x + Math.cos(ang) * dist;
      const z = cl.z + Math.sin(ang) * dist;
      if (isInsideBuilding(x, z, 3.8)) continue;
      if (isOnRoadOrRail(x, z, 2.5)) continue;

      if (cl.species === 'raintree') {
        raintreeTrunks.push({ x, z, s: 0.78 + rand() * 0.55 });
      } else if (cl.species === 'palm') {
        palmSpots.push({ x, z, s: 0.85 + rand() * 0.45, rot: rand() * Math.PI * 2 });
      } else {
        shrubSpots.push({ x, z, s: 0.65 + rand() * 0.5 });
      }
      if (i > cl.count * 1.6) break;
    }
  }

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  // Rain trees: multi-sphere organic canopy
  if (raintreeTrunks.length > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.58, 4.6, 6));
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.94 }));
    const crownGeo = trackGeo(new THREE.DodecahedronGeometry(3.6, 1));
    const crownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, raintreeTrunks.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, raintreeTrunks.length * 2);
    trunks.castShadow = castShadows;
    crowns.castShadow = castShadows;
    crowns.receiveShadow = true;

    const greens = [0x2f6834, 0x3a7a3e, 0x4b8744, 0x26592d, 0x558e4a];
    raintreeTrunks.forEach((tr, idx) => {
      dummy.position.set(tr.x, 2.3 * tr.s, tr.z);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(tr.s, tr.s, tr.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      // Lower wide canopy
      dummy.position.set(tr.x, 5.4 * tr.s, tr.z);
      dummy.scale.set(tr.s * 1.18, tr.s * 0.68, tr.s * 1.12);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx * 2, dummy.matrix);
      crowns.setColorAt(idx * 2, colorTmp.setHex(greens[Math.floor(rand() * greens.length)]));

      // Upper offset foliage tuft
      dummy.position.set(tr.x + (rand() - 0.5) * 1.4, 7.1 * tr.s, tr.z + (rand() - 0.5) * 1.4);
      dummy.scale.set(tr.s * 0.78, tr.s * 0.55, tr.s * 0.75);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx * 2 + 1, dummy.matrix);
      crowns.setColorAt(idx * 2 + 1, colorTmp.setHex(greens[Math.floor(rand() * greens.length)]));
    });
    trunks.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    crowns.computeBoundingSphere();
    root.add(trunks, crowns);
  }

  // Coconut palms
  if (palmSpots.length > 0) {
    const pTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 10.5, 6));
    const pTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f5b4a, roughness: 0.92 }));
    const frondGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.16, 4.8));
    const frondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7d3b, roughness: 0.86 }));

    const pTrunks = new THREE.InstancedMesh(pTrunkGeo, pTrunkMat, palmSpots.length);
    const fronds = new THREE.InstancedMesh(frondGeo, frondMat, palmSpots.length * 6);
    pTrunks.castShadow = castShadows;

    palmSpots.forEach((p, idx) => {
      dummy.position.set(p.x, 5.2 * p.s, p.z);
      dummy.rotation.set(0.06, p.rot, 0.04);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      pTrunks.setMatrixAt(idx, dummy.matrix);

      for (let f = 0; f < 6; f++) {
        const ang = p.rot + (f * Math.PI * 2) / 6;
        dummy.position.set(p.x + Math.cos(ang) * 1.9 * p.s, 10.1 * p.s, p.z + Math.sin(ang) * 1.9 * p.s);
        dummy.rotation.set(0.32, -ang + Math.PI / 2, 0);
        dummy.scale.set(p.s, p.s, p.s);
        dummy.updateMatrix();
        fronds.setMatrixAt(idx * 6 + f, dummy.matrix);
      }
    });
    pTrunks.instanceMatrix.needsUpdate = true;
    pTrunks.computeBoundingSphere();
    fronds.instanceMatrix.needsUpdate = true;
    fronds.computeBoundingSphere();
    root.add(pTrunks, fronds);
  }

  // Ornamental shrubs
  if (shrubSpots.length > 0) {
    const shGeo = trackGeo(new THREE.DodecahedronGeometry(1.15, 1));
    const shMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3c8542, roughness: 0.9 }));
    const shrubs = new THREE.InstancedMesh(shGeo, shMat, shrubSpots.length);
    shrubSpots.forEach((sh, i) => {
      dummy.position.set(sh.x, 0.55 * sh.s, sh.z);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(sh.s * 1.2, sh.s * 0.65, sh.s * 1.2);
      dummy.updateMatrix();
      shrubs.setMatrixAt(i, dummy.matrix);
    });
    shrubs.instanceMatrix.needsUpdate = true;
    shrubs.computeBoundingSphere();
    root.add(shrubs);
  }

  // Courtyard benches along key walkways (Research Hub, OAT, Football & Pool plaza)
  const benchPositions: Array<[number, number, number]> = [
    [28, 48, 0],
    [16, 48, 0],
    [-20, 67, 0],
    [12, 74, Math.PI],
    [-112, 118, Math.PI / 2],
    [-112, 156, Math.PI / 2],
    [146, 108, Math.PI / 2],
    [54, 96, Math.PI / 2],
  ];
  const benchSeatGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.14, 0.68));
  const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.48, 0.56));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.78 }));
  const legMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 }));
  for (const [bx, bz, rot] of benchPositions) {
    if (isInsideBuilding(bx, bz, 0.5)) continue;
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rot;
    const seat = new THREE.Mesh(benchSeatGeo, woodMat);
    seat.position.y = 0.52;
    bg.add(seat);
    for (const lx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(benchLegGeo, legMat);
      leg.position.set(lx, 0.24, 0);
      bg.add(leg);
    }
    root.add(bg);
  }

  // 6. Distant Coimbatore Low-Rise Surrounding Context Houses (East of NH-83 & outer edges)
  const ctxCount = 68;
  const ctxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const ctxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));
  const ctxMesh = new THREE.InstancedMesh(ctxGeo, ctxMat, ctxCount);
  const ctxColors = [0xd8d1c5, 0xc9b9a6, 0xbec7d1, 0xd6bfa9, 0x9aa5b1];

  let placedCtx = 0;
  for (let attempt = 0; attempt < 260 && placedCtx < ctxCount; attempt++) {
    // Cluster East across Pollachi Salai (Eachanari town context) & far North/South
    const zone = attempt % 3;
    let x = 0;
    let z = 0;
    if (zone === 0) {
      x = 315 + rand() * 115;
      z = -200 + rand() * 440;
    } else if (zone === 1) {
      x = -260 + rand() * 480;
      z = -280 - rand() * 90;
    } else {
      x = -260 + rand() * 520;
      z = 278 + rand() * 100;
    }
    if (isOnRoadOrRail(x, z, 10)) continue;
    const w = 10 + rand() * 14;
    const d = 10 + rand() * 16;
    const h = 5 + rand() * 11;
    dummy.position.set(x, h / 2, z);
    dummy.rotation.set(0, (rand() - 0.5) * 0.25, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    ctxMesh.setMatrixAt(placedCtx, dummy.matrix);
    ctxMesh.setColorAt(placedCtx, colorTmp.setHex(ctxColors[Math.floor(rand() * ctxColors.length)]));
    placedCtx++;
  }
  ctxMesh.count = placedCtx;
  ctxMesh.instanceMatrix.needsUpdate = true;
  if (ctxMesh.instanceColor) ctxMesh.instanceColor.needsUpdate = true;
  ctxMesh.computeBoundingSphere();
  root.add(ctxMesh);

  // 7. Distant Western Ghats Hills Backdrop (West / SW horizon seen behind Grand Hall & Football Ground!)
  const hillsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c756c,
      roughness: 0.98,
      metalness: 0.0,
    }),
  );
  const hillSpecs = [
    { x: -560, z: 40, r: 220, h: 115 },
    { x: -520, z: -200, r: 240, h: 98 },
    { x: -500, z: 270, r: 230, h: 122 },
    { x: -320, z: 480, r: 250, h: 105 },
    { x: -40, z: 540, r: 260, h: 88 },
    { x: -350, z: -480, r: 250, h: 82 },
  ];
  for (const hs of hillSpecs) {
    const hGeo = trackGeo(new THREE.ConeGeometry(hs.r, hs.h, 14));
    const hill = new THREE.Mesh(hGeo, hillsMat);
    hill.position.set(hs.x, hs.h * 0.36, hs.z);
    hill.scale.set(1.25, 1, 1.0);
    root.add(hill);
  }

  return {
    root,
    highwayCurve,
    cars,
    railway,
    lampBulbsMat,
    dispose: () => {
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
      hwTexClone.dispose();
      rdTexClone.dispose();
      wkTexClone.dispose();
    },
  };
}
