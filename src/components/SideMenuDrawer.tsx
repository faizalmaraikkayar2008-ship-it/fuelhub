import React from 'react';
import { ChevronRight, History, SlidersHorizontal, Tag, X } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';

interface SideMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenHistory: () => void;
  onOpenPumpSettings: () => void;
  onOpenFuelPrice: () => void;
}

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  isOpen,
  onClose,
  onOpenHistory,
  onOpenPumpSettings,
  onOpenFuelPrice,
}) => {
  const { state } = useFuelHub();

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
        <div className="p-5 bg-[#0F5132] text-white flex items-center justify-between">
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
                Shift Controls &amp; History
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

        <div className="p-4 space-y-2.5 flex-1 overflow-y-auto">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHistory();
            }}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#F8F9FA] hover:bg-emerald-50/70 border border-slate-200/80 transition-colors text-left cursor-pointer group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">Shift History</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {state.shiftHistory.length === 0
                    ? 'No completed shifts yet'
                    : `${state.shiftHistory.length} completed shift${
                        state.shiftHistory.length === 1 ? '' : 's'
                      }`}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F5132]" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFuelPrice();
            }}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#F8F9FA] hover:bg-emerald-50/70 border border-slate-200/80 transition-colors text-left cursor-pointer group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#0F5132] flex items-center justify-center shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">
                  Fuel Price Settings
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  P: {state.fuelPrices.petrol || '—'} • D:{' '}
                  {state.fuelPrices.diesel || '—'} • PP:{' '}
                  {state.fuelPrices.powerPetrol || '—'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F5132]" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPumpSettings();
            }}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#F8F9FA] hover:bg-emerald-50/70 border border-slate-200/80 transition-colors text-left cursor-pointer group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/15 text-amber-700 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">
                  Pump Count Settings
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  P: {state.pumpCounts.petrol} • D: {state.pumpCounts.diesel} • PP:{' '}
                  {state.pumpCounts.powerPetrol}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F5132]" />
          </button>
        </div>

        <div className="p-4 border-t border-slate-100 text-center text-xs text-slate-400 font-medium">
          Auto-saved locally on this device
        </div>
      </aside>
    </div>
  );
};
