import React from 'react';
import { Menu } from 'lucide-react';

interface HeaderProps {
  onOpenMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMenu }) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-3xl mx-auto px-4 h-15 flex items-center gap-3">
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
    </header>
  );
};
