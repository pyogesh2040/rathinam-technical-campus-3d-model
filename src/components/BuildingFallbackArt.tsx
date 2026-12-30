import { BuildingData } from '../types/campus';

/**
 * Editorial architectural elevation illustration shown when a building
 * doesn't have a dedicated generated photograph (or as fallback if an image fails).
 */
export function BuildingFallbackArt({ building }: { building: BuildingData }) {
  const accent = building.mapColor || '#14b8a6';
  const isTall = building.height >= 20;
  const isWide = building.width >= 36;

  return (
    <div
      className="relative w-full h-44 overflow-hidden flex items-end justify-center"
      style={{
        background: `linear-gradient(180deg, #0d1d2e 0%, #142b3d 62%, #0c1724 100%)`,
      }}
    >
      <svg
        viewBox="0 0 360 176"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`${building.name} architectural elevation`}
      >
        {/* Subtle blueprint grid */}
        <defs>
          <pattern id={`grid-${building.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="360" height="176" fill={`url(#grid-${building.id})`} />

        {/* Distant hills silhouette */}
        <path d="M0 132 L68 102 L145 124 L232 94 L305 118 L360 100 L360 176 L0 176 Z" fill="rgba(255,255,255,0.03)" />

        {/* Ground plane */}
        <line x1="20" y1="146" x2="340" y2="146" stroke="rgba(148,163,184,0.35)" strokeWidth="1.2" />

        {/* Elevation massing tailored to building proportions */}
        <g transform="translate(180, 146)">
          {/* Plinth */}
          <rect
            x={isWide ? -116 : -88}
            y="-8"
            width={isWide ? 232 : 176}
            height="8"
            fill="#1e293b"
            stroke="rgba(226,232,240,0.28)"
          />
          {/* Main block */}
          <rect
            x={isWide ? -104 : -76}
            y={isTall ? -98 : -70}
            width={isWide ? 208 : 152}
            height={isTall ? 90 : 62}
            fill="#162838"
            stroke={accent}
            strokeWidth="1.4"
          />
          {/* Recessed architectural bays */}
          {Array.from({ length: isWide ? 7 : 5 }).map((_, i, arr) => {
            const totalW = isWide ? 184 : 128;
            const step = totalW / arr.length;
            const x = -totalW / 2 + i * step + 4;
            const w = step - 8;
            return (
              <rect
                key={i}
                x={x}
                y={isTall ? -88 : -60}
                width={w}
                height={isTall ? 68 : 44}
                fill="rgba(56,189,248,0.14)"
                stroke="rgba(203,213,225,0.22)"
                strokeWidth="0.9"
              />
            );
          })}
          {/* Horizontal slab bands */}
          {Array.from({ length: isTall ? 4 : 2 }).map((_, i) => {
            const y = isTall ? -72 + i * 18 : -44 + i * 18;
            return (
              <line
                key={i}
                x1={isWide ? -104 : -76}
                y1={y}
                x2={isWide ? 104 : 76}
                y2={y}
                stroke="rgba(226,232,240,0.32)"
                strokeWidth="1"
              />
            );
          })}
          {/* Roof parapet & overhang */}
          <rect
            x={isWide ? -110 : -82}
            y={isTall ? -104 : -76}
            width={isWide ? 220 : 164}
            height="6"
            fill={accent}
            fillOpacity="0.45"
          />
          {/* Side scale trees */}
          <circle cx={isWide ? -132 : -106} cy="-26" r="14" fill="rgba(34,197,94,0.22)" stroke="rgba(34,197,94,0.45)" />
          <line x1={isWide ? -132 : -106} y1="0" x2={isWide ? -132 : -106} y2="-12" stroke="rgba(148,163,184,0.45)" strokeWidth="2" />
          <circle cx={isWide ? 132 : 106} cy="-22" r="12" fill="rgba(34,197,94,0.2)" stroke="rgba(34,197,94,0.4)" />
          <line x1={isWide ? 132 : 106} y1="0" x2={isWide ? 132 : 106} y2="-10" stroke="rgba(148,163,184,0.45)" strokeWidth="2" />
        </g>

        {/* Quiet architectural code readout */}
        <text x="16" y="24" fill="rgba(203,213,225,0.75)" fontSize="11" fontFamily="JetBrains Mono, monospace">
          {building.code} · APPROX. ELEVATION
        </text>
        <text x="344" y="24" textAnchor="end" fill="rgba(148,163,184,0.65)" fontSize="10" fontFamily="JetBrains Mono, monospace">
          {building.width}×{building.depth} m
        </text>
      </svg>
    </div>
  );
}
