import { BUILDINGS, ROUTE_EDGES, ROUTE_NODES } from '../data/campusData';
import { ComputedRoute, RouteNode } from '../types/campus';

const NODE_MAP = new Map<string, RouteNode>(ROUTE_NODES.map((n) => [n.id, n]));

const ADJACENCY = new Map<string, Array<{ to: string; weight: number }>>();
for (const node of ROUTE_NODES) {
  ADJACENCY.set(node.id, []);
}
for (const edge of ROUTE_EDGES) {
  const a = NODE_MAP.get(edge.from);
  const b = NODE_MAP.get(edge.to);
  if (!a || !b) continue;
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  ADJACENCY.get(a.id)?.push({ to: b.id, weight: dist });
  ADJACENCY.get(b.id)?.push({ to: a.id, weight: dist });
}

/**
 * Shortest-path Dijkstra solver along the campus road & pedestrian graph.
 * Returns smooth polyline points plus realistic distance (m) and walk time (min).
 */
export function computeCampusRoute(
  startBuildingId: string,
  endBuildingId: string,
): ComputedRoute | null {
  if (!startBuildingId || !endBuildingId || startBuildingId === endBuildingId) {
    return null;
  }

  const startB = BUILDINGS.find((b) => b.id === startBuildingId);
  const endB = BUILDINGS.find((b) => b.id === endBuildingId);
  if (!startB || !endB) return null;

  const startNode = startB.entryNodeId;
  const endNode = endB.entryNodeId;

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const visited = new Set<string>();

  for (const node of ROUTE_NODES) {
    dist.set(node.id, Infinity);
    prev.set(node.id, null);
  }
  dist.set(startNode, 0);

  while (visited.size < ROUTE_NODES.length) {
    let current: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        current = id;
      }
    }
    if (!current || best === Infinity) break;
    if (current === endNode) break;

    visited.add(current);
    const neighbors = ADJACENCY.get(current) ?? [];
    for (const { to, weight } of neighbors) {
      if (visited.has(to)) continue;
      const alt = best + weight;
      if (alt < (dist.get(to) ?? Infinity)) {
        dist.set(to, alt);
        prev.set(to, current);
      }
    }
  }

  const nodeIds: string[] = [];
  let cursor: string | null = endNode;
  while (cursor) {
    nodeIds.unshift(cursor);
    cursor = prev.get(cursor) ?? null;
  }

  if (nodeIds.length === 0 || nodeIds[0] !== startNode) {
    return null;
  }

  const points: Array<{ x: number; z: number }> = [];
  for (const id of nodeIds) {
    const n = NODE_MAP.get(id);
    if (n) points.push({ x: n.x, z: n.z });
  }

  // Add subtle entry stubs only if meaningfully separated from node
  let totalDist = 0;
  for (let i = 1; i < points.length; i++) {
    totalDist += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].z - points[i - 1].z,
    );
  }

  // Real-world scale factor (campusData scaled at 0.72 world units per meter)
  const distanceMeters = Math.round(totalDist / 0.72);
  // Typical campus walking speed ~1.35 m/s (~81 m/min)
  const estimatedMinutes = Math.max(1, Math.round(distanceMeters / 81));

  return {
    startId: startBuildingId,
    endId: endBuildingId,
    nodeIds,
    points,
    distanceMeters,
    estimatedMinutes,
  };
}

/** Find nearest building to a world XZ position (for First-Person nearby hint). */
export function findNearestBuilding(x: number, z: number): {
  building: (typeof BUILDINGS)[number];
  distance: number;
} | null {
  let nearest: (typeof BUILDINGS)[number] | null = null;
  let best = Infinity;
  for (const b of BUILDINGS) {
    const dx = b.x - x;
    const dz = b.z - z;
    const edgeDist = Math.max(
      0,
      Math.hypot(dx, dz) - Math.max(b.width, b.depth) * 0.45,
    );
    if (edgeDist < best) {
      best = edgeDist;
      nearest = b;
    }
  }
  return nearest ? { building: nearest, distance: Math.round(best) } : null;
}

/** Helper to format walking distance cleanly. */
export function formatDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${meters} m`;
}
