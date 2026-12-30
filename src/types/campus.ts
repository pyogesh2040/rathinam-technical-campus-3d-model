export type CategoryId =
  | 'academic'
  | 'departments'
  | 'library'
  | 'labs'
  | 'auditorium'
  | 'hostels'
  | 'sports'
  | 'facilities';

export type ViewMode = '3d' | '2d' | 'fps';

export type LightingPreset = 'morning' | 'golden' | 'dusk';

export type BuildingStyle =
  | 'main_gate'
  | 'rtc_yellow_block'
  | 'slate_peach_wing'
  | 'taupe_l_wing'
  | 'terracotta_east_wing'
  | 'pharmacy_block'
  | 'newton_grey_tower'
  | 'research_hub'
  | 'amphitheatre'
  | 'grand_hall'
  | 'it_park_glass'
  | 'science_lab'
  | 'kpm_school'
  | 'boys_hostel'
  | 'girls_hostel'
  | 'football_ground'
  | 'basketball_courts'
  | 'turf_arena'
  | 'swimming_pool_covered'
  | 'food_court'
  | 'solar_parking';

export interface BuildingCategory {
  id: CategoryId;
  label: string;
  shortLabel: string;
  color: string;
}

export interface BuildingData {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: CategoryId;
  style: BuildingStyle;
  /** World X coordinate in meters (derived from OSM 10.9329°N, 76.9769°E * 0.72). +X is East (Pollachi Salai). */
  x: number;
  /** World Z coordinate in meters. +Z is South. */
  z: number;
  /** Footprint width along local X (meters). */
  width: number;
  /** Footprint depth along local Z (meters). */
  depth: number;
  /** Structural height (meters). */
  height: number;
  /** Rotation around Y axis in radians (real corridor angle ~0.75 rad NE-SW). */
  rotationY?: number;
  floors?: string;
  /** Nearest pedestrian graph node ID for routing. */
  entryNodeId: string;
  /** Camera offset relative to building center when inspecting in 3D. */
  cameraOffset: [number, number, number];
  /** Eye-level spawn position when entering First Person here. */
  fpsSpawn: { x: number; z: number; yaw: number };
  description: string;
  facilities: string[];
  departments?: string[];
  hours?: string;
  image?: string;
  mapColor: string;
  isApproximate: boolean;
  /** Reference provenance: OSM footprint / Official photo / Approximate reconstruction */
  accuracyNote: string;
}

export interface RouteNode {
  id: string;
  x: number;
  z: number;
  label?: string;
}

export interface RouteEdge {
  from: string;
  to: string;
  kind: 'road' | 'walkway';
}

export interface ComputedRoute {
  startId: string;
  endId: string;
  nodeIds: string[];
  points: Array<{ x: number; z: number }>;
  distanceMeters: number;
  estimatedMinutes: number;
}

export interface RoadPolyline {
  points: Array<[number, number]>;
  width: number;
  kind: 'highway' | 'road' | 'walkway' | 'railway';
  label?: string;
}

export interface TreeCluster {
  x: number;
  z: number;
  radius: number;
  count: number;
  species: 'raintree' | 'palm' | 'shrub';
}
