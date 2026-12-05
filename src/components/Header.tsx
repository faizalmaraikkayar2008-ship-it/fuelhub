import React, { useEffect, useRef, useState } from 'react';
import {
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Droplet,
  Fuel,
  GlassWater,
  Menu,
  MoreVertical,
  Receipt,
  Smartphone,
  Tag,
  Truck,
  Wallet,
} from 'lucide-react';
import type { ActiveTab } from '../types/fuelHub';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenMenu: () => void;
}

const ALL_FEATURES: {
  id: ActiveTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Pump Reading', icon: Fuel },
  { id: 'accounts', label: 'Accounts', icon: Truck },
  { id: 'oil', label: 'Oil & Duty Oil', icon: Droplet },
  { id: 'water', label: 'Distilled Water', icon: GlassWater },
  { id: 'dutyPayment', label: 'Duty Payment', icon: Wallet },
  { id: 'paytm', label: 'Paytm', icon: Smartphone },
  { id: 'outstanding', label: 'Outstanding', icon: Clock },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'denomination', label: 'Denomination', icon: Banknote },
  { id: 'fuelPrice', label: 'Fuel Price', icon: Tag },
  { id: 'settle', label: 'Settle & Shift History', icon: CheckCircle2 },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenMenu,
}) => {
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
            aria-label="Open menu"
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

        {/* Top-Right Three-Dots Menu (⋮) */}
        <div ref={menuContainerRef} className="relative">
          <button
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-label="All features menu"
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
              aria-label="All Fuel Hub Features"
              className="absolute right-0 mt-2 w-64 max-h-[78dvh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/12 p-1.5 z-50"
            >
              <div className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
                All Features
              </div>
              <div className="space-y-0.5">
                {ALL_FEATURES.map(({ id, label, icon: Icon }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectTab(id);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#0F5132] text-white shadow-2xs'
                          : 'text-slate-700 hover:bg-[#F8F9FA] hover:text-[#0F5132]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#F59E0B]' : 'text-slate-500'
                          }`}
                        />
                        <span
                          className={`text-sm truncate ${
                            isActive ? 'font-extrabold' : 'font-semibold'
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                      {isActive && (
                        <Check className="w-4 h-4 text-[#F59E0B] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
