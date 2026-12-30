import { useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { BUILDINGS, CAMPUS_META } from '../data/campusData';
import { BuildingData } from '../types/campus';
import { useDebouncedValue } from '../utils/networkResilience';

interface Props {
  onExplore: () => void;
  onSelectBuilding: (buildingId: string) => void;
}

export function LandingOverlay({ onExplore, onSelectBuilding }: Props) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 120);

  const matches: BuildingData[] = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];
    return BUILDINGS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.facilities.some((f) => f.toLowerCase().includes(q)) ||
        (b.departments ?? []).some((d) => d.toLowerCase().includes(q)),
    ).slice(0, 5);
  }, [debouncedQuery]);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Top minimal brand row */}
      <div className="flex items-center justify-between">
        <div
          className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-xl border border-white/15"
          style={{ backgroundColor: 'rgba(10, 17, 28, 0.84)' }}
        >
          <BrandLogo size={30} />
          <span className="font-display font-semibold text-white tracking-tight whitespace-nowrap">
            Rathinam Campus Explorer
          </span>
        </div>

        <div
          className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/12 text-xs text-slate-200 font-mono-tech"
          style={{ backgroundColor: 'rgba(10, 17, 28, 0.80)' }}
        >
          <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span>{CAMPUS_META.plusCode}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>Eachanari, Coimbatore</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>{CAMPUS_META.pin}</span>
        </div>
      </div>

      {/* Bottom-left hero title card leaving central 3D campus completely visible */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div
          className="pointer-events-auto max-w-xl p-6 sm:p-7 rounded-2xl border border-white/15 shadow-2xl"
          style={{ backgroundColor: 'rgba(10, 17, 28, 0.86)' }}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300 font-medium mb-2.5">
            <span>{CAMPUS_META.name}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>{CAMPUS_META.areaAcres} Acres</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="font-mono-tech text-amber-300">{CAMPUS_META.plusCode}</span>
          </div>

          <h1
            className="font-display font-semibold text-white tracking-tight leading-[1.08] mb-3"
            style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.75rem)', textWrap: 'balance' }}
          >
            Explore Rathinam Techzone in Interactive 3D
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed mb-5 max-w-lg">
            Navigate the RTC Main Block, Grand Hall, Amphitheatre, Research Hub, Pharmacy, IT Park, hostels, and sports grounds aligned to Pollachi Salai and the Cochin–Salem railway line.
          </p>

          {/* Search location input */}
          <div className="relative mb-4">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Grand Hall, Amphitheatre, Research Hub, Pharmacy, Turf..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/8 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400/70 transition-colors"
            />
            {matches.length > 0 && (
              <div
                className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-white/15 overflow-hidden shadow-2xl"
                style={{ backgroundColor: 'rgba(10, 17, 28, 0.96)' }}
              >
                {matches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBuilding(b.id)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-white/10 transition-colors border-b border-white/8 last:border-b-0 cursor-pointer"
                  >
                    <div>
                      <div className="text-white font-medium">{b.name}</div>
                      <div className="text-xs text-slate-400">
                        {b.code} · {b.facilities[0]}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-teal-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Campus
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-400 max-w-[290px] leading-snug">
              OSM-aligned reconstruction around {CAMPUS_META.plusCode}. Unverified exteriors labeled approximate.
            </div>
          </div>
        </div>

        {/* Quiet campus summary stats on wide desktop */}
        <div
          className="hidden xl:flex items-center gap-6 px-6 py-4 rounded-2xl border border-white/12 text-xs"
          style={{ backgroundColor: 'rgba(10, 17, 28, 0.80)' }}
        >
          <div>
            <div className="font-mono-tech text-xl font-semibold text-white">{BUILDINGS.length}</div>
            <div className="text-slate-400">Mapped Landmarks</div>
          </div>
          <div className="w-px h-8 bg-white/12" />
          <div>
            <div className="font-mono-tech text-xl font-semibold text-white">70 ac</div>
            <div className="text-slate-400">Techzone Campus</div>
          </div>
          <div className="w-px h-8 bg-white/12" />
          <div>
            <div className="font-mono-tech text-xl font-semibold text-white">3 Views</div>
            <div className="text-slate-400">3D · 2D Map · Walk</div>
          </div>
        </div>
      </div>
    </div>
  );
}
