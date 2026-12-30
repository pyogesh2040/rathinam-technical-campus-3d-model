import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Navigation,
} from 'lucide-react';
import { BUILDINGS, CATEGORIES } from '../data/campusData';
import { BuildingData, ComputedRoute, LightingPreset, ViewMode } from '../types/campus';
import { createCampusTextures } from '../scene/textures';
import { AnimatedCampusParts, buildCampusBuilding } from '../scene/geometryBuilders';
import { buildCampusEnvironment } from '../scene/environmentBuilders';
import { findNearestBuilding } from '../utils/pathfinding';

export interface Campus3DViewHandle {
  focusBuilding: (buildingId: string | null) => void;
  resetCamera: () => void;
  enterFirstPersonAt: (buildingId: string) => void;
  setFollowWalker: (follow: boolean) => void;
  restartWalk: () => void;
  setWalkPlaying: (playing: boolean) => void;
}

interface HoverPayload {
  building: BuildingData;
  x: number;
  y: number;
}

interface Props {
  viewMode: ViewMode;
  lighting: LightingPreset;
  landingActive: boolean;
  selectedId: string | null;
  route: ComputedRoute | null;
  onSelectBuilding: (buildingId: string | null) => void;
  onOpenBuildingInfo: (buildingId: string) => void;
  onWalkProgress: (progress: number) => void;
  onSwitchTo2D: () => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(44, 42, 48);
const DEFAULT_CAM_TARGET = new THREE.Vector3(-4, 7, -14);

const LIGHTING_CONFIGS: Record<
  LightingPreset,
  {
    bg: string;
    fog: string;
    fogDensity: number;
    sunPos: [number, number, number];
    sunColor: string;
    sunIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    fillIntensity: number;
    lampEmissive: number;
    windowEmissive: number;
    skyZenith: string;
    skyHorizon: string;
    envIntensity: number;
  }
> = {
  morning: {
    bg: '#b9d6ef',
    fog: '#c4dcf0',
    fogDensity: 0.00095,
    sunPos: [215, 205, 165],
    sunColor: '#fff5e0',
    sunIntensity: 2.35,
    hemiSky: '#a8d1f7',
    hemiGround: '#4a6342',
    hemiIntensity: 1.05,
    fillIntensity: 0.42,
    lampEmissive: 0.05,
    windowEmissive: 0.08,
    skyZenith: '#2b7ed4',
    skyHorizon: '#d3ecfa',
    envIntensity: 0.78,
  },
  golden: {
    bg: '#e5b88c',
    fog: '#deb28a',
    fogDensity: 0.00115,
    sunPos: [-235, 86, 130],
    sunColor: '#ffc885',
    sunIntensity: 2.55,
    hemiSky: '#f4c69a',
    hemiGround: '#4a3d2e',
    hemiIntensity: 0.85,
    fillIntensity: 0.35,
    lampEmissive: 0.95,
    windowEmissive: 0.25,
    skyZenith: '#3c5482',
    skyHorizon: '#f2b885',
    envIntensity: 0.62,
  },
  dusk: {
    bg: '#16243d',
    fog: '#182842',
    fogDensity: 0.00145,
    sunPos: [-165, 72, -190],
    sunColor: '#8cb4ff',
    sunIntensity: 0.72,
    hemiSky: '#3b598a',
    hemiGround: '#1a2433',
    hemiIntensity: 0.62,
    fillIntensity: 0.25,
    lampEmissive: 2.2,
    windowEmissive: 0.85,
    skyZenith: '#0a1428',
    skyHorizon: '#2a3e63',
    envIntensity: 0.32,
  },
};

const OPEN_AREA_STYLES = new Set([
  'football_ground',
  'basketball_courts',
  'amphitheatre',
  'main_gate',
  'solar_parking',
]);

let cachedSoftwareGl: boolean | null = null;
function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const c = document.createElement('canvas');
    const gl =
      (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    cachedSoftwareGl = /swiftshader|llvmpipe|software/i.test(renderer);
  } catch {
    cachedSoftwareGl = false;
  }
  return cachedSoftwareGl;
}

/** Check rotated-OBB building collision in First-Person mode (exact Three.js +Y inverse). */
function collidesWithBuilding(x: number, z: number, radius = 1.6): boolean {
  for (const b of BUILDINGS) {
    if (OPEN_AREA_STYLES.has(b.style)) continue;
    const dx = x - b.x;
    const dz = z - b.z;
    const rot = -(b.rotationY ?? 0);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const lx = dx * cos + dz * sin;
    const lz = -dx * sin + dz * cos;
    if (Math.abs(lx) < b.width * 0.5 + radius && Math.abs(lz) < b.depth * 0.5 + radius) {
      return true;
    }
  }
  return false;
}

