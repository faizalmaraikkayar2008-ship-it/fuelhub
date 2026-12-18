import React, { useEffect, useState } from 'react';
import { Minus, Plus, SlidersHorizontal, X } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import type { PumpCounts } from '../types/fuelHub';

interface PumpSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FUEL_ROWS: { key: keyof PumpCounts; label: string; badgeClass: string }[] = [
  { key: 'petrol', label: 'Petrol Pumps', badgeClass: 'bg-[#093E78] text-[#B8F200]' },
  { key: 'diesel', label: 'Diesel Pumps', badgeClass: 'bg-[#0B0B0C] text-[#B8F200]' },
  { key: 'powerPetrol', label: 'Power Petrol Pumps', badgeClass: 'bg-[#093E78]/15 text-[#093E78]' },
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
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-[16px] shadow-2xl overflow-hidden border border-[#E2E8F0]">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#093E78] text-[#B8F200] flex items-center justify-center">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0B0B0C]">
                Pump Count Settings
              </h3>
              <p className="text-xs text-[#64748B]">
                Customize active nozzles (default 4 each)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-xl text-[#64748B] hover:text-[#0B0B0C] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          {FUEL_ROWS.map(({ key, label, badgeClass }) => (
            <div
              key={key}
              className="flex items-center justify-between p-3.5 rounded-[12px] bg-[#F1F5F9] border border-[#E2E8F0]"
            >
              <div>
                <span
                  className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1 ${badgeClass}`}
                >
                  {label.replace(' Pumps', '')}
                </span>
                <div className="font-bold text-[#0B0B0C] text-sm">{label}</div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => adjust(key, -1)}
                  aria-label={`Decrease ${label}`}
                  className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-center text-[#0B0B0C] hover:bg-[#F1F5F9] active:scale-95 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-lg font-extrabold text-[#0B0B0C] tabular-nums">
                  {counts[key]}
                </span>
                <button
                  type="button"
                  onClick={() => adjust(key, 1)}
                  aria-label={`Increase ${label}`}
                  className="w-10 h-10 rounded-xl bg-[#093E78] text-[#B8F200] border border-[#B8F200]/40 shadow-xs flex items-center justify-center hover:bg-[#072F5C] active:scale-95 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-4 bg-[#F1F5F9] border-t border-[#E2E8F0] flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-[#E2E8F0] bg-white font-bold text-sm text-[#0B0B0C] hover:bg-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 px-4 rounded-xl bg-[#093E78] hover:bg-[#072F5C] border border-[#B8F200]/40 font-bold text-sm text-white shadow-md shadow-[#093E78]/20 cursor-pointer"
          >
            Save Counts
          </button>
        </div>
      </div>
    </div>
  );
};
