import React, { useEffect, useState } from 'react';
import { Minus, Plus, SlidersHorizontal, X } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { PumpCounts } from '../types/fuelHub';

interface PumpSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FUEL_ROWS: { key: keyof PumpCounts; label: string; badgeClass: string }[] = [
  { key: 'petrol', label: 'Petrol Pumps', badgeClass: 'bg-emerald-100 text-[#0F5132]' },
  { key: 'diesel', label: 'Diesel Pumps', badgeClass: 'bg-amber-100 text-amber-800' },
  { key: 'powerPetrol', label: 'Power Petrol Pumps', badgeClass: 'bg-slate-200 text-slate-800' },
];

export const PumpSettingsModal: React.FC<PumpSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { state, updatePumpCounts } = useFuelHub();
  const [counts, setCounts] = useState<PumpCounts>(state.pumpCounts);

  useEffect(() => {
    if (isOpen) {
      setCounts(state.pumpCounts);
    }
  }, [isOpen, state.pumpCounts]);

  if (!isOpen) return null;

  const adjust = (key: keyof PumpCounts, delta: number) => {
    setCounts((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.min(20, prev[key] + delta)),
    }));
  };

  const handleSave = () => {
    updatePumpCounts(counts);
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl overflow-hidden border border-[#E5E7EB]">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/20 text-[#92400E] flex items-center justify-center">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#111827]">
                Pump Count Settings
              </h3>
              <p className="text-xs text-[#6B7280]">
                Customize active nozzles (default 4 each)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-xl text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          {FUEL_ROWS.map(({ key, label, badgeClass }) => (
            <div
              key={key}
              className="flex items-center justify-between p-3.5 rounded-[12px] bg-[#F3F4F6] border border-[#E5E7EB]"
            >
              <div>
                <span
                  className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1 ${badgeClass}`}
                >
                  {label.replace(' Pumps', '')}
                </span>
                <div className="font-bold text-[#111827] text-sm">{label}</div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => adjust(key, -1)}
                  aria-label={`Decrease ${label}`}
                  className="w-10 h-10 rounded-xl bg-white border border-[#E5E7EB] shadow-xs flex items-center justify-center text-[#111827] hover:bg-[#F4F6F0] active:scale-95 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-lg font-extrabold text-[#111827] tabular-nums">
                  {counts[key]}
                </span>
                <button
                  type="button"
                  onClick={() => adjust(key, 1)}
                  aria-label={`Increase ${label}`}
                  className="w-10 h-10 rounded-xl bg-[#0F5132] text-white shadow-xs flex items-center justify-center hover:bg-[#0A3B24] active:scale-95 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-4 bg-[#F4F6F0] border-t border-[#E5E7EB] flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-[#E5E7EB] bg-white font-bold text-sm text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 px-4 rounded-xl bg-[#0F5132] hover:bg-[#0A3B24] font-bold text-sm text-white shadow-md shadow-[#0F5132]/20 cursor-pointer"
          >
            Save Counts
          </button>
        </div>
      </div>
    </div>
  );
};
