import { Component, ErrorInfo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { BUILDINGS, CAMPUS_META } from './data/campusData';
import { LightingPreset, ViewMode } from './types/campus';
import { computeCampusRoute } from './utils/pathfinding';
import { Campus3DView, Campus3DViewHandle } from './components/Campus3DView';
import { Campus2DMap } from './components/Campus2DMap';
import { LandingOverlay } from './components/LandingOverlay';
import { Sidebar } from './components/Sidebar';
import { InfoPanel } from './components/InfoPanel';
import { BottomDock } from './components/BottomDock';
import { BrandLogo } from './components/BrandLogo';

class ViewportErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string; isRateLimit: boolean }
> {
  state = { hasError: false, message: '', isRateLimit: false };

  static getDerivedStateFromError(err: Error) {
    const raw = err.message || 'An unexpected rendering error occurred.';
    const isRateLimit = /rate\s*exceeded|429|too\s*many\s*requests/i.test(raw);
    return {
      hasError: true,
      isRateLimit,
      message: isRateLimit
        ? 'The hosting preview temporarily reached its request limit ("Rate exceeded."). Please wait a few seconds before retrying. The 3D campus itself runs locally and does not require Gemini API access.'
        : raw,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Campus viewport error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#0b1320] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-white/12 bg-[#111c2d] p-6">
            <h1 className="font-display text-lg font-semibold text-white mb-2">
              {this.state.isRateLimit ? 'Preview Rate Limit Reached' : 'Unable to render 3D Campus'}
            </h1>
            <p className="text-sm text-slate-300 mb-5 leading-relaxed">{this.state.message}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '', isRateLimit: false })}
                className="px-4 py-2 rounded-lg bg-white/10 text-white font-medium text-sm hover:bg-white/18 cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 cursor-pointer"
              >
                Reload Explorer
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const viewRef = useRef<Campus3DViewHandle>(null);

  const [landingActive, setLandingActive] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [lighting, setLighting] = useState<LightingPreset>('morning');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Navigation Route State
  const [routePanelOpen, setRoutePanelOpen] = useState(false);
  const [routeStartId, setRouteStartId] = useState('main-gate');
  const [routeEndId, setRouteEndId] = useState('');
  const [walkPlaying, setWalkPlaying] = useState(true);
  const [walkProgress, setWalkProgress] = useState(0);

  const activeRoute = useMemo(() => {
    if (!routeStartId || !routeEndId || routeStartId === routeEndId) return null;
    return computeCampusRoute(routeStartId, routeEndId);
  }, [routeStartId, routeEndId]);

  const selectedBuilding = useMemo(
    () => (selectedId ? BUILDINGS.find((b) => b.id === selectedId) ?? null : null),
    [selectedId],
  );

  // Keep 2D map walker animated when user is viewing 2D map with an active route
  useEffect(() => {
    if (viewMode !== '2d' || !activeRoute || !walkPlaying) return;
    let raf = 0;
    let last = performance.now();
    const speed = Math.min(0.26, 28 / Math.max(40, activeRoute.distanceMeters));
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setWalkProgress((p) => (p + dt * speed >= 1 ? 0 : p + dt * speed));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, activeRoute, walkPlaying]);

  // Global keyboard shortcuts (H = toggle HUD, Escape = close overlays)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        if (!landingActive) setDockCollapsed((c) => !c);
      } else if (e.key === 'Escape') {
        setInfoOpen(false);
        setRoutePanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [landingActive]);

  const handleExplore = useCallback(() => {
    setLandingActive(false);
    setSidebarOpen(window.innerWidth >= 1024);
  }, []);

  const handleSelectBuilding = useCallback(
    (buildingId: string | null) => {
      setSelectedId(buildingId);
      if (buildingId) {
        setLandingActive(false);
        setInfoOpen(true);
        if (viewMode === '3d') {
          viewRef.current?.focusBuilding(buildingId);
        }
      } else {
        setInfoOpen(false);
      }
    },
    [viewMode],
  );

  const handleExplore3D = useCallback((buildingId: string) => {
    setLandingActive(false);
    setViewMode('3d');
    setSelectedId(buildingId);
    setInfoOpen(true);
    window.setTimeout(() => {
      viewRef.current?.focusBuilding(buildingId);
    }, 60);
  }, []);

  const handleFirstPersonHere = useCallback((buildingId: string) => {
    setLandingActive(false);
    setSelectedId(buildingId);
    setInfoOpen(false);
    setSidebarOpen(false);
    setViewMode('fps');
    window.setTimeout(() => {
      viewRef.current?.enterFirstPersonAt(buildingId);
    }, 60);
  }, []);

  const handleSetRouteStart = useCallback((buildingId: string) => {
    setRouteStartId(buildingId);
    setRoutePanelOpen(true);
    setLandingActive(false);
    setWalkPlaying(true);
    setWalkProgress(0);
  }, []);

  const handleSetRouteEnd = useCallback((buildingId: string) => {
    setRouteEndId(buildingId);
    setRoutePanelOpen(true);
    setLandingActive(false);
    setWalkPlaying(true);
    setWalkProgress(0);
  }, []);

  const handleToggleWalkPlaying = useCallback(() => {
    setWalkPlaying((prev) => {
      const next = !prev;
      viewRef.current?.setWalkPlaying(next);
      return next;
    });
  }, []);

  const handleFollowWalker = useCallback(() => {
    setViewMode('3d');
    setInfoOpen(false);
    setWalkPlaying(true);
    viewRef.current?.setFollowWalker(true);
  }, []);

  const handleClearRoute = useCallback(() => {
    setRouteEndId('');
    setWalkProgress(0);
    setWalkPlaying(false);
    viewRef.current?.setFollowWalker(false);
  }, []);

  const handleResetCamera = useCallback(() => {
    if (viewMode === '2d') {
      setViewMode('3d');
      window.setTimeout(() => viewRef.current?.resetCamera(), 60);
    } else {
      viewRef.current?.resetCamera();
    }
  }, [viewMode]);

  return (
    <ViewportErrorBoundary>
      <div className="relative w-full h-full overflow-hidden bg-[#0b1320]">
        {/* Full-Viewport Interactive Scene: 3D/FPS WebGL or 2D Aerial Map */}
        {viewMode === '2d' ? (
          <Campus2DMap
            selectedId={selectedId}
            route={activeRoute}
            walkProgress={walkProgress}
            onSelectBuilding={(id) => handleSelectBuilding(id)}
          />
        ) : (
          <Campus3DView
            ref={viewRef}
            viewMode={viewMode}
            lighting={lighting}
            landingActive={landingActive}
            selectedId={selectedId}
            route={activeRoute}
            onSelectBuilding={(id) => handleSelectBuilding(id)}
            onOpenBuildingInfo={(id) => {
              setSelectedId(id);
              setInfoOpen(true);
            }}
            onWalkProgress={setWalkProgress}
            onSwitchTo2D={() => setViewMode('2d')}
          />
        )}

        {/* Landing Overlay (dismissed on Explore Campus or search click) */}
        {landingActive && (
          <LandingOverlay
            onExplore={handleExplore}
            onSelectBuilding={(id) => {
              setLandingActive(false);
              setSelectedId(id);
              setInfoOpen(true);
            }}
          />
        )}

        {/* Active Explorer Top Bar */}
        {!landingActive && (
          <header
            className="fixed top-3 left-3 right-3 sm:left-4 sm:right-4 z-30 h-12 px-3 sm:px-4 rounded-xl border border-white/12 flex items-center justify-between gap-4 shadow-lg"
            style={{ backgroundColor: 'rgba(10, 17, 28, 0.90)' }}
          >
            {/* Left: Directory toggle + Brand */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((s) => !s)}
                aria-label={sidebarOpen ? 'Hide campus directory' : 'Show campus directory'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                  sidebarOpen ? 'bg-teal-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <BrandLogo size={24} />
                <span className="font-display font-semibold text-sm text-white whitespace-nowrap truncate">
                  Rathinam Campus Explorer
                </span>
              </div>
            </div>

            {/* Center: Quick search trigger on desktop */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-xs text-slate-300 border border-white/8 transition-colors max-w-xs w-full cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {searchQuery || 'Search blocks, library, labs, hostels...'}
              </span>
            </button>

            {/* Right: Location Anchor & Approximate Tag */}
            <div className="flex items-center gap-2 text-[11px] font-mono-tech text-slate-300 shrink-0">
              <span className="hidden sm:inline">{CAMPUS_META.plusCode}</span>
              <span aria-hidden="true" className="hidden lg:inline text-slate-600">·</span>
              <span className="hidden lg:inline text-slate-400">Coimbatore 641021</span>
              <span className="hidden xl:inline text-slate-500">· OSM & Photo Twin</span>
              <button
                type="button"
                onClick={() => setLandingActive(true)}
                className="ml-1 px-2.5 py-1 rounded-md bg-white/8 hover:bg-white/15 text-slate-200 font-sans text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Overview
              </button>
            </div>
          </header>
        )}

        {/* Collapsible Left Directory Sidebar */}
        {!landingActive && (
          <Sidebar
            open={sidebarOpen}
            selectedId={selectedId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onClose={() => setSidebarOpen(false)}
            onSelectBuilding={(id) => handleSelectBuilding(id)}
            onSetRouteStart={handleSetRouteStart}
            onSetRouteEnd={handleSetRouteEnd}
          />
        )}

        {/* Building Information Drawer */}
        {!landingActive && infoOpen && (
          <InfoPanel
            building={selectedBuilding}
            onClose={() => setInfoOpen(false)}
            onExplore3D={handleExplore3D}
            onFirstPersonHere={handleFirstPersonHere}
            onSetRouteStart={handleSetRouteStart}
            onSetRouteEnd={handleSetRouteEnd}
          />
        )}

        {/* Unified Collapsible Bottom Control Dock */}
        {!landingActive && (
          <BottomDock
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((c) => !c)}
            viewMode={viewMode}
            onViewModeChange={(mode) => {
              setViewMode(mode);
              if (mode === 'fps') {
                setInfoOpen(false);
                setSidebarOpen(false);
              }
            }}
            lighting={lighting}
            onLightingChange={setLighting}
            routePanelOpen={routePanelOpen}
            onToggleRoutePanel={() => setRoutePanelOpen((o) => !o)}
            routeStartId={routeStartId}
            routeEndId={routeEndId}
            onRouteStartChange={(id) => {
              setRouteStartId(id);
              setWalkPlaying(true);
              setWalkProgress(0);
            }}
            onRouteEndChange={(id) => {
              setRouteEndId(id);
              setWalkPlaying(true);
              setWalkProgress(0);
            }}
            route={activeRoute}
            walkPlaying={walkPlaying}
            onToggleWalkPlaying={handleToggleWalkPlaying}
            onFollowWalker={handleFollowWalker}
            onClearRoute={handleClearRoute}
            onResetCamera={handleResetCamera}
          />
        )}
      </div>
    </ViewportErrorBoundary>
  );
}