/** Low-poly animated walking figure that traces active navigation routes. */
function createWalkerMesh(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.52, 1.05, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.4 }),
  );
  body.position.y = 1.15;
  g.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }),
  );
  head.position.y = 2.25;
  g.add(head);
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.45, 24),
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.28;
  g.add(halo);
  return g;
}

interface SceneControllerProps {
  isSoftwareGl: boolean;
  viewMode: ViewMode;
  lighting: LightingPreset;
  landingActive: boolean;
  selectedId: string | null;
  route: ComputedRoute | null;
  walkPlaying: boolean;
  followWalker: boolean;
  walkProgressRef: React.MutableRefObject<number>;
  touchMoveRef: React.MutableRefObject<{ forward: number; right: number }>;
  onSelectBuilding: (id: string | null) => void;
  onHoverBuilding: (payload: HoverPayload | null) => void;
  onNearbyChange: (payload: { building: BuildingData; distance: number } | null) => void;
  onWalkProgress: (p: number) => void;
  onReady: () => void;
  apiRef: React.MutableRefObject<{
    focusBuilding: (id: string | null) => void;
    resetCamera: () => void;
    enterFirstPersonAt: (id: string) => void;
    setFollowWalker: (follow: boolean) => void;
    restartWalk: () => void;
  } | null>;
}

