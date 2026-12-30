import { useMemo, useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { BUILDINGS, CATEGORIES, CAMPUS_META } from '../data/campusData';
import { CategoryId } from '../types/campus';
import { useDebouncedValue } from '../utils/networkResilience';

interface Props {
  open: boolean;
  selectedId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onClose: () => void;
  onSelectBuilding: (buildingId: string) => void;
  onSetRouteStart: (buildingId: string) => void;
  onSetRouteEnd: (buildingId: string) => void;
}

export function Sidebar({
  open,
  selectedId,
  searchQuery,
  onSearchChange,
  onClose,
  onSelectBuilding,
  onSetRouteStart,
  onSetRouteEnd,
}: Props) {
  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('all');
  const debouncedQuery = useDebouncedValue(searchQuery, 120);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return BUILDINGS.filter((b) => {
      if (activeCategory !== 'all' && b.category !== activeCategory) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.facilities.some((f) => f.toLowerCase().includes(q)) ||
        (b.departments ?? []).some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, debouncedQuery]);

  if (!open) return null;

  return (
    <aside
      className="fixed top-16 left-4 bottom-24 z-30 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-white/12 shadow-2xl flex flex-col overflow-hidden"
      style={{ backgroundColor: 'rgba(10, 17, 28, 0.92)' }}
      aria-label="Campus Directory"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
        <div>
          <h2 className="font-display font-semibold text-sm text-white">Campus Directory</h2>
          <p className="text-[11px] text-slate-400 font-mono-tech">
            {BUILDINGS.length} locations · {CAMPUS_META.plusCode}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close directory"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-white/10">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search blocks, labs, departments..."
            className="w-full pl-8 pr-8 py-2 rounded-lg bg-white/8 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-teal-400/70"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Tabs (interactive buttons) */}
        <div className="flex flex-wrap gap-1 mt-2.5">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-teal-500 text-slate-950'
                : 'bg-white/6 text-slate-300 hover:bg-white/12'
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-white/6 text-slate-300 hover:bg-white/12'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Directory List */}
      <div className="flex-1 overflow-y-auto campus-scroll p-2 space-y-1">
        {filtered.length === 0 ? (
          <div className="py-10 px-4 text-center text-xs text-slate-400">
            No matching campus locations found.
          </div>
        ) : (
          filtered.map((b) => {
            const cat = CATEGORIES.find((c) => c.id === b.category);
            const active = b.id === selectedId;
            return (
              <div
                key={b.id}
                className={`group rounded-xl p-2.5 transition-colors border ${
                  active
                    ? 'bg-teal-500/15 border-teal-400/40'
                    : 'bg-transparent border-transparent hover:bg-white/6'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectBuilding(b.id)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {b.name}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono-tech">{b.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{cat?.label}</span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      active ? 'text-teal-300 translate-x-0.5' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                </button>
                <div className="flex items-center gap-3 mt-1.5 pt-1.5 border-t border-white/6 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onSetRouteStart(b.id)}
                    className="text-emerald-300 hover:text-emerald-200 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Start here
                  </button>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <button
                    type="button"
                    onClick={() => onSetRouteEnd(b.id)}
                    className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Navigate to
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
