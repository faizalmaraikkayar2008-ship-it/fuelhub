import React, { useEffect, useRef } from 'react';
import {
  Banknote,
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
} from 'lucide-react';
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
  { id: 'fuelPrice', label: 'Fuel Price', icon: Tag },
  { id: 'accounts', label: 'Accounts', icon: Truck },
  { id: 'oil', label: 'Oil', icon: Droplet },
  { id: 'water', label: 'Distilled Water', icon: GlassWater },
  { id: 'dutyPayment', label: 'Duty Payment', icon: Wallet },
  { id: 'paytm', label: 'Paytm', icon: Smartphone },
  { id: 'outstanding', label: 'Outstanding', icon: Clock },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'denomination', label: 'Denomination', icon: Banknote },
  { id: 'settle', label: 'Settle', icon: CheckCircle2 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeBtnRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [activeTab]);

  return (
    <nav
      aria-label="Primary Navigation"
      className="no-print fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] safe-pb"
    >
      <div className="max-w-5xl mx-auto flex items-stretch overflow-x-auto no-scrollbar px-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              ref={isActive ? activeBtnRef : null}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex-1 min-w-max flex flex-col items-center justify-center py-2 px-3 transition-colors cursor-pointer ${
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
                className={`text-[11px] mt-0.5 whitespace-nowrap tracking-tight ${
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
