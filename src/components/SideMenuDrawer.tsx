import React from 'react';
import {
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Droplet,
  Fuel,
  GlassWater,
  Receipt,
  Smartphone,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type { ActiveTab } from '../types/fuelHub';

interface SideMenuDrawerProps {
  isOpen: boolean;
  activeTab: ActiveTab;
  onClose: () => void;
  onSelectTab: (tab: ActiveTab) => void;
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

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  isOpen,
  activeTab,
  onClose,
  onSelectTab,
}) => {
  if (!isOpen) return null;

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
        <div className="p-5 bg-[#0B0B0C] text-white flex items-center justify-between shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3">
            <img
              src="/fuelhub-logo.png"
              alt="Fuel Hub"
              className="w-10 h-10 rounded-xl bg-[#0B0B0C] object-cover ring-1 ring-[#B8F200]/50 shrink-0"
            />
            <div>
              <h2 className="text-lg font-black tracking-tight leading-none uppercase">
                FUEL HUB
              </h2>
              <p className="text-xs text-[#B8F200] mt-1 font-bold">
                All Features
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 rounded-xl text-[#B8F200] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav
          aria-label="All Features Navigation"
          className="p-3 space-y-1 flex-1 overflow-y-auto"
        >
          {ALL_FEATURES.map(({ id, label, icon: Icon }) => {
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
                    ? 'bg-[#093E78] text-white border border-[#B8F200]/50 shadow-xs'
                    : 'text-[#0B0B0C] hover:bg-[#F1F5F9] hover:text-[#093E78]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4.5 h-4.5 shrink-0 ${
                      isActive ? 'text-[#B8F200]' : 'text-[#64748B]'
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
                  <Check className="w-4 h-4 text-[#B8F200] shrink-0" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2E8F0] text-center text-xs text-[#64748B] font-medium shrink-0">
          Auto-saved locally on this device
        </div>
      </aside>
    </div>
  );
};