function CampusScene({
  isSoftwareGl,
  viewMode,
  lighting,
  landingActive,
  selectedId,
  route,
  walkPlaying,
  followWalker,
  walkProgressRef,
  touchMoveRef,
  onSelectBuilding,
  onHoverBuilding,
  onNearbyChange,
  onWalkProgress,
  onReady,
  apiRef,
}: SceneControllerProps) {
  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const fogRef = useRef<THREE.FogExp2 | null>(null);
  const bgColorRef = useRef<THREE.Color>(new THREE.Color(LIGHTING_CONFIGS.morning.bg));
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: new THREE.Color(LIGHTING_CONFIGS.morning.skyZenith) },
          uHorizon: { value: new THREE.Color(LIGHTING_CONFIGS.morning.skyHorizon) },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uZenith;
          uniform vec3 uHorizon;
          varying vec3 vWorldPos;
          void main() {
            float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
            float t = pow(h, 0.58);
            gl_FragColor = vec4(mix(uHorizon, uZenith, t), 1.0);
          }
        `,
      }),
    [],
  );

  // Pre-allocated animation state & scratch vectors (zero-GC in useFrame)
  const animPartsRef = useRef<AnimatedCampusParts>({ emissiveMats: [] });
  const camTransitionRef = useRef<{
    active: boolean;
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
  }>({
    active: false,
    goalPos: DEFAULT_CAM_POS.clone(),
    goalTarget: DEFAULT_CAM_TARGET.clone(),
  });
  const orbitAngleRef = useRef(Math.atan2(DEFAULT_CAM_POS.x - DEFAULT_CAM_TARGET.x, DEFAULT_CAM_POS.z - DEFAULT_CAM_TARGET.z));
  const followRef = useRef(followWalker);
  followRef.current = followWalker;

  // FPS camera state
  const fpsStateRef = useRef({
    x: 24,
    z: 48,
    yaw: 0.75,
    pitch: -0.04,
    dragging: false,
    lastX: 0,
    lastY: 0,
    keys: new Set<string>(),
  });

  // Scratch vectors
  const tmpPt = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);
  const tmpUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmpForward = useMemo(() => new THREE.Vector3(), []);
  const tmpGoal = useMemo(() => new THREE.Vector3(), []);
  const tmpTargetColor = useMemo(() => new THREE.Color(), []);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });
  const lastNearbyRef = useRef<string>('');
  const lastProgressEmitRef = useRef(0);
  const nearbyTimerRef = useRef(0);
  const trainT = useRef(0.18);

  // Build procedural textures once
  const textures = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy();
    return createCampusTextures(Math.min(8, maxAniso));
  }, [gl]);

  // Build all 20 individual photo-matched campus buildings once
  const buildingGroups = useMemo(() => {
    animPartsRef.current = { emissiveMats: [] };
    return BUILDINGS.map((b) => ({
      data: b,
      group: buildCampusBuilding(b, textures, animPartsRef.current, !isSoftwareGl),
    }));
  }, [textures, isSoftwareGl]);

  // Build real OSM roads, dual-track railway, traffic, trees, hills & context houses
  const envAssets = useMemo(
    () => buildCampusEnvironment(textures, !isSoftwareGl),
    [textures, isSoftwareGl],
  );

  // Route curve + glowing tube geometry + start/end markers + walker mesh
  const routeVisuals = useMemo(() => {
    if (!route || route.points.length < 2) return null;
    const pts = route.points.map((p) => new THREE.Vector3(p.x, 0.72, p.z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(32, route.points.length * 14), 0.72, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.9,
    });
    const glowGeo = new THREE.TubeGeometry(curve, Math.max(32, route.points.length * 14), 1.4, 8, false);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const start = pts[0];
    const end = pts[pts.length - 1];
    const totalLen = Math.max(10, curve.getLength());
    return { curve, tubeGeo, tubeMat, glowGeo, glowMat, start, end, totalLen };
  }, [route]);

  const walkerMesh = useMemo(() => createWalkerMesh(), []);

  // RoomEnvironment PMREM setup (clean realistic reflections on IT Park blue glass!)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const rt = pmrem.fromScene(env, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = LIGHTING_CONFIGS.morning.envIntensity;
    scene.background = bgColorRef.current;

    return () => {
      scene.environment = null;
      rt.dispose();
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  // Dispose textures, environment & geometries cleanly on unmount
  useEffect(() => {
    return () => {
      textures.dispose();
      envAssets.dispose();
      skyMat.dispose();
      buildingGroups.forEach(({ group }) => {
        group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
      });
    };
  }, [textures, envAssets, buildingGroups, skyMat]);

  // Dispose previous route tube geometries when route changes
  useEffect(() => {
    return () => {
      if (routeVisuals) {
        routeVisuals.tubeGeo.dispose();
        routeVisuals.tubeMat.dispose();
        routeVisuals.glowGeo.dispose();
        routeVisuals.glowMat.dispose();
      }
    };
  }, [routeVisuals]);

  // Notify ready after first mount
  useEffect(() => {
    onReady();
  }, [onReady]);

  // Toggle selection ring opacity when selectedId changes
  useEffect(() => {
    for (const { data, group } of buildingGroups) {
      const ring = group.getObjectByName('selectionRing');
      if (ring instanceof THREE.Mesh && ring.material instanceof THREE.MeshBasicMaterial) {
        ring.material.opacity = data.id === selectedId ? 0.85 : 0;
      }
    }
  }, [selectedId, buildingGroups]);

  // Expose imperative actions to parent ref
  useEffect(() => {
    apiRef.current = {
      focusBuilding: (id: string | null) => {
        if (!id) return;
        const b = BUILDINGS.find((item) => item.id === id);
        if (!b) return;
        followRef.current = false;
        camTransitionRef.current.goalTarget.set(b.x, Math.max(3, b.height * 0.35), b.z);
        camTransitionRef.current.goalPos.set(
          b.x + b.cameraOffset[0],
          b.cameraOffset[1],
          b.z + b.cameraOffset[2],
        );
        camTransitionRef.current.active = true;
      },
      resetCamera: () => {
        followRef.current = false;
        camTransitionRef.current.goalPos.copy(DEFAULT_CAM_POS);
        camTransitionRef.current.goalTarget.copy(DEFAULT_CAM_TARGET);
        camTransitionRef.current.active = true;
      },
      enterFirstPersonAt: (id: string) => {
        const b = BUILDINGS.find((item) => item.id === id);
        if (!b) return;
        fpsStateRef.current.x = b.fpsSpawn.x;
        fpsStateRef.current.z = b.fpsSpawn.z;
        fpsStateRef.current.yaw = b.fpsSpawn.yaw;
        fpsStateRef.current.pitch = -0.02;
        camTransitionRef.current.active = false;
      },
      setFollowWalker: (follow: boolean) => {
        followRef.current = follow;
        if (follow) camTransitionRef.current.active = false;
      },
      restartWalk: () => {
        walkProgressRef.current = 0;
        onWalkProgress(0);
      },
    };
  }, [apiRef, onWalkProgress, walkProgressRef]);

  // Reset camera cleanly when switching back from FPS to 3D
  useEffect(() => {
    if (viewMode === '3d') {
      if (selectedId) {
        apiRef.current?.focusBuilding(selectedId);
      } else {
        apiRef.current?.resetCamera();
      }
    } else if (viewMode === 'fps') {
      camTransitionRef.current.active = false;
      onHoverBuilding(null);
      if (selectedId) {
        apiRef.current?.enterFirstPersonAt(selectedId);
      }
    }
  }, [viewMode, selectedId, apiRef, onHoverBuilding]);

  // Keyboard + drag-to-look listeners for First-Person mode
  useEffect(() => {
    const dom = gl.domElement;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      fpsStateRef.current.keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      fpsStateRef.current.keys.delete(e.code);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (viewMode !== 'fps') return;
      fpsStateRef.current.dragging = true;
      fpsStateRef.current.lastX = e.clientX;
      fpsStateRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (viewMode !== 'fps' || !fpsStateRef.current.dragging) return;
      const dx = e.clientX - fpsStateRef.current.lastX;
      const dy = e.clientY - fpsStateRef.current.lastY;
      fpsStateRef.current.lastX = e.clientX;
      fpsStateRef.current.lastY = e.clientY;
      fpsStateRef.current.yaw -= dx * 0.0042;
      fpsStateRef.current.pitch = Math.max(
        -0.55,
        Math.min(0.65, fpsStateRef.current.pitch - dy * 0.0032),
      );
    };
    const onPointerUp = () => {
      fpsStateRef.current.dragging = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl, viewMode]);

  // Cancel camera glide when user grabs OrbitControls
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => {
      camTransitionRef.current.active = false;
      followRef.current = false;
    };
    ctrl.addEventListener('start', onStart);
    return () => {
      ctrl.removeEventListener('start', onStart);
    };
  }, []);

  // Main per-frame simulation loop
  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const tClock = state.clock.elapsedTime;
    const preset = LIGHTING_CONFIGS[lighting];

    // 1. Smooth lighting preset transitions
    const damp = 1 - Math.exp(-3.2 * dt);
    tmpTargetColor.set(preset.bg);
    bgColorRef.current.lerp(tmpTargetColor, damp);
    skyMat.uniforms.uZenith.value.lerp(tmpTargetColor.set(preset.skyZenith), damp);
    skyMat.uniforms.uHorizon.value.lerp(tmpTargetColor.set(preset.skyHorizon), damp);
    if (fogRef.current) {
      tmpTargetColor.set(preset.fog);
      fogRef.current.color.lerp(tmpTargetColor, damp);
      fogRef.current.density += (preset.fogDensity - fogRef.current.density) * damp;
    }
    if (sunLightRef.current) {
      sunLightRef.current.position.lerp(tmpPt.set(...preset.sunPos), damp);
      sunLightRef.current.color.lerp(tmpTargetColor.set(preset.sunColor), damp);
      sunLightRef.current.intensity += (preset.sunIntensity - sunLightRef.current.intensity) * damp;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerp(tmpTargetColor.set(preset.hemiSky), damp);
      hemiLightRef.current.groundColor.lerp(tmpTargetColor.set(preset.hemiGround), damp);
      hemiLightRef.current.intensity += (preset.hemiIntensity - hemiLightRef.current.intensity) * damp;
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity += (preset.fillIntensity - fillLightRef.current.intensity) * damp;
    }
    envAssets.lampBulbsMat.emissiveIntensity +=
      (preset.lampEmissive - envAssets.lampBulbsMat.emissiveIntensity) * damp;
    scene.environmentIntensity += (preset.envIntensity - scene.environmentIntensity) * damp;

    // Gentle pool water ripple shimmer
    if (animPartsRef.current.poolWaterMesh) {
      const mat = animPartsRef.current.poolWaterMesh.material;
      if (mat instanceof THREE.MeshPhysicalMaterial && mat.map) {
        mat.map.offset.x = (tClock * 0.015) % 1;
        mat.map.offset.y = Math.sin(tClock * 0.5) * 0.012;
      }
    }
    for (const em of animPartsRef.current.emissiveMats) {
      em.emissiveIntensity += (preset.windowEmissive - em.emissiveIntensity) * damp * 0.5;
    }

    // 2. Animated Pollachi Salai traffic
    if (envAssets.highwayCurve) {
      for (const car of envAssets.cars) {
        car.t = (car.t + car.dir * car.speed * dt + 1) % 1;
        envAssets.highwayCurve.getPointAt(car.t, tmpPt);
        envAssets.highwayCurve.getTangentAt(car.t, tmpTan);
        tmpTan.y = 0;
        tmpTan.normalize();
        tmpRight.crossVectors(tmpUp, tmpTan).normalize();
        car.mesh.position.set(
          tmpPt.x + tmpRight.x * car.laneOffset,
          0.16,
          tmpPt.z + tmpRight.z * car.laneOffset,
        );
        const yaw = Math.atan2(tmpTan.x * car.dir, tmpTan.z * car.dir);
        car.mesh.rotation.y = yaw;
      }
    }

    // 3. Animated Indian Express train along Cochin–Salem railway line
    if (envAssets.railway) {
      const rw = envAssets.railway;
      trainT.current = (trainT.current + 0.024 * dt) % 1.24;
      const coachStep = 16.2 / rw.length;
      rw.coaches.forEach((coach, idx) => {
        const ct = trainT.current - idx * coachStep;
        if (ct < 0 || ct > 1) {
          coach.visible = false;
          return;
        }
        coach.visible = true;
        rw.curve.getPointAt(ct, tmpPt);
        rw.curve.getTangentAt(ct, tmpTan);
        tmpTan.y = 0;
        tmpTan.normalize();
        tmpRight.crossVectors(tmpUp, tmpTan).normalize();
        coach.position.set(
          tmpPt.x + tmpRight.x * -1.9,
          0.35,
          tmpPt.z + tmpRight.z * -1.9,
        );
        coach.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);
      });
    }

    // 4. Active Route Walker animation
    if (routeVisuals) {
      if (walkPlaying) {
        const speed = Math.min(0.24, 24 / Math.max(40, routeVisuals.totalLen));
        walkProgressRef.current += dt * speed;
        if (walkProgressRef.current >= 1) walkProgressRef.current = 0;
        if (tClock - lastProgressEmitRef.current > 0.12) {
          lastProgressEmitRef.current = tClock;
          onWalkProgress(walkProgressRef.current);
        }
      }
      const p = Math.max(0, Math.min(1, walkProgressRef.current));
      routeVisuals.curve.getPointAt(p, tmpPt);
      routeVisuals.curve.getTangentAt(Math.min(0.999, p), tmpTan);
      walkerMesh.position.set(tmpPt.x, 0.25 + Math.abs(Math.sin(tClock * 6.5)) * 0.22, tmpPt.z);
      walkerMesh.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);

      if (viewMode === '3d' && followRef.current && controlsRef.current) {
        tmpGoal.set(tmpPt.x - tmpTan.x * 24, 15, tmpPt.z - tmpTan.z * 24);
        camera.position.lerp(tmpGoal, 1 - Math.exp(-3.2 * dt));
        controlsRef.current.target.lerp(tmpPt, 1 - Math.exp(-4.5 * dt));
        controlsRef.current.update();
      }
    }

    // 5. Camera Modes
    if (viewMode === 'fps') {
      const st = fpsStateRef.current;
      let moveF = touchMoveRef.current.forward;
      let moveR = touchMoveRef.current.right;
      if (st.keys.has('KeyW') || st.keys.has('ArrowUp')) moveF += 1;
      if (st.keys.has('KeyS') || st.keys.has('ArrowDown')) moveF -= 1;
      if (st.keys.has('KeyD') || st.keys.has('ArrowRight')) moveR += 1;
      if (st.keys.has('KeyA') || st.keys.has('ArrowLeft')) moveR -= 1;

      if (moveF !== 0 || moveR !== 0) {
        const len = Math.hypot(moveF, moveR);
        const speed = 22 * dt;
        const fwdX = -Math.sin(st.yaw);
        const fwdZ = -Math.cos(st.yaw);
        const rightX = Math.cos(st.yaw);
        const rightZ = -Math.sin(st.yaw);
        const nextX = st.x + ((fwdX * moveF + rightX * moveR) / len) * speed;
        const nextZ = st.z + ((fwdZ * moveF + rightZ * moveR) / len) * speed;
        if (!collidesWithBuilding(nextX, st.z)) st.x = Math.max(-240, Math.min(265, nextX));
        if (!collidesWithBuilding(st.x, nextZ)) st.z = Math.max(-200, Math.min(255, nextZ));
      }

      const eyeY = 1.85;
      const bob = moveF !== 0 || moveR !== 0 ? Math.sin(tClock * 9) * 0.09 : 0;
      camera.position.set(st.x, eyeY + bob, st.z);
      tmpForward.set(
        -Math.sin(st.yaw) * Math.cos(st.pitch),
        Math.sin(st.pitch),
        -Math.cos(st.yaw) * Math.cos(st.pitch),
      );
      camera.lookAt(st.x + tmpForward.x * 12, eyeY + tmpForward.y * 12, st.z + tmpForward.z * 12);

      nearbyTimerRef.current += dt;
      if (nearbyTimerRef.current > 0.25) {
        nearbyTimerRef.current = 0;
        const hit = findNearestBuilding(st.x, st.z);
        const key = hit ? `${hit.building.id}:${hit.distance}` : '';
        if (key !== lastNearbyRef.current) {
          lastNearbyRef.current = key;
          onNearbyChange(hit);
        }
      }
      return;
    }

    // Subtle heroic slow aerial orbit on landing screen
    if (landingActive && controlsRef.current && !camTransitionRef.current.active) {
      orbitAngleRef.current += dt * 0.045;
      const radius = 216;
      camera.position.set(
        DEFAULT_CAM_TARGET.x + Math.sin(orbitAngleRef.current) * radius,
        126,
        DEFAULT_CAM_TARGET.z + Math.cos(orbitAngleRef.current) * radius,
      );
      controlsRef.current.target.copy(DEFAULT_CAM_TARGET);
      controlsRef.current.update();
      return;
    }

    // Smooth camera focus transition
    if (camTransitionRef.current.active && controlsRef.current) {
      const k = 1 - Math.exp(-4.2 * dt);
      camera.position.lerp(camTransitionRef.current.goalPos, k);
      controlsRef.current.target.lerp(camTransitionRef.current.goalTarget, k);
      controlsRef.current.update();
      if (
        camera.position.distanceTo(camTransitionRef.current.goalPos) < 0.8 &&
        controlsRef.current.target.distanceTo(camTransitionRef.current.goalTarget) < 0.6
      ) {
        camTransitionRef.current.active = false;
      }
    }
  });

  // Pointer events on building hit proxies (ignore orbit drags)
  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (viewMode !== '3d' || landingActive) return;
    const dist = Math.hypot(
      e.clientX - pointerDownPosRef.current.x,
      e.clientY - pointerDownPosRef.current.y,
    );
    if (dist > 6) return;
    const id = e.object.userData?.buildingId as string | undefined;
    if (id) {
      e.stopPropagation();
      onSelectBuilding(id);
    }
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (viewMode !== '3d' || landingActive) return;
    const id = e.object.userData?.buildingId as string | undefined;
    if (!id) return;
    const b = BUILDINGS.find((item) => item.id === id);
    if (!b) return;
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHoverBuilding({ building: b, x: e.clientX, y: e.clientY });
  };

  const handlePointerOut = () => {
    document.body.style.cursor = '';
    onHoverBuilding(null);
  };

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={[LIGHTING_CONFIGS.morning.fog, LIGHTING_CONFIGS.morning.fogDensity]} />

      {/* Atmospheric gradient sky dome */}
      <mesh material={skyMat} frustumCulled={false}>
        <sphereGeometry args={[1200, 24, 16]} />
      </mesh>

      {/* Natural daylight lighting rig */}
      <hemisphereLight
        ref={hemiLightRef}
        args={[
          LIGHTING_CONFIGS.morning.hemiSky,
          LIGHTING_CONFIGS.morning.hemiGround,
          LIGHTING_CONFIGS.morning.hemiIntensity,
        ]}
      />
      <directionalLight
        ref={sunLightRef}
        position={LIGHTING_CONFIGS.morning.sunPos}
        intensity={LIGHTING_CONFIGS.morning.sunIntensity}
        color={LIGHTING_CONFIGS.morning.sunColor}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-310}
        shadow-camera-right={310}
        shadow-camera-top={310}
        shadow-camera-bottom={-310}
        shadow-camera-near={20}
        shadow-camera-far={820}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      <directionalLight
        ref={fillLightRef}
        position={[-180, 90, -140]}
        intensity={LIGHTING_CONFIGS.morning.fillIntensity}
        color="#c6ddf7"
      />

      {/* Real OSM Environment (Pollachi Salai, Railway, Roads, Trees, Western Ghats) */}
      <primitive object={envAssets.root} />

      {/* All 20 individually reconstructed Rathinam Techzone Campus landmarks */}
      <group
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
      >
        {buildingGroups.map(({ data, group }) => (
          <primitive key={data.id} object={group} />
        ))}
      </group>

      {/* Active Navigation Route Ribbon + Walker */}
      {routeVisuals && (
        <group>
          <mesh geometry={routeVisuals.tubeGeo} material={routeVisuals.tubeMat} />
          <mesh geometry={routeVisuals.glowGeo} material={routeVisuals.glowMat} />
          <mesh position={[routeVisuals.start.x, 1.35, routeVisuals.start.z]}>
            <sphereGeometry args={[1.45, 16, 16]} />
            <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[routeVisuals.end.x, 1.85, routeVisuals.end.z]}>
            <coneGeometry args={[1.65, 3.6, 16]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.55} />
          </mesh>
          <primitive object={walkerMesh} />
        </group>
      )}

      {/* Orbit Controls active in 3D mode */}
      {viewMode === '3d' && (
        <OrbitControls
          ref={controlsRef}
          makeDefault
          target={[DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z]}
          enableDamping={!isSoftwareGl}
          dampingFactor={0.07}
          maxPolarAngle={Math.PI * 0.478}
          minDistance={18}
          maxDistance={460}
        />
      )}
    </>
  );
}

export const Campus3DView = forwardRef<Campus3DViewHandle, Props>(function Campus3DView(
  {
    viewMode,
    lighting,
    landingActive,
    selectedId,
    route,
    onSelectBuilding,
    onOpenBuildingInfo,
    onWalkProgress,
    onSwitchTo2D,
  },
  ref,
) {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const apiRef = useRef<{
    focusBuilding: (id: string | null) => void;
    resetCamera: () => void;
    enterFirstPersonAt: (id: string) => void;
    setFollowWalker: (follow: boolean) => void;
    restartWalk: () => void;
  } | null>(null);
  const walkProgressRef = useRef(0);
  const touchMoveRef = useRef({ forward: 0, right: 0 });

  const [ready, setReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hover, setHover] = useState<HoverPayload | null>(null);
  const [nearby, setNearby] = useState<{ building: BuildingData; distance: number } | null>(null);
  const [walkPlaying, setWalkPlaying] = useState(true);
  const [followWalker, setFollowWalker] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);

  // Reset walker when route changes
  useEffect(() => {
    walkProgressRef.current = 0;
  }, [route]);

  useImperativeHandle(ref, () => ({
    focusBuilding: (id) => apiRef.current?.focusBuilding(id),
    resetCamera: () => apiRef.current?.resetCamera(),
    enterFirstPersonAt: (id) => apiRef.current?.enterFirstPersonAt(id),
    setFollowWalker: (f) => {
      setFollowWalker(f);
      apiRef.current?.setFollowWalker(f);
    },
    restartWalk: () => apiRef.current?.restartWalk(),
    setWalkPlaying: (p) => setWalkPlaying(p),
  }));

  const categoryLabel = hover
    ? CATEGORIES.find((c) => c.id === hover.building.category)?.shortLabel ?? ''
    : '';

  const nudgeMove = (forward: number, right: number) => {
    touchMoveRef.current = { forward, right };
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1320]">
      {!errorMsg && (
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 2]}
          shadows={!isSoftwareGl}
          camera={{
            position: [DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.y, DEFAULT_CAM_POS.z],
            fov: 44,
            near: 0.6,
            far: 2200,
          }}
          gl={{
            antialias: !isSoftwareGl,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl }) => {
            const onLost = (e: Event) => {
              e.preventDefault();
              setErrorMsg('WebGL graphics context was interrupted. Try retrying 3D View or opening the 2D Map.');
            };
            const onRestored = () => {
              setErrorMsg(null);
              setReady(true);
            };
            gl.domElement.addEventListener('webglcontextlost', onLost);
            gl.domElement.addEventListener('webglcontextrestored', onRestored);
          }}
          onPointerMissed={() => {
            if (viewMode === '3d' && !landingActive) {
              setHover(null);
            }
          }}
        >
          <CampusScene
            isSoftwareGl={isSoftwareGl}
            viewMode={viewMode}
            lighting={lighting}
            landingActive={landingActive}
            selectedId={selectedId}
            route={route}
            walkPlaying={walkPlaying}
            followWalker={followWalker}
            walkProgressRef={walkProgressRef}
            touchMoveRef={touchMoveRef}
            onSelectBuilding={onSelectBuilding}
            onHoverBuilding={setHover}
            onNearbyChange={setNearby}
            onWalkProgress={onWalkProgress}
            onReady={handleReady}
            apiRef={apiRef}
          />
        </Canvas>
      )}

      {/* Screen-projected building hover tooltip (zero backdrop-blur over WebGL) */}
      {ready && !landingActive && viewMode === '3d' && hover && hover.building.id !== selectedId && (
        <div
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-full px-3 py-1.5 rounded-lg border border-white/15 shadow-xl"
          style={{
            left: `${Math.min(Math.max(hover.x, 90), window.innerWidth - 90)}px`,
            top: `${Math.max(hover.y - 12, 68)}px`,
            backgroundColor: 'rgba(11, 18, 28, 0.92)',
          }}
        >
          <div className="text-xs font-semibold text-white whitespace-nowrap">
            {hover.building.shortName}
          </div>
          <div className="text-[11px] text-slate-300 flex items-center gap-1.5 whitespace-nowrap">
            <span>{hover.building.code}</span>
            <span aria-hidden="true">·</span>
            <span>{categoryLabel}</span>
          </div>
        </div>
      )}

      {/* First-person walk HUD */}
      {ready && !landingActive && viewMode === 'fps' && (
        <>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
            <div className="w-5 h-5 relative opacity-55">
              <span className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white" />
              <span className="absolute top-1/2 left-0 right-0 h-px -translate-y-1/2 bg-white" />
            </div>
          </div>

          {nearby && nearby.distance < 34 && (
            <div
              className="fixed top-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-lg border border-white/15 shadow-lg"
              style={{ backgroundColor: 'rgba(11, 18, 28, 0.9)' }}
            >
              <Compass className="w-4 h-4 text-teal-400 shrink-0" />
              <div className="text-xs">
                <div className="font-semibold text-white whitespace-nowrap">
                  {nearby.building.name}
                </div>
                <div className="text-slate-300 font-mono-tech">
                  {nearby.distance} m ahead · Click details to inspect
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenBuildingInfo(nearby.building.id)}
                className="px-2.5 py-1 text-xs font-medium rounded-md bg-teal-500 text-slate-950 hover:bg-teal-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Details
              </button>
            </div>
          )}

          <div
            className="fixed bottom-28 right-5 z-20 hidden sm:flex flex-col items-center gap-1 p-2 rounded-xl border border-white/10"
            style={{ backgroundColor: 'rgba(11, 18, 28, 0.86)' }}
          >
            <button
              type="button"
              aria-label="Walk forward"
              onPointerDown={() => nudgeMove(1, 0)}
              onPointerUp={() => nudgeMove(0, 0)}
              onPointerLeave={() => nudgeMove(0, 0)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/10 active:bg-teal-500/30 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Step left"
                onPointerDown={() => nudgeMove(0, -1)}
                onPointerUp={() => nudgeMove(0, 0)}
                onPointerLeave={() => nudgeMove(0, 0)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/10 active:bg-teal-500/30 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Walk backward"
                onPointerDown={() => nudgeMove(-1, 0)}
                onPointerUp={() => nudgeMove(0, 0)}
                onPointerLeave={() => nudgeMove(0, 0)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/10 active:bg-teal-500/30 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Step right"
                onPointerDown={() => nudgeMove(0, 1)}
                onPointerUp={() => nudgeMove(0, 0)}
                onPointerLeave={() => nudgeMove(0, 0)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/10 active:bg-teal-500/30 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[10px] text-slate-400 pt-0.5 whitespace-nowrap">
              Drag to look · WASD
            </div>
          </div>
        </>
      )}

      {/* Loading overlay while WebGL scene initializes */}
      {!ready && !errorMsg && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0b1320]">
          <div className="w-12 h-12 rounded-xl border border-teal-400/30 bg-teal-500/10 flex items-center justify-center mb-4">
            <Navigation className="w-6 h-6 text-teal-400 animate-spin" />
          </div>
          <div className="text-base font-display font-semibold text-white">
            Building Rathinam 3D Digital Twin
          </div>
          <div className="text-xs text-slate-400 mt-1 font-mono-tech">
            WXMG+7Q · Eachanari, Coimbatore 641021
          </div>
        </div>
      )}

      {/* WebGL Error / Fallback UI */}
      {errorMsg && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center bg-[#0b1320]">
          <div className="max-w-md p-6 rounded-xl border border-white/10 bg-[#111b2b]">
            <h2 className="text-lg font-display font-semibold text-white mb-2">
              3D View Unavailable
            </h2>
            <p className="text-sm text-slate-300 mb-5">{errorMsg}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setReady(false);
                }}
                className="px-4 py-2 rounded-lg bg-white/10 text-white font-medium text-sm hover:bg-white/18 transition-colors cursor-pointer"
              >
                Retry 3D View
              </button>
              <button
                type="button"
                onClick={onSwitchTo2D}
                className="px-4 py-2 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 transition-colors cursor-pointer"
              >
                Open Interactive 2D Map
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
