import {
  ChevronDown,
  ChevronUp,
  Eye,
  Footprints,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Route,
  Sun,
  Sunset,
  Moon,
  X,
} from 'lucide-react';
import { BUILDINGS } from '../data/campusData';
import { ComputedRoute, LightingPreset, ViewMode } from '../types/campus';
import { formatDistance } from '../utils/pathfinding';

interface Props {
  collapsed: boolean;
  onToggleCollapse: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  lighting: LightingPreset;
  onLightingChange: (preset: LightingPreset) => void;
  routePanelOpen: boolean;
  onToggleRoutePanel: () => void;
  routeStartId: string;
  routeEndId: string;
  onRouteStartChange: (id: string) => void;
  onRouteEndChange: (id: string) => void;
  route: ComputedRoute | null;
  walkPlaying: boolean;
  onToggleWalkPlaying: () => void;
  onFollowWalker: () => void;
  onClearRoute: () => void;
  onResetCamera: () => void;
}

export function BottomDock({
  collapsed,
  onToggleCollapse,
  viewMode,
  onViewModeChange,
  lighting,
  onLightingChange,
  routePanelOpen,
  onToggleRoutePanel,
  routeStartId,
  routeEndId,
  onRouteStartChange,
  onRouteEndChange,
  route,
  walkPlaying,
  onToggleWalkPlaying,
  onFollowWalker,
  onClearRoute,
  onResetCamera,
}: Props) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[min(940px,95vw)]">
      {/* Expandable Route Planner Drawer anchored neatly right above bottom dock */}
      {!collapsed && routePanelOpen && (
        <div
          className="mb-2 w-full sm:w-[680px] max-w-[94vw] p-3.5 rounded-2xl border border-white/14 shadow-2xl"
          style={{ backgroundColor: 'rgba(10, 17, 28, 0.94)' }}
        >
          <div className="flex items-center justify-between mb-2.5">
            <div className="text-xs font-semibold text-white flex items-center gap-2">
              <Route className="w-3.5 h-3.5 text-teal-400" />
              Campus Walking Navigation
            </div>
            <button
              type="button"
              onClick={onToggleRoutePanel}
              aria-label="Close route planner"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-400">
              Start Location
              <select
                value={routeStartId}
                onChange={(e) => onRouteStartChange(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-lg bg-[#142033] border border-white/12 text-xs text-white focus:outline-none focus:border-teal-400"
              >
                <option value="">Choose start...</option>
                {BUILDINGS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName} ({b.code})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] text-slate-400">
              Destination
              <select
                value={routeEndId}
                onChange={(e) => onRouteEndChange(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-lg bg-[#142033] border border-white/12 text-xs text-white focus:outline-none focus:border-teal-400"
              >
                <option value="">Choose destination...</option>
                {BUILDINGS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName} ({b.code})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {route && (
            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-white/10 text-xs">
              <div className="font-mono-tech text-teal-300">
                {formatDistance(route.distanceMeters)} · Approx. {route.estimatedMinutes} min walk
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleWalkPlaying}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 text-white hover:bg-white/18 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {walkPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {walkPlaying ? 'Pause' : 'Play'}
                </button>
                {viewMode === '3d' && (
                  <button
                    type="button"
                    onClick={onFollowWalker}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-500 text-slate-950 font-semibold hover:bg-teal-400 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Footprints className="w-3 h-3" />
                    Follow Walk
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
        className="flex items-center gap-1 px-3 py-1 rounded-t-lg border border-b-0 border-white/14 text-[11px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        style={{ backgroundColor: 'rgba(10, 17, 28, 0.88)' }}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            Show Controls
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            Hide Controls
          </>
        )}
      </button>

      {/* Main Consolidated Control Dock */}
      {!collapsed && (
        <div
          className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-2xl border border-white/14 shadow-2xl overflow-x-auto max-w-[95vw]"
          style={{ backgroundColor: 'rgba(10, 17, 28, 0.92)' }}
        >
          {/* View Mode Segmented Switch */}
          <div className="flex items-center gap-0.5 p-1 rounded-xl bg-white/6 shrink-0">
            <button
              type="button"
              onClick={() => onViewModeChange('3d')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-teal-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              3D Campus
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('2d')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === '2d'
                  ? 'bg-teal-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              2D Map
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('fps')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'fps'
                  ? 'bg-teal-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" />
              First Person
            </button>
          </div>

          <div className="w-px h-6 bg-white/12 shrink-0 hidden sm:block" />

          {/* Lighting Preset (visible for 3D / FPS) */}
          {viewMode !== '2d' && (
            <>
              <div className="flex items-center gap-0.5 p-1 rounded-xl bg-white/6 shrink-0" role="group" aria-label="Time of day lighting">
                <button
                  type="button"
                  title="Morning Daylight"
                  aria-label="Morning Daylight"
                  onClick={() => onLightingChange('morning')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    lighting === 'morning' ? 'bg-amber-400/25 text-amber-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Golden Hour"
                  aria-label="Golden Hour"
                  onClick={() => onLightingChange('golden')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    lighting === 'golden' ? 'bg-orange-400/25 text-orange-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sunset className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Evening Dusk"
                  aria-label="Evening Dusk"
                  onClick={() => onLightingChange('dusk')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    lighting === 'dusk' ? 'bg-sky-400/25 text-sky-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="w-px h-6 bg-white/12 shrink-0 hidden sm:block" />
            </>
          )}

          {/* Route Planner Trigger */}
          <button
            type="button"
            onClick={onToggleRoutePanel}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              routePanelOpen || route
                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35'
                : 'bg-white/6 text-slate-200 hover:bg-white/12'
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            <span>{route ? `${route.estimatedMinutes} min Route` : 'Directions'}</span>
          </button>

          {/* Reset Camera */}
          <button
            type="button"
            onClick={onResetCamera}
            title="Reset camera view"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/6 text-slate-200 hover:bg-white/12 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        </div>
      )}
    </div>
  );
}
