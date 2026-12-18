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
    <header className="no-print sticky top-0 z-30 bg-[#0B0B0C] text-white border-b border-white/10 shadow-md">
      <div className="max-w-3xl mx-auto px-4 h-15 grid grid-cols-[44px_1fr_44px] items-center gap-2">
        {/* Left: Menu Button (☰) in Electric Lime Green (#B8F200) */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open all features menu"
            className="p-2 -ml-2 rounded-xl text-[#B8F200] hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Center: /fuelhub-logo.png + bold FUEL HUB title */}
        <div className="flex items-center justify-center gap-2.5 min-w-0">
          <img
            src="/fuelhub-logo.png"
            alt="Fuel Hub"
            className="w-9 h-9 rounded-xl bg-[#0B0B0C] object-cover ring-1 ring-[#B8F200]/50 shadow-xs shrink-0"
          />
          <span className="text-lg sm:text-xl font-black tracking-tight text-white uppercase truncate">
            FUEL HUB
          </span>
        </div>

        {/* Right: Three-Dots Menu (⋮) in Electric Lime Green (#B8F200) */}
        <div ref={menuContainerRef} className="relative flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-label="Quick actions and settings menu"
            aria-expanded={isDropdownOpen}
            className={`p-2 -mr-2 rounded-xl transition-colors cursor-pointer ${
              isDropdownOpen
                ? 'bg-[#093E78] text-[#B8F200] ring-1 ring-[#B8F200]/60 shadow-xs'
                : 'text-[#B8F200] hover:bg-white/10 active:bg-white/15'
            }`}
          >
            <MoreVertical className="w-6 h-6" />
          </button>

          {isDropdownOpen && (
            <div
              role="menu"
              aria-label="Quick Actions and Settings"
              className="absolute right-0 top-full mt-2 w-72 bg-white text-[#0B0B0C] rounded-[16px] border border-[#E2E8F0] shadow-xl shadow-slate-900/20 p-2 z-50 space-y-1.5"
            >
              <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#64748B] border-b border-[#E2E8F0]">
                Quick Actions &amp; Settings
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenFuelPrice();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F1F5F9] hover:bg-[#093E78]/10 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#093E78] text-[#B8F200] flex items-center justify-center shrink-0">
                    <Tag className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#0B0B0C] text-sm">
                      Fuel Price
                    </div>
                    <div className="text-[11px] text-[#64748B] tabular-nums">
                      P: {state.fuelPrices.petrol || '—'} • D:{' '}
                      {state.fuelPrices.diesel || '—'} • PP:{' '}
                      {state.fuelPrices.powerPetrol || '—'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#64748B] group-hover:text-[#093E78]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenHistory();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F1F5F9] hover:bg-[#093E78]/10 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#093E78] text-[#B8F200] flex items-center justify-center shrink-0">
                    <History className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#0B0B0C] text-sm">
                      Shift History
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {state.shiftHistory.length === 0
                        ? 'No completed shifts yet'
                        : `${state.shiftHistory.length} completed shift${
                            state.shiftHistory.length === 1 ? '' : 's'
                          }`}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#64748B] group-hover:text-[#093E78]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenPumpSettings();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F1F5F9] hover:bg-[#093E78]/10 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0B0B0C] text-[#B8F200] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#0B0B0C] text-sm">
                      Pump Count Settings
                    </div>
                    <div className="text-[11px] text-[#64748B] tabular-nums">
                      P: {state.pumpCounts.petrol} • D:{' '}
                      {state.pumpCounts.diesel} • PP:{' '}
                      {state.pumpCounts.powerPetrol}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#64748B] group-hover:text-[#093E78]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
