import React from 'react';
import { CheckCircle2, Droplet, Fuel, Smartphone, Truck } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { ActiveTab } from '../types/fuelHub';
import { getStrings } from '../utils/i18n';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  const { state } = useFuelHub();
  const t = getStrings(state.language);

  const navItems: {
    id: ActiveTab;
    label: string;
    ariaLabel: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'home', label: t.navHome, ariaLabel: t.navHomeFull, icon: Fuel },
    { id: 'accounts', label: t.navAccounts, ariaLabel: t.navAccounts, icon: Truck },
    { id: 'oil', label: t.navOil, ariaLabel: t.navOil, icon: Droplet },
    { id: 'paytm', label: t.navPaytm, ariaLabel: t.navPaytm, icon: Smartphone },
    { id: 'settle', label: t.navSettle, ariaLabel: t.navSettle, icon: CheckCircle2 },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      className="no-print fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E6E0D6] shadow-[0_-4px_20px_rgba(86,11,11,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5">
        {navItems.map(({ id, label, ariaLabel, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={ariaLabel}
              onClick={() => onSelectTab(id)}
              className={`relative flex flex-col items-center justify-center py-2 px-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#560B0B]'
                  : 'text-[#7A6B6B] hover:text-[#2A0E0E]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 w-10 h-1 rounded-b-full bg-[#560B0B]" />
              )}
              <div
                className={`p-1.5 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-[#560B0B] text-[#EAD2AC] shadow-xs'
                    : ''
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              </div>
              <span
                className={`text-[10px] sm:text-[11px] mt-0.5 leading-tight text-center tracking-tight ${
                  isActive ? 'font-black text-[#560B0B]' : 'font-semibold'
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
