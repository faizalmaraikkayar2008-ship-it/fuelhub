import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  History,
  Menu,
  MoreVertical,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';

interface HeaderProps {
  onOpenMenu: () => void;
  onOpenHistory: () => void;
  onOpenFuelPrice: () => void;
  onOpenPumpSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMenu,
  onOpenHistory,
  onOpenFuelPrice,
  onOpenPumpSettings,
}) => {
  const { state } = useFuelHub();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDropdownOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-3xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open all features menu"
            className="p-2 -ml-2 rounded-xl text-slate-700 hover:text-[#0F5132] hover:bg-slate-100 active:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Fuel Hub"
              className="w-9 h-9 rounded-xl bg-black object-cover ring-1 ring-amber-500/35 shadow-xs shrink-0"
            />
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Fuel Hub
            </span>
          </div>
        </div>

        {/* Top-Right Three-Dots Menu (⋮): Shift History, Fuel Price & Pump Count Settings */}
        <div ref={menuContainerRef} className="relative">
          <button
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-label="Quick actions and settings menu"
            aria-expanded={isDropdownOpen}
            className={`p-2 -mr-2 rounded-xl transition-colors cursor-pointer ${
              isDropdownOpen
                ? 'bg-[#0F5132] text-white shadow-xs'
                : 'text-slate-700 hover:text-[#0F5132] hover:bg-slate-100 active:bg-slate-200/70'
            }`}
          >
            <MoreVertical className="w-6 h-6" />
          </button>

          {isDropdownOpen && (
            <div
              role="menu"
              aria-label="Quick Actions and Settings"
              className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/12 p-2 z-50 space-y-1.5"
            >
              <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                Quick Actions &amp; Settings
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenHistory();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] hover:bg-emerald-50/70 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
                    <History className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      Shift History
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {state.shiftHistory.length === 0
                        ? 'No completed shifts yet'
                        : `${state.shiftHistory.length} completed shift${
                            state.shiftHistory.length === 1 ? '' : 's'
                          }`}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F5132]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenFuelPrice();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] hover:bg-emerald-50/70 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#0F5132] flex items-center justify-center shrink-0">
                    <Tag className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      Fuel Price Settings
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      P: {state.fuelPrices.petrol || '—'} • D:{' '}
                      {state.fuelPrices.diesel || '—'} • PP:{' '}
                      {state.fuelPrices.powerPetrol || '—'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F5132]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenPumpSettings();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F8F9FA] hover:bg-emerald-50/70 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-amber-700 flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      Pump Count Settings
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      P: {state.pumpCounts.petrol} • D:{' '}
                      {state.pumpCounts.diesel} • PP:{' '}
                      {state.pumpCounts.powerPetrol}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F5132]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
