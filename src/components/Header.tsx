import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  ChevronRight,
  History,
  Menu,
  Mic,
  MoreVertical,
  Settings,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import { getStrings } from '../utils/i18n';

interface HeaderProps {
  onOpenMenu: () => void;
  onOpenHistory: () => void;
  onOpenFuelPrice: () => void;
  onOpenCalculator: () => void;
  onOpenVoiceEntry: () => void;
  onOpenPumpSettings: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMenu,
  onOpenHistory,
  onOpenFuelPrice,
  onOpenCalculator,
  onOpenVoiceEntry,
  onOpenPumpSettings,
  onOpenSettings,
}) => {
  const { state, resolvedTheme } = useFuelHub();
  const t = getStrings(state.language);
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
    <header className="no-print sticky top-0 z-30 bg-[#560B0B] text-[#EAD2AC] border-b border-[#3B0606] shadow-md">
      <div className="max-w-3xl mx-auto px-4 h-15 grid grid-cols-[44px_1fr_44px] items-center gap-2">
        {/* Left: Menu Button (☰) in Warm Cream (#EAD2AC) */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open all features menu"
            className="p-2 -ml-2 rounded-xl text-[#EAD2AC] hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Center: /maroon-logo.png + bold FUEL HUB title */}
        <div className="flex items-center justify-center gap-2.5 min-w-0">
          <img
            src="/maroon-logo.png"
            alt="Fuel Hub"
            className="w-9 h-9 rounded-xl bg-[#560B0B] object-cover ring-1 ring-[#EAD2AC]/50 shadow-xs shrink-0"
          />
          <span className="text-lg sm:text-xl font-black tracking-tight text-[#EAD2AC] uppercase truncate">
            FUEL HUB
          </span>
        </div>

        {/* Right: Three-Dots Menu (⋮) in Warm Cream (#EAD2AC) */}
        <div ref={menuContainerRef} className="relative flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-label="Quick actions and settings menu"
            aria-expanded={isDropdownOpen}
            className={`p-2 -mr-2 rounded-xl transition-colors cursor-pointer ${
              isDropdownOpen
                ? 'bg-[#3B0606] text-[#EAD2AC] ring-1 ring-[#EAD2AC]/60 shadow-xs'
                : 'text-[#EAD2AC] hover:bg-white/10 active:bg-white/15'
            }`}
          >
            <MoreVertical className="w-6 h-6" />
          </button>

          {isDropdownOpen && (
            <div
              role="menu"
              aria-label="Quick Actions and Settings"
              className="absolute right-0 top-full mt-2 w-72 max-h-[80dvh] overflow-y-auto bg-white text-[#2A0E0E] rounded-[16px] border border-[#E6E0D6] shadow-xl shadow-black/20 p-2 z-50 space-y-1.5"
            >
              <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#7A6B6B] border-b border-[#E6E0D6]">
                {t.quickActions}
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenFuelPrice();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <Tag className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#2A0E0E] text-sm">
                      {t.fuelPrice}
                    </div>
                    <div className="text-[11px] text-[#7A6B6B] tabular-nums">
                      P: {state.fuelPrices.petrol || '—'} • D:{' '}
                      {state.fuelPrices.diesel || '—'} • PP:{' '}
                      {state.fuelPrices.powerPetrol || '—'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A3A8A2] group-hover:text-[#560B0B]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenHistory();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <History className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#2A0E0E] text-sm">
                      {t.shiftHistory}
                    </div>
                    <div className="text-[11px] text-[#7A6B6B]">
                      {state.shiftHistory.length === 0
                        ? t.noCompletedShifts
                        : t.completedShiftsCount(state.shiftHistory.length)}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A3A8A2] group-hover:text-[#560B0B]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenCalculator();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <Calculator className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#2A0E0E] text-sm">
                      {t.calculator}
                    </div>
                    <div className="text-[11px] text-[#7A6B6B]">
                      {t.calculatorDesc}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A3A8A2] group-hover:text-[#560B0B]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenVoiceEntry();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#EAD2AC] text-[#560B0B] flex items-center justify-center shrink-0">
                    <Mic className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#2A0E0E] text-sm">
                      {t.voiceEntry}
                    </div>
                    <div className="text-[11px] text-[#7A6B6B]">
                      {t.voiceEntryDesc}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A3A8A2] group-hover:text-[#560B0B]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenPumpSettings();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#3B0606] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#2A0E0E] text-sm">
                      {t.pumpCountSettings}
                    </div>
                    <div className="text-[11px] text-[#7A6B6B] tabular-nums">
                      P: {state.pumpCounts.petrol} • D:{' '}
                      {state.pumpCounts.diesel} • PP:{' '}
                      {state.pumpCounts.powerPetrol}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A3A8A2] group-hover:text-[#560B0B]" />
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onOpenSettings();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <Settings className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="font-bold text-[#2A0E0E] text-sm">
                      {t.settings}
                    </div>
                    <div className="text-[11px] text-[#7A6B6B]">
                      {state.language === 'ta' ? 'தமிழ்' : 'English'} •{' '}
                      {resolvedTheme === 'day' ? t.dayModeLabel : t.nightModeLabel}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A3A8A2] group-hover:text-[#560B0B]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
