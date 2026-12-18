import React from 'react';
import { CheckCircle2, Droplet, Fuel, Smartphone, Truck } from 'lucide-react';
import type { ActiveTab } from '../types/fuelHub';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  ariaLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', ariaLabel: 'Home (Pump Reading)', icon: Fuel },
  { id: 'accounts', label: 'Accounts', ariaLabel: 'Accounts', icon: Truck },
  { id: 'oil', label: 'Oil', ariaLabel: 'Oil', icon: Droplet },
  { id: 'paytm', label: 'Paytm', ariaLabel: 'Paytm', icon: Smartphone },
  { id: 'settle', label: 'Settle', ariaLabel: 'Settle', icon: CheckCircle2 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="no-print fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] shadow-[0_-4px_20px_rgba(11,11,12,0.08)] safe-pb"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5">
        {NAV_ITEMS.map(({ id, label, ariaLabel, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={ariaLabel}
              onClick={() => onSelectTab(id)}
              className={`relative flex flex-col items-center justify-center py-2 px-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#093E78]'
                  : 'text-[#64748B] hover:text-[#0B0B0C]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 w-10 h-1 rounded-b-full bg-[#B8F200] shadow-[0_1px_6px_rgba(184,242,0,0.8)]" />
              )}
              <div
                className={`p-1.5 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-[#093E78] text-[#B8F200] shadow-xs'
                    : ''
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              </div>
              <span
                className={`text-[11px] mt-0.5 leading-tight text-center tracking-tight ${
                  isActive ? 'font-black text-[#093E78]' : 'font-semibold'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
