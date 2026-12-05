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
        <div className="p-5 bg-[#0F5132] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Fuel Hub"
              className="w-10 h-10 rounded-xl bg-black object-cover ring-1 ring-amber-400/40 shrink-0"
            />
            <div>
              <h2 className="text-lg font-extrabold tracking-tight leading-none">
                Fuel Hub
              </h2>
              <p className="text-xs text-emerald-100/85 mt-1 font-medium">
                All Features
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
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
                    ? 'bg-[#0F5132] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-[#F8F9FA] hover:text-[#0F5132]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4.5 h-4.5 shrink-0 ${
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
        </nav>

        <div className="p-4 border-t border-slate-100 text-center text-xs text-slate-400 font-medium shrink-0">
          Auto-saved locally on this device
        </div>
      </aside>
    </div>
  );
};
