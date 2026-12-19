import React from 'react';
import {
  Banknote,
  BookOpen,
  Calculator,
  Check,
  Clock,
  Droplet,
  Fuel,
  GlassWater,
  History,
  Receipt,
  Smartphone,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { ActiveTab } from '../types/fuelHub';
import { getStrings } from '../utils/i18n';

interface SideMenuDrawerProps {
  isOpen: boolean;
  activeTab: ActiveTab;
  onClose: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCalculator: () => void;
  onOpenHistory: () => void;
}

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  isOpen,
  activeTab,
  onClose,
  onSelectTab,
  onOpenCalculator,
  onOpenHistory,
}) => {
  const { state } = useFuelHub();
  const t = getStrings(state.language);

  if (!isOpen) return null;

  const featureTabs: {
    id: ActiveTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'home', label: t.navHomeFull, icon: Fuel },
    { id: 'accounts', label: t.navAccounts, icon: Truck },
    { id: 'oil', label: t.navOilFull, icon: Droplet },
    { id: 'water', label: t.navWater, icon: GlassWater },
    { id: 'dutyPayment', label: t.navDutyPayment, icon: Wallet },
    { id: 'paytm', label: t.navPaytm, icon: Smartphone },
    { id: 'outstanding', label: t.navOutstanding, icon: Clock },
    { id: 'expenses', label: t.navExpenses, icon: Receipt },
    { id: 'denomination', label: t.navDenomination, icon: Banknote },
  ];

  return (
    <div className="no-print fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside className="relative z-10 w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col">
        <div className="p-5 bg-[#560B0B] text-[#EAD2AC] flex items-center justify-between shrink-0 border-b border-[#3B0606]">
          <div className="flex items-center gap-3">
            <img
              src="/maroon-logo.png"
              alt="Fuel Hub"
              className="w-10 h-10 rounded-xl bg-[#560B0B] object-cover ring-1 ring-[#EAD2AC]/50 shrink-0"
            />
            <div>
              <h2 className="text-lg font-black tracking-tight leading-none uppercase">
                {t.appTitle}
              </h2>
              <p className="text-xs text-[#A3A8A2] mt-1 font-bold">
                {t.allFeatures}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 rounded-xl text-[#EAD2AC] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav
          aria-label="All Features Navigation"
          className="p-3 space-y-1 flex-1 overflow-y-auto"
        >
          {featureTabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectTab(id);
                  onClose();
                }}
                className={`w-full px-3.5 py-3 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#560B0B] text-[#EAD2AC] shadow-xs'
                    : 'text-[#2A0E0E] hover:bg-[#F4F1EC] hover:text-[#560B0B]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4.5 h-4.5 shrink-0 ${
                      isActive ? 'text-[#EAD2AC]' : 'text-[#7A6B6B]'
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
                  <Check className="w-4 h-4 text-[#EAD2AC] shrink-0" />
                )}
              </button>
            );
          })}

          <div className="my-1.5 border-t border-[#E6E0D6]" />

          {/* Calculator (moved from Top-Right menu) */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCalculator();
            }}
            className="w-full px-3.5 py-3 rounded-xl flex items-center justify-between gap-3 text-left transition-colors text-[#2A0E0E] hover:bg-[#F4F1EC] hover:text-[#560B0B] cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Calculator className="w-4.5 h-4.5 shrink-0 text-[#560B0B]" />
              <span className="text-sm font-semibold truncate">
                {t.calculator}
              </span>
            </div>
          </button>

          {/* Shift History (moved from Top-Right menu) */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHistory();
            }}
            className="w-full px-3.5 py-3 rounded-xl flex items-center justify-between gap-3 text-left transition-colors text-[#2A0E0E] hover:bg-[#F4F1EC] hover:text-[#560B0B] cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <History className="w-4.5 h-4.5 shrink-0 text-[#560B0B]" />
              <span className="text-sm font-semibold truncate">
                {t.shiftHistory}
              </span>
            </div>
            {state.shiftHistory.length > 0 && (
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#EAD2AC] text-[#560B0B] tabular-nums shrink-0">
                {state.shiftHistory.length}
              </span>
            )}
          </button>

          {/* Demo / Guide (directly below Shift History) */}
          <button
            type="button"
            onClick={() => {
              onSelectTab('demo');
              onClose();
            }}
            className={`w-full px-3.5 py-3 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
              activeTab === 'demo'
                ? 'bg-[#560B0B] text-[#EAD2AC] font-bold shadow-xs'
                : 'text-[#2A0E0E] hover:bg-[#F4F1EC] hover:text-[#560B0B]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <BookOpen
                className={`w-4.5 h-4.5 shrink-0 ${
                  activeTab === 'demo' ? 'text-[#EAD2AC]' : 'text-[#560B0B]'
                }`}
              />
              <span className="text-sm font-semibold truncate">
                {t.navDemo}
              </span>
            </div>
            {activeTab === 'demo' && (
              <Check className="w-4 h-4 text-[#EAD2AC] stroke-[2.8] shrink-0" />
            )}
          </button>
        </nav>

        <div className="p-4 border-t border-[#E6E0D6] text-center text-xs text-[#7A6B6B] font-medium shrink-0">
          {t.autoSaved}
        </div>
      </aside>
    </div>
  );
};
