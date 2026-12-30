import { useMemo, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Layers,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { BUILDINGS, CAMPUS_META, ROAD_POLYLINES } from '../data/campusData';
import { BuildingData, ComputedRoute } from '../types/campus';

interface Props {
  selectedId: string | null;
  route: ComputedRoute | null;
  walkProgress: number;
  onSelectBuilding: (buildingId: string) => void;
}

const WORLD_MIN_X = -250;
const WORLD_MAX_X = 340;
const WORLD_MIN_Z = -240;
const WORLD_MAX_Z = 275;
const WORLD_W = WORLD_MAX_X - WORLD_MIN_X;
const WORLD_H = WORLD_MAX_Z - WORLD_MIN_Z;

function getBuildingFill(b: BuildingData, isSel: boolean, isSat: boolean): string {
  if (isSel) return '#f59e0b';
  switch (b.style) {
    case 'rtc_yellow_block':
      return isSat ? '#dfc461' : '#3a3418';
    case 'slate_peach_wing':
      return isSat ? '#a98170' : '#3a2720';
    case 'taupe_l_wing':
      return isSat ? '#ab9685' : '#302923';
    case 'terracotta_east_wing':
      return isSat ? '#8e4f39' : '#3a2018';
    case 'pharmacy_block':
      return isSat ? '#c8aa4f' : '#3a3118';
    case 'newton_grey_tower':
      return isSat ? '#c6ccd6' : '#263344';
    case 'research_hub':
      return isSat ? '#3e444d' : '#1f2937';
    case 'amphitheatre':
      return isSat ? '#6f757c' : '#1b312a';
    case 'grand_hall':
      return isSat ? '#6a4444' : '#3b1e26';
    case 'it_park_glass':
      return isSat ? '#2b6cb0' : '#122f4d';
    case 'football_ground':
      return '#3c8542';
    case 'basketball_courts':
      return '#5b7896';
    case 'turf_arena':
      return '#1d6639';
    case 'swimming_pool_covered':
      return '#0e74b8';
    case 'food_court':
      return isSat ? '#d98a4e' : '#3d2817';
    case 'solar_parking':
      return isSat ? '#163866' : '#0f2747';
    default:
      return isSat ? '#d6d1c6' : '#15283a';
  }
}

export function Campus2DMap({ selectedId, route, walkProgress, onSelectBuilding }: Props) {
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showLabels, setShowLabels] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [mapStyle, setMapStyle] = useState<'satellite' | 'blueprint'>('satellite');

  const draggingRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0, px: 0, py: 0 });

  const toSvgX = (x: number) => x - WORLD_MIN_X;
  const toSvgY = (z: number) => z - WORLD_MIN_Z;

  const routePathD = useMemo(() => {
    if (!route || route.points.length < 2) return '';
    return route.points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(p.x).toFixed(1)} ${toSvgY(p.z).toFixed(1)}`)
      .join(' ');
  }, [route]);

  const walkerPoint = useMemo(() => {
    if (!route || route.points.length < 2) return null;
    const pts = route.points;
    const segLens: number[] = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      segLens.push(len);
      total += len;
    }
    if (total === 0) return pts[0];
    let target = Math.max(0, Math.min(1, walkProgress)) * total;
    for (let i = 0; i < segLens.length; i++) {
      if (target <= segLens[i] || i === segLens.length - 1) {
        const t = segLens[i] > 0 ? target / segLens[i] : 0;
        return {
          x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
          z: pts[i].z + (pts[i + 1].z - pts[i].z) * t,
        };
      }
      target -= segLens[i];
    }
    return pts[0];
  }, [route, walkProgress]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button,a,[data-building-pin]')) return;
    draggingRef.current = true;
    startRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    setPan({
      x: Math.max(-460, Math.min(460, startRef.current.px + dx)),
      y: Math.max(-340, Math.min(340, startRef.current.py + dy)),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const next = zoom + (e.deltaY < 0 ? 0.18 : -0.18);
    setZoom(Math.max(0.75, Math.min(3.5, Number(next.toFixed(2)))));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const isSat = mapStyle === 'satellite';

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none cursor-grab active:cursor-grabbing"
      style={{
        backgroundColor: isSat ? '#213524' : '#0a1420',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* Interactive OSM-Aligned SVG Campus Cartographic Map */}
      <div
        className="w-full h-full flex items-center justify-center transition-transform duration-75"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        <svg
          viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
          className="w-full h-full max-w-[1440px]"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke={isSat ? 'rgba(255,255,255,0.06)' : 'rgba(56,189,248,0.09)'}
                strokeWidth="0.5"
              />
            </pattern>
            <radialGradient id="campus-lawn-grad" cx="46%" cy="52%" r="60%">
              <stop offset="0%" stopColor={isSat ? '#406b3c' : '#0f2134'} />
              <stop offset="100%" stopColor={isSat ? '#254226' : '#08121d'} />
            </radialGradient>
          </defs>

          {/* Ground terrain */}
          <rect x="0" y="0" width={WORLD_W} height={WORLD_H} fill="url(#campus-lawn-grad)" />

          {/* Approximate Techzone perimeter polygon */}
          <polygon
            points={`${toSvgX(-210)},${toSvgY(-145)} ${toSvgX(255)},${toSvgY(-165)} ${toSvgX(260)},${toSvgY(250)} ${toSvgX(-220)},${toSvgY(240)}`}
            fill={isSat ? 'rgba(72, 114, 62, 0.34)' : 'rgba(20, 184, 166, 0.04)'}
            stroke={isSat ? 'rgba(226, 232, 240, 0.35)' : 'rgba(45, 212, 191, 0.32)'}
            strokeWidth="1.2"
            strokeDasharray="6 3"
          />

          {showGrid && <rect x="0" y="0" width={WORLD_W} height={WORLD_H} fill="url(#map-grid)" />}

          {/* Real OSM Roads, Walkways, Pollachi Salai & Cochin–Salem Railway */}
          {ROAD_POLYLINES.map((poly, i) => {
            const ptsStr = poly.points
              .map(([px, pz]) => `${toSvgX(px).toFixed(1)},${toSvgY(pz).toFixed(1)}`)
              .join(' ');

            if (poly.kind === 'railway') {
              return (
                <g key={i}>
                  <polyline
                    points={ptsStr}
                    fill="none"
                    stroke={isSat ? '#57534e' : '#334155'}
                    strokeWidth={poly.width + 2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={ptsStr}
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth="2.4"
                    strokeDasharray="2.2 4.2"
                    strokeLinecap="butt"
                  />
                  <polyline
                    points={ptsStr}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="0.8"
                  />
                </g>
              );
            }

            const stroke =
              poly.kind === 'walkway'
                ? isSat
                  ? '#cfc5b4'
                  : '#334155'
                : poly.kind === 'highway'
                  ? isSat
                    ? '#282d35'
                    : '#1e293b'
                  : isSat
                    ? '#3c434d'
                    : '#243447';

            return (
              <g key={i}>
                <polyline
                  points={ptsStr}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={poly.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {poly.kind === 'highway' && (
                  <polyline
                    points={ptsStr}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth="0.8"
                    strokeDasharray="6 5"
                  />
                )}
              </g>
            );
          })}

          {/* Road & Railway labels */}
          <text
            x={toSvgX(298)}
            y={toSvgY(26)}
            fill={isSat ? 'rgba(255,255,255,0.78)' : 'rgba(148,163,184,0.85)'}
            fontSize="6.4"
            fontFamily="JetBrains Mono, monospace"
            transform={`rotate(90 ${toSvgX(298)} ${toSvgY(26)})`}
          >
            POLLACHI SALAI (NH-83)
          </text>
          <text
            x={toSvgX(-78)}
            y={toSvgY(-6)}
            fill={isSat ? 'rgba(241,245,249,0.85)' : 'rgba(148,163,184,0.9)'}
            fontSize="5.8"
            fontFamily="JetBrains Mono, monospace"
            transform={`rotate(-43 ${toSvgX(-78)} ${toSvgY(-6)})`}
          >
            COCHIN – SALEM RAILWAY
          </text>

          {/* Building footprints with accurate NE–SW rotations */}
          {BUILDINGS.map((b) => {
            const isSel = b.id === selectedId;
            const cx = toSvgX(b.x);
            const cy = toSvgY(b.z);
            const deg = -((b.rotationY ?? 0) * 180) / Math.PI;
            const fill = getBuildingFill(b, isSel, isSat);
            const stroke = isSel ? '#fef3c7' : isSat ? '#1f2937' : b.mapColor;

            return (
              <g
                key={b.id}
                data-building-pin={b.id}
                className="cursor-pointer transition-opacity hover:opacity-90"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectBuilding(b.id);
                }}
              >
                <g transform={`translate(${cx}, ${cy}) rotate(${deg.toFixed(1)})`}>
                  {b.style === 'amphitheatre' ? (
                    <g>
                      <circle r={b.width / 2} fill="#3f8f44" stroke={stroke} strokeWidth={isSel ? 2.4 : 1.1} />
                      <circle r={b.width * 0.34} fill={fill} stroke="#e2e8f0" strokeWidth="0.9" />
                      <circle r={b.width * 0.22} fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
                    </g>
                  ) : b.style === 'football_ground' ? (
                    <g>
                      <rect
                        x={-b.width / 2}
                        y={-b.depth / 2}
                        width={b.width}
                        height={b.depth}
                        rx={2}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSel ? 2.4 : 1.1}
                      />
                      <rect
                        x={-b.width * 0.43}
                        y={-b.depth * 0.41}
                        width={b.width * 0.86}
                        height={b.depth * 0.82}
                        fill="none"
                        stroke="rgba(255,255,255,0.75)"
                        strokeWidth="0.8"
                      />
                      <line
                        x1={0}
                        y1={-b.depth * 0.41}
                        x2={0}
                        y2={b.depth * 0.41}
                        stroke="rgba(255,255,255,0.75)"
                        strokeWidth="0.7"
                      />
                      <circle r="6" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="0.7" />
                    </g>
                  ) : b.style === 'basketball_courts' ? (
                    <g>
                      <rect
                        x={-b.width / 2}
                        y={-b.depth / 2}
                        width={b.width}
                        height={b.depth}
                        fill="#b57b50"
                        stroke={stroke}
                        strokeWidth={isSel ? 2.2 : 1.0}
                      />
                      <rect
                        x={-b.width * 0.42}
                        y={-b.depth * 0.39}
                        width={b.width * 0.84}
                        height={b.depth * 0.78}
                        fill={fill}
                        stroke="#f8fafc"
                        strokeWidth="0.6"
                      />
                      <circle r="3" fill="#d4a962" stroke="#f8fafc" strokeWidth="0.5" />
                    </g>
                  ) : (
                    <rect
                      x={-b.width / 2}
                      y={-b.depth / 2}
                      width={b.width}
                      height={b.depth}
                      rx={2}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSel ? 2.4 : 1.1}
                    />
                  )}
                </g>

                {showLabels && (
                  <text
                    x={cx}
                    y={cy + 1.8}
                    textAnchor="middle"
                    fontSize={b.width > 42 ? '6.2' : '5.2'}
                    fontWeight="600"
                    fill={isSel ? '#0f172a' : isSat ? '#0f172a' : '#e2e8f0'}
                    style={{
                      paintOrder: 'stroke',
                      stroke: isSat ? 'rgba(255,255,255,0.82)' : 'rgba(10,20,32,0.88)',
                      strokeWidth: isSel ? '0' : '2px',
                    }}
                    className="pointer-events-none"
                  >
                    {b.shortName}
                  </text>
                )}
              </g>
            );
          })}

          {/* Plus Code WXMG+7Q Anchor Marker */}
          <g transform={`translate(${toSvgX(0)}, ${toSvgY(0)})`} className="pointer-events-none">
            <circle r="3.2" fill="#f59e0b" />
            <circle r="7.5" fill="none" stroke="#f59e0b" strokeWidth="1.0" strokeOpacity="0.7" />
          </g>

          {/* Navigation Route Polyline */}
          {routePathD && (
            <g className="pointer-events-none">
              <path
                d={routePathD}
                fill="none"
                stroke="#5eead4"
                strokeWidth="6.0"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.32"
              />
              <path
                d={routePathD}
                fill="none"
                stroke="#14b8a6"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="6 4"
              />
              {route && (
                <>
                  <circle
                    cx={toSvgX(route.points[0].x)}
                    cy={toSvgY(route.points[0].z)}
                    r="4.6"
                    fill="#10b981"
                    stroke="#fff"
                    strokeWidth="1.2"
                  />
                  <circle
                    cx={toSvgX(route.points[route.points.length - 1].x)}
                    cy={toSvgY(route.points[route.points.length - 1].z)}
                    r="4.6"
                    fill="#f59e0b"
                    stroke="#fff"
                    strokeWidth="1.2"
                  />
                </>
              )}
            </g>
          )}

          {/* Animated Walker Position on 2D Map */}
          {walkerPoint && (
            <g
              transform={`translate(${toSvgX(walkerPoint.x)}, ${toSvgY(walkerPoint.z)})`}
              className="pointer-events-none"
            >
              <circle r="6.0" fill="rgba(20,184,166,0.35)" />
              <circle r="3.2" fill="#f8fafc" stroke="#14b8a6" strokeWidth="1.4" />
            </g>
          )}
        </svg>
      </div>

      {/* Top-right Map Style & Zoom Controls */}
      <div
        className="fixed top-20 right-4 z-20 flex flex-col gap-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div
          className="flex flex-col rounded-xl border border-white/12 overflow-hidden"
          style={{ backgroundColor: 'rgba(11, 18, 28, 0.90)' }}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.25).toFixed(2))))}
            title="Zoom in"
            aria-label="Zoom in"
            className="w-10 h-10 flex items-center justify-center text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            title="Zoom out"
            aria-label="Zoom out"
            className="w-10 h-10 flex items-center justify-center text-slate-200 hover:bg-white/10 border-t border-white/10 transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Reset map view"
            aria-label="Reset map view"
            className="w-10 h-10 flex items-center justify-center text-slate-200 hover:bg-white/10 border-t border-white/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMapStyle((s) => (s === 'satellite' ? 'blueprint' : 'satellite'))}
          title="Toggle Satellite / Blueprint style"
          className="w-10 h-10 rounded-xl border border-white/12 flex items-center justify-center text-teal-300 hover:bg-white/10 transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(11, 18, 28, 0.90)' }}
        >
          <Layers className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setShowLabels((l) => !l)}
          title="Toggle building labels"
          className={`w-10 h-10 rounded-xl border border-white/12 flex items-center justify-center text-xs font-semibold transition-colors cursor-pointer ${
            showLabels ? 'text-white' : 'text-slate-400'
          }`}
          style={{ backgroundColor: 'rgba(11, 18, 28, 0.90)' }}
        >
          Aa
        </button>

        <button
          type="button"
          onClick={() => setShowGrid((g) => !g)}
          title="Toggle coordinate grid"
          className={`w-10 h-10 rounded-xl border border-white/12 flex items-center justify-center text-xs font-mono-tech transition-colors cursor-pointer ${
            showGrid ? 'text-white' : 'text-slate-400'
          }`}
          style={{ backgroundColor: 'rgba(11, 18, 28, 0.90)' }}
        >
          #
        </button>
      </div>

      {/* Bottom-left Geo Anchor & North Compass */}
      <div
        className="fixed bottom-28 left-4 z-20 hidden sm:flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-white/12 text-xs"
        style={{ backgroundColor: 'rgba(11, 18, 28, 0.90)' }}
      >
        <Compass className="w-4 h-4 text-amber-400 shrink-0" />
        <div>
          <div className="font-mono-tech text-white font-medium">
            {CAMPUS_META.plusCode} · {CAMPUS_META.lat.toFixed(4)}° N, {CAMPUS_META.lng.toFixed(4)}° E
          </div>
          <div className="text-[11px] text-slate-400">
            OSM roads & railway · Zoom {Math.round(zoom * 100)}%
          </div>
        </div>
        <a
          href={CAMPUS_META.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-2 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/8 text-teal-300 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
        >
          Open Maps
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
