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
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Pump Reading', icon: Fuel },
  { id: 'accounts', label: 'Accounts', icon: Truck },
  { id: 'oil', label: 'Oil', icon: Droplet },
  { id: 'paytm', label: 'Paytm', icon: Smartphone },
  { id: 'settle', label: 'Settle', icon: CheckCircle2 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="no-print fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] safe-pb"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex flex-col items-center justify-center py-2 px-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#0F5132]'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 w-9 h-1 rounded-b-full bg-[#F59E0B]" />
              )}
              <div
                className={`p-1.5 rounded-xl transition-colors ${
                  isActive ? 'bg-[#0F5132]/10' : ''
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              </div>
              <span
                className={`text-[10.5px] sm:text-[11px] mt-0.5 leading-tight text-center tracking-tight ${
                  isActive ? 'font-extrabold' : 'font-semibold'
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
