import { useEffect, useState } from 'react';
import {
  Clock,
  Footprints,
  Navigation,
  Route,
  X,
} from 'lucide-react';
import { BuildingData } from '../types/campus';
import { CATEGORIES } from '../data/campusData';
import { computeCampusRoute, formatDistance } from '../utils/pathfinding';
import { preloadImageWithBackoff } from '../utils/networkResilience';
import { BuildingFallbackArt } from './BuildingFallbackArt';

interface Props {
  building: BuildingData | null;
  onClose: () => void;
  onExplore3D: (buildingId: string) => void;
  onFirstPersonHere: (buildingId: string) => void;
  onSetRouteStart: (buildingId: string) => void;
  onSetRouteEnd: (buildingId: string) => void;
}

export function InfoPanel({
  building,
  onClose,
  onExplore3D,
  onFirstPersonHere,
  onSetRouteStart,
  onSetRouteEnd,
}: Props) {
  const [imgState, setImgState] = useState<'idle' | 'loaded' | 'failed'>('idle');

  useEffect(() => {
    if (!building?.image) {
      setImgState('idle');
      return;
    }
    const controller = new AbortController();
    setImgState('idle');
    preloadImageWithBackoff(building.image, { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) {
        setImgState(result === 'loaded' ? 'loaded' : 'failed');
      }
    });
    return () => controller.abort();
  }, [building?.id, building?.image]);

  if (!building) return null;

  const category = CATEGORIES.find((c) => c.id === building.category);
  const fromGate =
    building.id !== 'main-gate'
      ? computeCampusRoute('main-gate', building.id)
      : null;

  return (
    <aside
      className="fixed top-16 right-4 bottom-24 z-30 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-white/12 shadow-2xl flex flex-col overflow-hidden"
      style={{ backgroundColor: 'rgba(10, 17, 28, 0.94)' }}
      aria-label="Building Information"
    >
      {/* Visual Header */}
      <div className="relative shrink-0">
        {building.image && imgState === 'loaded' ? (
          <div className="relative w-full h-44 bg-slate-900">
            <img
              src={building.image}
              alt={building.name}
              referrerPolicy="no-referrer"
              onError={() => setImgState('failed')}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a111c] via-[#0a111c]/25 to-transparent" />
          </div>
        ) : (
          <div className="relative">
            <BuildingFallbackArt building={building} />
            {building.image && imgState === 'failed' && (
              <div
                className="absolute top-2.5 left-3 right-12 px-2.5 py-1 rounded-md border border-amber-400/30 text-[11px] text-amber-200 leading-tight"
                style={{ backgroundColor: 'rgba(10, 17, 28, 0.86)' }}
              >
                Photo temporarily unavailable — showing preview art
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close building details"
          className="absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(10, 17, 28, 0.72)' }}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-[11px] font-mono-tech text-slate-200">
          <span>{building.code} · {category?.label}</span>
          {building.floors && <span>{building.floors}</span>}
        </div>
      </div>

      {/* Body Content */}
      <div className="flex-1 overflow-y-auto campus-scroll p-4 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white leading-snug">
            {building.name}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed mt-2">
            {building.description}
          </p>
        </div>

        {/* Hours & Gate walking readout (clean unboxed metadata) */}
        {(building.hours || fromGate) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300 py-2.5 border-y border-white/10">
            {building.hours && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{building.hours}</span>
              </div>
            )}
            {fromGate && (
              <div className="flex items-center gap-1.5 font-mono-tech text-teal-300">
                <Footprints className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {formatDistance(fromGate.distanceMeters)} · {fromGate.estimatedMinutes} min from Gate
                </span>
              </div>
            )}
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onExplore3D(building.id)}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-semibold text-xs hover:bg-teal-400 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            Explore 3D
          </button>
          <button
            type="button"
            onClick={() => onFirstPersonHere(building.id)}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 text-white font-medium text-xs hover:bg-white/18 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Footprints className="w-3.5 h-3.5" />
            Walk Here
          </button>
          <button
            type="button"
            onClick={() => onSetRouteStart(building.id)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/12 text-emerald-300 text-xs font-medium hover:bg-emerald-500/12 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Route className="w-3.5 h-3.5" />
            Route From
          </button>
          <button
            type="button"
            onClick={() => onSetRouteEnd(building.id)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/12 text-amber-300 text-xs font-medium hover:bg-amber-500/12 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Route className="w-3.5 h-3.5" />
            Route To
          </button>
        </div>

        {/* Departments */}
        {building.departments && building.departments.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-slate-200 mb-2">Departments & Units</h3>
            <ul className="space-y-1 text-xs text-slate-300">
              {building.departments.map((d) => (
                <li key={d} className="flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-teal-400 shrink-0" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Facilities */}
        <div>
          <h3 className="text-xs font-semibold text-slate-200 mb-2">Available Facilities</h3>
          <ul className="space-y-1 text-xs text-slate-300">
            {building.facilities.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-slate-400 shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Reconstruction disclosure */}
        <p className="text-[11px] text-slate-400 pt-2 border-t border-white/8 leading-snug">
          <span className={building.isApproximate ? 'text-amber-300/90 font-medium' : 'text-teal-300/90 font-medium'}>
            {building.isApproximate ? 'Approximate Model' : 'Reference-Matched'}
          </span>
          <span aria-hidden="true"> · </span>
          {building.accuracyNote}
        </p>
      </div>
    </aside>
  );
}
