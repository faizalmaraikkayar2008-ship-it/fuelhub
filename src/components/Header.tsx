import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Menu, MoreVertical } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import { getStrings } from '../utils/i18n';
import {
  AnimatedGearIcon,
  AnimatedMicIcon,
  AnimatedTagIcon,
} from './AnimatedMicroIcons';

interface HeaderProps {
  onOpenMenu: () => void;
  onOpenFuelPrice: () => void;
  onOpenPumpSettings: () => void;
  onOpenSettings: () => void;
  onOpenVoiceEntry: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMenu,
  onOpenFuelPrice,
  onOpenPumpSettings,
  onOpenSettings,
  onOpenVoiceEntry,
}) => {
  const { state } = useFuelHub();
  const t = getStrings(state.language);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [tapPulse, setTapPulse] = useState<Record<string, number>>({});
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const bumpPulse = (key: string) => {
    setTapPulse((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  };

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
    <header className="no-print sticky top-0 z-30 bg-[#A3A8A2] text-[#111827] border-b border-[#8C918B] shadow-md">
      <div className="max-w-3xl mx-auto px-4 h-15 grid grid-cols-[44px_1fr_44px] items-center gap-2">
        {/* Left: Menu Button (☰) in crisp Charcoal (#111827) */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open all features menu"
            className="p-2 -ml-2 rounded-xl text-[#111827] hover:bg-black/10 active:bg-black/15 transition-colors cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Center: /maroon-logo.png + bold FUEL HUB title */}
        <div className="flex items-center justify-center gap-2.5 min-w-0">
          <img
            src="/maroon-logo.png"
            alt="Fuel Hub"
            className="w-9 h-9 rounded-xl bg-[#560B0B] object-cover ring-1 ring-[#111827]/25 shadow-xs shrink-0"
          />
          <span className="text-lg sm:text-xl font-black tracking-tight text-[#111827] uppercase truncate">
            FUEL HUB
          </span>
        </div>

        {/* Right: Three-Dots Menu (⋮) — ONLY 4 items: Fuel Price, Pump Setup, Settings, Voice Entry */}
        <div ref={menuContainerRef} className="relative flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-label="Quick actions and settings menu"
            aria-expanded={isDropdownOpen}
            className={`p-2 -mr-2 rounded-xl transition-colors cursor-pointer ${
              isDropdownOpen
                ? 'bg-black/15 text-[#111827] ring-1 ring-[#111827]/30 shadow-xs'
                : 'text-[#111827] hover:bg-black/10 active:bg-black/15'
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

              {/* 1. Fuel Price */}
              <button
                type="button"
                role="menuitem"
                onPointerDown={() => bumpPulse('fuelPrice')}
                onClick={() => {
                  bumpPulse('fuelPrice');
                  setIsDropdownOpen(false);
                  onOpenFuelPrice();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <AnimatedTagIcon
                      className="w-5 h-5"
                      active={isDropdownOpen}
                      trigger={tapPulse.fuelPrice || 0}
                    />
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

              {/* 2. Pump Setup */}
              <button
                type="button"
                role="menuitem"
                onPointerDown={() => bumpPulse('pumpSetup')}
                onClick={() => {
                  bumpPulse('pumpSetup');
                  setIsDropdownOpen(false);
                  onOpenPumpSettings();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#3B0606] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <AnimatedGearIcon
                      className="w-5 h-5"
                      active={isDropdownOpen}
                      trigger={tapPulse.pumpSetup || 0}
                    />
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

              {/* 3. Settings */}
              <button
                type="button"
                role="menuitem"
                onPointerDown={() => bumpPulse('settings')}
                onClick={() => {
                  bumpPulse('settings');
                  setIsDropdownOpen(false);
                  onOpenSettings();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shrink-0">
                    <AnimatedGearIcon
                      className="w-5 h-5"
                      active={isDropdownOpen}
                      trigger={tapPulse.settings || 0}
                    />
                  </div>
                  <div>
                    <div className="font-bold text-[#2A0E0E] text-sm">
                      {t.settings}
                    </div>
                    <div className="text-[11px] text-[#7A6B6B]">
                      {state.language === 'ta' ? 'தமிழ்' : 'English'} •{' '}
                      {t.settingsDesc}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A3A8A2] group-hover:text-[#560B0B]" />
              </button>

              {/* 4. Voice Entry */}
              <button
                type="button"
                role="menuitem"
                onPointerDown={() => bumpPulse('voice')}
                onClick={() => {
                  bumpPulse('voice');
                  setIsDropdownOpen(false);
                  onOpenVoiceEntry();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F4F1EC] hover:bg-[#EAD2AC]/35 transition-colors text-left cursor-pointer group active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#EAD2AC] text-[#560B0B] flex items-center justify-center shrink-0">
                    <AnimatedMicIcon
                      className="w-5 h-5"
                      active={isDropdownOpen}
                      trigger={tapPulse.voice || 0}
                    />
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
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
